from fastapi.responses import StreamingResponse
from io import BytesIO

from app.schemas.resume import ResumeGenerateRequest
from app.services.resume_generator import generate_resume_pdf
from app.core.security import get_current_user
from app.models.user import User
from fastapi import Depends
from fastapi import APIRouter

from app.schemas.resume import (
    ResumeAnalyzeRequest,
    ResumeAnalyzeResponse
)

from app.services.resume_analyzer import analyze_resume_skills

router = APIRouter(
    prefix="/resume",
    tags=["Resume Analyzer"]
)


@router.post(
    "/analyze",
    response_model=ResumeAnalyzeResponse
)
def analyze_resume(request: ResumeAnalyzeRequest):

    result = analyze_resume_skills(
        job_description=request.job_description,
        user_skills=request.user_skills
    )

    suggestions = []

    if result["missing_skills"]:
        suggestions.append(
            "Consider learning or gaining experience in the missing skills "
            "if they are relevant to your career goals."
        )

    if result["match_percentage"] < 50:
        suggestions.append(
            "Review the job requirements and compare them with your "
            "actual skills and project experience."
        )

    if result["match_percentage"] >= 80:
        suggestions.append(
            "Your listed skills match many of the recognized requirements. "
            "Make sure your resume demonstrates them with real examples."
        )

    if not result["required_skills"]:
        suggestions.append(
            "No recognized skills were detected. Try providing a more "
            "detailed job description."
        )

    return {
        **result,
        "suggestions": suggestions
    }

@router.post("/generate")
def generate_resume(
    request: ResumeGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    pdf_buffer = generate_resume_pdf(request)

    filename = "CareerTrack_ATS_Resume.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )
