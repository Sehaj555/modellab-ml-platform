"""
Extract PDF text -> Chunk text and generate embeddings -> vector storage and revision notes -> document status
"""


import logging

from sqlalchemy.orm import Session

from app.models.research_document import ResearchDocument
from app.models.research_key_point import ResearchKeyPoint

from app.services.research_library.pdf_extractor import extract_text
from app.services.research_library.text_chunker import chunk_text
from app.services.research_library.embedding_service import generate_embeddings
from app.services.research_library.vector_storage import save_chunks
from app.services.research_library.revision_notes_service import generate_revision_notes


logger = logging.getLogger(__name__)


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

        # Generate revision notes using LangGraph
        total_key_points = 0

        try:
            notes = generate_revision_notes(pages)

            if notes:
                # Prepare revision notes for database insertion
                key_points = [
                    ResearchKeyPoint(
                        document_id=document_id,
                        heading=note["heading"],
                        content=note["content"],
                        page_number=note["page_number"],
                        position=position
                    )
                    for position, note in enumerate(notes)
                ]

                # Save revision notes
                db.add_all(key_points)
                db.commit()

                total_key_points = len(notes)

        except Exception:
            db.rollback()
            logger.exception(
                "Revision note generation failed for document %s",
                document_id
            )

        # Mark document as completed
        document = db.get(ResearchDocument, document_id)
        document.status = "COMPLETED"
        db.commit()

        return {
            "document_id": document_id,
            "total_pages": len(pages),
            "total_chunks": len(chunks),
            "total_key_points": total_key_points,
            "status": "COMPLETED"
        }

    except Exception:
        db.rollback()

        document = db.get(ResearchDocument, document_id)

        if document:
            document.status = "FAILED"
            db.commit()

        raise