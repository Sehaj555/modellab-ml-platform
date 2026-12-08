import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Load .env from repo root or backend directory if present
_BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=_BASE_DIR / ".env")
load_dotenv()


def _normalize_database_url(url: str | None) -> str:
    if not url:
        raise RuntimeError(
            "DATABASE_URL environment variable is not set. "
            "Configure PostgreSQL DATABASE_URL in .env or deployment settings."
        )
    # Render and some PaaS providers issue postgres:// URLs; SQLAlchemy 2 requires postgresql+psycopg://
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://") and "+psycopg" not in url and "+psycopg2" not in url:
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


DATABASE_URL = _normalize_database_url(os.getenv("DATABASE_URL"))

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
    pool_size=int(os.getenv("DB_POOL_SIZE", "5")),
    max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "10")),
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def check_db_connection() -> bool:
    """Execute a lightweight SELECT 1 probe for readiness checks."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
