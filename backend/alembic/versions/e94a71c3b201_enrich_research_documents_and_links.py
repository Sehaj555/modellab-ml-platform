"""enrich research documents metadata and add links table

Revision ID: e94a71c3b201
Revises: d20189bd701f
Create Date: 2026-12-08 16:06:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e94a71c3b201"
down_revision: Union[str, Sequence[str], None] = "d20189bd701f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("research_documents", sa.Column("authors", sa.String(length=500), nullable=True))
    op.add_column("research_documents", sa.Column("publication_year", sa.Integer(), nullable=True))
    op.add_column("research_documents", sa.Column("abstract", sa.Text(), nullable=True))
    op.add_column("research_documents", sa.Column("topic_tags", sa.Text(), nullable=True))
    op.add_column("research_documents", sa.Column("ai_takeaways", sa.Text(), nullable=True))

    op.create_table(
        "research_document_links",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("document_id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=True),
        sa.Column("experiment_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["document_id"], ["research_documents.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["experiment_id"], ["experiments.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_research_document_links_document_id"),
        "research_document_links",
        ["document_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_research_document_links_project_id"),
        "research_document_links",
        ["project_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_research_document_links_experiment_id"),
        "research_document_links",
        ["experiment_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_research_document_links_experiment_id"), table_name="research_document_links")
    op.drop_index(op.f("ix_research_document_links_project_id"), table_name="research_document_links")
    op.drop_index(op.f("ix_research_document_links_document_id"), table_name="research_document_links")
    op.drop_table("research_document_links")

    op.drop_column("research_documents", "ai_takeaways")
    op.drop_column("research_documents", "topic_tags")
    op.drop_column("research_documents", "abstract")
    op.drop_column("research_documents", "publication_year")
    op.drop_column("research_documents", "authors")
