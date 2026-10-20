
# Frontend -> Json request -> ProjectCreate -> FastAPI -> Database -> ProjectResponse -> Json Response

from pydantic import BaseModel,ConfigDict
from datetime import datetime

class ProjectCreate(BaseModel):
    name:str
    description:str | None=None

class ProjectResponse(BaseModel):
    id:int
    name:str
    description: str | None=None
    created_at: datetime
    model_config=ConfigDict(from_attributes=True)
    # from_attributes=true allows oydantic to convert your sqlAlchemy project model-> projectResponse

class ProjectUpdate(BaseModel):
    name:str
    description:str | None=None
    