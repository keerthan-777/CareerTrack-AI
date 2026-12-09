
from sqlalchemy import Column, Integer, String, Text, Date, DateTime, ForeignKey
from datetime import date, datetime

from app.database.connection import Base


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    company_name = Column(String(150), nullable=False)
    job_title = Column(String(150), nullable=False)
    job_description = Column(Text, nullable=True)

    location = Column(String(150), nullable=True)
    job_type = Column(String(50), nullable=True)

    status = Column(String(30), default="Applied", nullable=False)

    application_date = Column(Date, default=date.today, nullable=False)
    deadline = Column(Date, nullable=True)

    recruiter_name = Column(String(100), nullable=True)
    recruiter_email = Column(String(255), nullable=True)

    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )
