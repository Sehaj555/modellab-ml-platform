from pydantic import BaseModel, Field


class ResearchQuestionRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


class ResearchQuestionResponse(BaseModel):
    question: str
    answer: str
    sources: list[dict]