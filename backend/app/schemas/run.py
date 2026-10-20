from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Literal

class RunCreate(BaseModel):
    model_name: str

class RunUpdate(BaseModel):
    model_name: str
    status: Literal["PENDING", "RUNNING", "COMPLETED"]


class RunResponse(BaseModel):
    id: int
    experiment_id: int
    model_name: str
    status: str
    started_at: datetime | None=None
    completed_at: datetime | None=None

    model_config = ConfigDict(from_attributes=True)