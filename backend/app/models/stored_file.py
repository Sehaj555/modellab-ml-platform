from datetime import datetime, timezone

from sqlalchemy import BigInteger, DateTime, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class StoredFile(Base):
    """
    Persistent binary blob store in PostgreSQL (used automatically when S3/R2
    object storage is not configured, ensuring uploaded CSVs and PDFs survive
    ephemeral filesystem restarts on Render and remain shared between the Web
    Service and Celery Background Worker).
    """

    __tablename__ = "stored_files"

    id: Mapped[int] = mapped_column(primary_key=True)
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False, unique=True, index=True)
    content_type: Mapped[str] = mapped_column(String(120), nullable=False, default="application/octet-stream")
    size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        nullable=False,
    )
