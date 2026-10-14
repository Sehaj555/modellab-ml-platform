from pydantic import BaseModel, ConfigDict

class ExperimentCreate(BaseModel):
    name:str
    description: str|None=None

class ExperimentResponse(BaseModel):
    id:int
    project_id:int
    name:str
    description:str|None=None

    model_config=ConfigDict(from_attributes=True)

class ExperimentUpdate(BaseModel):
    name:str
    description:str | None=None