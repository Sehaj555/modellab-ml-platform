from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.model_version import ModelVersion
from app.schemas.model_version import ModelVersionCreate,ModelVersionResponse,ModelVersionUpdate
from app.models.run import Run

from app.models.experiment import Experiment
from app.models.project import Project
from app.models.user import User
from app.core.dependency import get_current_user

router = APIRouter(
    prefix="/runs",
    tags=["Model Versions"]
)


# CREATE model version
@router.post("/{run_id}/model-versions",response_model=ModelVersionResponse)
def create_model_version(
    run_id: int,
    model_version: ModelVersionCreate,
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

    new_model_version = ModelVersion(run_id=run_id,version=model_version.version,
                                    model_name=model_version.model_name,file_path=model_version.file_path)
    db.add(new_model_version)
    db.commit()
    db.refresh(new_model_version)

    return new_model_version


# GET all model versions of a run
@router.get("/{run_id}/model-versions",response_model=list[ModelVersionResponse])
def get_model_versions(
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

    model_versions = (db.query(ModelVersion).filter(ModelVersion.run_id == run_id).all())
    return model_versions


# GET one model version
@router.get("/{run_id}/model-versions/{model_version_id}",response_model=ModelVersionResponse)
def get_model_version(
    run_id: int,
    model_version_id: int,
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

    model_version = (db.query(ModelVersion).filter(ModelVersion.id == model_version_id,ModelVersion.run_id == run_id).first())
    if not model_version:
        raise HTTPException(status_code=404,detail="Model version not found")
    return model_version


# UPDATE model version
@router.put("/{run_id}/model-versions/{model_version_id}",response_model=ModelVersionResponse)
def update_model_version(
    run_id: int,
    model_version_id: int,
    model_version_data: ModelVersionUpdate,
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

    existing_model_version = (db.query(ModelVersion).filter(ModelVersion.id == model_version_id,ModelVersion.run_id == run_id).first())
    if not existing_model_version:
        raise HTTPException(status_code=404,detail="Model version not found")

    existing_model_version.version = model_version_data.version
    existing_model_version.model_name = model_version_data.model_name
    existing_model_version.file_path = model_version_data.file_path

    db.commit()
    db.refresh(existing_model_version)

    return existing_model_version


# DELETE model version
@router.delete("/{run_id}/model-versions/{model_version_id}")
def delete_model_version(
    run_id: int,
    model_version_id: int,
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

    model_version = (db.query(ModelVersion).filter(ModelVersion.id == model_version_id,ModelVersion.run_id == run_id).first())

    if not model_version:
        raise HTTPException(status_code=404,detail="Model version not found")
    db.delete(model_version)
    db.commit()

    return {"message": "Model version deleted successfully"}