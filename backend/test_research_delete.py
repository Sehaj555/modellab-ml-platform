from pathlib import Path

from app.database.connection import SessionLocal
from app.models.user import User
from app.models.research_document import ResearchDocument
from app.models.research_chunk import ResearchChunk
from app.models.research_key_point import ResearchKeyPoint

from app.api.v1.research_library import delete_research_document


# Use a temporary test document
db = SessionLocal()

try:
    # Get an existing user
    user = db.query(User).first()

    if not user:
        raise Exception("No user found in database.")

    # Create a temporary PDF file
    test_folder = Path("test_storage")
    test_folder.mkdir(exist_ok=True)

    pdf_path = test_folder / "test_delete.pdf"
    pdf_path.write_bytes(b"%PDF-1.4 test file")

    # Create temporary research document
    document = ResearchDocument(
        owner_id=user.id,
        title="Temporary Deletion Test",
        file_path=str(pdf_path),
        status="COMPLETED"
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    document_id = document.id

    # Add sample chunks
    db.add(
        ResearchChunk(
            document_id=document_id,
            chunk_index=0,
            page_number=1,
            content="Temporary test content",
            embedding=[0.1] * 3072
        )
    )

    # Add sample revision note
    db.add(
        ResearchKeyPoint(
            document_id=document_id,
            heading="Test Heading",
            content="Temporary test note",
            page_number=1,
            position=0
        )
    )

    db.commit()

    print("Created test document:", document_id)

    # Delete through the actual API endpoint function
    result = delete_research_document(
        document_id=document_id,
        db=db,
        current_user=user
    )

    print("\nDELETE RESPONSE:", result)

    # Verify database cascade
    chunks_count = db.query(ResearchChunk).filter(
        ResearchChunk.document_id == document_id
    ).count()

    notes_count = db.query(ResearchKeyPoint).filter(
        ResearchKeyPoint.document_id == document_id
    ).count()

    document_exists = db.get(ResearchDocument, document_id)

    print("Remaining chunks:", chunks_count)
    print("Remaining key points:", notes_count)
    print("Document exists:", document_exists is not None)
    print("PDF exists:", pdf_path.exists())

finally:
    db.close()