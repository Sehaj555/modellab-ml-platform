
import hashlib
import csv
import io

from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form
)

from pathlib import Path

from sqlalchemy.orm import Session
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from app.database.session import get_db
from app.core.dependency import get_current_user

from app.models.user import User
from app.models.project import Project
from app.models.dataset import Dataset
from app.models.dataset_version import DatasetVersion

from app.schemas.dataset_version import (
    DatasetVersionCreate,
    DatasetVersionResponse
)

from fastapi.responses import Response
from app.services.dataset_profiler import profile_csv_bytes, compare_csv_profiles
from app.services.storage_service import save_bytes, read_bytes
from app.services.cache_service import (
    TTL_DATASET_PROFILE,
    cache_service,
    dataset_profile_key,
    invalidate_project_cache,
)

# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[4]

STORAGE_ROOT = PROJECT_ROOT / "storage" / "datasets"

MAX_FILE_SIZE = 25 * 1024 * 1024  # 25 MB


router = APIRouter(
    prefix="/projects/{project_id}/datasets/{dataset_id}/versions",
    tags=["Dataset Versions"]
)


# --------------------------------------------------
# HELPER: VERIFY DATASET OWNERSHIP
# --------------------------------------------------

def get_owned_dataset(project_id, dataset_id, db, current_user):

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


# --------------------------------------------------
# 1. CREATE DATASET VERSION (METADATA ONLY)
# --------------------------------------------------

@router.post(
    "/",
    response_model=DatasetVersionResponse,
    status_code=201
)
def create_dataset_version(
    project_id: int,
    dataset_id: int,
    version_data: DatasetVersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    dataset = get_owned_dataset(
        project_id,
        dataset_id,
        db,
        current_user
    )

    try:

        # Lock dataset row to serialize version creation
        dataset = db.query(Dataset).filter(
            Dataset.id == dataset.id
        ).with_for_update().first()

        latest_version = db.query(
            func.max(DatasetVersion.version_number)
        ).filter(
            DatasetVersion.dataset_id == dataset.id
        ).scalar()

        next_version = (latest_version or 0) + 1

        new_version = DatasetVersion(
            dataset_id=dataset.id,
            version_number=next_version,
            change_description=version_data.change_description,
            file_path=version_data.file_path
        )

        db.add(new_version)
        db.commit()
        db.refresh(new_version)
        invalidate_project_cache(current_user.id, project_id)

        return new_version

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Version conflict. Please retry."
        )


