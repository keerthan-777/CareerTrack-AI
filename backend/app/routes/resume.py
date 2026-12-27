from fastapi.responses import StreamingResponse
from io import BytesIO

from app.schemas.resume import ResumeGenerateRequest
from app.services.resume_generator import generate_resume_pdf
from app.core.security import get_current_user
from app.models.user import User
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.schemas.resume import (
    ResumeAnalyzeRequest,
    ResumeAnalyzeResponse
)

from app.services.resume_analyzer import analyze_resume_skills
from app.services.resume_parser import (
    MAX_RESUME_UPLOAD_BYTES,
    ResumeParseError,
    extract_resume_text,
)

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


@router.post(
    "/analyze-upload",
    response_model=ResumeAnalyzeResponse
)
async def analyze_resume_upload(
    job_description: str = Form(..., min_length=30),
    resume_file: UploadFile = File(...),
):
    try:
        content = await resume_file.read(MAX_RESUME_UPLOAD_BYTES + 1)
    finally:
        await resume_file.close()

    if len(content) > MAX_RESUME_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Resume files must be 5 MB or smaller."
        )

    try:
        resume_text = extract_resume_text(resume_file.filename, content)
    except ResumeParseError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    return analyze_resume(
        ResumeAnalyzeRequest(
            job_description=job_description,
            user_skills=[resume_text],
        )
    )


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
