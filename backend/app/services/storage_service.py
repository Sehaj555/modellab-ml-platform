"""
Persistent file storage service for ModelLab.

Storage priority:
1. S3 / Cloudflare R2 object storage (when S3_BUCKET env var is set and boto3 is installed).
2. PostgreSQL `stored_files` table (BYTEA) — guaranteed non-ephemeral on Render
   and shared between the FastAPI Web Service and Celery Background Worker.
3. Read-only fallback to legacy local filesystem paths for files uploaded before
   persistent storage was enabled.
"""

from __future__ import annotations

import hashlib
import logging
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from sqlalchemy.orm import Session

from app.models.stored_file import StoredFile

logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parents[3]


def _s3_config() -> dict | None:
    bucket = (os.getenv("S3_BUCKET") or "").strip()
    if not bucket:
        return None
    return {
        "bucket": bucket,
        "endpoint_url": (os.getenv("S3_ENDPOINT_URL") or "").strip() or None,
        "region_name": (os.getenv("S3_REGION") or "auto").strip(),
        "access_key": (os.getenv("S3_ACCESS_KEY_ID") or "").strip() or None,
        "secret_key": (os.getenv("S3_SECRET_ACCESS_KEY") or "").strip() or None,
    }


def _get_s3_client(cfg: dict):
    import boto3  # optional dependency

    return boto3.client(
        "s3",
        endpoint_url=cfg["endpoint_url"],
        region_name=cfg["region_name"],
        aws_access_key_id=cfg["access_key"],
        aws_secret_access_key=cfg["secret_key"],
    )


def get_storage_backend_name() -> str:
    cfg = _s3_config()
    if cfg:
        try:
            import boto3  # noqa: F401
            return f"s3:{cfg['bucket']}"
        except ImportError:
            logger.warning("S3_BUCKET is set but boto3 is not installed; falling back to PostgreSQL storage.")
    return "postgresql"


def save_bytes(
    db: Session,
    storage_key: str,
    data: bytes,
    content_type: str = "application/octet-stream",
    mirror_local_path: Path | None = None,
) -> tuple[str, int]:
    """Persist bytes durably and return (sha256_hex, size_bytes)."""
    normalized_key = storage_key.replace("\\", "/").lstrip("/")
    sha256_hex = hashlib.sha256(data).hexdigest()
    size_bytes = len(data)

    cfg = _s3_config()
    if cfg:
        try:
            client = _get_s3_client(cfg)
            client.put_object(
                Bucket=cfg["bucket"],
                Key=normalized_key,
                Body=data,
                ContentType=content_type,
            )
        except Exception as exc:
            logger.error("S3 upload failed for %s (%s); storing in PostgreSQL fallback.", normalized_key, exc)
            _upsert_pg_blob(db, normalized_key, data, content_type, sha256_hex, size_bytes)
    else:
        _upsert_pg_blob(db, normalized_key, data, content_type, sha256_hex, size_bytes)

    if mirror_local_path is not None:
        try:
            mirror_local_path.parent.mkdir(parents=True, exist_ok=True)
            mirror_local_path.write_bytes(data)
        except OSError:
            pass

    return sha256_hex, size_bytes


def _upsert_pg_blob(
    db: Session,
    storage_key: str,
    data: bytes,
    content_type: str,
    sha256_hex: str,
    size_bytes: int,
) -> None:
    existing = db.query(StoredFile).filter(StoredFile.storage_key == storage_key).first()
    if existing:
        existing.data = data
        existing.content_type = content_type
        existing.sha256 = sha256_hex
        existing.size_bytes = size_bytes
    else:
        db.add(
            StoredFile(
                storage_key=storage_key,
                content_type=content_type,
                sha256=sha256_hex,
                size_bytes=size_bytes,
                data=data,
            )
        )
    db.flush()


def read_bytes(
    db: Session,
    storage_key: str | None,
    legacy_local_path: str | Path | None = None,
    allowed_root: Path | None = None,
) -> bytes | None:
    """Read bytes from S3 -> PostgreSQL -> optional safe legacy local path."""
    if storage_key:
        normalized_key = storage_key.replace("\\", "/").lstrip("/")
        cfg = _s3_config()
        if cfg:
            try:
                client = _get_s3_client(cfg)
                resp = client.get_object(Bucket=cfg["bucket"], Key=normalized_key)
                return resp["Body"].read()
            except Exception as exc:
                logger.warning("S3 read miss/error for %s: %s", normalized_key, exc)

        record = db.query(StoredFile).filter(StoredFile.storage_key == normalized_key).first()
        if record and record.data is not None:
            return bytes(record.data)

    if legacy_local_path:
        raw = Path(legacy_local_path)
        candidate = raw if raw.is_absolute() else (PROJECT_ROOT / raw)
        resolved = candidate.resolve()
        if allowed_root is not None:
            if not resolved.is_relative_to(allowed_root.resolve()):
                return None
        if resolved.is_file():
            return resolved.read_bytes()

    return None


def delete_stored_file(
    db: Session,
    storage_key: str | None,
    legacy_local_path: str | Path | None = None,
) -> None:
    if storage_key:
        normalized_key = storage_key.replace("\\", "/").lstrip("/")
        cfg = _s3_config()
        if cfg:
            try:
                _get_s3_client(cfg).delete_object(Bucket=cfg["bucket"], Key=normalized_key)
            except Exception:
                pass

        record = db.query(StoredFile).filter(StoredFile.storage_key == normalized_key).first()
        if record:
            db.delete(record)

    if legacy_local_path:
        try:
            raw = Path(legacy_local_path)
            candidate = raw if raw.is_absolute() else (PROJECT_ROOT / raw)
            if candidate.is_file():
                candidate.unlink()
        except OSError:
            pass


@contextmanager
def materialize_temp_file(data: bytes, suffix: str = "") -> Iterator[Path]:
    """Write bytes to a temporary file for libraries requiring a filesystem path (e.g. PyMuPDF)."""
    fd, tmp_name = tempfile.mkstemp(suffix=suffix)
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(data)
        yield tmp_path
    finally:
        try:
            if tmp_path.exists():
                tmp_path.unlink()
        except OSError:
            pass
