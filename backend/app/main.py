import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.projects import router as projects_router
from app.api.v1.experiments import router as experiments_router
from app.api.v1.runs import router as runs_router
from app.api.v1.parameters import router as parameters_router
from app.api.v1.metrics import router as metrics_router
from app.api.v1.model_versions import router as model_versions_router
from app.api.v1.auth import router as auth_router
from app.api.v1.datasets import router as datasets_router
from app.api.v1.dataset_versions import router as dataset_versions_router
from app.api.v1.research_library import router as research_library_router
from app.api.v1.intelligence import router as intelligence_router
from app.api.v1.milo import router as milo_router
from app.api.v1.api_keys import router as api_keys_router
from app.api.v1.jobs import router as jobs_router

from app.database.connection import check_db_connection
from app.services.storage_service import get_storage_backend_name
from app.services.cache_service import cache_service
from app.models.research_key_point import ResearchKeyPoint  # noqa: F401
from app.models.research_chunk import ResearchChunk  # noqa: F401
from app.models.research_document_link import ResearchDocumentLink  # noqa: F401
from app.models.api_key import ApiKey  # noqa: F401
from app.models.stored_file import StoredFile  # noqa: F401
from app.models.background_job import BackgroundJob  # noqa: F401
from app.models.investigation_report import InvestigationReport  # noqa: F401

_BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(dotenv_path=_BASE_DIR / ".env")
load_dotenv()

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)

app = FastAPI(
    title="ModelLab API",
    version="2.0.0",
    description="ML Experiment Tracking, Dataset Versioning, Research Library & Intelligence Platform",
)


def _get_cors_origins() -> list[str]:
    env_origins = os.getenv("CORS_ORIGINS", "").strip()
    defaults = [
        "https://modellab-web.onrender.com",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    if not env_origins:
        return defaults
    parsed = [o.strip().rstrip("/") for o in env_origins.split(",") if o.strip()]
    return list(dict.fromkeys(parsed + defaults))


app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def _unhandled_exception_handler(_request, exc: Exception):
    logging.getLogger(__name__).exception("Unhandled server exception: %s", exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})

for router in (
    projects_router,
    experiments_router,
    runs_router,
    parameters_router,
    metrics_router,
    model_versions_router,
    auth_router,
    datasets_router,
    dataset_versions_router,
    research_library_router,
    intelligence_router,
    milo_router,
    api_keys_router,
    jobs_router,
):
    app.include_router(router, prefix="/api/v1")


@app.get("/")
def root():
    return {"message": "ModelLab API is running", "version": app.version}


@app.get("/health", tags=["System"])
def health_check():
    """Liveness probe for Render / load balancers."""
    return {"status": "ok", "service": "modellab-api", "version": app.version}


@app.get("/ready", tags=["System"])
def readiness_check():
    """Readiness probe verifying PostgreSQL connectivity."""
    db_ok = check_db_connection()
    payload = {
        "status": "ready" if db_ok else "degraded",
        "checks": {
            "database": "ok" if db_ok else "unavailable",
            "storage": get_storage_backend_name(),
            "redis": cache_service.check_status(),
        },
    }
    return JSONResponse(status_code=200 if db_ok else 503, content=payload)
