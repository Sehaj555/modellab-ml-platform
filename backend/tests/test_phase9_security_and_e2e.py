"""Phase 9 comprehensive security isolation, input validation, and end-to-end acceptance tests."""

import io
import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.database.connection import SessionLocal
from app.main import app
from app.models.research_document import ResearchDocument
from app.models.stored_file import StoredFile
from app.models.user import User
from modellab import ModelLab

client = TestClient(app)


def _create_user():
    email = f"phase9_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "StrongPassword!123"
    reg = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    uid = reg.json()["id"]
    tok = client.post("/api/v1/auth/login", data={"username": email, "password": password}).json()["access_token"]
    return uid, email, {"Authorization": f"Bearer {tok}"}


def _cleanup(user_ids: list[int], storage_keys: list[str] | None = None):
    db = SessionLocal()
    try:
        for key in storage_keys or []:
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


def test_auth_and_upload_validation_guardrails():
    # Missing & invalid auth
    assert client.get("/api/v1/projects/").status_code == 401
    assert client.get("/api/v1/projects/", headers={"Authorization": "Bearer not.a.jwt"}).status_code == 401
    assert client.get("/api/v1/projects/", headers={"X-API-Key": "mlk_nonexistent"}).status_code == 401

    uid, email, headers = _create_user()
    try:
        # Duplicate email registration
        dup = client.post("/api/v1/auth/register", json={"email": email, "password": "AnotherPassword!1"})
        assert dup.status_code == 400

        # Wrong password
        bad_login = client.post("/api/v1/auth/login", data={"username": email, "password": "wrong"})
        assert bad_login.status_code == 401

        # Reject fake PDF header
        bad_pdf = client.post(
            "/api/v1/research-library/upload",
            data={"title": "Not a PDF"},
            files={"file": ("fake.pdf", io.BytesIO(b"<html>not pdf</html>"), "application/pdf")},
            headers=headers,
        )
        assert bad_pdf.status_code == 400

        # Reject non-CSV dataset upload
        proj = client.post("/api/v1/projects/", json={"name": "ValProj", "description": ""}, headers=headers).json()
        ds = client.post(
            f"/api/v1/projects/{proj['id']}/datasets/",
            json={"name": "val_ds", "description": ""},
            headers=headers,
        ).json()
        bad_csv = client.post(
            f"/api/v1/projects/{proj['id']}/datasets/{ds['id']}/versions/upload",
            files={"file": ("malware.exe", io.BytesIO(b"MZ..."), "application/octet-stream")},
            headers=headers,
        )
        assert bad_csv.status_code == 400

        client.delete(f"/api/v1/projects/{proj['id']}", headers=headers)
    finally:
        _cleanup([uid])


