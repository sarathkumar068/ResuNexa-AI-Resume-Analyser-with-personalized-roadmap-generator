# Project Abstract: AI-Powered Resume Analyzer & personalized Learning Roadmap Generator

## Abstract

In the competitive landscape of modern recruitment, job seekers often struggle to align their resumes with specific job descriptions and identify the precise skills required to advance their careers. This project, **Smart Analyser (ResuNexa)**, presents an intelligent, full-stack web application designed to bridge this gap using Advanced Generative AI. Built with a **React.js** frontend and a **FastAPI** backend, the system parses resumes (PDF/DOCX) and compares them against target job descriptions to perform a comprehensive Skill Gap Analysis.

Unlike traditional keyword matchers, Smart Analyser leverages Large Language Models (LLMs) to understand context, providing users with a personalized learning roadmap, curated course recommendations, and relevant job opportunities. The platform features a robust **Progress Tracking System**, allowing users to manage their upskilling journey, track course completion, and view visual analytics of their growth. A key innovation is the **ATS-Optimized Resume Generator**, which dynamically reconstructs the user’s resume to include verified skills and certifications, ensuring high compatibility with Applicant Tracking Systems. With a modern, mobile-responsive Glassmorphism UI and secure JWT authentication, Smart Analyser offers a seamless, end-to-end solution for career development and recruitment readiness.

## Key Technologies
- **Frontend:** React.js, Vite, Chart.js, HTML5/CSS3 (Glassmorphism Design)
- **Backend:** FastAPI (Python), SQLAlchemy, Pydantic
- **AI/ML:** Google Gemini API (Generative AI)
- **Database:** SQLite
- **PDF Processing:** PyPDF2, jsPDF
- **Authentication:** JWT (JSON Web Tokens)

to run backend :py -m uvicorn main:app --port 8001
to run frontend :npm run dev

