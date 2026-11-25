
from sqlalchemy.orm import Session

from app.models.research_document import ResearchDocument

from app.services.research_library.pdf_extractor import extract_text
from app.services.research_library.text_chunker import chunk_text
from app.services.research_library.embedding_service import generate_embeddings
from app.services.research_library.vector_storage import save_chunks


def process_document(db: Session, document_id: int):

    document = db.get(ResearchDocument, document_id)

    if not document:
        raise ValueError("Research document not found.")

    try:
        # Update document status
        document.status = "PROCESSING"
        db.commit()

        # Extract text from PDF
        pages = extract_text(document.file_path)

        # Split extracted text into chunks
        chunks = chunk_text(pages)

        if not chunks:
            raise ValueError("No text chunks generated from PDF.")

        # Generate embeddings
        vectors = generate_embeddings(chunks)

        # Store chunks and embeddings in PostgreSQL
        save_chunks(
            db=db,
            document_id=document_id,
            chunks=chunks,
            vectors=vectors
        )

        # Mark document as completed
        document.status = "COMPLETED"
        db.commit()

        return {
            "document_id": document_id,
            "total_pages": len(pages),
            "total_chunks": len(chunks),
            "status": "COMPLETED"
        }

    except Exception:
        db.rollback()

        document = db.get(ResearchDocument, document_id)

        if document:
            document.status = "FAILED"
            db.commit()

        raise