def test_cross_user_isolation_across_all_resources():
    uid_a, _email_a, headers_a = _create_user()
    uid_b, _email_b, headers_b = _create_user()
    storage_keys: list[str] = []

    try:
        # User A creates complete resource tree
        key_a = client.post("/api/v1/api-keys/", json={"name": "A Key"}, headers=headers_a).json()
        proj_a = client.post("/api/v1/projects/", json={"name": "Private A", "description": "Secret"}, headers=headers_a).json()
        pid = proj_a["id"]

        ds_a = client.post(f"/api/v1/projects/{pid}/datasets/", json={"name": "ds_a", "description": ""}, headers=headers_a).json()
        did = ds_a["id"]
        ver_a = client.post(
            f"/api/v1/projects/{pid}/datasets/{did}/versions/upload",
            files={"file": ("a.csv", io.BytesIO(b"f1,label\n1,0\n2,1\n"), "text/csv")},
            headers=headers_a,
        ).json()
        vid = ver_a["id"]
        storage_keys.append(ver_a["file_path"])

        exp_a = client.post(f"/api/v1/projects/{pid}/experiments/", json={"name": "Exp A", "description": ""}, headers=headers_a).json()
        eid = exp_a["id"]

        run_a = client.post(
            f"/api/v1/experiments/{eid}/runs/",
            json={"model_name": "SecretModel", "dataset_version_id": vid},
            headers=headers_a,
        ).json()
        rid = run_a["id"]

        param_a = client.post(f"/api/v1/runs/{rid}/parameters", json={"name": "lr", "value": "0.01"}, headers=headers_a).json()
        metric_a = client.post(f"/api/v1/runs/{rid}/metrics", json={"name": "accuracy", "value": 0.95}, headers=headers_a).json()
        mv_a = client.post(f"/api/v1/runs/{rid}/model-versions", json={"version": "v1", "model_name": "SecretModel"}, headers=headers_a).json()

        with patch("app.tasks.background_tasks.process_document", return_value={"status": "COMPLETED"}):
            doc_a = client.post(
                "/api/v1/research-library/upload",
                data={"title": "Private Paper"},
                files={"file": ("a.pdf", io.BytesIO(b"%PDF-1.4\n%%EOF"), "application/pdf")},
                headers=headers_a,
            ).json()
        doc_id = doc_a["id"]
        job_id = doc_a["job_id"]
        db = SessionLocal()
        try:
            d_obj = db.get(ResearchDocument, doc_id)
            if d_obj:
                storage_keys.append(d_obj.file_path)
        finally:
            db.close()

        # Verify User B is blocked (404) on EVERY single resource of User A
        checks = [
            ("GET", f"/api/v1/projects/{pid}"),
            ("PUT", f"/api/v1/projects/{pid}", {"name": "Hacked", "description": ""}),
            ("DELETE", f"/api/v1/projects/{pid}"),
            ("GET", f"/api/v1/projects/{pid}/summary"),
            ("GET", f"/api/v1/projects/{pid}/workspace"),
            ("GET", f"/api/v1/projects/{pid}/experiments/"),
            ("GET", f"/api/v1/projects/{pid}/experiments/{eid}"),
            ("GET", f"/api/v1/projects/{pid}/experiments/{eid}/compare"),
            ("DELETE", f"/api/v1/projects/{pid}/experiments/{eid}"),
            ("GET", f"/api/v1/experiments/{eid}/runs/"),
            ("GET", f"/api/v1/experiments/{eid}/runs/{rid}"),
            ("GET", f"/api/v1/experiments/{eid}/runs/{rid}/details"),
            ("POST", f"/api/v1/experiments/{eid}/runs/{rid}/start"),
            ("DELETE", f"/api/v1/experiments/{eid}/runs/{rid}"),
            ("GET", f"/api/v1/runs/{rid}/parameters"),
            ("DELETE", f"/api/v1/runs/{rid}/parameters/{param_a['id']}"),
            ("GET", f"/api/v1/runs/{rid}/metrics"),
            ("DELETE", f"/api/v1/runs/{rid}/metrics/{metric_a['id']}"),
            ("GET", f"/api/v1/runs/{rid}/model-versions"),
            ("DELETE", f"/api/v1/runs/{rid}/model-versions/{mv_a['id']}"),
            ("GET", f"/api/v1/projects/{pid}/datasets/"),
            ("GET", f"/api/v1/projects/{pid}/datasets/{did}/versions/"),
            ("GET", f"/api/v1/projects/{pid}/datasets/{did}/versions/{vid}/download"),
            ("GET", f"/api/v1/projects/{pid}/datasets/{did}/versions/{vid}/profile"),
            ("GET", f"/api/v1/research-library/{doc_id}"),
            ("GET", f"/api/v1/research-library/{doc_id}/pdf"),
            ("DELETE", f"/api/v1/research-library/{doc_id}"),
            ("POST", f"/api/v1/research-library/{doc_id}/retry"),
            ("GET", f"/api/v1/jobs/{job_id}"),
            ("DELETE", f"/api/v1/api-keys/{key_a['id']}"),
            ("GET", f"/api/v1/intelligence/projects/{pid}/history"),
        ]

        for entry in checks:
            method, path = entry[0], entry[1]
            body = entry[2] if len(entry) > 2 else None
            resp = client.request(method, path, json=body, headers=headers_b)
            assert resp.status_code == 404, f"Expected 404 for {method} {path}, got {resp.status_code}: {resp.text}"

        # Clean up User A's project & document
        client.delete(f"/api/v1/research-library/{doc_id}", headers=headers_a)
        client.delete(f"/api/v1/projects/{pid}", headers=headers_a)
    finally:
        _cleanup([uid_a, uid_b], storage_keys)


