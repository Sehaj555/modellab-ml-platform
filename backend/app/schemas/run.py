from datetime import datetime
import json
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, field_validator


class ConfusionMatrixPayload(BaseModel):
    labels: list[str]
    matrix: list[list[int | float]]


class RunCreate(BaseModel):
    model_name: str
    dataset_version_id: int | None = None
    task_type: str | None = None
    confusion_matrix: ConfusionMatrixPayload | None = None


class RunUpdate(BaseModel):
    model_name: str | None = None
    status: Literal["PENDING", "RUNNING", "COMPLETED", "FAILED"] | None = None
    dataset_version_id: int | None = None
    task_type: str | None = None
    confusion_matrix: ConfusionMatrixPayload | None = None


class RunDatasetVersionResponse(BaseModel):
    id: int
    version_number: int
    change_description: str | None = None
    file_hash: str | None = None
    file_size: int | None = None

    model_config = ConfigDict(from_attributes=True)


class RunResponse(BaseModel):
    id: int
    experiment_id: int
    model_name: str
    status: str
    task_type: str | None = None
    confusion_matrix: dict[str, Any] | None = None

    dataset_version_id: int | None = None
    dataset_version: RunDatasetVersionResponse | None = None

    started_at: datetime | None = None
    completed_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

    @classmethod
    def from_orm_run(cls, run_obj) -> "RunResponse":
        cm = None
        raw_cm = getattr(run_obj, "confusion_matrix_json", None)
        if raw_cm:
            try:
                cm = json.loads(raw_cm)
            except (ValueError, TypeError):
                cm = None
        return cls(
            id=run_obj.id,
            experiment_id=run_obj.experiment_id,
            model_name=run_obj.model_name,
            status=run_obj.status,
            task_type=getattr(run_obj, "task_type", None),
            confusion_matrix=cm,
            dataset_version_id=run_obj.dataset_version_id,
            dataset_version=run_obj.dataset_version,
            started_at=run_obj.started_at,
            completed_at=run_obj.completed_at,
        )
