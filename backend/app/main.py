# entry point of our FastAPI backend

from fastapi import FastAPI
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

from app.models.research_key_point import ResearchKeyPoint
from app.models.research_chunk import ResearchChunk

# for frontend integration
from fastapi.middleware.cors import CORSMiddleware

app=FastAPI(title="ModelLab API") # creating a fastapi object

# for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    projects_router,
    prefix="/api/v1"
)

app.include_router(
    experiments_router,
    prefix="/api/v1"
)

app.include_router(
    runs_router,
    prefix="/api/v1"
)

app.include_router(
    parameters_router,
    prefix="/api/v1"
)

app.include_router(
    metrics_router,
    prefix="/api/v1"
)

app.include_router(
    model_versions_router,
    prefix="/api/v1"
)

app.include_router(
    auth_router,
    prefix="/api/v1"
)

app.include_router(
    datasets_router,
    prefix="/api/v1"
)

app.include_router(
    dataset_versions_router,
    prefix="/api/v1"
)

app.include_router(
    research_library_router,
    prefix="/api/v1"
)

# first REST endpoint
@app.get("/")   # Eg http://127.0.0.1:8000/
def root():

    return {"message":"ModelLab API is running"}

