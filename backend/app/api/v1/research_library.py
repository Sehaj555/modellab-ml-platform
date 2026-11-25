
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependency import get_current_user

from app.models.user import User
from app.models.research_document import ResearchDocument

from app.schemas.research_document import ResearchDocumentUploadResponse

from app.services.research_library.ingestion_service import process_document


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
