from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

from app.models.dataset_version import DatasetVersion

if TYPE_CHECKING:
    from app.models.experiment import Experiment
    from app.models.parameter import Parameter
    from app.models.metric import Metric
    from app.models.model_version import ModelVersion


class Run(Base):
    __tablename__ = "runs"

    id: Mapped[int] = mapped_column(primary_key=True)

    experiment_id: Mapped[int] = mapped_column(
        ForeignKey("experiments.id"),
        nullable=False
    )

    dataset_version_id: Mapped[int | None] = mapped_column(
    ForeignKey("dataset_versions.id", ondelete="RESTRICT"),
    nullable=True,
    index=True
    )

    model_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="PENDING",
        nullable=False
    )

    task_type: Mapped[str | None] = mapped_column(
        String(40),
        nullable=True
    )

    confusion_matrix_json: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    started_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True
    )

    experiment: Mapped["Experiment"] = relationship(
        "Experiment",
        back_populates="runs"
    )

    parameters: Mapped[list["Parameter"]] = relationship(
        "Parameter",
        back_populates="run",
        cascade="all, delete-orphan"
    )

    metrics: Mapped[list["Metric"]] = relationship(
        "Metric",
        back_populates="run",
        cascade="all, delete-orphan"
    )

    model_versions: Mapped[list["ModelVersion"]] = relationship(
        "ModelVersion",
        back_populates="run",
        cascade="all, delete-orphan"
    )

    dataset_version: Mapped["DatasetVersion | None"] = relationship(
    "DatasetVersion"
    )