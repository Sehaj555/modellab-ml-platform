"""Phase 2 regression & health verification tests."""

import uuid
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database.connection import SessionLocal, _normalize_database_url
from app.models.user import User


client = TestClient(app)


def test_normalize_database_url():
    assert _normalize_database_url("postgres://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert _normalize_database_url("postgresql://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert (
        _normalize_database_url("postgresql+psycopg://u:p@h/db")
        == "postgresql+psycopg://u:p@h/db"
    )


def test_health_and_ready_endpoints():
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    ready = client.get("/ready")
    assert ready.status_code == 200
    body = ready.json()
    assert body["status"] == "ready"
    assert body["checks"]["database"] == "ok"


def test_run_fail_lifecycle_and_inactive_user_blocked():
    email = f"phase2_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "TestPassword123!"

    reg = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    user_id = reg.json()["id"]

    try:
        login = client.post(
            "/api/v1/auth/login",
            data={"username": email, "password": password},
        )
        assert login.status_code == 200, login.text
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project -> experiment -> run -> start -> fail
        proj = client.post(
            "/api/v1/projects/",
            json={"name": "Phase2 Verify", "description": "Temp"},
            headers=headers,
        )
        assert proj.status_code == 200, proj.text
        project_id = proj.json()["id"]

        exp = client.post(
            f"/api/v1/projects/{project_id}/experiments/",
            json={"name": "Fail Lifecycle Exp", "description": "Testing fail state"},
            headers=headers,
        )
        assert exp.status_code == 200, exp.text
        experiment_id = exp.json()["id"]

        run = client.post(
            f"/api/v1/experiments/{experiment_id}/runs/",
            json={"model_name": "ResNet50"},
            headers=headers,
        )
        assert run.status_code == 200, run.text
        run_id = run.json()["id"]
        assert run.json()["status"] == "PENDING"

        started = client.post(
            f"/api/v1/experiments/{experiment_id}/runs/{run_id}/start",
            headers=headers,
        )
        assert started.status_code == 200, started.text
        assert started.json()["status"] == "RUNNING"
        assert started.json()["started_at"] is not None

        failed = client.post(
            f"/api/v1/experiments/{experiment_id}/runs/{run_id}/fail",
            headers=headers,
        )
        assert failed.status_code == 200, failed.text
        assert failed.json()["status"] == "FAILED"
        assert failed.json()["completed_at"] is not None

        # Verify experiment 404 typo fix
        missing_exp = client.get(
            f"/api/v1/projects/{project_id}/experiments/99999999",
            headers=headers,
        )
        assert missing_exp.status_code == 404
        assert missing_exp.json()["detail"] == "Experiment not found"

        # Deactivate user and confirm 403 Forbidden
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.id == user_id).first()
            u.is_active = False
            db.commit()
        finally:
            db.close()

        blocked = client.get("/api/v1/projects/", headers=headers)
        assert blocked.status_code == 403
        assert "inactive" in blocked.json()["detail"].lower()

        # Re-enable before cleanup delete
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.id == user_id).first()
            u.is_active = True
            db.commit()
        finally:
            db.close()

        # Delete project via API to clean up cascaded records
        del_proj = client.delete(f"/api/v1/projects/{project_id}", headers=headers)
        assert del_proj.status_code == 200
    finally:
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.id == user_id).first()
            if u:
                db.delete(u)
                db.commit()
        finally:
            db.close()
