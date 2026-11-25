from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class ResearchKeyPoint(Base):
    __tablename__ = "research_key_points"

    id: Mapped[int] = mapped_column(primary_key=True)

    document_id: Mapped[int] = mapped_column(
        ForeignKey("research_documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    heading: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    page_number: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    position: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    document = relationship(
        "ResearchDocument",
        back_populates="key_points"
    )