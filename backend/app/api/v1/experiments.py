from fastapi import APIRouter, Depends, HTTPException
from app.schemas.experiment import ExperimentResponse, ExperimentCreate, ExperimentUpdate
from sqlalchemy.orm import Session
from app.database.session import get_db

from app.models.experiment import Experiment

from app.models.project import Project
from app.models.user import User
from app.core.dependency import get_current_user

# for run comparisons
from app.models.run import Run
from app.models.parameter import Parameter
from app.models.metric import Metric
from app.services.cache_service import (
    TTL_COMPARE,
    cache_service,
    experiment_compare_key,
    invalidate_project_cache,
)

router=APIRouter(
    prefix="/projects",
    tags=["Experiments"]
)

# POST one experiment
@router.post("/{project_id}/experiments", response_model=ExperimentResponse)
def create_response(
    project_id:int,
    experiment:ExperimentCreate,
    db:Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # ##############################################
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )
    # ###################################################
    # ensures the user is allowed to create experiments in their projects only by checking their owner_id
    
    # Instantiation of Experiment class
    new_experiment=Experiment(
        project_id=project_id,
        name=experiment.name,
        description=experiment.description
    )
    
    db.add(new_experiment)
    db.commit()
    db.refresh(new_experiment)
    invalidate_project_cache(current_user.id, project_id)
    
    return new_experiment


# for getting all experiments for specific project
@router.get("/{project_id}/experiments", response_model=list[ExperimentResponse])
def get_experiments(
    project_id:int,
    db: Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # ######################################
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
    )
    # ########################################
    # ensures that only the owner can see experiments inside their project
    
    experiments=db.query(Experiment).filter(Experiment.project_id==project_id).all()
    return experiments




# Get one specific experiment
@router.get("/{project_id}/experiments/{experiment_id}", response_model=ExperimentResponse)
def get_experiment(
    project_id:int,
    experiment_id:int,
    db:Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # ######################################
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
    )
    # ########################################
    # ensures that project belongs to logged in user
    # and experiment belongs to that project
    
    experiment=db.query(Experiment).filter(Experiment.id==experiment_id,Experiment.project_id==project_id).first()

    if not experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")
    return experiment


# Update one specific experiment
@router.put("/{project_id}/experiments/{experiment_id}", response_model=ExperimentResponse)
def update_experiment(
    project_id:int, 
    experiment_id:int,
    experiment:ExperimentUpdate,
    db:Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # ######################################
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
        
    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
    )
    # ########################################
    # ensures one user cant update another user's experiment
    
    existing_experiment=db.query(Experiment).filter(Experiment.id==experiment_id, Experiment.project_id==project_id).first()

    if not existing_experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")

    existing_experiment.name=experiment.name
    existing_experiment.description=experiment.description

    db.commit()
    db.refresh(existing_experiment)
    invalidate_project_cache(current_user.id, project_id)

    return existing_experiment

#Delete one specific experiment
@router.delete("/{project_id}/experiments/{experiment_id}")
def delete_experiment(
    project_id: int,
    experiment_id: int,
    db:Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # ##########################################
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
        status_code=404,
        detail="Project not found"
    )
    # ##########################################
    # ensures no one can delete experiments without having the matching owner_id
    
    experiment=db.query(Experiment).filter(Experiment.id == experiment_id,Experiment.project_id == project_id).first()
    
    if not experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")

    db.delete(experiment)
    db.commit()
    invalidate_project_cache(current_user.id, project_id)

    return {"message": "Experiment deleted successfully"}

# tested and verified on http://127.0.0.1:8000/docs on oct13,2026

# Run comparison based code
@router.get("/{project_id}/experiments/{experiment_id}/compare")
def compare_runs(
    project_id:int,
    experiment_id:int,
    db:Session=Depends(get_db),
    current_user:User=Depends(get_current_user)
):
    cache_key = experiment_compare_key(current_user.id, project_id, experiment_id)
    cached = cache_service.get_json(cache_key)
    if cached is not None:
        return cached

    # Verify project ownership
    project=db.query(Project).filter(Project.id==project_id, Project.owner_id==current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Verify experiment belongs to this project
    experiment=db.query(Experiment).filter(Experiment.id==experiment_id, Experiment.project_id==project_id).first()
    if not experiment:
        raise HTTPException(status_code=404,detail="Experiment not found")

    # Get all runs bwlonging to that experiment
    runs=db.query(Run).filter(Run.experiment_id==experiment_id).all()
    comparison=[]
    for run in runs:
        parameters=db.query(Parameter).filter(Parameter.run_id==run.id).all()
        metrics=db.query(Metric).filter(Metric.run_id==run.id).all()
        comparison.append({
            "run_id": run.id,
            "model_name": run.model_name,
            "status": run.status,
            "parameters": {parameter.name: parameter.value for parameter in parameters},
            "metrics": {metric.name: metric.value for metric in metrics}
        })

    payload = {
        "experiment_id": experiment_id,
        "runs": comparison
    }
    cache_service.set_json(cache_key, payload, ttl=TTL_COMPARE)
    return payload