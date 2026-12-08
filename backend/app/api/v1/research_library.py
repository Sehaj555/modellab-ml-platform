import json
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database.session import get_db
from app.core.dependency import get_current_user

from app.models.user import User
from app.models.project import Project
from app.models.experiment import Experiment
from app.models.research_document import ResearchDocument
from app.models.research_chunk import ResearchChunk
from app.models.research_document_link import ResearchDocumentLink

from app.schemas.research_document import (
    ResearchDocumentUploadResponse,
    ResearchDocumentResponse,
    ResearchDocumentLinkCreate,
    ResearchDocumentLinkResponse,
)

from app.schemas.research_question import (
    ResearchQuestionRequest,
    ResearchQuestionResponse
)

from app.services.research_library.ingestion_service import process_document
from app.services.research_library.embedding_service import generate_query_embedding
from app.services.research_library.rag_service import retrieve_relevant_chunks
from app.services.research_library.rag_generation_service import generate_rag_answer
from app.services.storage_service import save_bytes, read_bytes, delete_stored_file
from app.tasks.background_tasks import dispatch_pdf_ingestion


PROJECT_ROOT = Path(__file__).resolve().parents[4]
STORAGE_ROOT = PROJECT_ROOT / "storage" / "research_papers"
MAX_FILE_SIZE = 25 * 1024 * 1024  # 25 MB


router = APIRouter(
    prefix="/research-library",
    tags=["Research Library"]
)


def _parse_json_list(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return [str(x) for x in parsed if str(x).strip()]
    except (ValueError, TypeError):
        pass
    return []


def _serialize_document(doc: ResearchDocument) -> dict:
    links_serialized = []
    for link in doc.links or []:
        links_serialized.append({
            "id": link.id,
            "document_id": link.document_id,
            "project_id": link.project_id,
            "project_name": link.project.name if link.project else None,
            "experiment_id": link.experiment_id,
            "experiment_name": link.experiment.name if link.experiment else None,
            "created_at": link.created_at,
        })

    return {
        "id": doc.id,
        "title": doc.title,
        "status": doc.status,
        "authors": doc.authors,
        "publication_year": doc.publication_year,
        "abstract": doc.abstract,
        "topic_tags": _parse_json_list(doc.topic_tags),
        "ai_takeaways": _parse_json_list(doc.ai_takeaways),
        "created_at": doc.created_at,
        "key_points": doc.key_points or [],
        "links": links_serialized,
    }


def _document_query(db: Session):
    return db.query(ResearchDocument).options(
        selectinload(ResearchDocument.key_points),
        selectinload(ResearchDocument.links).selectinload(ResearchDocumentLink.project),
        selectinload(ResearchDocument.links).selectinload(ResearchDocumentLink.experiment),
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
    background_tasks: BackgroundTasks,
    title: str = Form(...),
    file: UploadFile = File(...),
    authors: str | None = Form(None),
    publication_year: int | None = Form(None),
    topic_tags: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if Path(file.filename or "").suffix.lower() != ".pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

    file_content = file.file.read()

    if not file_content or len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File is empty or exceeds the 25 MB limit."
        )

    if not file_content.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Invalid PDF file.")

    try:
        filename = f"{uuid4().hex}.pdf"
        storage_key = f"research_papers/{filename}"
        file_path = STORAGE_ROOT / filename
        save_bytes(
            db=db,
            storage_key=storage_key,
            data=file_content,
            content_type="application/pdf",
            mirror_local_path=file_path,
        )

        parsed_tags = None
        if topic_tags and topic_tags.strip():
            tags_list = [t.strip() for t in topic_tags.split(",") if t.strip()]
            if tags_list:
                parsed_tags = json.dumps(tags_list[:4])

        document = ResearchDocument(
            owner_id=current_user.id,
            title=title,
            file_path=storage_key,
            status="PENDING",
            authors=authors.strip()[:500] if authors and authors.strip() else None,
            publication_year=publication_year,
            topic_tags=parsed_tags,
        )

        db.add(document)
        db.commit()
        db.refresh(document)

        job = dispatch_pdf_ingestion(
            db=db,
            owner_id=current_user.id,
            document_id=document.id,
            background_tasks=background_tasks,
        )

        return ResearchDocumentUploadResponse(
            id=document.id,
            title=document.title,
            status=document.status,
            job_id=job.id,
            task_id=job.task_id,
        )

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Research paper processing failed. Check backend logs."
        ) from e

    finally:
        file.file.close()


