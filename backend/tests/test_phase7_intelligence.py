"""Phase 7 tests: Persisted Experiment Intelligence reports, 6th question ('what_remains_unknown'), & Milo context."""

import io
import uuid

from fastapi.testclient import TestClient

from app.database.connection import SessionLocal
from app.main import app
from app.models.stored_file import StoredFile
from app.models.user import User

client = TestClient(app)


def _create_user():
    email = f"phase7_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "TestPassword123!"
    reg = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    uid = reg.json()["id"]
    tok = client.post("/api/v1/auth/login", data={"username": email, "password": password}).json()["access_token"]
    return uid, {"Authorization": f"Bearer {tok}"}


def _cleanup(user_ids: list[int], storage_keys: list[str]):
    db = SessionLocal()
    try:
        for k in storage_keys:
            sf = db.query(StoredFile).filter(StoredFile.storage_key == k).first()
            if sf:
                db.delete(sf)
        for uid in user_ids:
            u = db.query(User).filter(User.id == uid).first()
            if u:
                db.delete(u)
        db.commit()
    finally:
        db.close()


def test_persisted_intelligence_reports_six_questions_and_isolation():
    uid_a, headers_a = _create_user()
    uid_b, headers_b = _create_user()
    storage_keys: list[str] = []

    try:
        proj = client.post(
            "/api/v1/projects/",
            json={"name": "Intelligence Study", "description": "Testing 6-question reports"},
            headers=headers_a,
        ).json()
        pid = proj["id"]

        ds = client.post(
            f"/api/v1/projects/{pid}/datasets/",
            json={"name": "customers", "description": "Dataset"},
            headers=headers_a,
        ).json()
        v1 = client.post(
            f"/api/v1/projects/{pid}/datasets/{ds['id']}/versions/upload",
            files={"file": ("v1.csv", io.BytesIO(b"x,y\n1,0\n2,0\n3,1\n4,1\n"), "text/csv")},
            data={"change_description": "Clean v1"},
            headers=headers_a,
        ).json()
        v2 = client.post(
            f"/api/v1/projects/{pid}/datasets/{ds['id']}/versions/upload",
            files={"file": ("v2.csv", io.BytesIO(b"x,y\n10,0\n,0\n30,1\n40,1\n"), "text/csv")},
            data={"change_description": "Drifted v2 with missing values"},
            headers=headers_a,
        ).json()
        storage_keys.extend([v1["file_path"], v2["file_path"]])

        exp = client.post(
            f"/api/v1/projects/{pid}/experiments/",
            json={"name": "Drift Exp", "description": "Comparing v1 vs v2"},
            headers=headers_a,
        ).json()

        r1 = client.post(
            f"/api/v1/experiments/{exp['id']}/runs/",
            json={"model_name": "XGBoost", "dataset_version_id": v1["id"]},
            headers=headers_a,
        ).json()
        client.post(f"/api/v1/runs/{r1['id']}/parameters", json={"name": "learning_rate", "value": "0.05"}, headers=headers_a)
        client.post(f"/api/v1/runs/{r1['id']}/metrics", json={"name": "accuracy", "value": 0.92}, headers=headers_a)

        r2 = client.post(
            f"/api/v1/experiments/{exp['id']}/runs/",
            json={"model_name": "XGBoost", "dataset_version_id": v2["id"]},
            headers=headers_a,
        ).json()
        client.post(f"/api/v1/runs/{r2['id']}/parameters", json={"name": "learning_rate", "value": "0.1"}, headers=headers_a)
        client.post(f"/api/v1/runs/{r2['id']}/metrics", json={"name": "accuracy", "value": 0.81}, headers=headers_a)

        # Investigate with deterministic engine (use_llm=False) and save_report=True
        inv = client.post(
            f"/api/v1/intelligence/projects/{pid}/investigate",
            json={"run_a_id": r1["id"], "run_b_id": r2["id"], "use_llm": False, "save_report": True},
            headers=headers_a,
        )
        assert inv.status_code == 200, inv.text
        data = inv.json()
        assert len(data["reports"]) == 1
        assert len(data["saved_report_ids"]) == 1
        rep = data["reports"][0]

        # Verify all 6 required report fields
        assert rep["what_changed"]
        assert len(rep["affected_runs"]) == 2
        assert len(rep["evidence"]) >= 2
        assert len(rep["possible_explanations"]) >= 1
        assert len(rep["next_steps"]) >= 1
        assert len(rep["what_remains_unknown"]) >= 2
        assert rep["dataset_diff"]["csv_analyzed"] is True

        # History endpoint lists persisted report
        hist = client.get(f"/api/v1/intelligence/projects/{pid}/history", headers=headers_a)
        assert hist.status_code == 200
        assert len(hist.json()["history"]) == 1
        saved_id = hist.json()["history"][0]["saved_id"]

        # Cross-user isolation on history & delete
        assert client.get(f"/api/v1/intelligence/projects/{pid}/history", headers=headers_b).status_code == 404
        assert client.delete(f"/api/v1/intelligence/reports/{saved_id}", headers=headers_b).status_code == 404

        # Owner deletes report cleanly
        assert client.delete(f"/api/v1/intelligence/reports/{saved_id}", headers=headers_a).status_code == 200

        # Milo suggestions endpoint works for experiment & project contexts
        sugg = client.get(f"/api/v1/milo/suggestions?context_type=project&context_id={pid}", headers=headers_a)
        assert sugg.status_code == 200

        # Milo chat handles both valid project context and stale/deleted project_id gracefully (no 500)
        chat_ok = client.post(
            "/api/v1/milo/chat",
            json={
                "message": "What should I include in a strong ML baseline experiment?",
                "mode": "explain",
                "context_type": "project",
                "context_id": pid,
                "history": [],
            },
            headers=headers_a,
        )
        assert chat_ok.status_code == 200, chat_ok.text
        assert isinstance(chat_ok.json().get("reply"), str) and len(chat_ok.json()["reply"]) > 10

        chat_stale = client.post(
            "/api/v1/milo/chat",
            json={
                "message": "Summarize my workspace",
                "mode": "auto",
                "context_type": "project",
                "context_id": 9999999,
                "history": [],
            },
            headers=headers_a,
        )
        assert chat_stale.status_code == 200, chat_stale.text
        assert chat_stale.json().get("context_label") == "Workspace Overview"

        client.delete(f"/api/v1/projects/{pid}", headers=headers_a)
    finally:
        _cleanup([uid_a, uid_b], storage_keys)
