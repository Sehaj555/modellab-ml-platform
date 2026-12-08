
# POST /projects/ -> validate request -> create project object -> save to postgresql ->db.refresh() -> return created project

# basic imports
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload, joinedload

from app.database.session import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate

# imports for authentication
from app.core.dependency import get_current_user
from app.models.user import User

# imports for summary & workspace aggregation
from app.models.experiment import Experiment
from app.models.run import Run
from app.models.dataset import Dataset
from app.models.dataset_version import DatasetVersion
from app.services.cache_service import (
    TTL_SUMMARY,
    TTL_WORKSPACE,
    cache_service,
    invalidate_project_cache,
    project_summary_key,
    workspace_key,
)

router=APIRouter(
    prefix="/projects",
    tags=["Projects"]
    )

# Depends() - It is FastAPI's dependency injection mechanism

# owner_id added  (oct14,2026)
# JWT -> get_current_user() -> current_user.id -> Project(owner_id=current_user.id) -> postgresql

@router.post('/', response_model=ProjectResponse)
def create_project(
    project:ProjectCreate,
    db:Session=Depends(get_db),
    current_user: User=Depends(get_current_user)
):
    # Instantiation of Project class
    new_project=Project(
        owner_id=current_user.id,
        name=project.name,
        description=project.description
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project


# for getting all the projects
@router.get("/", response_model=list[ProjectResponse])
def get_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Project).filter(Project.owner_id == current_user.id).all()



