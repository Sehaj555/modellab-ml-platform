from fastapi import HTTPException
from app.api.v1.research_library import ask_research_document
from app.schemas.research_question import ResearchQuestionRequest


class MockQuery:
    def filter(self, *args):
        return self

    def first(self):
        # Simulate a document that does not belong to this user
        return None


class MockDB:
    def query(self, model):
        return MockQuery()


class MockUser:
    id = 2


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