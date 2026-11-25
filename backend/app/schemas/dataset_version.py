
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DatasetVersionCreate(BaseModel):
    change_description: str | None = None
    file_path: str | None = None


class DatasetVersionResponse(BaseModel):
    id: int
    dataset_id: int
    version_number: int
    change_description: str | None = None
    file_path: str | None = None
    file_hash: str | None = None
    file_size: int | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
