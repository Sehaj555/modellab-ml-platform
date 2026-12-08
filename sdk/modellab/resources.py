"""Fluent ExperimentHandle and RunContext abstractions for ModelLab SDK."""

from __future__ import annotations

import re
from typing import TYPE_CHECKING, Any

from modellab.exceptions import ValidationError

if TYPE_CHECKING:
    from modellab.client import ModelLab


def _parse_version_number(version: int | str) -> int:
    if isinstance(version, int):
        if version < 1:
            raise ValidationError("Dataset version number must be >= 1.")
        return version
    text = str(version).strip().lower()
    match = re.fullmatch(r"v?(\d+)", text)
    if not match:
        raise ValidationError(
            f"Invalid dataset version '{version}'. Expected an integer or string like 'v1', 'v2'."
        )
    num = int(match.group(1))
    if num < 1:
        raise ValidationError("Dataset version number must be >= 1.")
    return num


class RunContext:
    """
    Context manager representing an active ML training run.

    Automatically transitions the run:
      - __enter__ -> starts the run (RUNNING)
      - clean __exit__ -> completes the run (COMPLETED)
      - exception in block -> marks the run as FAILED and re-raises
    """

    def __init__(
        self,
        client: "ModelLab",
        project_id: int,
        experiment_id: int,
        run_data: dict[str, Any],
        auto_start: bool = True,
    ):
        self._client = client
        self.project_id = project_id
        self.experiment_id = experiment_id
        self._data = dict(run_data)
        self._auto_start = auto_start
        self._entered = False
        self._finalized = False

    @property
    def id(self) -> int:
        return int(self._data["id"])

    @property
    def status(self) -> str:
        return str(self._data.get("status", "PENDING"))

    @property
    def model_name(self) -> str:
        return str(self._data.get("model_name", ""))

    @property
    def data(self) -> dict[str, Any]:
        return dict(self._data)

    def __getitem__(self, key: str) -> Any:
        return self._data[key]

    def __enter__(self) -> "RunContext":
        self._entered = True
        if self._auto_start and self.status == "PENDING":
            self._data = self._client.start_run(self.experiment_id, self.id)
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> bool:
        if self._finalized:
            return False
        if exc_type is not None:
            try:
                if self.status in ("PENDING", "RUNNING"):
                    self._data = self._client.fail_run(self.experiment_id, self.id)
                    self._finalized = True
            except Exception:
                pass
            return False  # Never swallow user training exceptions

        if self.status == "RUNNING":
            self._data = self._client.complete_run(self.experiment_id, self.id)
            self._finalized = True
        return False

    def log_param(self, name: str, value: Any) -> dict[str, Any]:
        """Log a hyperparameter idempotently (upsert=True prevents duplicates on retry)."""
        if not name or not str(name).strip():
            raise ValidationError("Parameter name must be a non-empty string.")
        return self._client.create_parameter(
            self.id,
            name=str(name).strip(),
            value=str(value),
            upsert=True,
        )

    def log_params(self, params: dict[str, Any]) -> list[dict[str, Any]]:
        """Log multiple hyperparameters at once."""
        return [self.log_param(k, v) for k, v in params.items()]

    def log_metric(self, name: str, value: int | float) -> dict[str, Any]:
        """Log a numeric evaluation metric idempotently."""
        if not name or not str(name).strip():
            raise ValidationError("Metric name must be a non-empty string.")
        try:
            numeric = float(value)
        except (TypeError, ValueError) as exc:
            raise ValidationError(f"Metric '{name}' value must be numeric, got {value!r}.") from exc
        return self._client.create_metric(
            self.id,
            name=str(name).strip(),
            value=numeric,
            upsert=True,
        )

    def log_metrics(self, metrics: dict[str, int | float]) -> list[dict[str, Any]]:
        """Log multiple numeric metrics at once."""
        return [self.log_metric(k, v) for k, v in metrics.items()]

    def log_confusion_matrix(
        self,
        labels: list[str],
        matrix: list[list[int | float]],
    ) -> dict[str, Any]:
        """Attach a classification confusion matrix to this run."""
        if not labels or not matrix or len(matrix) != len(labels):
            raise ValidationError("Confusion matrix dimensions must match the number of labels.")
        self._data = self._client.update_run(
            self.experiment_id,
            self.id,
            confusion_matrix={"labels": [str(x) for x in labels], "matrix": matrix},
        )
        return self._data

    def log_dataset(
        self,
        dataset_name: str,
        version: int | str | None = None,
        dataset_version_id: int | None = None,
        change_description: str | None = None,
    ) -> dict[str, Any]:
        """
        Link a dataset version to this run.
        Resolves the dataset by name inside the run's project (creating it if needed)
        and links the matching version (or latest version if omitted).
        """
        if dataset_version_id is not None:
            self._data = self._client.update_run(
                self.experiment_id,
                self.id,
                dataset_version_id=dataset_version_id,
            )
            return self._data

        dataset = self._client.get_or_create_dataset(self.project_id, dataset_name)
        versions = self._client.get_dataset_versions(self.project_id, dataset["id"])

        target_version = None
        if version is not None:
            wanted_num = _parse_version_number(version)
            for v in versions:
                if int(v["version_number"]) == wanted_num:
                    target_version = v
                    break
            if target_version is None:
                # Create metadata versions sequentially until we reach wanted_num
                current_max = max((int(v["version_number"]) for v in versions), default=0)
                while current_max < wanted_num:
                    target_version = self._client.create_dataset_version(
                        self.project_id,
                        dataset["id"],
                        change_description=change_description
                        or f"Registered via Python SDK (v{current_max + 1})",
                    )
                    current_max = int(target_version["version_number"])
        else:
            if versions:
                target_version = max(versions, key=lambda v: int(v["version_number"]))
            else:
                target_version = self._client.create_dataset_version(
                    self.project_id,
                    dataset["id"],
                    change_description=change_description or "Initial version registered via SDK",
                )

        self._data = self._client.update_run(
            self.experiment_id,
            self.id,
            dataset_version_id=int(target_version["id"]),
        )
        return self._data

    def log_model_version(
        self,
        version: str,
        model_name: str | None = None,
        file_path: str | None = None,
    ) -> dict[str, Any]:
        """Register a model checkpoint artifact for this run."""
        return self._client.create_model_version(
            self.id,
            version=version,
            model_name=model_name or self.model_name,
            file_path=file_path,
        )

    def complete(self) -> dict[str, Any]:
        """Explicitly mark this run as COMPLETED."""
        self._data = self._client.complete_run(self.experiment_id, self.id)
        self._finalized = True
        return self._data

    def fail(self) -> dict[str, Any]:
        """Explicitly mark this run as FAILED."""
        self._data = self._client.fail_run(self.experiment_id, self.id)
        self._finalized = True
        return self._data


