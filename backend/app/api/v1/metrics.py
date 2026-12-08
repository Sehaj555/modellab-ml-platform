from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.metric import Metric
from app.schemas.metric import MetricCreate,MetricResponse,MetricUpdate
from app.models.run import Run

from app.models.experiment import Experiment
from app.models.project import Project
from app.models.user import User
from app.core.dependency import get_current_user
from app.services.cache_service import invalidate_project_cache


router = APIRouter(
    prefix="/runs",
    tags=["Metrics"]
)


# POST/CREATE metric (supports optional idempotent ?upsert=true)
@router.post("/{run_id}/metrics",response_model=MetricResponse)
def create_metric(
    run_id: int,
    metric: MetricCreate,
    upsert: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Check whether run exists
    run = (
        db.query(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Run.id == run_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    if upsert:
        existing = (
            db.query(Metric)
            .filter(Metric.run_id == run_id, Metric.name == metric.name)
            .first()
        )
        if existing:
            existing.value = metric.value
            db.commit()
            db.refresh(existing)
            invalidate_project_cache(current_user.id, run.experiment.project_id)
            return existing

    new_metric = Metric(run_id=run_id,name=metric.name,value=metric.value)
    db.add(new_metric)
    db.commit()
    db.refresh(new_metric)
    invalidate_project_cache(current_user.id, run.experiment.project_id)

    return new_metric


# GET all metrics of a run
@router.get("/{run_id}/metrics",response_model=list[MetricResponse])
def get_metrics(
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    run = (
        db.query(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Run.id == run_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    metrics = (db.query(Metric).filter(Metric.run_id == run_id).all())
    return metrics


# GET one metric
@router.get("/{run_id}/metrics/{metric_id}",response_model=MetricResponse)
def get_metric(
    run_id: int,
    metric_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    run = (
        db.query(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Run.id == run_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    metric = (db.query(Metric).filter(Metric.id == metric_id,Metric.run_id == run_id).first())
    if not metric:
        raise HTTPException(status_code=404,detail="Metric not found")
    return metric


# UPDATE metric
@router.put("/{run_id}/metrics/{metric_id}",response_model=MetricResponse)
def update_metric(
    run_id: int,
    metric_id: int,
    metric_data: MetricUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    run = (
        db.query(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Run.id == run_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    existing_metric = (db.query(Metric).filter(Metric.id == metric_id,Metric.run_id == run_id).first())
    if not existing_metric:
        raise HTTPException(status_code=404,detail="Metric not found")

    existing_metric.name = metric_data.name
    existing_metric.value = metric_data.value

    db.commit()
    db.refresh(existing_metric)
    invalidate_project_cache(current_user.id, run.experiment.project_id)

    return existing_metric


# DELETE metric
@router.delete("/{run_id}/metrics/{metric_id}")
def delete_metric(
    run_id: int,
    metric_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    run = (
        db.query(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Run.id == run_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    metric = (db.query(Metric).filter(Metric.id == metric_id,Metric.run_id == run_id).first())
    if not metric:
        raise HTTPException(status_code=404,detail="Metric not found")

    db.delete(metric)
    db.commit()
    invalidate_project_cache(current_user.id, run.experiment.project_id)

    return {"message": "Metric deleted successfully"}