from pydantic import BaseModel, ConfigDict

class MetricCreate(BaseModel):
    name: str
    value: float


class MetricUpdate(BaseModel):
    name: str
    value: float


class MetricResponse(BaseModel):
    id: int
    run_id: int
    name: str
    value: float

    model_config = ConfigDict(from_attributes=True)