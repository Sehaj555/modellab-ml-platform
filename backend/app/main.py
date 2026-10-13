# entry point of our FastAPI backend

from fastapi import FastAPI
from app.api.v1.projects import router as projects_router
from app.api.v1.experiments import router as experiments_router

app=FastAPI(title="ModelLab API") # creating a fastapi object


app.include_router(
    projects_router,
    prefix="/api/v1"
)

app.include_router(
    experiments_router,
    prefix="/api/v1"
)

# first REST endpoint
@app.get("/")   # EG http://127.0.0.1:8000/
def root():
    return {"message":"ModelLab API is running"}

