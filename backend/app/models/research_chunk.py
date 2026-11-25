""" Stores extracted text chunks, page numbers and vector embeddings
    ResearchChunk.document retrieves the parent paper belonging to a chunk.

"""

from pgvector.sqlalchemy import Vector
from sqlalchemy import ForeignKey, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base

from sqlalchemy.orm import Mapped, mapped_column, relationship

class ResearchChunk(Base):
    __tablename__="research_chunks"

    id: Mapped[int] = mapped_column(primary_key=True)

    document_id : Mapped[int]=mapped_column(
        ForeignKey("research_documents.id", ondelete="CASCADE"),
        nullable=False, index=True
    )

    chunk_index:Mapped[int]=mapped_column(Integer, nullable=False)
    page_number:Mapped[int|None]=mapped_column(Integer, nullable=True)

    content:Mapped[str]=mapped_column(Text, nullable=False)
    embedding: Mapped[list[float]] = mapped_column(Vector(3072), nullable=False)

    document = relationship(
    "ResearchDocument",
    back_populates="chunks"
    )

