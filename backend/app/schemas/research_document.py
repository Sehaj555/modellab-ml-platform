from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.research_key_point import ResearchKeyPointResponse


class ResearchDocumentLinkCreate(BaseModel):
    project_id: int | None = None
    experiment_id: int | None = None


class ResearchDocumentLinkResponse(BaseModel):
    id: int
    document_id: int
    project_id: int | None = None
    project_name: str | None = None
    experiment_id: int | None = None
    experiment_name: str | None = None
    created_at: datetime


class ResearchDocumentResponse(BaseModel):
    id: int
    title: str
    status: str
    authors: str | None = None
    publication_year: int | None = None
    abstract: str | None = None
    topic_tags: list[str] = Field(default_factory=list)
    ai_takeaways: list[str] = Field(default_factory=list)
    created_at: datetime
    key_points: list[ResearchKeyPointResponse] = Field(default_factory=list)
    links: list[ResearchDocumentLinkResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ResearchDocumentUploadResponse(BaseModel):
    id: int
    title: str
    status: str
    job_id: int | None = None
    task_id: str | None = None

    model_config = ConfigDict(from_attributes=True)


class ResearchDocumentUploadRequest(BaseModel):
    title: str
