"""
ResearchDocument.chunks retrieves all chunks belonging to a paper.
"""
from datetime import datetime

from sqlalchemy import ForeignKey, Integer, String, Text, DateTime, text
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

    authors: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    publication_year: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    abstract: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    topic_tags: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    ai_takeaways: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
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

    links = relationship(
        "ResearchDocumentLink",
        back_populates="document",
        cascade="all, delete-orphan"
    )
