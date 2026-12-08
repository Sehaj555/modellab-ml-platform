from datetime import datetime, timezone
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.dependency import get_current_user
from app.database.session import get_db
from app.models.dataset import Dataset
from app.models.dataset_version import DatasetVersion
from app.models.experiment import Experiment
from app.models.project import Project
from app.models.run import Run
from app.models.user import User
from app.schemas.run import RunCreate, RunResponse, RunUpdate
from app.services.cache_service import invalidate_project_cache


router = APIRouter(
    prefix="/experiments",
    tags=["Runs"],
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _get_owned_experiment(db: Session, experiment_id: int, user_id: int) -> Experiment:
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == user_id,
        )
        .first()
    )
    if not experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")
    return experiment


def _validate_dataset_version(db: Session, dataset_version_id: int, project_id: int) -> None:
    dataset_version = (
        db.query(DatasetVersion)
        .join(Dataset, DatasetVersion.dataset_id == Dataset.id)
        .filter(
            DatasetVersion.id == dataset_version_id,
            Dataset.project_id == project_id,
        )
        .first()
    )
    if not dataset_version:
        raise HTTPException(
            status_code=404,
            detail="Dataset version not found in this project",
        )


@router.post("/{experiment_id}/runs", response_model=RunResponse)
def create_run(
    experiment_id: int,
    run: RunCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)

    if run.dataset_version_id is not None:
        _validate_dataset_version(db, run.dataset_version_id, experiment.project_id)

    cm_json = (
        json.dumps(run.confusion_matrix.model_dump())
        if run.confusion_matrix is not None
        else None
    )

    new_run = Run(
        experiment_id=experiment_id,
        model_name=run.model_name,
        dataset_version_id=run.dataset_version_id,
        task_type=run.task_type.strip().lower()[:40] if run.task_type else None,
        confusion_matrix_json=cm_json,
    )

    db.add(new_run)
    db.commit()
    db.refresh(new_run)
    invalidate_project_cache(current_user.id, experiment.project_id)

    new_run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == new_run.id)
        .first()
    )
    if not new_run:
        raise HTTPException(status_code=500, detail="Failed to retrieve created run")

    return RunResponse.from_orm_run(new_run)


@router.get("/{experiment_id}/runs", response_model=list[RunResponse])
def get_runs(
    experiment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_owned_experiment(db, experiment_id, current_user.id)

    runs = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.experiment_id == experiment_id)
        .all()
    )
    return [RunResponse.from_orm_run(r) for r in runs]


@router.get("/{experiment_id}/runs/{run_id}", response_model=RunResponse)
def get_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_owned_experiment(db, experiment_id, current_user.id)

    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == run_id, Run.experiment_id == experiment_id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return RunResponse.from_orm_run(run)