# Eg. say we want to get project_id=1
# Query to PostgreSQL
# Project found? -> Yes - return
# Project not found? -> 404

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id:int,
    db: Session=Depends(get_db),
    current_user: User=Depends(get_current_user)
):
    # modified to retrieve all projects of one specific user
    project=db.query(Project).filter( Project.owner_id == current_user.id,Project.id==project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project

# tested and verified on http://127.0.0.1:8000/docs on oct13,2026


# PUT -> Find object -> Modify object -> commit() -> Object remains, but values change
@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id:int,
    project:ProjectUpdate,
    db:Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_project=db.query(Project).filter(
        Project.id==project_id,  Project.owner_id == current_user.id
        ).first()

    if not existing_project:
        raise HTTPException(status_code=404, detail="Project not found")
    existing_project.name=project.name
    existing_project.description=project.description

    db.commit()
    db.refresh(existing_project)
    invalidate_project_cache(current_user.id, project_id)

    return existing_project


# DELETE -> Find object -> delete(object) -> commit() -> Object is removed
@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session=Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project=db.query(Project).filter(
        Project.id==project_id,
        Project.owner_id == current_user.id
        ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()
    invalidate_project_cache(current_user.id, project_id)

    return {"message":"Project deleted successfully"}


# Summary endpoint

@router.get("/{project_id}/summary")
def get_project_summary(
    project_id:int,
    db:Session=Depends(get_db),
    current_user:User=Depends(get_current_user)
):
    cache_key = project_summary_key(current_user.id, project_id)
    cached = cache_service.get_json(cache_key)
    if cached is not None:
        return cached

    # #############################################
    # Verify project ownership
    project=db.query(Project).filter(Project.id==project_id, Project.owner_id==current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    # #############################################

    # Get total experiments
    total_experiments=db.query(Experiment).filter(Experiment.project_id==project_id).count()

    # Get total runs
    total_runs=(db.query(Run).join(Experiment, Run.experiment_id==Experiment.id).filter(
        Experiment.project_id==project_id
    ).count())

    # Get completed runs
    completed_runs=(db.query(Run).join(Experiment, Run.experiment_id==Experiment.id).filter(
        Experiment.project_id==project_id,
        Run.status=="COMPLETED"
    ).count())

    # Get running runs
    running_runs=(db.query(Run).join(Experiment, Run.experiment_id==Experiment.id).filter(
        Experiment.project_id==project_id,
        Run.status=="RUNNING"
    ).count())

    payload = {
        "project_id": project_id,
        "project_name": project.name,
        "total_experiments": total_experiments,
        "total_runs": total_runs,
        "completed_runs": completed_runs,
        "running_runs": running_runs
    }
    cache_service.set_json(cache_key, payload, ttl=TTL_SUMMARY)
    return payload


@router.get("/{project_id}/workspace")
def get_project_workspace(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Aggregated workspace payload for the Orbital Universe & Project Analytics.
    Returns real project, datasets + versions, experiments, runs (with parameters,
    metrics, model versions, dataset version), and computed summary metrics in one call.
    """
    cache_key = workspace_key(current_user.id, project_id)
    cached = cache_service.get_json(cache_key)
    if cached is not None:
        return cached
    project = (
        db.query(Project)
        .options(
            selectinload(Project.datasets).selectinload(Dataset.versions),
            selectinload(Project.experiments)
            .selectinload(Experiment.runs)
            .options(
                selectinload(Run.parameters),
                selectinload(Run.metrics),
                selectinload(Run.model_versions),
                joinedload(Run.dataset_version).joinedload(DatasetVersion.dataset),
            ),
        )
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    datasets_payload = []
    for ds in project.datasets:
        versions = sorted(ds.versions, key=lambda v: v.version_number, reverse=True)
        datasets_payload.append({
            "id": ds.id,
            "project_id": ds.project_id,
            "name": ds.name,
            "description": ds.description,
            "file_path": ds.file_path,
            "versions": [
                {
                    "id": v.id,
                    "dataset_id": v.dataset_id,
                    "dataset_name": ds.name,
                    "version_number": v.version_number,
                    "change_description": v.change_description,
                    "file_path": v.file_path,
                    "file_hash": v.file_hash,
                    "file_size": v.file_size,
                    "created_at": v.created_at.isoformat() if v.created_at else None,
                }
                for v in versions
            ],
        })

    experiments_payload = []
    all_runs_payload = []
    metric_counts: dict[str, int] = {}

    for exp in sorted(project.experiments, key=lambda e: e.id):
        exp_runs_serialized = []
        for r in sorted(exp.runs, key=lambda run_item: run_item.id):
            metrics_map = {m.name: m.value for m in r.metrics}
            params_map = {p.name: p.value for p in r.parameters}
            for m_name in metrics_map:
                metric_counts[m_name] = metric_counts.get(m_name, 0) + 1

            duration_seconds = None
            if r.started_at and r.completed_at:
                duration_seconds = max(0.0, (r.completed_at - r.started_at).total_seconds())

            dv = r.dataset_version
            dataset_info = None
            if dv:
                dataset_info = {
                    "id": dv.id,
                    "dataset_id": dv.dataset_id,
                    "dataset_name": dv.dataset.name if dv.dataset else None,
                    "version_number": dv.version_number,
                    "change_description": dv.change_description,
                    "file_hash": dv.file_hash,
                    "file_size": dv.file_size,
                }

            cm = None
            if getattr(r, "confusion_matrix_json", None):
                try:
                    cm = json.loads(r.confusion_matrix_json)
                except (ValueError, TypeError):
                    cm = None

            run_dict = {
                "id": r.id,
                "experiment_id": exp.id,
                "experiment_name": exp.name,
                "model_name": r.model_name,
                "status": r.status,
                "task_type": getattr(r, "task_type", None),
                "confusion_matrix": cm,
                "dataset_version_id": r.dataset_version_id,
                "dataset_version": dataset_info,
                "started_at": r.started_at.isoformat() if r.started_at else None,
                "completed_at": r.completed_at.isoformat() if r.completed_at else None,
                "duration_seconds": duration_seconds,
                "metrics": metrics_map,
                "raw_metrics": [{"id": m.id, "name": m.name, "value": m.value} for m in r.metrics],
                "parameters": params_map,
                "raw_parameters": [{"id": p.id, "name": p.name, "value": p.value} for p in r.parameters],
                "model_versions": [
                    {
                        "id": mv.id,
                        "version": mv.version,
                        "model_name": mv.model_name,
                        "file_path": mv.file_path,
                        "created_at": mv.created_at.isoformat() if mv.created_at else None,
                    }
                    for mv in r.model_versions
                ],
            }
            exp_runs_serialized.append(run_dict)
            all_runs_payload.append(run_dict)

        experiments_payload.append({
            "id": exp.id,
            "project_id": exp.project_id,
            "name": exp.name,
            "description": exp.description,
            "created_at": exp.created_at.isoformat() if exp.created_at else None,
            "run_count": len(exp_runs_serialized),
            "runs": exp_runs_serialized,
        })

    # Choose primary metric (prefer accuracy, f1, r2, else most frequent non-loss metric)
    preferred_order = ["accuracy", "val_accuracy", "f1_score", "f1", "roc_auc", "r2"]
    primary_metric = None
    lower_map = {k.lower(): k for k in metric_counts}
    for pref in preferred_order:
        if pref in lower_map:
            primary_metric = lower_map[pref]
            break
    if not primary_metric and metric_counts:
        non_loss = [k for k in metric_counts if "loss" not in k.lower()]
        pool = non_loss if non_loss else list(metric_counts.keys())
        primary_metric = max(pool, key=lambda k: metric_counts[k])

    primary_vals = []
    best_run = None
    best_val = None
    is_lower_better = bool(primary_metric and "loss" in primary_metric.lower())

    for r in all_runs_payload:
        if primary_metric and primary_metric in r["metrics"]:
            val = float(r["metrics"][primary_metric])
            primary_vals.append(val)
            if best_val is None or (val < best_val if is_lower_better else val > best_val):
                best_val = val
                best_run = r

    completed_runs = sum(1 for r in all_runs_payload if r["status"] == "COMPLETED")
    running_runs = sum(1 for r in all_runs_payload if r["status"] == "RUNNING")
    pending_runs = sum(1 for r in all_runs_payload if r["status"] == "PENDING")
    failed_runs = sum(1 for r in all_runs_payload if r["status"] == "FAILED")
    durations = [r["duration_seconds"] for r in all_runs_payload if r["duration_seconds"] is not None]
    avg_duration_seconds = (sum(durations) / len(durations)) if durations else None

    payload = {
        "project": {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "created_at": project.created_at.isoformat() if project.created_at else None,
        },
        "summary": {
            "total_experiments": len(experiments_payload),
            "total_runs": len(all_runs_payload),
            "completed_runs": completed_runs,
            "running_runs": running_runs,
            "pending_runs": pending_runs,
            "failed_runs": failed_runs,
            "avg_duration_seconds": avg_duration_seconds,
            "primary_metric_name": primary_metric,
            "best_metric_value": best_val,
            "avg_metric_value": (sum(primary_vals) / len(primary_vals)) if primary_vals else None,
            "best_run_id": best_run["id"] if best_run else None,
            "best_model_name": best_run["model_name"] if best_run else None,
            "available_metrics": sorted(metric_counts.keys()),
        },
        "datasets": datasets_payload,
        "experiments": experiments_payload,
        "runs": sorted(all_runs_payload, key=lambda x: x["id"], reverse=True),
    }
    cache_service.set_json(cache_key, payload, ttl=TTL_WORKSPACE)
    return payload


