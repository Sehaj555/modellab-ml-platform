"""
Celery application configuration for ModelLab background processing.

Run worker in production / Render Background Worker:
    celery -A app.celery_app:celery_app worker --loglevel=info --concurrency=2
"""

from __future__ import annotations

import os
from pathlib import Path

from celery import Celery
from dotenv import load_dotenv

_BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(dotenv_path=_BASE_DIR / ".env")
load_dotenv()

BROKER_URL = (
    os.getenv("CELERY_BROKER_URL")
    or os.getenv("REDIS_URL")
    or "redis://localhost:6379/0"
).strip()

RESULT_BACKEND = (
    os.getenv("CELERY_RESULT_BACKEND")
    or os.getenv("REDIS_URL")
    or BROKER_URL
).strip()

celery_app = Celery(
    "modellab",
    broker=BROKER_URL,
    backend=RESULT_BACKEND,
    include=["app.tasks.background_tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_time_limit=int(os.getenv("CELERY_TASK_TIME_LIMIT", "600")),
    task_soft_time_limit=int(os.getenv("CELERY_TASK_SOFT_TIME_LIMIT", "540")),
    broker_connection_retry_on_startup=True,
)


def is_celery_broker_enabled() -> bool:
    """
    Returns True when Celery dispatch over Redis broker should be attempted.
    In local dev without Redis, leave CELERY_BROKER_URL and REDIS_URL unset (or set CELERY_ENABLED=false)
    so FastAPI BackgroundTasks handles async execution without blocking HTTP requests.
    """
    flag = (os.getenv("CELERY_ENABLED") or "").strip().lower()
    if flag in ("0", "false", "no", "off"):
        return False
    if flag in ("1", "true", "yes", "on"):
        return True
    return bool((os.getenv("CELERY_BROKER_URL") or os.getenv("REDIS_URL") or "").strip())
