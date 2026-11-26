from unittest.mock import patch
from fastapi import HTTPException

from app.api.v1.research_library import ask_research_document
from app.schemas.research_question import ResearchQuestionRequest


class MockDocument:
    id = 3
    owner_id = 1
    status = "COMPLETED"


class MockQuery:
    def filter(self, *args):
        return self

    def first(self):
        return MockDocument()


class MockDB:
    def query(self, model):
        return MockQuery()


class MockUser:
    id = 1


with patch(
    "app.api.v1.research_library.retrieve_relevant_chunks",
    return_value=[{
        "content": "Sample research content",
        "page_number": 2,
        "chunk_index": 1
    }]
):
    with patch(
        "app.api.v1.research_library.generate_rag_answer",
        side_effect=RuntimeError(
            "AI generation is temporarily unavailable. Please try again later."
        )
    ):
        try:
            ask_research_document(
                document_id=3,
                request=ResearchQuestionRequest(
                    question="Which models are compared?"
                ),
                db=MockDB(),
                current_user=MockUser()
            )

        except HTTPException as error:
            print("HTTP STATUS:", error.status_code)
            print("DETAIL:", error.detail)