@router.get("/{experiment_id}/runs/{run_id}/details")
def get_run_details(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Full run details payload including parameters, metrics, model versions, dataset version & confusion matrix."""
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)
    project = db.query(Project).filter(Project.id == experiment.project_id).first()

    run = (
        db.query(Run)
        .options(
            selectinload(Run.parameters),
            selectinload(Run.metrics),
            selectinload(Run.model_versions),
            joinedload(Run.dataset_version).joinedload(DatasetVersion.dataset),
        )
        .filter(Run.id == run_id, Run.experiment_id == experiment_id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    duration_seconds = None
    if run.started_at and run.completed_at:
        duration_seconds = max(0.0, (run.completed_at - run.started_at).total_seconds())

    cm = None
    if run.confusion_matrix_json:
        try:
            cm = json.loads(run.confusion_matrix_json)
        except (ValueError, TypeError):
            cm = None

    dv = run.dataset_version
    dataset_info = None
    if dv:
        dataset_info = {
            "id": dv.id,
            "dataset_id": dv.dataset_id,
            "dataset_name": dv.dataset.name if dv.dataset else None,
            "version_number": dv.version_number,
            "change_description": dv.change_description,
            "file_hash": dv.file_hash,
            "file_size": dv.file_size,
            "created_at": dv.created_at.isoformat() if dv.created_at else None,
        }

    return {
        "id": run.id,
        "project_id": experiment.project_id,
        "project_name": project.name if project else None,
        "experiment_id": experiment.id,
        "experiment_name": experiment.name,
        "model_name": run.model_name,
        "status": run.status,
        "task_type": run.task_type,
        "confusion_matrix": cm,
        "dataset_version_id": run.dataset_version_id,
        "dataset_version": dataset_info,
        "started_at": run.started_at.isoformat() if run.started_at else None,
        "completed_at": run.completed_at.isoformat() if run.completed_at else None,
        "duration_seconds": duration_seconds,
        "metrics": {m.name: m.value for m in run.metrics},
        "raw_metrics": [{"id": m.id, "name": m.name, "value": m.value} for m in run.metrics],
        "parameters": {p.name: p.value for p in run.parameters},
        "raw_parameters": [{"id": p.id, "name": p.name, "value": p.value} for p in run.parameters],
        "model_versions": [
            {
                "id": mv.id,
                "version": mv.version,
                "model_name": mv.model_name,
                "file_path": mv.file_path,
                "created_at": mv.created_at.isoformat() if mv.created_at else None,
            }
            for mv in run.model_versions
        ],
    }


@router.put("/{experiment_id}/runs/{run_id}", response_model=RunResponse)
def update_run(
    experiment_id: int,
    run_id: int,
    run_data: RunUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)

    existing_run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == run_id, Run.experiment_id == experiment_id)
        .first()
    )
    if not existing_run:
        raise HTTPException(status_code=404, detail="Run not found")

    if run_data.model_name is not None:
        existing_run.model_name = run_data.model_name
    if run_data.status is not None:
        existing_run.status = run_data.status
    if run_data.dataset_version_id is not None:
        _validate_dataset_version(db, run_data.dataset_version_id, experiment.project_id)
        existing_run.dataset_version_id = run_data.dataset_version_id
    if run_data.task_type is not None:
        existing_run.task_type = run_data.task_type.strip().lower()[:40]
    if run_data.confusion_matrix is not None:
        existing_run.confusion_matrix_json = json.dumps(run_data.confusion_matrix.model_dump())

    db.commit()
    db.refresh(existing_run)
    invalidate_project_cache(current_user.id, experiment.project_id)
    return RunResponse.from_orm_run(existing_run)


@router.delete("/{experiment_id}/runs/{run_id}")
def delete_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)

    run = db.query(Run).filter(Run.id == run_id, Run.experiment_id == experiment_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    db.delete(run)
    db.commit()
    invalidate_project_cache(current_user.id, experiment.project_id)
    return {"message": "Run deleted successfully"}


@router.post("/{experiment_id}/runs/{run_id}/start", response_model=RunResponse)
def start_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)

    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == run_id, Run.experiment_id == experiment_id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    if run.status != "PENDING":
        raise HTTPException(status_code=400, detail="Only a PENDING run can be started")

    run.status = "RUNNING"
    run.started_at = _utc_now()
    db.commit()
    db.refresh(run)
    invalidate_project_cache(current_user.id, experiment.project_id)
    return RunResponse.from_orm_run(run)


@router.post("/{experiment_id}/runs/{run_id}/complete", response_model=RunResponse)
def complete_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)

    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == run_id, Run.experiment_id == experiment_id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    if run.status != "RUNNING":
        raise HTTPException(status_code=400, detail="Only a RUNNING run can be completed")

    run.status = "COMPLETED"
    run.completed_at = _utc_now()
    db.commit()
    db.refresh(run)
    invalidate_project_cache(current_user.id, experiment.project_id)
    return RunResponse.from_orm_run(run)


@router.post("/{experiment_id}/runs/{run_id}/fail", response_model=RunResponse)
def fail_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    experiment = _get_owned_experiment(db, experiment_id, current_user.id)

    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == run_id, Run.experiment_id == experiment_id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    if run.status not in ("PENDING", "RUNNING"):
        raise HTTPException(
            status_code=400,
            detail="Only a PENDING or RUNNING run can be marked FAILED",
        )

    run.status = "FAILED"
    run.completed_at = _utc_now()
    db.commit()
    db.refresh(run)
    invalidate_project_cache(current_user.id, experiment.project_id)
    return RunResponse.from_orm_run(run)
