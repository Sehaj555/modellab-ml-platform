import json

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependency import get_current_user
from app.database.session import get_db
from app.models.background_job import BackgroundJob
from app.models.user import User
from app.tasks.background_tasks import dispatch_pdf_ingestion

router = APIRouter(prefix="/jobs", tags=["Background Jobs"])


def _serialize_job(job: BackgroundJob) -> dict:
    parsed_result = None
    if job.result_json:
        try:
            parsed_result = json.loads(job.result_json)
        except (ValueError, TypeError):
            parsed_result = None

    return {
        "id": job.id,
        "task_id": job.task_id,
        "job_type": job.job_type,
        "resource_id": job.resource_id,
        "status": job.status,
        "progress_message": job.progress_message,
        "result": parsed_result,
        "error_message": job.error_message,
        "attempts": job.attempts,
        "created_at": job.created_at.isoformat() if job.created_at else None,
        "updated_at": job.updated_at.isoformat() if job.updated_at else None,
        "completed_at": job.completed_at.isoformat() if job.completed_at else None,
    }


@router.get("/")
def list_background_jobs(
    limit: int = 25,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    jobs = (
        db.query(BackgroundJob)
        .filter(BackgroundJob.owner_id == current_user.id)
        .order_by(BackgroundJob.created_at.desc())
        .limit(min(max(limit, 1), 100))
        .all()
    )
    return [_serialize_job(j) for j in jobs]


@router.get("/{job_id}")
def get_background_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = (
        db.query(BackgroundJob)
        .filter(BackgroundJob.id == job_id, BackgroundJob.owner_id == current_user.id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=404, detail="Background job not found")
    return _serialize_job(job)


@router.post("/{job_id}/retry")
def retry_background_job(
    job_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = (
        db.query(BackgroundJob)
        .filter(BackgroundJob.id == job_id, BackgroundJob.owner_id == current_user.id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=404, detail="Background job not found")
    if job.status not in ("FAILED", "COMPLETED"):
        raise HTTPException(status_code=400, detail="Only a FAILED or COMPLETED job can be retried")

    if job.job_type == "pdf_ingestion" and job.resource_id is not None:
        new_job = dispatch_pdf_ingestion(
            db=db,
            owner_id=current_user.id,
            document_id=job.resource_id,
            background_tasks=background_tasks,
        )
        return _serialize_job(new_job)

    raise HTTPException(status_code=400, detail=f"Unsupported retry job type: {job.job_type}")
