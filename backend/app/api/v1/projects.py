
# POST /projects/ -> validate request -> create project object -> save to postgresql ->db.refresh() -> return created project

# basic imports
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate

# imports for authentication
from app.core.dependency import get_current_user
from app.models.user import User

# imports for summary - summary needs to count the expeirments and runs belonging to this project
from app.models.experiment import Experiment
from app.models.run import Run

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

    return {"message":"Project deleted successfully"}


# Summary endpoint

@router.get("/{project_id}/summary")
def get_project_summary(
    project_id:int,
    db:Session=Depends(get_db),
    current_user:User=Depends(get_current_user)
):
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

    return {
        "project_id": project_id,
        "project_name": project.name,
        "total_experiments": total_experiments,
        "total_runs": total_runs,
        "completed_runs": completed_runs,
        "running_runs": running_runs
    }

