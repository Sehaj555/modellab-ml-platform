from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session, selectinload

from app.database.session import get_db
from app.core.dependency import get_current_user

from app.models.user import User
from app.models.research_document import ResearchDocument

from app.schemas.research_document import (
    ResearchDocumentUploadResponse,
    ResearchDocumentResponse
)

from app.schemas.research_question import (
    ResearchQuestionRequest,
    ResearchQuestionResponse
)

from app.services.research_library.ingestion_service import process_document
from app.services.research_library.rag_service import retrieve_relevant_chunks
from app.services.research_library.rag_generation_service import generate_rag_answer
# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[4]

STORAGE_ROOT = PROJECT_ROOT / "storage" / "research_papers"

MAX_FILE_SIZE = 25 * 1024 * 1024  # 25 MB


router = APIRouter(
    prefix="/research-library",
    tags=["Research Library"]
)


# --------------------------------------------------
# UPLOAD RESEARCH PAPER
# --------------------------------------------------

@router.post(
    "/upload",
    response_model=ResearchDocumentUploadResponse,
    status_code=201
)
def upload_research_document(
    title: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Validate file extension
    if Path(file.filename or "").suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    # Read uploaded file
    file_content = file.file.read()

    # Validate file size
    if not file_content or len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File is empty or exceeds the 25 MB limit."
        )

    # Validate PDF signature
    if not file_content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    try:
        # Create storage directory
        STORAGE_ROOT.mkdir(parents=True, exist_ok=True)

        # Generate unique filename
        filename = f"{uuid4().hex}.pdf"
        file_path = STORAGE_ROOT / filename

        # Save PDF locally
        file_path.write_bytes(file_content)

        # Create database record
        document = ResearchDocument(
            owner_id=current_user.id,
            title=title,
            file_path=str(file_path),
            status="PENDING"
        )

        db.add(document)
        db.commit()
        db.refresh(document)

        # Trigger ingestion pipeline
        process_document(
            db=db,
            document_id=document.id
        )

        db.refresh(document)

        return document

    except Exception as e:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Research paper processing failed. Check backend logs."
        ) from e

    finally:
        file.file.close()



# --------------------------------------------------
# GET ALL RESEARCH DOCUMENTS
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[ResearchDocumentResponse]
)
def get_research_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    documents = (
        db.query(ResearchDocument)
        .options(selectinload(ResearchDocument.key_points))
        .filter(ResearchDocument.owner_id == current_user.id)
        .order_by(ResearchDocument.created_at.desc())
        .all()
    )

    return documents



# --------------------------------------------------
# GET SINGLE RESEARCH DOCUMENT
# --------------------------------------------------

@router.get(
    "/{document_id}",
    response_model=ResearchDocumentResponse
)
def get_research_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = (
        db.query(ResearchDocument)
        .options(selectinload(ResearchDocument.key_points))
        .filter(
            ResearchDocument.id == document_id,
            ResearchDocument.owner_id == current_user.id
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Research document not found."
        )

    return document



# --------------------------------------------------
# DELETE RESEARCH DOCUMENT
# --------------------------------------------------

@router.delete("/{document_id}")
def delete_research_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = (
        db.query(ResearchDocument)
        .filter(
            ResearchDocument.id == document_id,
            ResearchDocument.owner_id == current_user.id
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Research document not found."
        )

    file_path = Path(document.file_path)

    try:
        db.delete(document)
        db.commit()

        if file_path.exists():
            file_path.unlink()

        return {
            "message": "Research document deleted successfully.",
            "document_id": document_id
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to delete research document."
        )


@router.post("/{document_id}/ask", response_model=ResearchQuestionResponse)
def ask_research_document(
    document_id: int,
    request: ResearchQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify that the document belongs to the authenticated user
    document = (
        db.query(ResearchDocument)
        .filter(
            ResearchDocument.id == document_id,
            ResearchDocument.owner_id == current_user.id
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Research document not found."
        )

    if document.status != "COMPLETED":
        raise HTTPException(
            status_code=400,
            detail="Research document is not ready for questioning."
        )

    try:
        # Stage 1: Retrieve relevant chunks
        retrieved_chunks = retrieve_relevant_chunks(
            db=db,
            document_id=document_id,
            question=request.question,
            top_k=5
        )

        # Stage 2: Generate an answer using retrieved context
        answer = generate_rag_answer(
            question=request.question,
            retrieved_chunks=retrieved_chunks
        )

        # Stage 3: Prepare source references
        sources = [
            {
                "page_number": chunk["page_number"],
                "chunk_index": chunk["chunk_index"]
            }
            for chunk in retrieved_chunks
        ]

        return {
            "question": request.question,
            "answer": answer,
            "sources": sources
        }

    except RuntimeError as e:
        raise HTTPException(
            status_code=503,
            detail=str(e)
        )