class ExperimentHandle:
    """
    Fluent experiment wrapper supporting both modern context-manager usage
    (`with experiment.start_run() as run:`) and dict-style field access (`experiment["id"]`).
    """

    def __init__(self, client: "ModelLab", project_id: int, data: dict[str, Any]):
        self._client = client
        self.project_id = project_id
        self._data = dict(data)

    @property
    def id(self) -> int:
        return int(self._data["id"])

    @property
    def name(self) -> str:
        return str(self._data.get("name", ""))

    @property
    def description(self) -> str | None:
        return self._data.get("description")

    @property
    def data(self) -> dict[str, Any]:
        return dict(self._data)

    def __getitem__(self, key: str) -> Any:
        return self._data[key]

    def get(self, key: str, default: Any = None) -> Any:
        return self._data.get(key, default)

    def start_run(
        self,
        model_name: str = "Model",
        dataset_version_id: int | None = None,
        task_type: str | None = None,
    ) -> RunContext:
        """Create a run and return a RunContext manager that starts/completes/fails automatically."""
        created = self._client.create_run(
            experiment_id=self.id,
            model_name=model_name,
            dataset_version_id=dataset_version_id,
            task_type=task_type,
        )
        return RunContext(
            client=self._client,
            project_id=self.project_id,
            experiment_id=self.id,
            run_data=created,
            auto_start=True,
        )

    def compare_runs(self) -> dict[str, Any]:
        """Fetch side-by-side run comparison for this experiment."""
        return self._client.compare_runs(self.project_id, self.id)

    def get_runs(self) -> list[dict[str, Any]]:
        """List all runs recorded under this experiment."""
        return self._client.get_runs(self.id)
