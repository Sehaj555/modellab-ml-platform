from pydantic import BaseModel, ConfigDict


class ParameterCreate(BaseModel):
    name: str
    value: str


class ParameterUpdate(BaseModel):
    name: str
    value: str


class ParameterResponse(BaseModel):
    id: int
    run_id: int
    name: str
    value: str

    model_config = ConfigDict(from_attributes=True)