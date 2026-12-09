
from pydantic import BaseModel, Field, EmailStr, HttpUrl
# ATS RESUME ANALYZER REQUEST
class ResumeAnalyzeRequest(BaseModel):
    job_description: str = Field(min_length=30)
    user_skills: list[str] = Field(min_length=1)


# ATS RESUME ANALYZER RESPONSE
class ResumeAnalyzeResponse(BaseModel):
    required_skills: list[str]
    matched_skills: list[str]
    missing_skills: list[str]
    match_percentage: float
    total_required_skills: int
    total_matched_skills: int
    suggestions: list[str]


# EDUCATION DETAILS
class EducationItem(BaseModel):
    degree: str
    institution: str
    year: str
    score: str | None = None


# PROJECT DETAILS
class ProjectItem(BaseModel):
    title: str
    description: str
    technologies: list[str] = Field(default_factory=list)
    github_url: HttpUrl | None = None


# EXPERIENCE DETAILS
class ExperienceItem(BaseModel):
    role: str
    company: str
    duration: str
    description: str


# ATS RESUME GENERATION REQUEST
from pydantic import BaseModel, Field, EmailStr, HttpUrl


class ProjectItem(BaseModel):
    title: str
    description: str
    technologies: list[str] = Field(default_factory=list)
    github_url: HttpUrl | None = None


class ResumeGenerateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str
    location: str

    linkedin_url: HttpUrl | None = None
    github_url: HttpUrl | None = None
    coding_platform_name: str | None = None
    coding_platform_url: HttpUrl | None = None

    professional_summary: str = Field(min_length=10)
    skills: list[str] = Field(min_length=1)

    education: list[EducationItem] = Field(min_length=1)
    projects: list[ProjectItem] = Field(min_length=1)
    experience: list[ExperienceItem] = Field(default_factory=list)

    job_description: str = Field(min_length=30)
