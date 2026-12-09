
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, EmailStr


JobStatus = Literal[
    "Applied",
    "Assessment",
    "Interview",
    "Selected",
    "Rejected"
]


class JobCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=150)
    job_title: str = Field(min_length=1, max_length=150)

    job_description: str | None = None
    location: str | None = None
    job_type: str | None = None

    status: JobStatus = "Applied"

    application_date: date = Field(default_factory=date.today)
    deadline: date | None = None

    recruiter_name: str | None = None
    recruiter_email: EmailStr | None = None

    notes: str | None = None


class JobUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=150)
    job_title: str | None = Field(default=None, min_length=1, max_length=150)

    job_description: str | None = None
    location: str | None = None
    job_type: str | None = None

    status: JobStatus | None = None

    application_date: date | None = None
    deadline: date | None = None

    recruiter_name: str | None = None
    recruiter_email: EmailStr | None = None

    notes: str | None = None


class JobResponse(BaseModel):
    id: int
    user_id: int
    company_name: str
    job_title: str
    job_description: str | None
    location: str | None
    job_type: str | None
    status: str
    application_date: date
    deadline: date | None
    recruiter_name: str | None
    recruiter_email: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
