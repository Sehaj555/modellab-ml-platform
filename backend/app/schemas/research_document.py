from datetime import datetime
from pydantic import BaseModel, ConfigDict
from pydantic import Field
from app.schemas.research_key_point import ResearchKeyPointResponse


class ResearchDocumentResponse(BaseModel):
    id: int
    title: str
    status: str
    created_at: datetime
    key_points: list[ResearchKeyPointResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ResearchDocumentUploadResponse(BaseModel):
    id: int
    title: str
    status: str

    model_config = ConfigDict(from_attributes=True)

class ResearchDocumentUploadRequest(BaseModel):
    title: str

