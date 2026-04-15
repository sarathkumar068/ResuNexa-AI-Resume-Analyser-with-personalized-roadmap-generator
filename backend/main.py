from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
import shutil
import os
import uuid
from services import extract_text_from_pdf, extract_text_from_docx, analyze_resume, generate_refined_resume
import models
from database import engine, get_db

# Create Tables
models.Base.metadata.create_all(bind=engine)

# Auth Config
SECRET_KEY = "your_secret_key_here_keep_it_safe"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

app = FastAPI(title="Smart Analyser - AI Resume Analyzer")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.post("/analyze")
async def analyze(
    resume: UploadFile = File(...), 
    job_description: str = Form(...),
    token: str = Form(None), # Optional token from frontend
    db: Session = Depends(get_db)
):
    print(f"Received analysis request for: {resume.filename}")
    
    # Try to get user if token is provided
    user = None
    if token:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            username = payload.get("sub")
            if username:
                user = db.query(models.User).filter(models.User.username == username).first()
        except:
            pass # Ignore invalid tokens for analysis, just don't save

    if not resume.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    file_ext = resume.filename.split(".")[-1].lower()
    if file_ext not in ["pdf", "docx"]:
        raise HTTPException(status_code=400, detail="Invalid file type. Only PDF and DOCX allowed.")

    file_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}.{file_ext}")
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(resume.file, buffer)
        
        # Extract text
        if file_ext == "pdf":
            text = extract_text_from_pdf(file_path)
        elif file_ext == "docx":
            text = extract_text_from_docx(file_path)
        else:
            text = ""
            
        if not text:
             raise HTTPException(status_code=400, detail="Could not extract text from file.")

        # Analyze
        result = analyze_resume(text, job_description)
        
        # Save to DB if user exists
        if user:
            # Create Analysis Record
            db_analysis = models.Analysis(
                user_id=user.id,
                resume_text=text, # Save original text
                job_description=job_description,
                skills_json=result.get("existing_skills", []),
                gaps_json=result.get("missing_skills", []),
                match_percentage=str(result.get("overall_match_percentage", "0%"))
            )
            db.add(db_analysis)
            db.commit()
            db.refresh(db_analysis)

            # Save Recommended Courses
            missing_skills = result.get("missing_skills", [])
            for item in missing_skills:
                # Add Course
                course = item.get("recommended_course")
                if course:
                    db_course = models.UserCourse(
                        user_id=user.id,
                        analysis_id=db_analysis.id,
                        course_name=course.get("name"),
                        course_provider=course.get("platform"),
                        course_url=course.get("url"),
                        status="not_started"
                    )
                    db.add(db_course)
                
                # Add Certification
                cert = item.get("recommended_certification")
                if cert:
                    db_cert = models.UserCourse(
                        user_id=user.id,
                        analysis_id=db_analysis.id,
                        course_name=cert.get("name") + " (Cert)",
                        course_provider=cert.get("provider"),
                        course_url=cert.get("url"),
                        status="not_started"
                    )
                    db.add(db_cert)
            
            db.commit()

        return result
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Cleanup
        if os.path.exists(file_path):
            os.remove(file_path)

# --- Auth Utilities ---

def verify_password(plain_password, hashed_password):
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except ValueError:
        return False

def get_password_hash(password):
    if len(password.encode('utf-8')) > 72:
        raise ValueError("Password is too long (max 72 characters)")
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise credentials_exception
    return user

