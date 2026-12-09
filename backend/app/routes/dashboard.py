
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.models.job import Job
from app.models.user import User
from app.core.security import get_current_user
from app.schemas.job import JobResponse

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Count applications by status for this user
    status_counts = (
        db.query(Job.status, func.count(Job.id))
        .filter(Job.user_id == current_user.id)
        .group_by(Job.status)
        .all()
    )

    # Initialize all statuses with zero
    counts = {
        "Applied": 0,
        "Assessment": 0,
        "Interview": 0,
        "Selected": 0,
        "Rejected": 0
    }

    for status, count in status_counts:
        if status in counts:
            counts[status] = count

    total = sum(counts.values())

    # Get the five most recent applications
    recent_jobs = (
        db.query(Job)
        .filter(Job.user_id == current_user.id)
        .order_by(Job.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "total_applications": total,
        "applied": counts["Applied"],
        "assessment": counts["Assessment"],
        "interview": counts["Interview"],
        "selected": counts["Selected"],
        "rejected": counts["Rejected"],
        "recent_applications": [
            JobResponse.model_validate(job).model_dump(mode="json")
            for job in recent_jobs
        ]
    }