# --------------------------------------------------
# SEMANTIC SEARCH ACROSS USER'S RESEARCH LIBRARY
# IMPORTANT: KEEP BEFORE /{document_id}
# --------------------------------------------------

@router.get("/search")
def search_research_documents(
    q: str = Query(..., min_length=2, max_length=500),
    top_k: int = Query(6, ge=1, le=20),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Semantic search over all user papers using existing 3072-d pgvector embeddings,
    falling back gracefully to title/abstract matching if embeddings are offline.
    """
    query_text = q.strip()
    user_docs = (
        db.query(ResearchDocument)
        .filter(ResearchDocument.owner_id == current_user.id)
        .all()
    )
    if not user_docs:
        return {"query": query_text, "mode": "semantic", "matches": []}

    doc_map = {d.id: d for d in user_docs}
    doc_ids = list(doc_map.keys())

    try:
        q_vec = generate_query_embedding(query_text)
        stmt = (
            select(ResearchChunk)
            .where(ResearchChunk.document_id.in_(doc_ids))
            .order_by(ResearchChunk.embedding.cosine_distance(q_vec))
            .limit(top_k * 2)
        )
        chunks = db.scalars(stmt).all()

        seen_docs = set()
        matches = []
        for ch in chunks:
            if ch.document_id in seen_docs:
                continue
            seen_docs.add(ch.document_id)
            doc = doc_map[ch.document_id]
            matches.append({
                "document_id": doc.id,
                "title": doc.title,
                "page_number": ch.page_number,
                "snippet": ch.content[:260].strip(),
            })
            if len(matches) >= top_k:
                break

        return {"query": query_text, "mode": "semantic", "matches": matches}
    except Exception:
        lower = query_text.lower()
        matches = [
            {
                "document_id": d.id,
                "title": d.title,
                "page_number": 1,
                "snippet": (d.abstract or d.title)[:260],
            }
            for d in user_docs
            if lower in (d.title or "").lower()
            or lower in (d.abstract or "").lower()
            or lower in (d.topic_tags or "").lower()
        ][:top_k]
        return {"query": query_text, "mode": "keyword", "matches": matches}


# --------------------------------------------------
# GET ALL RESEARCH DOCUMENTS
# --------------------------------------------------

@router.get("/", response_model=list[ResearchDocumentResponse])
def get_research_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    documents = (
        _document_query(db)
        .filter(ResearchDocument.owner_id == current_user.id)
        .order_by(ResearchDocument.created_at.desc())
        .all()
    )
    return [_serialize_document(doc) for doc in documents]


# --------------------------------------------------
# GET SINGLE RESEARCH DOCUMENT
# --------------------------------------------------

@router.get("/{document_id}", response_model=ResearchDocumentResponse)
def get_research_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = (
        _document_query(db)
        .filter(
            ResearchDocument.id == document_id,
            ResearchDocument.owner_id == current_user.id
        )
        .first()
    )
    if not document:
        raise HTTPException(status_code=404, detail="Research document not found.")
    return _serialize_document(document)


@router.post("/{document_id}/retry", response_model=ResearchDocumentUploadResponse)
def retry_research_document_processing(
    document_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = (
        db.query(ResearchDocument)
        .filter(
            ResearchDocument.id == document_id,
            ResearchDocument.owner_id == current_user.id,
        )
        .first()
    )
    if not document:
        raise HTTPException(status_code=404, detail="Research document not found.")

    job = dispatch_pdf_ingestion(
        db=db,
        owner_id=current_user.id,
        document_id=document.id,
        background_tasks=background_tasks,
    )
    return ResearchDocumentUploadResponse(
        id=document.id,
        title=document.title,
        status=document.status,
        job_id=job.id,
        task_id=job.task_id,
    )


# --------------------------------------------------
# STREAM STORED PDF FOR FOCUSED PAPER READER
# --------------------------------------------------

@router.get("/{document_id}/pdf")
def get_research_document_pdf(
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
        raise HTTPException(status_code=404, detail="Research document not found.")

    pdf_bytes = read_bytes(
        db,
        storage_key=document.file_path,
        legacy_local_path=document.file_path,
        allowed_root=STORAGE_ROOT,
    )
    if pdf_bytes is None:
        raise HTTPException(status_code=404, detail="PDF file not found on server.")

    safe_name = "".join(c if c.isalnum() or c in " -_." else "_" for c in document.title)[:80]
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{safe_name or "paper"}.pdf"'},
    )


# --------------------------------------------------
# LINK / UNLINK PAPER TO PROJECTS & EXPERIMENTS
# --------------------------------------------------

@router.post("/{document_id}/links", response_model=ResearchDocumentLinkResponse, status_code=201)
def create_document_link(
    document_id: int,
    payload: ResearchDocumentLinkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not payload.project_id and not payload.experiment_id:
        raise HTTPException(status_code=400, detail="Provide a project_id or experiment_id to link.")

    doc = (
        db.query(ResearchDocument)
        .filter(ResearchDocument.id == document_id, ResearchDocument.owner_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Research document not found.")

    project = None
    experiment = None

    if payload.experiment_id:
        experiment = (
            db.query(Experiment)
            .join(Project, Experiment.project_id == Project.id)
            .filter(Experiment.id == payload.experiment_id, Project.owner_id == current_user.id)
            .first()
        )
        if not experiment:
            raise HTTPException(status_code=404, detail="Experiment not found.")
        project = db.query(Project).filter(Project.id == experiment.project_id).first()
    elif payload.project_id:
        project = (
            db.query(Project)
            .filter(Project.id == payload.project_id, Project.owner_id == current_user.id)
            .first()
        )
        if not project:
            raise HTTPException(status_code=404, detail="Project not found.")

    # Prevent duplicate identical links
    existing = (
        db.query(ResearchDocumentLink)
        .filter(
            ResearchDocumentLink.document_id == document_id,
            ResearchDocumentLink.project_id == (project.id if project else None),
            ResearchDocumentLink.experiment_id == (experiment.id if experiment else None),
        )
        .first()
    )
    if existing:
        return {
            "id": existing.id,
            "document_id": existing.document_id,
            "project_id": existing.project_id,
            "project_name": project.name if project else None,
            "experiment_id": existing.experiment_id,
            "experiment_name": experiment.name if experiment else None,
            "created_at": existing.created_at,
        }

    link = ResearchDocumentLink(
        document_id=document_id,
        project_id=project.id if project else None,
        experiment_id=experiment.id if experiment else None,
    )
    db.add(link)
    db.commit()
    db.refresh(link)

    return {
        "id": link.id,
        "document_id": link.document_id,
        "project_id": link.project_id,
        "project_name": project.name if project else None,
        "experiment_id": link.experiment_id,
        "experiment_name": experiment.name if experiment else None,
        "created_at": link.created_at,
    }


@router.delete("/{document_id}/links/{link_id}")
def delete_document_link(
    document_id: int,
    link_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    link = (
        db.query(ResearchDocumentLink)
        .join(ResearchDocument, ResearchDocumentLink.document_id == ResearchDocument.id)
        .filter(
            ResearchDocumentLink.id == link_id,
            ResearchDocumentLink.document_id == document_id,
            ResearchDocument.owner_id == current_user.id,
        )
        .first()
    )
    if not link:
        raise HTTPException(status_code=404, detail="Link not found.")

    db.delete(link)
    db.commit()
    return {"message": "Link removed successfully."}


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
        raise HTTPException(status_code=404, detail="Research document not found.")

    storage_key = document.file_path

    try:
        delete_stored_file(db, storage_key=storage_key, legacy_local_path=storage_key)
        db.delete(document)
        db.commit()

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


# --------------------------------------------------
# PAPER-SPECIFIC RAG Q&A (PRESERVED)
# --------------------------------------------------

@router.post("/{document_id}/ask", response_model=ResearchQuestionResponse)
def ask_research_document(
    document_id: int,
    request: ResearchQuestionRequest,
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
        raise HTTPException(status_code=404, detail="Research document not found.")

    if document.status != "COMPLETED":
        raise HTTPException(
            status_code=400,
            detail="Research document is not ready for questioning."
        )

    try:
        retrieved_chunks = retrieve_relevant_chunks(
            db=db,
            document_id=document_id,
            question=request.question,
            top_k=5
        )

        answer = generate_rag_answer(
            question=request.question,
            retrieved_chunks=retrieved_chunks
        )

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
        raise HTTPException(status_code=503, detail=str(e))
