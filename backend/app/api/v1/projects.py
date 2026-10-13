
# POST /projects/ -> validate request -> create project object -> save to postgresql ->db.refresh() -> return created project

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate

router=APIRouter(
    prefix="/projects",
    tags=["Projects"]
    )



@router.post('/', response_model=ProjectResponse)
def create_project(
    project:ProjectCreate,
    db:Session=Depends(get_db)
):
    # Instantiation of Project class
    new_project=Project(
        name=project.name,
        description=project.description
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project


# for getting all the projects
@router.get("/", response_model=list[ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    return db.query(Project).all()



# Eg. say we want to get project_id=1
# Query to PostgreSQL
# Project found? -> Yes - return
# Project not found? -> 404

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id:int,
    db: Session=Depends(get_db)
):
    project=db.query(Project).filter(Project.id==project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project

# tested and verified on http://127.0.0.1:8000/docs on oct13,2026


# PUT -> Find object -> Modify object -> commit() -> Object remains, but values change
@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id:int,
    project:ProjectUpdate,
    db:Session=Depends(get_db)
):
    existing_project=db.query(Project).filter(Project.id==project_id).first()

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
    db: Session=Depends(get_db)
):
    project=db.query(Project).filter(Project.id==project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()

    return {"message":"Project deleted successfully"}