from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ModelVersionCreate(BaseModel):
    version: str
    model_name: str
    file_path: str | None = None


class ModelVersionUpdate(BaseModel):
    version: str
    model_name: str
    file_path: str | None = None


class ModelVersionResponse(BaseModel):
    id: int
    run_id: int
    version: str
    model_name: str
    file_path: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)