# --------------------------------------------------
# 2. GET ALL DATASET VERSIONS
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[DatasetVersionResponse]
)
def get_dataset_versions(
    project_id: int,
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    dataset = get_owned_dataset(
        project_id,
        dataset_id,
        db,
        current_user
    )

    versions = db.query(DatasetVersion).filter(
        DatasetVersion.dataset_id == dataset.id
    ).order_by(
        DatasetVersion.version_number.desc()
    ).all()

    return versions


# --------------------------------------------------
# 3. COMPARE TWO DATASET VERSIONS
# IMPORTANT: KEEP THIS BEFORE /{version_id}
# --------------------------------------------------

@router.get("/compare")
def compare_dataset_versions(
    project_id: int,
    dataset_id: int,
    version_a: int,
    version_b: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    dataset = get_owned_dataset(
        project_id,
        dataset_id,
        db,
        current_user
    )

    if version_a == version_b:
        raise HTTPException(
            status_code=400,
            detail="Please select two different versions"
        )

    versions = db.query(DatasetVersion).filter(
        DatasetVersion.dataset_id == dataset.id,
        DatasetVersion.version_number.in_([version_a, version_b])
    ).all()

    version_map = {
        version.version_number: version
        for version in versions
    }

    if version_a not in version_map or version_b not in version_map:
        raise HTTPException(
            status_code=404,
            detail="One or both dataset versions were not found"
        )

    first = version_map[version_a]
    second = version_map[version_b]

    # Read and analyze a CSV file from persistent storage (S3 / PostgreSQL / legacy disk)
    def read_csv(version):
        if not version.file_path:
            raise HTTPException(
                status_code=400,
                detail=f"Version {version.version_number} has no stored file"
            )

        raw_bytes = read_bytes(
            db,
            storage_key=version.file_path,
            legacy_local_path=version.file_path,
            allowed_root=STORAGE_ROOT,
        )
        if raw_bytes is None:
            raise HTTPException(
                status_code=404,
                detail=f"File for version {version.version_number} not found"
            )

        try:
            return profile_csv_bytes(raw_bytes)
        except (UnicodeDecodeError, csv.Error, ValueError):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid CSV file for version {version.version_number}"
            )

    # Analyze both versions
    data_a = read_csv(first)
    data_b = read_csv(second)

    columns_a = set(data_a["columns"])
    columns_b = set(data_b["columns"])
    statistical_diff = compare_csv_profiles(data_a, data_b)

    # Return comparison results
    return {

        "dataset_id": dataset.id,

        "comparison": {
            "version_a": version_a,
            "version_b": version_b
        },

        "file_changed": first.file_hash != second.file_hash,

        "row_count": {
            "version_a": data_a["row_count"],
            "version_b": data_b["row_count"],
            "difference": (
                data_b["row_count"] - data_a["row_count"]
            )
        },

        "columns": {
            "added": sorted(columns_b - columns_a),
            "removed": sorted(columns_a - columns_b),
            "unchanged": sorted(columns_a & columns_b)
        },

        "missing_values": {
            "version_a": data_a["missing_values"],
            "version_b": data_b["missing_values"]
        },

        "duplicate_rows": {
            "version_a": data_a["duplicate_rows"],
            "version_b": data_b["duplicate_rows"]
        },

        "missing_deltas": statistical_diff["missing_deltas"],
        "distribution_shifts": statistical_diff["distribution_shifts"],
    }


# --------------------------------------------------
# 3B. PROFILE A SINGLE DATASET VERSION
# --------------------------------------------------

@router.get("/{version_id}/profile")
def profile_dataset_version(
    project_id: int,
    dataset_id: int,
    version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cache_key = dataset_profile_key(current_user.id, project_id, version_id)
    cached = cache_service.get_json(cache_key)
    if cached is not None:
        return cached

    dataset = get_owned_dataset(project_id, dataset_id, db, current_user)
    version = db.query(DatasetVersion).filter(
        DatasetVersion.id == version_id,
        DatasetVersion.dataset_id == dataset.id
    ).first()
    if not version:
        raise HTTPException(status_code=404, detail="Dataset version not found")
    if not version.file_path:
        raise HTTPException(status_code=400, detail="No CSV file associated with this version")

    raw_bytes = read_bytes(
        db,
        storage_key=version.file_path,
        legacy_local_path=version.file_path,
        allowed_root=STORAGE_ROOT,
    )
    if raw_bytes is None:
        raise HTTPException(status_code=404, detail="Dataset file not found on server")

    try:
        profile = profile_csv_bytes(raw_bytes)
    except (UnicodeDecodeError, csv.Error, ValueError):
        raise HTTPException(status_code=400, detail="Invalid CSV file")

    payload = {
        "dataset_id": dataset.id,
        "version_id": version.id,
        "version_number": version.version_number,
        **profile
    }
    cache_service.set_json(cache_key, payload, ttl=TTL_DATASET_PROFILE)
    return payload


# --------------------------------------------------
# 4. GET A SINGLE DATASET VERSION
# --------------------------------------------------

@router.get(
    "/{version_id}",
    response_model=DatasetVersionResponse
)
def get_dataset_version(
    project_id: int,
    dataset_id: int,
    version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    dataset = get_owned_dataset(
        project_id,
        dataset_id,
        db,
        current_user
    )

    version = db.query(DatasetVersion).filter(
        DatasetVersion.id == version_id,
        DatasetVersion.dataset_id == dataset.id
    ).first()

    if not version:
        raise HTTPException(
            status_code=404,
            detail="Dataset version not found"
        )

    return version


# --------------------------------------------------
# 5. UPLOAD A NEW DATASET VERSION
# --------------------------------------------------

@router.post(
    "/upload",
    response_model=DatasetVersionResponse,
    status_code=201
)
def upload_dataset_version(
    project_id: int,
    dataset_id: int,
    file: UploadFile = File(...),
    change_description: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    dataset = get_owned_dataset(
        project_id,
        dataset_id,
        db,
        current_user
    )

    # Validate file extension
    if Path(file.filename or "").suffix.lower() != ".csv":
        raise HTTPException(
            status_code=400,
            detail="Only CSV files are allowed"
        )

    file_content = file.file.read(MAX_FILE_SIZE + 1)

    # Validate file size
    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds the 25 MB limit"
        )

    # Validate CSV content
    try:

        decoded_content = file_content.decode("utf-8-sig")

        csv_reader = csv.reader(
            io.StringIO(decoded_content)
        )

        header = next(csv_reader, None)

        if not header or not any(column.strip() for column in header):
            raise ValueError("Missing CSV header")

    except (UnicodeDecodeError, csv.Error, ValueError):

        raise HTTPException(
            status_code=400,
            detail="Invalid CSV file or missing header"
        )

    # Calculate file metadata
    file_hash = hashlib.sha256(file_content).hexdigest()
    file_size = len(file_content)

    file_path = None

    try:

        # Lock dataset row to prevent concurrent version numbering
        locked_dataset = (
            db.query(Dataset)
            .filter(Dataset.id == dataset.id)
            .with_for_update()
            .first()
        )

        if not locked_dataset:
            raise HTTPException(
                status_code=404,
                detail="Dataset not found"
            )

        latest_version = (
            db.query(func.max(DatasetVersion.version_number))
            .filter(DatasetVersion.dataset_id == dataset.id)
            .scalar()
        )

        next_version = (latest_version or 0) + 1

        stored_filename = f"version_{next_version}_{file_hash[:12]}.csv"
        storage_key = f"storage/datasets/dataset_{dataset.id}/{stored_filename}"
        file_path = STORAGE_ROOT / f"dataset_{dataset.id}" / stored_filename

        # Persist durably in S3/R2 or PostgreSQL stored_files (+ local cache mirror)
        save_bytes(
            db=db,
            storage_key=storage_key,
            data=file_content,
            content_type="text/csv",
            mirror_local_path=file_path,
        )

        # Save metadata in database
        new_version = DatasetVersion(
            dataset_id=dataset.id,
            version_number=next_version,
            change_description=change_description,
            file_path=storage_key,
            file_hash=file_hash,
            file_size=file_size
        )

        db.add(new_version)
        db.commit()
        db.refresh(new_version)
        invalidate_project_cache(current_user.id, project_id)

        return new_version

    except IntegrityError:

        db.rollback()

        if file_path and file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=409,
            detail="Version conflict. Please retry."
        )

    except Exception:

        db.rollback()

        if file_path and file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Failed to upload dataset version"
        )

    finally:

        file.file.close()



# --------------------------------------------------
# DOWNLOAD A DATASET VERSION
# --------------------------------------------------

@router.get("/{version_id}/download")
def download_dataset_version(
    project_id: int,
    dataset_id: int,
    version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Verify project ownership and dataset
    dataset = get_owned_dataset(
        project_id,
        dataset_id,
        db,
        current_user
    )

    # Find the requested version
    version = db.query(DatasetVersion).filter(
        DatasetVersion.id == version_id,
        DatasetVersion.dataset_id == dataset.id
    ).first()

    if not version:
        raise HTTPException(
            status_code=404,
            detail="Dataset version not found"
        )

    if not version.file_path:
        raise HTTPException(
            status_code=404,
            detail="No file is associated with this version"
        )

    raw_bytes = read_bytes(
        db,
        storage_key=version.file_path,
        legacy_local_path=version.file_path,
        allowed_root=STORAGE_ROOT,
    )
    if raw_bytes is None:
        raise HTTPException(
            status_code=404,
            detail="Dataset file not found on server"
        )

    download_name = Path(version.file_path).name or f"dataset_{dataset.id}_v{version.version_number}.csv"
    return Response(
        content=raw_bytes,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{download_name}"'},
    )
