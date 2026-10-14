from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base

class Run(Base):
    __tablename__="runs"

    id:Mapped[int]= mapped_column(primary_key=True)

    # One experiment can have multiple runs
    experiment_id:Mapped[int]=mapped_column(
            ForeignKey("experiments.id"),
            nullable=False
    )

    model_name:Mapped[str]= mapped_column(
        String(100),
        nullable=False
    )

    status: Mapped[str]= mapped_column(
        String(20),
        default="PENDING",
        nullable=False
    )

    started_at:Mapped[datetime | None]=mapped_column(
        DateTime,
        nullable=True
    )

    completed_at: Mapped[datetime | None]=mapped_column(
        DateTime, 
        nullable=True
    )

    