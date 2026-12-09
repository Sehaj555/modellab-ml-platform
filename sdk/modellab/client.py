"""
Official ModelLab Python SDK Client.

Supports:
  - Personal API Keys (`api_key="mlk_..."` or `MODELLAB_API_KEY` env var)
  - JWT Bearer Tokens (`token="..."`)
  - Fluent context-manager tracking (`with experiment.start_run() as run:`)
  - Configurable timeouts, exponential-backoff retries, and typed exceptions
"""

from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any

import httpx

from modellab.exceptions import (
    AuthenticationError,
    ConnectionError as ModelLabConnectionError,
    ModelLabError,
    NotFoundError,
    ServerError,
    ValidationError,
)
from modellab.resources import ExperimentHandle, RunContext

RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


def _normalize_base_url(base_url: str) -> str:
    cleaned = base_url.strip().rstrip("/")
    if not cleaned.endswith("/api/v1"):
        cleaned = f"{cleaned}/api/v1"
    return cleaned


class ModelLab:
    """
    ModelLab Python SDK client.

    Quickstart:
        from modellab import ModelLab

        client = ModelLab(api_key="mlk_...", base_url="http://127.0.0.1:8000/api/v1")
        experiment = client.create_experiment(project="Customer Churn", name="XGBoost tuning")

        with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
            run.log_param("learning_rate", 0.05)
            run.log_metric("accuracy", 0.89)
            run.log_dataset("churn_dataset", version="v2")
    """

    def __init__(
        self,
        api_key: str | None = None,
        base_url: str | None = None,
        *,
        token: str | None = None,
        timeout: float = 15.0,
        max_retries: int = 3,
        backoff_factor: float = 0.4,
        http_client: httpx.Client | None = None,
    ):
        resolved_base = (
            base_url
            or os.getenv("MODELLAB_BASE_URL")
            or os.getenv("MODELLAB_API_URL")
            or "http://127.0.0.1:8000/api/v1"
        )
        self.base_url = _normalize_base_url(resolved_base)
        self.api_key = (api_key or os.getenv("MODELLAB_API_KEY") or "").strip() or None
        self.token = (token or os.getenv("MODELLAB_TOKEN") or "").strip() or None

        if not self.api_key and not self.token:
            raise AuthenticationError(
                "No credentials provided. Pass api_key='mlk_...' (or set MODELLAB_API_KEY)."
            )

        self.timeout = float(timeout)
        self.max_retries = max(0, int(max_retries))
        self.backoff_factor = max(0.0, float(backoff_factor))
        self._owns_client = http_client is None
        self._client = http_client or httpx.Client(timeout=self.timeout, follow_redirects=True)

    def close(self) -> None:
        if self._owns_client:
            self._client.close()

    def __enter__(self) -> "ModelLab":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> bool:
        self.close()
        return False

    def _headers(self) -> dict[str, str]:
        headers = {"Accept": "application/json"}
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        elif self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def _extract_error_detail(self, response: httpx.Response) -> tuple[str, Any]:
        try:
            body = response.json()
        except Exception:
            text = response.text.strip() or f"HTTP {response.status_code}"
            return text, text

        detail = body.get("detail", body) if isinstance(body, dict) else body
        if isinstance(detail, list):
            msg = "; ".join(
                str(item.get("msg", item)) if isinstance(item, dict) else str(item)
                for item in detail
            )
        else:
            msg = str(detail)
        return msg, detail

    def _raise_for_response(self, response: httpx.Response) -> None:
        code = response.status_code
        msg, detail = self._extract_error_detail(response)
        if code in (401, 403):
            raise AuthenticationError(msg, status_code=code, detail=detail)
        if code == 404:
            raise NotFoundError(msg, status_code=code, detail=detail)
        if code in (400, 409, 413, 422):
            raise ValidationError(msg, status_code=code, detail=detail)
        if code >= 500:
            raise ServerError(msg, status_code=code, detail=detail)
        raise ModelLabError(msg, status_code=code, detail=detail)

    def _request(
        self,
        method: str,
        endpoint: str,
        *,
        json: dict[str, Any] | None = None,
        params: dict[str, Any] | None = None,
        files: Any = None,
        data: dict[str, Any] | None = None,
    ) -> Any:
        url = f"{self.base_url}{endpoint if endpoint.startswith('/') else '/' + endpoint}"
        last_exc: Exception | None = None

        for attempt in range(self.max_retries + 1):
            try:
                response = self._client.request(
                    method=method,
                    url=url,
                    headers=self._headers(),
                    json=json,
                    params=params,
                    files=files,
                    data=data,
                    timeout=self.timeout,
                )
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_exc = exc
                if attempt < self.max_retries:
                    time.sleep(self.backoff_factor * (2**attempt))
                    continue
                raise ModelLabConnectionError(
                    f"Failed to connect to ModelLab API at {url}: {exc}"
                ) from exc

            if response.status_code in RETRYABLE_STATUS_CODES and attempt < self.max_retries:
                time.sleep(self.backoff_factor * (2**attempt))
                continue

            if response.status_code >= 400:
                self._raise_for_response(response)
            if response.status_code >= 300:
                raise ModelLabError(
                    f"Unexpected HTTP {response.status_code} redirect from {url}",
                    status_code=response.status_code,
                )

            if response.status_code == 204 or not response.content:
                return {}
            try:
                return response.json()
            except ValueError as exc:
                raise ModelLabError(
                    f"ModelLab API returned invalid JSON from {url}",
                    status_code=response.status_code,
                ) from exc

        raise ModelLabConnectionError(f"Request to {url} failed: {last_exc}")

    # Low-level HTTP helpers
    def get(self, endpoint: str, params: dict[str, Any] | None = None) -> Any:
        return self._request("GET", endpoint, params=params)

    def post(
        self,
        endpoint: str,
        data: dict[str, Any] | None = None,
        params: dict[str, Any] | None = None,
    ) -> Any:
        return self._request("POST", endpoint, json=data, params=params)

    def put(self, endpoint: str, data: dict[str, Any]) -> Any:
        return self._request("PUT", endpoint, json=data)

    def delete(self, endpoint: str) -> Any:
        return self._request("DELETE", endpoint)

    # Identity
    def whoami(self) -> dict[str, Any]:
        return self.get("/auth/me")

    # Projects
    def create_project(self, name: str, description: str = "") -> dict[str, Any]:
        return self.post("/projects/", {"name": name, "description": description})

    def get_projects(self) -> list[dict[str, Any]]:
        return self.get("/projects/")

    def get_project(self, project_id: int) -> dict[str, Any]:
        return self.get(f"/projects/{project_id}")

    def get_or_create_project(self, name: str, description: str = "") -> dict[str, Any]:
        target = name.strip().lower()
        for proj in self.get_projects():
            if str(proj.get("name", "")).strip().lower() == target:
                return proj
        return self.create_project(name=name.strip(), description=description)

    def update_project(self, project_id: int, name: str, description: str = "") -> dict[str, Any]:
        return self.put(f"/projects/{project_id}", {"name": name, "description": description})

    def delete_project(self, project_id: int) -> dict[str, Any]:
        return self.delete(f"/projects/{project_id}")

    def get_project_summary(self, project_id: int) -> dict[str, Any]:
        return self.get(f"/projects/{project_id}/summary")

    def get_project_workspace(self, project_id: int) -> dict[str, Any]:
        return self.get(f"/projects/{project_id}/workspace")

    # Experiments (supports both fluent project="Name" and legacy project_id=int)
    def create_experiment(
        self,
        project_id: int | None = None,
        name: str = "",
        description: str = "",
        *,
        project: str | int | None = None,
        reuse_existing: bool = True,
    ) -> ExperimentHandle:
        resolved_project_id: int
        if project is not None:
            if isinstance(project, int):
                resolved_project_id = project
            else:
                proj_obj = self.get_or_create_project(project)
                resolved_project_id = int(proj_obj["id"])
        elif project_id is not None:
            resolved_project_id = int(project_id)
        else:
            raise ValidationError("Provide either `project` (name or ID) or `project_id`.")

        clean_name = name.strip()
        if not clean_name:
            raise ValidationError("Experiment `name` must be a non-empty string.")

        if reuse_existing:
            existing_list = self.get_experiments(resolved_project_id)
            for exp in existing_list:
                if str(exp.get("name", "")).strip().lower() == clean_name.lower():
                    return ExperimentHandle(self, resolved_project_id, exp)

        created = self.post(
            f"/projects/{resolved_project_id}/experiments",
            {"name": clean_name, "description": description or None},
        )
        return ExperimentHandle(self, resolved_project_id, created)

    def get_experiments(self, project_id: int) -> list[dict[str, Any]]:
        return self.get(f"/projects/{project_id}/experiments")

    def get_experiment(self, project_id: int, experiment_id: int) -> dict[str, Any]:
        return self.get(f"/projects/{project_id}/experiments/{experiment_id}")

    def update_experiment(
        self, project_id: int, experiment_id: int, name: str, description: str = ""
    ) -> dict[str, Any]:
        return self.put(
            f"/projects/{project_id}/experiments/{experiment_id}",
            {"name": name, "description": description},
        )

    def delete_experiment(self, project_id: int, experiment_id: int) -> dict[str, Any]:
        return self.delete(f"/projects/{project_id}/experiments/{experiment_id}")

    def compare_runs(self, project_id: int, experiment_id: int) -> dict[str, Any]:
        return self.get(f"/projects/{project_id}/experiments/{experiment_id}/compare")

    # Datasets & Versions
    def create_dataset(self, project_id: int, name: str, description: str = "") -> dict[str, Any]:
        return self.post(
            f"/projects/{project_id}/datasets/",
            {"name": name, "description": description or None},
        )

    def get_datasets(self, project_id: int) -> list[dict[str, Any]]:
        return self.get(f"/projects/{project_id}/datasets/")

    def get_or_create_dataset(
        self, project_id: int, name: str, description: str = ""
    ) -> dict[str, Any]:
        target = name.strip().lower()
        for ds in self.get_datasets(project_id):
            if str(ds.get("name", "")).strip().lower() == target:
                return ds
        return self.create_dataset(project_id, name=name.strip(), description=description)

    def get_dataset_versions(self, project_id: int, dataset_id: int) -> list[dict[str, Any]]:
        return self.get(f"/projects/{project_id}/datasets/{dataset_id}/versions/")

    def create_dataset_version(
        self,
        project_id: int,
        dataset_id: int,
        change_description: str = "",
        file_path: str | None = None,
    ) -> dict[str, Any]:
        return self.post(
            f"/projects/{project_id}/datasets/{dataset_id}/versions/",
            {"change_description": change_description or None, "file_path": file_path},
        )

    def upload_dataset_version(
        self,
        project_id: int,
        dataset_id: int,
        csv_path: str | Path,
        change_description: str = "",
    ) -> dict[str, Any]:
        path = Path(csv_path)
        if not path.is_file():
            raise ValidationError(f"CSV file not found: {path}")
        with path.open("rb") as handle:
            files = {"file": (path.name, handle, "text/csv")}
            form_data = {"change_description": change_description} if change_description else None
            return self._request(
                "POST",
                f"/projects/{project_id}/datasets/{dataset_id}/versions/upload",
                files=files,
                data=form_data,
            )

    # Runs
    def create_run(
        self,
        experiment_id: int,
        model_name: str,
        dataset_version_id: int | None = None,
        task_type: str | None = None,
        confusion_matrix: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {"model_name": model_name}
        if dataset_version_id is not None:
            payload["dataset_version_id"] = dataset_version_id
        if task_type is not None:
            payload["task_type"] = task_type
        if confusion_matrix is not None:
            payload["confusion_matrix"] = confusion_matrix
        return self.post(f"/experiments/{experiment_id}/runs", payload)

    def get_runs(self, experiment_id: int) -> list[dict[str, Any]]:
        return self.get(f"/experiments/{experiment_id}/runs")

    def get_run(self, experiment_id: int, run_id: int) -> dict[str, Any]:
        return self.get(f"/experiments/{experiment_id}/runs/{run_id}")

    def get_run_details(self, experiment_id: int, run_id: int) -> dict[str, Any]:
        return self.get(f"/experiments/{experiment_id}/runs/{run_id}/details")

    def update_run(
        self,
        experiment_id: int,
        run_id: int,
        model_name: str | None = None,
        status: str | None = None,
        *,
        dataset_version_id: int | None = None,
        task_type: str | None = None,
        confusion_matrix: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {}
        if model_name is not None:
            payload["model_name"] = model_name
        if status is not None:
            payload["status"] = status
        if dataset_version_id is not None:
            payload["dataset_version_id"] = dataset_version_id
        if task_type is not None:
            payload["task_type"] = task_type
        if confusion_matrix is not None:
            payload["confusion_matrix"] = confusion_matrix
        return self.put(f"/experiments/{experiment_id}/runs/{run_id}", payload)

    def delete_run(self, experiment_id: int, run_id: int) -> dict[str, Any]:
        return self.delete(f"/experiments/{experiment_id}/runs/{run_id}")

    def start_run(self, experiment_id: int, run_id: int) -> dict[str, Any]:
        return self.post(f"/experiments/{experiment_id}/runs/{run_id}/start")

    def complete_run(self, experiment_id: int, run_id: int) -> dict[str, Any]:
        return self.post(f"/experiments/{experiment_id}/runs/{run_id}/complete")

    def fail_run(self, experiment_id: int, run_id: int) -> dict[str, Any]:
        return self.post(f"/experiments/{experiment_id}/runs/{run_id}/fail")

    # Parameters
    def create_parameter(
        self, run_id: int, name: str, value: str, *, upsert: bool = False
    ) -> dict[str, Any]:
        return self.post(
            f"/runs/{run_id}/parameters",
            {"name": name, "value": str(value)},
            params={"upsert": "true"} if upsert else None,
        )

    def get_parameters(self, run_id: int) -> list[dict[str, Any]]:
        return self.get(f"/runs/{run_id}/parameters")

    def get_parameter(self, run_id: int, parameter_id: int) -> dict[str, Any]:
        return self.get(f"/runs/{run_id}/parameters/{parameter_id}")

    def update_parameter(
        self, run_id: int, parameter_id: int, name: str, value: str
    ) -> dict[str, Any]:
        return self.put(
            f"/runs/{run_id}/parameters/{parameter_id}",
            {"name": name, "value": str(value)},
        )

    def delete_parameter(self, run_id: int, parameter_id: int) -> dict[str, Any]:
        return self.delete(f"/runs/{run_id}/parameters/{parameter_id}")

    # Metrics
    def create_metric(
        self, run_id: int, name: str, value: float, *, upsert: bool = False
    ) -> dict[str, Any]:
        return self.post(
            f"/runs/{run_id}/metrics",
            {"name": name, "value": float(value)},
            params={"upsert": "true"} if upsert else None,
        )

    def get_metrics(self, run_id: int) -> list[dict[str, Any]]:
        return self.get(f"/runs/{run_id}/metrics")

    def get_metric(self, run_id: int, metric_id: int) -> dict[str, Any]:
        return self.get(f"/runs/{run_id}/metrics/{metric_id}")

    def update_metric(
        self, run_id: int, metric_id: int, name: str, value: float
    ) -> dict[str, Any]:
        return self.put(
            f"/runs/{run_id}/metrics/{metric_id}",
            {"name": name, "value": float(value)},
        )

    def delete_metric(self, run_id: int, metric_id: int) -> dict[str, Any]:
        return self.delete(f"/runs/{run_id}/metrics/{metric_id}")

    # Model Versions
    def create_model_version(
        self,
        run_id: int,
        version: str,
        model_name: str,
        file_path: str | None = None,
    ) -> dict[str, Any]:
        return self.post(
            f"/runs/{run_id}/model-versions",
            {"version": version, "model_name": model_name, "file_path": file_path},
        )

    def get_model_versions(self, run_id: int) -> list[dict[str, Any]]:
        return self.get(f"/runs/{run_id}/model-versions")

    def get_model_version(self, run_id: int, model_version_id: int) -> dict[str, Any]:
        return self.get(f"/runs/{run_id}/model-versions/{model_version_id}")

    def update_model_version(
        self,
        run_id: int,
        model_version_id: int,
        version: str,
        model_name: str,
        file_path: str | None = None,
    ) -> dict[str, Any]:
        return self.put(
            f"/runs/{run_id}/model-versions/{model_version_id}",
            {"version": version, "model_name": model_name, "file_path": file_path},
        )

    def delete_model_version(self, run_id: int, model_version_id: int) -> dict[str, Any]:
        return self.delete(f"/runs/{run_id}/model-versions/{model_version_id}")
