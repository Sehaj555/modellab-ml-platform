from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.metric import Metric
from app.schemas.metric import MetricCreate,MetricResponse,MetricUpdate
from app.models.run import Run


router = APIRouter(
    prefix="/runs",
    tags=["Metrics"]
)


# POST/CREATE metric
@router.post("/{run_id}/metrics",response_model=MetricResponse)
def create_metric(
    run_id: int,
    metric: MetricCreate,
    db: Session = Depends(get_db)
):

    # Check whether run exists
    run = (db.query(Run).filter(Run.id == run_id).first())
    if not run:
        raise HTTPException(status_code=404,detail="Run not found")
    
    new_metric = Metric(run_id=run_id,name=metric.name,value=metric.value)
    db.add(new_metric)
    db.commit()
    db.refresh(new_metric)

    return new_metric


# GET all metrics of a run
@router.get("/{run_id}/metrics",response_model=list[MetricResponse])
def get_metrics(
    run_id: int,
    db: Session = Depends(get_db)
):
    metrics = (db.query(Metric).filter(Metric.run_id == run_id).all())
    return metrics


# GET one metric
@router.get("/{run_id}/metrics/{metric_id}",response_model=MetricResponse)
def get_metric(
    run_id: int,
    metric_id: int,
    db: Session = Depends(get_db)
):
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
    db: Session = Depends(get_db)
):
    existing_metric = (db.query(Metric).filter(Metric.id == metric_id,Metric.run_id == run_id).first())
    if not existing_metric:
        raise HTTPException(status_code=404,detail="Metric not found")

    existing_metric.name = metric_data.name
    existing_metric.value = metric_data.value

    db.commit()
    db.refresh(existing_metric)

    return existing_metric


# DELETE metric
@router.delete("/{run_id}/metrics/{metric_id}")
def delete_metric(
    run_id: int,
    metric_id: int,
    db: Session = Depends(get_db)
):
    metric = (db.query(Metric).filter(Metric.id == metric_id,Metric.run_id == run_id).first())
    if not metric:
        raise HTTPException(status_code=404,detail="Metric not found")
    db.delete(metric)
    db.commit()

    return {"message": "Metric deleted successfully"}