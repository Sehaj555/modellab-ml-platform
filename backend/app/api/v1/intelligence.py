from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.dependency import get_current_user
from app.database.session import get_db
from app.models.investigation_report import InvestigationReport
from app.models.project import Project
from app.models.user import User
from app.services.intelligence.engine import (
    investigate_project,
    list_investigation_history,
    persist_investigation_reports,
)


router = APIRouter(
    prefix="/intelligence",
    tags=["Experiment Intelligence"],
)


class InvestigateRequest(BaseModel):
    run_a_id: int | None = None
    run_b_id: int | None = None
    use_llm: bool = True
    save_report: bool = True


@router.get("/projects/{project_id}")
def get_project_investigations(
    project_id: int,
    run_a_id: int | None = Query(None),
    run_b_id: int | None = Query(None),
    use_llm: bool = Query(True),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return investigate_project(
            db=db,
            project_id=project_id,
            owner_id=current_user.id,
            run_a_id=run_a_id,
            run_b_id=run_b_id,
            use_llm=use_llm,
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/projects/{project_id}/investigate")
def post_project_investigation(
    project_id: int,
    payload: InvestigateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        result = investigate_project(
            db=db,
            project_id=project_id,
            owner_id=current_user.id,
            run_a_id=payload.run_a_id,
            run_b_id=payload.run_b_id,
            use_llm=payload.use_llm,
        )
        saved_ids: list[int] = []
        if payload.save_report and result.get("reports"):
            saved_ids = persist_investigation_reports(
                db=db,
                owner_id=current_user.id,
                project_id=project_id,
                result=result,
            )
        result["saved_report_ids"] = saved_ids
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/projects/{project_id}/history")
def get_project_investigation_history(
    project_id: int,
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return {
        "project_id": project_id,
        "history": list_investigation_history(db, current_user.id, project_id, limit=limit),
    }


@router.delete("/reports/{report_id}")
def delete_saved_investigation_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    record = (
        db.query(InvestigationReport)
        .filter(
            InvestigationReport.id == report_id,
            InvestigationReport.owner_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Investigation report not found")
    db.delete(record)
    db.commit()
    return {"message": "Investigation report deleted successfully"}
