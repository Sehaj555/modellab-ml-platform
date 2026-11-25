from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Literal

class RunCreate(BaseModel):
    model_name: str
    dataset_version_id: int | None = None

class RunUpdate(BaseModel):
    model_name: str
    status: Literal["PENDING", "RUNNING", "COMPLETED"]

class RunDatasetVersionResponse(BaseModel):
    id: int
    version_number: int
    change_description: str | None=None
    file_hash: str | None=None
    file_size: int | None=None

    model_config=ConfigDict(from_attributes=True)


class RunResponse(BaseModel):
    id: int
    experiment_id: int
    model_name: str
    status: str

    dataset_version_id: int | None = None
    dataset_version: RunDatasetVersionResponse | None=None

    started_at: datetime | None=None
    completed_at: datetime | None=None

    model_config = ConfigDict(from_attributes=True)