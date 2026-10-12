from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base

class Parameter(Base):
    __tablename__ = "parameters"

    id: Mapped[int]= mapped_column(primary_key=True)
   
    run_id: Mapped[int]= mapped_column(
        ForeignKey("runs.id"),
        nullable=False
    )

    name: Mapped[str]= mapped_column(
        String(100),
        nullable=False
    )

    value: Mapped[str]= mapped_column(
        String(255),
        nullable=False
    )