from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependency import get_current_user
from app.models.user import User
from app.services.milo.assistant import chat_with_milo, get_milo_suggestions


router = APIRouter(
    prefix="/milo",
    tags=["Milo Companion"],
)


class MiloMessageItem(BaseModel):
    role: str
    content: str


class MiloChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2500)
    mode: str = "auto"  # explain | investigate | recommend | connect | auto
    context_type: str = "global"  # global | project | experiment | run | dataset | paper
    context_id: int | None = None
    history: list[MiloMessageItem] = Field(default_factory=list)


@router.post("/chat")
def milo_chat(
    request: MiloChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return chat_with_milo(
        db=db,
        owner_id=current_user.id,
        message=request.message,
        mode=request.mode,
        context_type=request.context_type,
        context_id=request.context_id,
        history=[m.model_dump() for m in request.history],
    )


@router.get("/suggestions")
def milo_suggestions(
    context_type: str = Query("global"),
    context_id: int | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return {
        "suggestions": get_milo_suggestions(
            db=db,
            owner_id=current_user.id,
            context_type=context_type,
            context_id=context_id,
        )
    }
