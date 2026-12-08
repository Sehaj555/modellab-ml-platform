"""Phase 6 tests: Celery configuration, non-blocking PDF upload, job polling, retry, and isolation."""

import io
import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.celery_app import celery_app
from app.database.connection import SessionLocal
from app.main import app
from app.models.research_document import ResearchDocument
from app.models.stored_file import StoredFile
from app.models.user import User

client = TestClient(app)


def _create_user():
    email = f"phase6_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "TestPassword123!"
    reg = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    uid = reg.json()["id"]
    tok = client.post("/api/v1/auth/login", data={"username": email, "password": password}).json()["access_token"]
    return uid, {"Authorization": f"Bearer {tok}"}


def _cleanup(user_ids: list[int], storage_keys: list[str]):
    db = SessionLocal()
    try:
        for key in storage_keys:
            sf = db.query(StoredFile).filter(StoredFile.storage_key == key).first()
            if sf:
                db.delete(sf)
        for uid in user_ids:
            u = db.query(User).filter(User.id == uid).first()
            if u:
                db.delete(u)
        db.commit()
    finally:
        db.close()


def test_celery_tasks_registered():
    assert "modellab.ingest_research_document" in celery_app.tasks
    assert "modellab.profile_dataset_version" in celery_app.tasks


def test_async_pdf_upload_job_polling_retry_and_isolation():
    uid_a, headers_a = _create_user()
    uid_b, headers_b = _create_user()
    storage_keys: list[str] = []

    fake_pdf = b"%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF"

    try:
        # 1. Simulate initial ingestion failure to verify FAILED state & retry
        with patch(
            "app.tasks.background_tasks.process_document",
            side_effect=RuntimeError("Simulated embedding API timeout"),
        ):
            resp = client.post(
                "/api/v1/research-library/upload",
                data={"title": "Async Test Paper"},
                files={"file": ("paper.pdf", io.BytesIO(fake_pdf), "application/pdf")},
                headers=headers_a,
            )
            assert resp.status_code == 201, resp.text
            body = resp.json()
            doc_id = body["id"]
            job_id = body["job_id"]
            assert job_id is not None
            assert body["task_id"]

        # Record storage key for cleanup
        db = SessionLocal()
        try:
            doc = db.get(ResearchDocument, doc_id)
            if doc and doc.file_path:
                storage_keys.append(doc.file_path)
        finally:
            db.close()

        # Poll job -> FAILED with error message
        job_resp = client.get(f"/api/v1/jobs/{job_id}", headers=headers_a)
        assert job_resp.status_code == 200
        assert job_resp.json()["status"] == "FAILED"
        assert "timeout" in job_resp.json()["error_message"].lower()

        # User B cannot read User A's job
        forbidden = client.get(f"/api/v1/jobs/{job_id}", headers=headers_b)
        assert forbidden.status_code == 404

        # 2. Retry job with mocked successful ingestion
        def _fake_success(db, document_id):
            d = db.get(ResearchDocument, document_id)
            if d:
                d.status = "COMPLETED"
                db.commit()
            return {"document_id": document_id, "total_pages": 4, "total_chunks": 12, "total_key_points": 3, "status": "COMPLETED"}

        with patch("app.tasks.background_tasks.process_document", side_effect=_fake_success):
            retry_resp = client.post(f"/api/v1/jobs/{job_id}/retry", headers=headers_a)
            assert retry_resp.status_code == 200, retry_resp.text
            new_job_id = retry_resp.json()["id"]

        polled = client.get(f"/api/v1/jobs/{new_job_id}", headers=headers_a)
        assert polled.status_code == 200
        assert polled.json()["status"] == "COMPLETED"
        assert polled.json()["result"]["total_chunks"] == 12

        # Document itself is now COMPLETED
        doc_resp = client.get(f"/api/v1/research-library/{doc_id}", headers=headers_a)
        assert doc_resp.status_code == 200
        assert doc_resp.json()["status"] == "COMPLETED"

        # Cleanup document via API
        del_doc = client.delete(f"/api/v1/research-library/{doc_id}", headers=headers_a)
        assert del_doc.status_code == 200
    finally:
        _cleanup([uid_a, uid_b], storage_keys)