def test_full_teammate_acceptance_flow_end_to_end():
    """Simulates a new teammate running the complete ModelLab flow from signup to investigation."""
    uid, email, headers = _create_user()
    storage_keys: list[str] = []

    try:
        # 1. Generate API key
        api_key = client.post("/api/v1/api-keys/", json={"name": "Teammate Laptop"}, headers=headers).json()["api_key"]

        # 2. Log 2 runs via Python SDK
        sdk = ModelLab(api_key=api_key, base_url="http://testserver", http_client=client)
        exp = sdk.create_experiment(project="Teammate Churn Study", name="Baseline vs Tuned")
        pid = exp.project_id

        ds = sdk.create_dataset(pid, "churn_csv", "Customer churn dataset")
        v1 = client.post(
            f"/api/v1/projects/{pid}/datasets/{ds['id']}/versions/upload",
            files={"file": ("v1.csv", io.BytesIO(b"tenure,churn\n10,0\n20,0\n2,1\n4,1\n"), "text/csv")},
            data={"change_description": "Baseline split"},
            headers=headers,
        ).json()
        v2 = client.post(
            f"/api/v1/projects/{pid}/datasets/{ds['id']}/versions/upload",
            files={"file": ("v2.csv", io.BytesIO(b"tenure,churn\n15,0\n,0\n1,1\n3,1\n"), "text/csv")},
            data={"change_description": "Added recent month"},
            headers=headers,
        ).json()
        storage_keys.extend([v1["file_path"], v2["file_path"]])

        with exp.start_run(model_name="XGBoost", task_type="classification", dataset_version_id=v1["id"]) as r1:
            r1.log_param("learning_rate", 0.05)
            r1.log_metric("accuracy", 0.91)
            r1.log_metric("f1_score", 0.89)

        with exp.start_run(model_name="XGBoost", task_type="classification", dataset_version_id=v2["id"]) as r2:
            r2.log_param("learning_rate", 0.1)
            r2.log_metric("accuracy", 0.84)
            r2.log_metric("f1_score", 0.80)

        # 3. Verify workspace aggregation & dataset comparison
        ws = client.get(f"/api/v1/projects/{pid}/workspace", headers=headers).json()
        assert ws["summary"]["total_runs"] == 2
        assert ws["summary"]["completed_runs"] == 2
        assert ws["summary"]["best_metric_value"] == 0.91

        diff = client.get(
            f"/api/v1/projects/{pid}/datasets/{ds['id']}/versions/compare?version_a=1&version_b=2",
            headers=headers,
        ).json()
        assert diff["file_changed"] is True
        assert diff["missing_values"]["version_b"]["tenure"] == 1

        # 4. Run 6-question investigation & confirm persistence
        inv = client.post(
            f"/api/v1/intelligence/projects/{pid}/investigate",
            json={"run_a_id": r1.id, "run_b_id": r2.id, "use_llm": False, "save_report": True},
            headers=headers,
        ).json()
        assert len(inv["reports"]) == 1
        assert len(inv["saved_report_ids"]) == 1
        assert len(inv["reports"][0]["what_remains_unknown"]) >= 2

        sdk.delete_project(pid)
    finally:
        _cleanup([uid], storage_keys)
