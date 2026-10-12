
# POST /projects/ -> validate request -> create project object -> save to postgresql -> return created project

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectResponse

router=APIRouter(prefix="/projects", tags=["Projects"])
@router.post('/', response_model=ProjectResponse)

def create_project(
    project:ProjectCreate,
    db:Session=Depends(get_db)
):
    new_project=Project(
        name=project.name,
        description=project.description
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project

@router.get("/", response_model=list[ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    return db.query(Project).all()