"""Phase 3 tests: API keys, dual auth, persistent storage, run details, and idempotent upserts."""

import io
from pathlib import Path
import uuid

from fastapi.testclient import TestClient

from app.database.connection import SessionLocal
from app.main import app
from app.models.stored_file import StoredFile
from app.models.user import User

client = TestClient(app)


def _create_user_and_jwt():
    email = f"phase3_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "TestPassword123!"
    reg = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    user_id = reg.json()["id"]

    login = client.post("/api/v1/auth/login", data={"username": email, "password": password})
    assert login.status_code == 200, login.text
    return user_id, email, login.json()["access_token"]


def _cleanup_user(user_id: int, storage_keys: list[str] | None = None):
    db = SessionLocal()
    try:
        for key in storage_keys or []:
            sf = db.query(StoredFile).filter(StoredFile.storage_key == key).first()
            if sf:
                db.delete(sf)
        u = db.query(User).filter(User.id == user_id).first()
        if u:
            db.delete(u)
        db.commit()
    finally:
        db.close()


def test_api_keys_dual_auth_and_revocation():
    user_id, email, jwt_token = _create_user_and_jwt()
    jwt_headers = {"Authorization": f"Bearer {jwt_token}"}

    try:
        created = client.post(
            "/api/v1/api-keys/",
            json={"name": "CI Test Runner"},
            headers=jwt_headers,
        )
        assert created.status_code == 201, created.text
        body = created.json()
        raw_key = body["api_key"]
        key_id = body["id"]
        assert raw_key.startswith("mlk_")
        assert body["key_prefix"] == raw_key[:12]

        # List should not expose full api_key
        listed = client.get("/api/v1/api-keys/", headers=jwt_headers)
        assert listed.status_code == 200
        assert len(listed.json()) == 1
        assert "api_key" not in listed.json()[0]

        # Auth via X-API-Key header
        me_header = client.get("/api/v1/auth/me", headers={"X-API-Key": raw_key})
        assert me_header.status_code == 200
        assert me_header.json()["email"] == email

        # Auth via Authorization: Bearer mlk_...
        me_bearer = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {raw_key}"})
        assert me_bearer.status_code == 200
        assert me_bearer.json()["email"] == email

        # last_used_at updated
        listed_after = client.get("/api/v1/api-keys/", headers=jwt_headers)
        assert listed_after.json()[0]["last_used_at"] is not None

        # Revoke key -> subsequent auth returns 401
        revoked = client.delete(f"/api/v1/api-keys/{key_id}", headers=jwt_headers)
        assert revoked.status_code == 200

        blocked = client.get("/api/v1/auth/me", headers={"X-API-Key": raw_key})
        assert blocked.status_code == 401
    finally:
        _cleanup_user(user_id)


def test_run_details_confusion_matrix_upsert_and_persistent_csv_storage():
    user_id, _email, jwt_token = _create_user_and_jwt()
    headers = {"Authorization": f"Bearer {jwt_token}"}
    storage_keys: list[str] = []

    try:
        proj = client.post(
            "/api/v1/projects/",
            json={"name": "Phase3 Storage Project", "description": "Verifying persistence"},
            headers=headers,
        ).json()
        project_id = proj["id"]

        # Create dataset and upload CSV version
        ds = client.post(
            f"/api/v1/projects/{project_id}/datasets/",
            json={"name": "churn_data", "description": "Customer churn CSV"},
            headers=headers,
        ).json()
        dataset_id = ds["id"]

        csv_bytes = b"age,tenure,churn\n25,12,0\n40,3,1\n33,,0\n"
        upload = client.post(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/versions/upload",
            files={"file": ("churn.csv", io.BytesIO(csv_bytes), "text/csv")},
            data={"change_description": "Initial clean split"},
            headers=headers,
        )
        assert upload.status_code == 201, upload.text
        ver = upload.json()
        version_id = ver["id"]
        storage_key = ver["file_path"]
        storage_keys.append(storage_key)

        # Delete local mirrored file to prove PostgreSQL stored_files survives ephemeral disk wipe
        repo_root = Path(__file__).resolve().parents[2]
        local_mirror = repo_root / storage_key
        if local_mirror.exists():
            local_mirror.unlink()
        assert not local_mirror.exists()

        # Download & Profile must still succeed from PostgreSQL stored_files
        dl = client.get(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/versions/{version_id}/download",
            headers=headers,
        )
        assert dl.status_code == 200
        assert dl.content == csv_bytes

        prof = client.get(
            f"/api/v1/projects/{project_id}/datasets/{dataset_id}/versions/{version_id}/profile",
            headers=headers,
        )
        assert prof.status_code == 200
        assert prof.json()["row_count"] == 3
        assert prof.json()["missing_values"]["tenure"] == 1

        # Create experiment & run with task_type + confusion_matrix
        exp = client.post(
            f"/api/v1/projects/{project_id}/experiments/",
            json={"name": "Classifier Sweep", "description": "Phase 3"},
            headers=headers,
        ).json()
        exp_id = exp["id"]

        run = client.post(
            f"/api/v1/experiments/{exp_id}/runs/",
            json={
                "model_name": "XGBoost",
                "dataset_version_id": version_id,
                "task_type": "classification",
                "confusion_matrix": {"labels": ["No Churn", "Churn"], "matrix": [[42, 3], [5, 30]]},
            },
            headers=headers,
        )
        assert run.status_code == 200, run.text
        run_id = run.json()["id"]

        # Idempotent upsert for parameters & metrics
        client.post(
            f"/api/v1/runs/{run_id}/parameters?upsert=true",
            json={"name": "learning_rate", "value": "0.1"},
            headers=headers,
        )
        client.post(
            f"/api/v1/runs/{run_id}/parameters?upsert=true",
            json={"name": "learning_rate", "value": "0.05"},
            headers=headers,
        )
        params = client.get(f"/api/v1/runs/{run_id}/parameters", headers=headers).json()
        assert len(params) == 1
        assert params[0]["value"] == "0.05"

        client.post(
            f"/api/v1/runs/{run_id}/metrics?upsert=true",
            json={"name": "accuracy", "value": 0.88},
            headers=headers,
        )
        client.post(
            f"/api/v1/runs/{run_id}/metrics?upsert=true",
            json={"name": "accuracy", "value": 0.90},
            headers=headers,
        )
        metrics = client.get(f"/api/v1/runs/{run_id}/metrics", headers=headers).json()
        assert len(metrics) == 1
        assert metrics[0]["value"] == 0.90

        # Dedicated run details endpoint
        details = client.get(
            f"/api/v1/experiments/{exp_id}/runs/{run_id}/details",
            headers=headers,
        )
        assert details.status_code == 200, details.text
        d_body = details.json()
        assert d_body["task_type"] == "classification"
        assert d_body["confusion_matrix"]["matrix"] == [[42, 3], [5, 30]]
        assert d_body["metrics"]["accuracy"] == 0.90
        assert d_body["parameters"]["learning_rate"] == "0.05"

        client.delete(f"/api/v1/projects/{project_id}", headers=headers)
    finally:
        _cleanup_user(user_id, storage_keys)
