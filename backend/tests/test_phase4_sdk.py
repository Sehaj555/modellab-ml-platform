"""Phase 4 integration tests for the installable `modellab` Python SDK."""

import uuid

import httpx
import pytest
from fastapi.testclient import TestClient

from app.database.connection import SessionLocal
from app.main import app
from app.models.stored_file import StoredFile
from app.models.user import User
from modellab import (
    AuthenticationError,
    ModelLab,
    NotFoundError,
    ValidationError,
)


def _provision_api_key():
    api = TestClient(app)
    email = f"phase4_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "TestPassword123!"
    reg = api.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    user_id = reg.json()["id"]

    login = api.post("/api/v1/auth/login", data={"username": email, "password": password})
    assert login.status_code == 200, login.text
    jwt_token = login.json()["access_token"]

    key_resp = api.post(
        "/api/v1/api-keys/",
        json={"name": "SDK Integration Key"},
        headers={"Authorization": f"Bearer {jwt_token}"},
    )
    assert key_resp.status_code == 201, key_resp.text
    return api, user_id, email, key_resp.json()["api_key"]


def _cleanup_user(user_id: int):
    db = SessionLocal()
    try:
        u = db.query(User).filter(User.id == user_id).first()
        if u:
            db.delete(u)
            db.commit()
    finally:
        db.close()


def test_sdk_end_to_end_fluent_workflow_and_failure_handling():
    api, user_id, email, api_key = _provision_api_key()
    project_id = None

    try:
        client = ModelLab(
            api_key=api_key,
            base_url="http://testserver",  # verifies auto /api/v1 normalization
            http_client=api,
        )

        # Verify identity via X-API-Key
        assert client.whoami()["email"] == email

        # Create experiment via fluent project name lookup-or-create
        experiment = client.create_experiment(
            project="SDK Customer Churn",
            name="XGBoost tuning",
            description="Automated SDK verification",
        )
        project_id = experiment.project_id

        # Calling create_experiment again with same names reuses existing experiment
        experiment_again = client.create_experiment(
            project="SDK Customer Churn",
            name="XGBoost tuning",
        )
        assert experiment_again.id == experiment.id

        # 1. Clean run context -> auto start, idempotent param/metric, dataset v2, confusion matrix, auto complete
        with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
            assert run.status == "RUNNING"
            run.log_param("learning_rate", 0.05)
            run.log_param("learning_rate", 0.03)  # idempotent overwrite
            run.log_param("max_depth", 6)
            run.log_metric("accuracy", 0.89)
            run.log_metric("f1_score", 0.84)
            run.log_dataset("churn_dataset", version="v2")
            run.log_confusion_matrix(["Retained", "Churned"], [[84, 6], [9, 41]])
            run.log_model_version("v1.0", file_path="models/xgb_v1.json")

        details = client.get_run_details(experiment.id, run.id)
        assert details["status"] == "COMPLETED"
        assert details["task_type"] == "classification"
        assert details["parameters"]["learning_rate"] == "0.03"
        assert len(details["raw_parameters"]) == 2
        assert details["metrics"]["accuracy"] == 0.89
        assert details["metrics"]["f1_score"] == 0.84
        assert details["dataset_version"]["version_number"] == 2
        assert details["dataset_version"]["dataset_name"] == "churn_dataset"
        assert details["confusion_matrix"]["matrix"] == [[84, 6], [9, 41]]
        assert len(details["model_versions"]) == 1

        # 2. Failed run context -> exception propagates AND server marks run FAILED
        failed_run_id = None
        with pytest.raises(RuntimeError, match="Simulated OOM"):
            with experiment.start_run(model_name="BrokenNet") as bad_run:
                failed_run_id = bad_run.id
                bad_run.log_param("batch_size", 4096)
                raise RuntimeError("Simulated OOM")

        failed_details = client.get_run_details(experiment.id, failed_run_id)
        assert failed_details["status"] == "FAILED"
        assert failed_details["completed_at"] is not None

        # 3. Typed exceptions
        with pytest.raises(NotFoundError):
            client.get_project(99999999)

        with pytest.raises(ValidationError):
            with experiment.start_run(model_name="ValidationCheck") as vrun:
                vrun.log_metric("accuracy", "not-a-number")  # type: ignore[arg-type]

        bad_client = ModelLab(api_key="mlk_invalid_key", base_url="http://testserver", http_client=api)
        with pytest.raises(AuthenticationError):
            bad_client.whoami()

        if project_id:
            client.delete_project(project_id)
    finally:
        _cleanup_user(user_id)


def test_sdk_retries_transient_503_errors():
    attempts = {"count": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        attempts["count"] += 1
        if attempts["count"] < 3:
            return httpx.Response(503, json={"detail": "Temporary overload"})
        return httpx.Response(200, json={"email": "retry@modellab.ai"})

    mock_http = httpx.Client(transport=httpx.MockTransport(handler))
    sdk = ModelLab(
        api_key="mlk_test",
        base_url="https://api.example.test",
        max_retries=3,
        backoff_factor=0.01,
        http_client=mock_http,
    )
    assert sdk.whoami() == {"email": "retry@modellab.ai"}
    assert attempts["count"] == 3


def test_live_demo_script():
    import importlib.util
    from pathlib import Path

    demo_path = Path(__file__).resolve().parents[2] / "sdk" / "examples" / "live_demo.py"
    spec = importlib.util.spec_from_file_location("live_demo", demo_path)
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)

    api, user_id, _email, api_key = _provision_api_key()
    strict_http = TestClient(app, follow_redirects=False)
    storage_keys: list[str] = []
    try:
        res = mod.run_demo(
            api_key=api_key,
            base_url="http://testserver",
            project_name="Demo Verify Project",
            sleep_seconds=0.0,
            http_client=strict_http,
        )
        assert len(res["run_ids"]) == 3
        assert len(res["version_ids"]) == 2

        ws = api.get(
            f"/api/v1/projects/{res['project_id']}/workspace",
            headers={"X-API-Key": api_key},
        ).json()
        assert ws["summary"]["total_experiments"] == 2
        assert ws["summary"]["total_runs"] == 3
        for ds in ws["datasets"]:
            for v in ds.get("versions", []):
                if v.get("file_path"):
                    storage_keys.append(v["file_path"])

        api.delete(f"/api/v1/projects/{res['project_id']}", headers={"X-API-Key": api_key})
    finally:
        strict_http.close()
        db = SessionLocal()
        try:
            for key in storage_keys:
                sf = db.query(StoredFile).filter(StoredFile.storage_key == key).first()
                if sf:
                    db.delete(sf)
        finally:
            db.close()
        _cleanup_user(user_id)
