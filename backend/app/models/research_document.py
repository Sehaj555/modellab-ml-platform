"""
ResearchDocument.chunks retrieves all chunks belonging to a paper.
"""
from datetime import datetime

from sqlalchemy import ForeignKey, String, DateTime, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class ResearchDocument(Base):
    __tablename__ = "research_documents"

    id: Mapped[int] = mapped_column(primary_key=True)

    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    file_path: Mapped[str] = mapped_column(
        String(500),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="PENDING",
        server_default=text("'PENDING'"),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    chunks = relationship(
        "ResearchChunk",
        back_populates="document",
        cascade="all, delete-orphan"
    )

    key_points = relationship(
        "ResearchKeyPoint",
        back_populates="document",
        cascade="all, delete-orphan"
    )