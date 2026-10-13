from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base

class Experiment(Base):

    __tablename__="experiments"
    id:Mapped[int]=mapped_column(primary_key=True)


    # One project can have multiple experiments
    project_id:Mapped[int]=mapped_column(
        ForeignKey("projects.id"),
        nullable=False
    )

    name: Mapped[str]= mapped_column(String(100), nullable=False)
    description:Mapped[str|None]=mapped_column(Text, nullable=True)
    created_at:Mapped[datetime]=mapped_column(
        DateTime,
        default=datetime.utcnow
    )

