
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.job import Job
from app.models.user import User
from app.core.security import get_current_user
from app.schemas.job import JobResponse

router = APIRouter(
    prefix="/reminders",
    tags=["Reminders"]
)


@router.get("/upcoming", response_model=list[JobResponse])
def upcoming_deadlines(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()
    end_date = today + timedelta(days=days)

    return (
        db.query(Job)
        .filter(
            Job.user_id == current_user.id,
            Job.deadline >= today,
            Job.deadline <= end_date,
            Job.status.notin_(["Selected", "Rejected"])
        )
        .order_by(Job.deadline.asc())
        .all()
    )
