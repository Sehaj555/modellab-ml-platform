from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.exc import IntegrityError

from app.database.base import Base

from sqlalchemy.orm import relationship


class Dataset(Base):
    __tablename__ = "datasets"

    id: Mapped[int] = mapped_column(primary_key=True)

    # One project can have multiple datasets
    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id"),
        nullable=False
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    file_path: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    versions = relationship(
    "DatasetVersion",
    back_populates="dataset",
    cascade="all, delete-orphan"
    )