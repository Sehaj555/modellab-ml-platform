from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.parameter import Parameter
from app.schemas.parameter import ParameterCreate, ParameterResponse, ParameterUpdate
from app.models.run import Run

from app.models.experiment import Experiment
from app.models.project import Project
from app.models.user import User
from app.core.dependency import get_current_user
from app.services.cache_service import invalidate_project_cache

router=APIRouter(
    prefix="/runs",
    tags=["Parameters"]
)

# Post/ Createing a parameter (supports optional idempotent ?upsert=true)
@router.post("/{run_id}/parameters", response_model=ParameterResponse)
def create_parameter(
    run_id:int,
    parameter: ParameterCreate,
    upsert: bool = False,
    db: Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # ############################################################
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
        raise HTTPException(
            status_code=404,
            detail="Run not found"
        )
    # ##################################################################

    if upsert:
        existing = (
            db.query(Parameter)
            .filter(Parameter.run_id == run_id, Parameter.name == parameter.name)
            .first()
        )
        if existing:
            existing.value = parameter.value
            db.commit()
            db.refresh(existing)
            invalidate_project_cache(current_user.id, run.experiment.project_id)
            return existing

    new_parameter=Parameter(run_id=run_id, name=parameter.name, value=parameter.value)
    db.add(new_parameter)
    db.commit()
    db.refresh(new_parameter)
    invalidate_project_cache(current_user.id, run.experiment.project_id)

    return new_parameter


# Get all parameters of a run
@router.get("/{run_id}/parameters", response_model=list[ParameterResponse])
def get_parameters(
    run_id:int,
    db:Session=Depends(get_db),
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
        raise HTTPException(
            status_code=404,
            detail="Run not found"
        )

    parameters=(db.query(Parameter).filter(Parameter.run_id==run_id).all())
    return parameters


# Get one parameter
@router.get("/{run_id}/parameters/{parameter_id}", response_model=ParameterResponse)
def get_parameter(
    run_id:int,
    parameter_id:int,
    db:Session=Depends(get_db),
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
        raise HTTPException(
            status_code=404,
            detail="Run not found"
        )

    parameter=(db.query(Parameter).filter(Parameter.id==parameter_id, Parameter.run_id==run_id).first())
    if not parameter:
        raise HTTPException(status_code=404,detail="Parameter not found")
    return parameter


#UPDATE parameter
@router.put("/{run_id}/parameters/{parameter_id}",response_model=ParameterResponse)
def update_parameter(
    run_id: int,
    parameter_id: int,
    parameter_data: ParameterUpdate,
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
        raise HTTPException(
            status_code=404,
            detail="Run not found"
        )

    existing_parameter = (db.query(Parameter).filter(Parameter.id == parameter_id,Parameter.run_id == run_id).first())
    if not existing_parameter:
        raise HTTPException(status_code=404,detail="Parameter not found")
    existing_parameter.name=parameter_data.name
    existing_parameter.value=parameter_data.value

    db.commit()
    db.refresh(existing_parameter)
    invalidate_project_cache(current_user.id, run.experiment.project_id)

    return existing_parameter


# DELETE parameter
@router.delete("/{run_id}/parameters/{parameter_id}")
def delete_parameter(
    run_id: int,
    parameter_id: int,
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
        raise HTTPException(
            status_code=404,
            detail="Run not found"
        )

    parameter = (
        db.query(Parameter).filter(Parameter.id == parameter_id,Parameter.run_id == run_id).first())

    if not parameter:
        raise HTTPException(status_code=404,detail="Parameter not found")

    db.delete(parameter)
    db.commit()
    invalidate_project_cache(current_user.id, run.experiment.project_id)

    return {"message": "Parameter deleted successfully"}