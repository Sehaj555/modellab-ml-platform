from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.dataset import Dataset
from app.models.project import Project
from app.models.user import User
from app.schemas.dataset import DatasetCreate, DatasetResponse
from app.core.dependency import get_current_user

from sqlalchemy.exc import IntegrityError
from app.models.dataset_version import DatasetVersion
from app.models.run import Run
from pathlib import Path
import shutil

PROJECT_ROOT = Path(__file__).resolve().parents[4]
STORAGE_ROOT = PROJECT_ROOT / "storage" / "datasets"



router = APIRouter(
    prefix="/projects/{project_id}/datasets",
    tags=["Datasets"]
)


# Create Dataset
@router.post("/", response_model=DatasetResponse)
def create_dataset(
    project_id: int,
    dataset: DatasetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    new_dataset = Dataset(
        project_id=project_id,
        name=dataset.name,
        description=dataset.description,
        file_path=dataset.file_path
    )

    db.add(new_dataset)
    db.commit()
    db.refresh(new_dataset)

    return new_dataset


# Get All Datasets
@router.get("/", response_model=list[DatasetResponse])
def get_datasets(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    datasets = db.query(Dataset).filter(
        Dataset.project_id == project_id
    ).all()

    return datasets


# Get Single Dataset
@router.get("/{dataset_id}", response_model=DatasetResponse)
def get_dataset(
    project_id: int,
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.project_id == project_id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found"
        )

    return dataset


# Update Dataset
@router.put("/{dataset_id}", response_model=DatasetResponse)
def update_dataset(
    project_id: int,
    dataset_id: int,
    dataset_data: DatasetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.project_id == project_id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found"
        )

    dataset.name = dataset_data.name
    dataset.description = dataset_data.description
    dataset.file_path = dataset_data.file_path

    db.commit()
    db.refresh(dataset)

    return dataset


# Delete Dataset
@router.delete("/{dataset_id}")

@router.delete("/{dataset_id}")
def delete_dataset(
    project_id: int,
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.project_id == project_id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found"
        )

    # Get all dataset version IDs
    version_ids = [
        version.id for version in dataset.versions
    ]

    # Check whether any version is associated with a run
    linked_run = None

    if version_ids:
        linked_run = (
            db.query(Run)
            .filter(Run.dataset_version_id.in_(version_ids))
            .first()
        )

    if linked_run:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete dataset because its versions are associated with existing runs"
        )

    # Resolve and validate storage folder
    dataset_folder = (
        STORAGE_ROOT / f"dataset_{dataset_id}"
    ).resolve()

    storage_root = STORAGE_ROOT.resolve()

    if not dataset_folder.is_relative_to(storage_root):
        raise HTTPException(
            status_code=400,
            detail="Invalid dataset storage path"
        )

    # Delete database records first
    try:
        db.delete(dataset)
        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Dataset cannot be deleted because it is referenced by existing records"
        )

    # Delete physical files after successful database deletion
    if dataset_folder.exists():
        try:
            shutil.rmtree(dataset_folder)

        except OSError:
            import logging
            logging.exception(
                "Failed to remove dataset storage folder: %s",
                dataset_folder
            )

    return {
        "message": "Dataset deleted successfully"
    }
