"""
Extract PDF text -> Chunk text and generate embeddings -> vector storage,
paper metadata extraction, and revision notes -> document status
"""

import json
import logging

from sqlalchemy.orm import Session

from app.models.research_document import ResearchDocument
from app.models.research_chunk import ResearchChunk
from app.models.research_key_point import ResearchKeyPoint

from app.services.research_library.pdf_extractor import extract_text
from app.services.research_library.text_chunker import chunk_text
from app.services.research_library.embedding_service import generate_embeddings
from app.services.research_library.vector_storage import save_chunks
from app.services.research_library.revision_notes_service import generate_revision_notes
from app.services.research_library.metadata_extractor import extract_paper_metadata
from app.services.storage_service import read_bytes, materialize_temp_file
from pathlib import Path

_RESEARCH_STORAGE_ROOT = Path(__file__).resolve().parents[4] / "storage" / "research_papers"


logger = logging.getLogger(__name__)


def process_document(db: Session, document_id: int):

    document = db.get(ResearchDocument, document_id)

    if not document:
        raise ValueError("Research document not found.")

    try:
        # Update document status
        document.status = "PROCESSING"
        db.commit()

        # Extract text from PDF (from persistent S3/PostgreSQL storage or legacy disk)
        pdf_bytes = read_bytes(
            db,
            storage_key=document.file_path,
            legacy_local_path=document.file_path,
            allowed_root=_RESEARCH_STORAGE_ROOT,
        )
        if pdf_bytes is None:
            raise FileNotFoundError(f"PDF content not found for document {document_id}")

        with materialize_temp_file(pdf_bytes, suffix=".pdf") as tmp_pdf_path:
            pages = extract_text(str(tmp_pdf_path))

        # Split extracted text into chunks
        chunks = chunk_text(pages)

        if not chunks:
            raise ValueError("No text chunks generated from PDF.")

        # Generate embeddings
        vectors = generate_embeddings(chunks)

        # Replace any previous chunks (idempotent on retry)
        db.query(ResearchChunk).filter(ResearchChunk.document_id == document_id).delete()
        db.commit()

        # Store chunks and embeddings in PostgreSQL
        save_chunks(
            db=db,
            document_id=document_id,
            chunks=chunks,
            vectors=vectors
        )

        # Extract bibliographic metadata & AI takeaways (non-fatal)
        try:
            meta = extract_paper_metadata(document.title, pages)
            doc_ref = db.get(ResearchDocument, document_id)
            if doc_ref and meta:
                if not doc_ref.authors and meta.get("authors"):
                    doc_ref.authors = str(meta["authors"])[:500]
                if not doc_ref.publication_year and meta.get("publication_year"):
                    doc_ref.publication_year = int(meta["publication_year"])
                if not doc_ref.abstract and meta.get("abstract"):
                    doc_ref.abstract = str(meta["abstract"])
                if meta.get("topic_tags"):
                    doc_ref.topic_tags = json.dumps(meta["topic_tags"])
                if meta.get("ai_takeaways"):
                    doc_ref.ai_takeaways = json.dumps(meta["ai_takeaways"])
                db.commit()
        except Exception:
            db.rollback()
            logger.exception(
                "Metadata extraction failed for document %s",
                document_id
            )

        # Generate revision notes using LangGraph
        total_key_points = 0

        try:
            notes = generate_revision_notes(pages)

            if notes:
                db.query(ResearchKeyPoint).filter(ResearchKeyPoint.document_id == document_id).delete()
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