@app.get("/progress")
def get_user_progress(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # 1. Get Latest Analysis
    latest_analysis = db.query(models.Analysis).filter(models.Analysis.user_id == current_user.id).order_by(models.Analysis.created_at.desc()).first()
    
    # Filter courses by latest analysis
    courses = []
    if latest_analysis:
        courses = db.query(models.UserCourse).filter(
            models.UserCourse.user_id == current_user.id,
            models.UserCourse.analysis_id == latest_analysis.id
        ).all()
    
    # Logic for Selected Courses Only
    selected_courses = [c for c in courses if c.is_selected]
    total_selected = len(selected_courses)
    completed_selected = len([c for c in selected_courses if c.status == "completed"])
    
    score = 0
    if total_selected > 0:
        score = int((completed_selected / total_selected) * 100)
    
    return {
        "score": score,
        "total_courses": len(courses),
        "completed": completed_selected, # Show completed count relative to selection
        "total_selected": total_selected,
        "courses": courses,
        "analysis_id": latest_analysis.id if latest_analysis else None
    }

@app.put("/progress/{course_id}")
def update_course_status(
    course_id: int, 
    status: str = Form(None), 
    is_selected: bool = Form(None),
    current_user: models.User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    course = db.query(models.UserCourse).filter(models.UserCourse.id == course_id, models.UserCourse.user_id == current_user.id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    if status is not None:
        course.status = status
    
    if is_selected is not None:
        course.is_selected = is_selected

    db.commit()
    return {"message": "Updated successfully"}

@app.delete("/progress/clear")
def clear_user_progress(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    courses = db.query(models.UserCourse).filter(models.UserCourse.user_id == current_user.id).all()
    for course in courses:
        db.delete(course)
    db.commit()
    return {"message": "All courses cleared"}

@app.post("/generate-ats-resume")
def generate_ats_resume_endpoint(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # 1. Get Latest Analysis (Scope to current one)
    latest_analysis = db.query(models.Analysis).filter(models.Analysis.user_id == current_user.id).order_by(models.Analysis.created_at.desc()).first()
    
    if not latest_analysis:
        raise HTTPException(status_code=400, detail="No analysis found.")

    # 2. Calculate Score for this analysis
    # 2. Calculate Score for this analysis (USING SELECTED COURSES ONLY)
    all_courses = db.query(models.UserCourse).filter(
        models.UserCourse.user_id == current_user.id,
        models.UserCourse.analysis_id == latest_analysis.id
    ).all()
    
    selected_courses = [c for c in all_courses if c.is_selected]
    total_selected = len(selected_courses)
    
    completed_selected = [c for c in selected_courses if c.status == "completed"]
    completed_count = len(completed_selected)
    
    score = 0
    if total_selected > 0:
        score = int((completed_count / total_selected) * 100)
    
    # Check Unlock Condition (LOWERED TO 60%)
    if score < 60:
        raise HTTPException(status_code=403, detail=f"Progress score is {score}%. You need 60% to unlock.")

    if not latest_analysis.resume_text:
        raise HTTPException(status_code=400, detail="Original resume text not found. Please upload a resume first.")

    # 3. Generate Resume
    from services import generate_refined_resume # Import here to avoid circular
    
    # Filter for Completed CERTIFICATIONS only (containing "(Cert)")
    acquired_certs = [c.course_name for c in completed_selected if "(Cert)" in c.course_name]
    
    # If no certs, fallback to all completed courses to ensure something is added, 
    # OR leave empty if user strictly wants certs. Sticking to "Only include completed certification" request.
    
    refined_text = generate_refined_resume(
        original_text=latest_analysis.resume_text,
        job_description=latest_analysis.job_description,
        acquired_skills=acquired_certs
    )
    
    return {"refined_resume_markdown": refined_text}

@app.get("/")
async def root():
    return {"message": "AI Resume Analyzer Backend is Running"}

# --- Auth Endpoints ---

@app.post("/auth/register")
def register_user(username: str = Form(...), password: str = Form(...), db: Session = Depends(get_db)):
    # Check if user exists
    user = db.query(models.User).filter(models.User.username == username).first()
    if user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    try:
        hashed_password = get_password_hash(password)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    new_user = models.User(username=username, hashed_password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "User created successfully", "user_id": new_user.id}

@app.post("/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "username": user.username}

@app.get("/users/me")
async def read_users_me(current_user: models.User = Depends(get_current_user)):
    return {"username": current_user.username, "id": current_user.id}
