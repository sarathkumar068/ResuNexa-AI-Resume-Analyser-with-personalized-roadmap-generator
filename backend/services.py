import os
import google.generativeai as genai
import pypdf
import docx
import json
from dotenv import load_dotenv

load_dotenv()

# Configure API Key
API_KEY = os.getenv("GEMINI_API_KEY")
if not API_KEY:
    print("WARNING: GEMINI_API_KEY not found in environment. Please add it to your .env file.")
genai.configure(api_key=API_KEY)

def extract_text_from_pdf(file_path: str) -> str:
    try:
        reader = pypdf.PdfReader(file_path)
        text = ""
        for page in reader.pages:
            text += page.extract_text()
        return text
    except Exception as e:
        print(f"Error reading PDF: {e}")
        return ""

def extract_text_from_docx(file_path: str) -> str:
    try:
        doc = docx.Document(file_path)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        return text
    except Exception as e:
        print(f"Error reading DOCX: {e}")
        return ""

def analyze_resume(resume_text: str, job_description: str) -> dict:
    if not resume_text or not job_description:
        return {"error": "Missing resume text or job description"}

    prompt_header = """
    You are an expert Resume Analyzer.
    
    Job Description:
    {job_desc}
    
    Resume Content:
    {resume_txt}

    Task:
    1. Extract technical skills from the resume.
    2. Identify required technical skills from the Job Description.
    3. Perform a gap analysis to find missing technical skills.
    4. For EACH missing skill, recommend:
       - A normal learning course (from Coursera, Udemy, edX, freeCodeCamp, or Microsoft Learn) with a valid link.
       - A professional or industry-recognized certification (from Google, AWS, Oracle, Microsoft, or IBM) with a valid link.
    5. Generate a 30-60-90 day learning roadmap to bridge the identified gaps.
       - Day 30: Foundations & Immediate Gaps.
       - Day 60: Advanced Concepts & Application.
       - Day 90: Capstone Projects & Mastery.
    6. Recommend 3-5 suitable job titles based on the resume skills and identified gaps.
       - Provide search keywords for each job title to find relevant openings.
    """
    
    # Safe formatting to avoid f-string errors if resume contains braces
    prompt_header = prompt_header.replace("{job_desc}", job_description).replace("{resume_txt}", resume_text)

    prompt_schema = """
    Output Format (JSON ONLY):
    {
        "existing_skills": ["skill1", "skill2"],
        "missing_skills": [
            {
                "skill": "missing_skill_name",
                "recommended_course": {"name": "Course Name", "platform": "Platform", "url": "URL"},
                "recommended_certification": {"name": "Cert Name", "provider": "Provider", "url": "URL"}
            }
        ],
        "overall_match_percentage": "XX%",
        "learning_roadmap": {
            "day_30": ["Focus area title", "Detailed task 1", "Detailed task 2"],
            "day_60": ["Focus area title", "Detailed task 1", "Detailed task 2"],
            "day_90": ["Focus area title", "Detailed task 1", "Detailed task 2"]
        },
        "recommended_jobs": [
            {
                "job_title": "Job Title 1",
                "search_keywords": "keyword1 keyword2" 
            },
            {
                "job_title": "Job Title 2",
                "search_keywords": "keyword3 keyword4" 
            }
        ]
    }
    Do not include markdown formatting (like ```json). Return raw JSON.
    """

    prompt = prompt_header + prompt_schema

    response = None
    try:
        model = genai.GenerativeModel('gemini-flash-latest')
        response = model.generate_content(prompt)
        
        # Clean up response if it contains markdown
        text_response = response.text.replace("```json", "").replace("```", "").strip()
        data = json.loads(text_response)

        # Fallback: Ensure learning_roadmap exists
        if "learning_roadmap" not in data:
            data["learning_roadmap"] = {
                "day_30": ["Understand Core Concepts", "Setup Development Environment", "Complete Basic Tutorials"],
                "day_60": ["Build Small Practice Projects", "Contribute to Open Source", "Deep Dive into Advanced Topics"],
                "day_90": ["Build Capstone Project", "Prepare for Certification Exam", "Mock Interviews & Job Application"]
            }

        if "recommended_jobs" not in data:
            data["recommended_jobs"] = [
                {"job_title": "Software Engineer", "search_keywords": "Software Engineer entry level"},
                {"job_title": "Full Stack Developer", "search_keywords": "Full Stack Developer react python"},
                {"job_title": "Back End Developer", "search_keywords": "Backend Developer python fastapi"}
            ]
        
        return data
    except Exception as e:
        print(f"Error in AI analysis: {e}")
        # Return a mock response if API fails (or for demo purposes if key is invalid)
        error_msg = str(e)
        if "429" in error_msg:
            return {
                "error": "Rate Limit Exceeded",
                "detail": "You are using a Free Tier API Key. Please wait 30-60 seconds and try again."
            }
        return {
            "error": "Failed to parse API response", 
            "detail": str(e),
            "raw_response": response.text if response else None
        }

def generate_refined_resume(original_text: str, job_description: str, acquired_skills: list) -> str:
    prompt = f"""
    You are an expert Resume Writer and ATS Optimizer.
    
    ORIGINAL RESUME TEXT:
    {original_text}
    
    TARGET JOB DESCRIPTION:
    {job_description}
    
    NEWLY ACQUIRED SKILLS (The candidate has completed these courses):
    {', '.join(acquired_skills)}
    
    TASK:
    Rewrite the resume content to make it highly ATS-friendly for the target job.
    1. Integrate the 'Newly Acquired Skills' naturally into the Skills or Projects section.
    2. Optimize the Professional Summary to align with the JD keywords.
    3. Use strong action verbs and quantify achievements where possible.
    4. Ensure the layout structure is implied (e.g., use headers like ## Experience, ## Education).
    5. Return ONLY the refined resume text in Markdown format.
    """
    
    try:
        model = genai.GenerativeModel('gemini-flash-latest')
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        return f"Error generating resume: {str(e)}"
