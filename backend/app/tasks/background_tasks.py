"""Celery background tasks & dispatcher for PDF ingestion and dataset profiling."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import BackgroundTasks
from sqlalchemy.orm import Session

from app.celery_app import celery_app, is_celery_broker_enabled
from app.database.connection import SessionLocal
from app.models.background_job import BackgroundJob
from app.models.dataset_version import DatasetVersion
from app.models.research_document import ResearchDocument
from app.services.cache_service import TTL_DATASET_PROFILE, cache_service, dataset_profile_key
from app.services.dataset_profiler import profile_csv_bytes
from app.services.research_library.ingestion_service import process_document
from app.services.storage_service import read_bytes

logger = logging.getLogger(__name__)
_DATASET_STORAGE_ROOT = Path(__file__).resolve().parents[3] / "storage" / "datasets"


def _utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def execute_pdf_ingestion_job(job_id: int, document_id: int) -> dict:
    """Core idempotent PDF ingestion execution shared by Celery worker and local BackgroundTasks."""
    db = SessionLocal()
    try:
        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "RUNNING"
            job.attempts = (job.attempts or 0) + 1
            job.progress_message = "Extracting PDF pages, generating embeddings & takeaways…"
            job.error_message = None
            job.updated_at = _utc_now()
            db.commit()

        result = process_document(db=db, document_id=document_id)

        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "COMPLETED"
            job.progress_message = (
                f"Indexed {result.get('total_chunks', 0)} chunks across {result.get('total_pages', 0)} pages."
            )
            job.result_json = json.dumps(result)
            job.error_message = None
            job.completed_at = _utc_now()
            job.updated_at = _utc_now()
            db.commit()

        return result
    except Exception as exc:
        db.rollback()
        logger.exception("Background PDF ingestion job %s failed for document %s", job_id, document_id)
        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "FAILED"
            job.progress_message = "PDF processing failed."
            job.error_message = str(exc)[:1000]
            job.completed_at = _utc_now()
            job.updated_at = _utc_now()
            db.commit()
        raise
    finally:
        db.close()


def execute_dataset_profile_job(job_id: int, project_id: int, version_id: int, user_id: int) -> dict:
    """Profile a dataset CSV version in the background and warm Redis cache."""
    db = SessionLocal()
    try:
        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "RUNNING"
            job.attempts = (job.attempts or 0) + 1
            job.progress_message = "Profiling CSV schema, missing values & feature distributions…"
            job.error_message = None
            job.updated_at = _utc_now()
            db.commit()

        version = db.get(DatasetVersion, version_id)
        if not version or not version.file_path:
            raise ValueError("Dataset version or CSV file not found.")

        raw = read_bytes(
            db,
            storage_key=version.file_path,
            legacy_local_path=version.file_path,
            allowed_root=_DATASET_STORAGE_ROOT,
        )
        if raw is None:
            raise FileNotFoundError("Dataset CSV blob not found in storage.")

        profile = profile_csv_bytes(raw)
        payload = {
            "dataset_id": version.dataset_id,
            "version_id": version.id,
            "version_number": version.version_number,
            **profile,
        }
        cache_service.set_json(
            dataset_profile_key(user_id, project_id, version_id),
            payload,
            ttl=TTL_DATASET_PROFILE,
        )

        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "COMPLETED"
            job.progress_message = f"Profiled {profile.get('row_count', 0)} rows across {len(profile.get('columns', []))} columns."
            job.result_json = json.dumps({"row_count": profile.get("row_count", 0), "columns": len(profile.get("columns", []))})
            job.completed_at = _utc_now()
            job.updated_at = _utc_now()
            db.commit()
        return payload
    except Exception as exc:
        db.rollback()
        logger.exception("Dataset profiling job %s failed for version %s", job_id, version_id)
        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "FAILED"
            job.progress_message = "Dataset profiling failed."
            job.error_message = str(exc)[:1000]
            job.completed_at = _utc_now()
            job.updated_at = _utc_now()
            db.commit()
        raise
    finally:
        db.close()


@celery_app.task(
    bind=True,
    name="modellab.ingest_research_document",
    autoretry_for=(ConnectionError, TimeoutError),
    retry_backoff=True,
    retry_kwargs={"max_retries": 2},
)
def ingest_research_document_task(self, job_id: int, document_id: int) -> dict:
    return execute_pdf_ingestion_job(job_id=job_id, document_id=document_id)


@celery_app.task(
    bind=True,
    name="modellab.profile_dataset_version",
    autoretry_for=(ConnectionError, TimeoutError),
    retry_backoff=True,
    retry_kwargs={"max_retries": 2},
)
def profile_dataset_version_task(self, job_id: int, project_id: int, version_id: int, user_id: int) -> dict:
    return execute_dataset_profile_job(
        job_id=job_id,
        project_id=project_id,
        version_id=version_id,
        user_id=user_id,
    )


def _safe_run_pdf_fallback(job_id: int, document_id: int) -> None:
    try:
        execute_pdf_ingestion_job(job_id=job_id, document_id=document_id)
    except Exception:
        # Already persisted FAILED status inside execute_pdf_ingestion_job
        pass


def dispatch_pdf_ingestion(
    db: Session,
    owner_id: int,
    document_id: int,
    background_tasks: BackgroundTasks | None = None,
) -> BackgroundJob:
    """Create a BackgroundJob and enqueue on Celery (or FastAPI BackgroundTasks in local dev)."""
    doc = db.get(ResearchDocument, document_id)
    if doc:
        doc.status = "PENDING"

    job = BackgroundJob(
        task_id=uuid4().hex,
        owner_id=owner_id,
        job_type="pdf_ingestion",
        resource_id=document_id,
        status="QUEUED",
        progress_message="Queued for PDF text extraction and embedding generation.",
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    if is_celery_broker_enabled():
        try:
            async_result = ingest_research_document_task.delay(job.id, document_id)
            job.task_id = str(async_result.id)
            db.commit()
            db.refresh(job)
            return job
        except Exception as exc:
            logger.warning(
                "Celery broker dispatch failed (%s); falling back to FastAPI BackgroundTasks.",
                exc,
            )

    if background_tasks is not None:
        background_tasks.add_task(_safe_run_pdf_fallback, job.id, document_id)
    else:
        _safe_run_pdf_fallback(job.id, document_id)
    return job
