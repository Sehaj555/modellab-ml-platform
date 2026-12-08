"""add investigation_reports table for persisted Experiment Intelligence reports

Revision ID: h3c4d5e6f7a8
Revises: g2b3c4d5e6f7
Create Date: 2026-12-08 20:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "h3c4d5e6f7a8"
down_revision: Union[str, Sequence[str], None] = "g2b3c4d5e6f7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "investigation_reports",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("owner_id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("run_a_id", sa.Integer(), nullable=True),
        sa.Column("run_b_id", sa.Integer(), nullable=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("category", sa.String(length=80), nullable=False),
        sa.Column("severity", sa.String(length=24), nullable=False, server_default=sa.text("'info'")),
        sa.Column("primary_metric", sa.String(length=80), nullable=True),
        sa.Column("report_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_investigation_reports_owner_id"), "investigation_reports", ["owner_id"], unique=False)
    op.create_index(op.f("ix_investigation_reports_project_id"), "investigation_reports", ["project_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_investigation_reports_project_id"), table_name="investigation_reports")
    op.drop_index(op.f("ix_investigation_reports_owner_id"), table_name="investigation_reports")
    op.drop_table("investigation_reports")
