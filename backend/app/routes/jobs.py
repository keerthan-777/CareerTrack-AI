
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.job import Job
from app.models.user import User
from app.schemas.job import JobCreate, JobUpdate, JobResponse
from app.core.security import get_current_user

router = APIRouter(
    prefix="/jobs",
    tags=["Job Applications"]
)


# CREATE - Add a job application
@router.post(
    "/",
    response_model=JobResponse,
    status_code=status.HTTP_201_CREATED
)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_job = Job(
        **job_data.model_dump(),
        user_id=current_user.id
    )

    db.add(new_job)
    db.commit()
    db.refresh(new_job)

    return new_job


# READ - Get all applications of the logged-in user
@router.get("/", response_model=list[JobResponse])
def get_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return (
        db.query(Job)
        .filter(Job.user_id == current_user.id)
        .order_by(Job.created_at.desc())
        .all()
    )


# SEARCH AND FILTER - Must be before /{job_id}
@router.get("/search", response_model=list[JobResponse])
def search_jobs(
    keyword: str | None = Query(default=None),
    job_status: str | None = Query(default=None),
    location: str | None = Query(default=None),
    job_type: str | None = Query(default=None),
    sort_order: str = Query(default="newest"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Job).filter(
        Job.user_id == current_user.id
    )

    # Search by company name or job title
    if keyword:
        search_term = f"%{keyword}%"

        query = query.filter(
            (Job.company_name.ilike(search_term)) |
            (Job.job_title.ilike(search_term))
        )

    # Filter by application status
    if job_status:
        query = query.filter(
            Job.status == job_status
        )

    # Filter by location
    if location:
        query = query.filter(
            Job.location.ilike(f"%{location}%")
        )

    # Filter by job type
    if job_type:
        query = query.filter(
            Job.job_type.ilike(f"%{job_type}%")
        )

    # Sort applications
    if sort_order == "newest":
        query = query.order_by(
            Job.application_date.desc()
        )
    elif sort_order == "oldest":
        query = query.order_by(
            Job.application_date.asc()
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="sort_order must be newest or oldest"
        )

    return query.all()


# READ - Get one application
@router.get("/{job_id}", response_model=JobResponse)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.user_id == current_user.id
    ).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job application not found"
        )

    return job


# UPDATE - Edit an application
@router.put("/{job_id}", response_model=JobResponse)
def update_job(
    job_id: int,
    job_data: JobUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.user_id == current_user.id
    ).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job application not found"
        )

    update_data = job_data.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    for field, value in update_data.items():
        setattr(job, field, value)

    db.commit()
    db.refresh(job)

    return job


# DELETE - Remove an application
@router.delete("/{job_id}")
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.user_id == current_user.id
    ).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job application not found"
        )

    db.delete(job)
    db.commit()

    return {
        "message": "Job application deleted successfully"
    }
