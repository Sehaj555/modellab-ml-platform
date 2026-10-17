from pydantic import BaseModel, ConfigDict


class DatasetCreate(BaseModel):
    name: str
    description: str | None = None
    file_path: str | None = None


class DatasetResponse(BaseModel):
    id: int
    project_id: int
    name: str
    description: str | None = None
    file_path: str | None = None

    model_config = ConfigDict(from_attributes=True)