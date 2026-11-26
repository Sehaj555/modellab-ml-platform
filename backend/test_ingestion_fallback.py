from unittest.mock import patch
from app.models.user import User
from app.database.connection import SessionLocal

# Register SQLAlchemy models
from app.models.research_document import ResearchDocument
from app.models.research_chunk import ResearchChunk
from app.models.research_key_point import ResearchKeyPoint

from app.services.research_library.ingestion_service import process_document


db = SessionLocal()

try:
    with patch(
        "app.services.research_library.ingestion_service.extract_text",
        return_value=[
            {"page_number": 1, "text": "Sample research paper content."}
        ]
    ), patch(
        "app.services.research_library.ingestion_service.chunk_text",
        return_value=[
            {"page_number": 1, "text": "Sample research paper content."}
        ]
    ), patch(
        "app.services.research_library.ingestion_service.generate_embeddings",
        return_value=[[0.1] * 3072]
    ), patch(
        "app.services.research_library.ingestion_service.save_chunks"
    ), patch(
        "app.services.research_library.ingestion_service.generate_revision_notes",
        side_effect=Exception("Simulated Gemini quota failure")
    ):

        result = process_document(db, document_id=3)

        print("\nINGESTION RESULT:")
        print(result)

        document = db.get(ResearchDocument, 3)

        print("\nDOCUMENT STATUS:", document.status)
        print("REVISION NOTES: Generation failed as expected.")

finally:
    db.close()