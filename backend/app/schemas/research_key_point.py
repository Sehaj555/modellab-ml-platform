from pydantic import BaseModel, ConfigDict


class ResearchKeyPointResponse(BaseModel):
    id: int
    heading: str
    content: str
    page_number: int | None
    position: int

    model_config = ConfigDict(from_attributes=True)