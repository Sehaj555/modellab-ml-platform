from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from datetime import datetime

from app.database.session import get_db
from app.models.run import Run
from app.schemas.run import RunCreate, RunResponse, RunUpdate
from app.models.experiment import Experiment

from app.models.project import Project
from app.models.user import User
from app.core.dependency import get_current_user

from app.models.dataset import Dataset
from app.models.dataset_version import DatasetVersion



router=APIRouter(
    prefix="/experiments",
    tags=["Runs"]
)

# Post/Create one run

@router.post("/{experiment_id}/runs", response_model=RunResponse)
def create_run(
    experiment_id: int,
    run: RunCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check that the experiment belongs to a project owned by the logged-in user
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found"
        )

    # Validate dataset version if provided
    if run.dataset_version_id is not None:
        dataset_version = (
            db.query(DatasetVersion)
            .join(Dataset, DatasetVersion.dataset_id == Dataset.id)
            .filter(
                DatasetVersion.id == run.dataset_version_id,
                Dataset.project_id == experiment.project_id
            )
            .first()
        )

        if not dataset_version:
            raise HTTPException(
                status_code=404,
                detail="Dataset version not found in this project"
            )

    # Create run
    new_run = Run(
        experiment_id=experiment_id,
        model_name=run.model_name,
        dataset_version_id=run.dataset_version_id
    )

    db.add(new_run)
    db.commit()
    db.refresh(new_run)

    new_run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(Run.id == new_run.id)
        .first()
    )

    if not new_run:
        raise HTTPException(status_code=500, detail="Failed to retrieve created run")

    return new_run



# Get all runs for a specific experiment
@router.get("/{experiment_id}/runs",response_model=list[RunResponse])
def get_runs(
    experiment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

# ###############################################################
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found"
    )
# ####################################################################
# ensures that the user who owns project and experiment can only run 
    
    runs = (
    db.query(Run)
    .options(joinedload(Run.dataset_version))
    .filter(Run.experiment_id == experiment_id)
    .all()
)

    return runs


# Get one specific run
@router.get("/{experiment_id}/runs/{run_id}",response_model=RunResponse)
def get_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
 # ###################################################################
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found"
    )

    # ###############################################################
    # ensures user can access a run which belongs to their experiment only
    
    # checks if the run belongs to the experiment
    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(
            Run.id == run_id,
            Run.experiment_id == experiment_id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")
    return run


# Update one run
@router.put("/{experiment_id}/runs/{run_id}",response_model=RunResponse)
def update_run(
    experiment_id: int,
    run_id: int,
    run_data: RunUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

# ###################################################################
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found"
    )

    # ###############################################################
    # This ensures a user can only update runs belonging to experiments inside their own projects.
    
    existing_run=(
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(
            Run.id == run_id,
            Run.experiment_id == experiment_id
        )
        .first()
    )

    if not existing_run:
        raise HTTPException(status_code=404,detail="Run not found")

    existing_run.model_name = run_data.model_name
    existing_run.status = run_data.status

    db.commit()
    db.refresh(existing_run)

    return existing_run


# Delete one run
@router.delete("/{experiment_id}/runs/{run_id}")
def delete_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

###################################################################
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found"
    )

    # ###############################################################
    #  this prevents the user from deleting another user's runs


    run = (db.query(Run).filter(Run.id == run_id,Run.experiment_id == experiment_id).first())
    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    db.delete(run)
    db.commit()

    return {"message": "Run deleted successfully"}

# tested and verified on http://127.0.0.1:8000/docs on oct14,2026

# create run -> PENDING -> POST/start -> RUNNING -> POST/complete -> COMPLETED

# START RUN
@router.post("/{experiment_id}/runs/{run_id}/start",response_model=RunResponse)
def start_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Check whether experiment exists
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(status_code=404,detail="Experiment not found")
    
    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(
            Run.id == run_id,
            Run.experiment_id == experiment_id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    if run.status != "PENDING":
        raise HTTPException(status_code=400,detail="Only a PENDING run can be started")

    run.status = "RUNNING"
    run.started_at = datetime.utcnow()

    db.commit()
    db.refresh(run)

    return run



# COMPLETE RUN
@router.post("/{experiment_id}/runs/{run_id}/complete",response_model=RunResponse)
def complete_run(
    experiment_id: int,
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check whether experiment exists
    experiment = (
        db.query(Experiment)
        .join(Project, Experiment.project_id == Project.id)
        .filter(
            Experiment.id == experiment_id,
            Project.owner_id == current_user.id
        )
        .first()
    )
    if not experiment:
        raise HTTPException(status_code=404,detail="Experiment not found")
    
    run = (
        db.query(Run)
        .options(joinedload(Run.dataset_version))
        .filter(
            Run.id == run_id,
            Run.experiment_id == experiment_id
        )
        .first()
    )

    if not run:
        raise HTTPException(status_code=404,detail="Run not found")

    if run.status != "RUNNING":
        raise HTTPException(status_code=400,detail="Only a RUNNING run can be completed")

    run.status = "COMPLETED"
    run.completed_at = datetime.utcnow()

    db.commit()
    db.refresh(run)

    return run