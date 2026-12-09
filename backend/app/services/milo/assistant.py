"""
Milo — Context-Aware Intelligent Research Companion
Hydrates live PostgreSQL context (project, experiment, run, dataset, paper, or global)
and responds across four core responsibilities: Explain, Investigate, Recommend, Connect.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from sqlalchemy.orm import Session, selectinload, joinedload
from langchain_core.prompts import ChatPromptTemplate

from app.models.project import Project
from app.models.experiment import Experiment
from app.models.run import Run
from app.models.dataset import Dataset
from app.models.dataset_version import DatasetVersion
from app.models.research_document import ResearchDocument
from app.models.research_document_link import ResearchDocumentLink
from app.services.intelligence.engine import investigate_project
from app.services.llm_client import invoke_text_prompt
from app.services.research_library.rag_service import retrieve_relevant_chunks

BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=BASE_DIR / ".env")


MILO_SYSTEM_PROMPT = """
You are Milo, the intelligent ML research companion inside ModelLab.

Personality:
- Friendly, curious, approachable, slightly playful, and deeply technically knowledgeable.
- Concise and structured — researchers love clarity over fluff.

Core Responsibilities:
- EXPLAIN: Clarify ML concepts, parameters, metrics, and model behaviour simply.
- INVESTIGATE: Compare runs, highlight changes across dataset versions and parameters, and explore plausible reasons.
- RECOMMEND: Suggest concrete, evidence-based next experiments or ablations.
- CONNECT: Bridge datasets, experiments, runs, and research papers in the user's workspace.

STRICT SCIENTIFIC RULES:
1. Ground every project-specific statement strictly in the provided Live Workspace Context.
2. NEVER fabricate runs, metrics, dataset statistics, or paper quotes.
3. Clearly separate:
   - **Observed**: verified metrics, parameters, dataset versions, or paper quotes present in context.
   - **Hypothesis**: plausible explanations for why results shifted ("coincides with", "correlates with", "may contribute to").
   - **Proven Conclusion**: only claim causation if a controlled single-variable ablation is present; otherwise explicitly state what remains unknown.
4. When citing a paper chunk, reference its page number.
"""


def _hydrate_context(
    db: Session,
    owner_id: int,
    context_type: str,
    context_id: int | None,
    user_message: str,
) -> tuple[str, dict[str, Any]]:
    meta: dict[str, Any] = {"context_type": context_type, "context_id": context_id}
    lines: list[str] = []

    if context_type == "run" and context_id:
        run = (
            db.query(Run)
            .join(Experiment, Run.experiment_id == Experiment.id)
            .join(Project, Experiment.project_id == Project.id)
            .options(
                selectinload(Run.metrics),
                selectinload(Run.parameters),
                joinedload(Run.dataset_version).joinedload(DatasetVersion.dataset),
                joinedload(Run.experiment),
            )
            .filter(Run.id == context_id, Project.owner_id == owner_id)
            .first()
        )
        if run:
            exp = run.experiment
            lines.append(f"ACTIVE RUN: Run #{run.id} | Model: {run.model_name} | Status: {run.status}")
            if exp:
                lines.append(f"Experiment: {exp.name} (Project #{exp.project_id})")
            if run.dataset_version:
                dv = run.dataset_version
                ds_name = dv.dataset.name if dv.dataset else "Dataset"
                lines.append(
                    f"Dataset Version: {ds_name} v{dv.version_number} "
                    f"(note: {dv.change_description or 'none'})"
                )
            metrics_str = ", ".join(f"{m.name}={m.value}" for m in run.metrics) or "none logged"
            params_str = ", ".join(f"{p.name}={p.value}" for p in run.parameters) or "none logged"
            lines.append(f"Metrics: {metrics_str}")
            lines.append(f"Parameters: {params_str}")

            # Include sibling runs in same project for comparison
            if exp:
                try:
                    inv = investigate_project(db, exp.project_id, owner_id, use_llm=False)
                    if inv["reports"]:
                        lines.append("RECENT PROJECT INVESTIGATION SIGNALS:")
                        for rep in inv["reports"][:2]:
                            lines.append(f"- {rep['what_changed']} | Evidence: {'; '.join(rep['evidence'][:3])}")
                except ValueError:
                    pass
            meta["label"] = f"Run #{run.id} ({run.model_name})"

    elif context_type == "experiment" and context_id:
        exp = (
            db.query(Experiment)
            .join(Project, Experiment.project_id == Project.id)
            .options(
                selectinload(Experiment.runs).selectinload(Run.metrics),
                selectinload(Experiment.runs).selectinload(Run.parameters),
                joinedload(Experiment.project),
            )
            .filter(Experiment.id == context_id, Project.owner_id == owner_id)
            .first()
        )
        if exp:
            lines.append(
                f"ACTIVE EXPERIMENT: {exp.name} (ID #{exp.id}) in Project '{exp.project.name if exp.project else exp.project_id}'"
            )
            if exp.description:
                lines.append(f"Description: {exp.description}")
            for r in sorted(exp.runs, key=lambda x: x.id, reverse=True)[:10]:
                m_str = ", ".join(f"{m.name}={m.value}" for m in r.metrics) or "no metrics"
                p_str = ", ".join(f"{p.name}={p.value}" for p in r.parameters) or "no params"
                lines.append(f"- Run #{r.id} ({r.model_name}, {r.status}): Metrics[{m_str}] | Params[{p_str}]")
            meta["label"] = exp.name

    elif context_type == "project" and context_id:
        try:
            inv = investigate_project(db, context_id, owner_id, use_llm=False)
            lines.append(
                f"ACTIVE PROJECT: {inv['project_name']} (ID #{inv['project_id']}) | "
                f"Total runs: {inv['total_runs_analyzed']} | Primary metric: {inv['primary_metric'] or 'none'}"
            )
            for r in inv["runs_index"][:10]:
                lines.append(
                    f"- Run #{r['id']} | Exp: {r['experiment_name']} | Model: {r['model_name']} | "
                    f"Status: {r['status']} | {inv['primary_metric'] or 'metric'}: {r['primary_value']}"
                )
            if inv["reports"]:
                lines.append("INVESTIGATION FINDINGS:")
                for rep in inv["reports"][:3]:
                    lines.append(f"- {rep['title']}: {rep['what_changed']} | {'; '.join(rep['evidence'][:3])}")

            # Linked research papers
            linked = (
                db.query(ResearchDocumentLink)
                .options(joinedload(ResearchDocumentLink.document))
                .filter(ResearchDocumentLink.project_id == context_id)
                .all()
            )
            if linked:
                lines.append("LINKED RESEARCH PAPERS:")
                for lk in linked[:5]:
                    if lk.document:
                        lines.append(f"- {lk.document.title} ({lk.document.publication_year or 'n.d.'})")
            meta["label"] = inv["project_name"]
        except ValueError:
            pass

    elif context_type == "paper" and context_id:
        doc = (
            db.query(ResearchDocument)
            .options(
                selectinload(ResearchDocument.key_points),
                selectinload(ResearchDocument.links).selectinload(ResearchDocumentLink.project),
            )
            .filter(ResearchDocument.id == context_id, ResearchDocument.owner_id == owner_id)
            .first()
        )
        if doc:
            lines.append(f"ACTIVE PAPER: {doc.title} | Authors: {doc.authors or 'unknown'} | Year: {doc.publication_year or 'n.d.'}")
            if doc.abstract:
                lines.append(f"Abstract: {doc.abstract[:700]}")
            if doc.key_points:
                lines.append("KEY POINTS:")
                for kp in sorted(doc.key_points, key=lambda x: x.position)[:5]:
                    lines.append(f"- [p.{kp.page_number}] {kp.heading}: {kp.content[:220]}")
            if doc.status == "COMPLETED" and user_message.strip():
                try:
                    chunks = retrieve_relevant_chunks(db, doc.id, user_message, top_k=3)
                    if chunks:
                        lines.append("RELEVANT PDF EXCERPTS:")
                        for ch in chunks:
                            lines.append(f"[Page {ch['page_number']}] {ch['content'][:400]}")
                except Exception:
                    pass
            meta["label"] = doc.title

    elif context_type == "dataset" and context_id:
        ds = (
            db.query(Dataset)
            .join(Project, Dataset.project_id == Project.id)
            .options(selectinload(Dataset.versions))
            .filter(Dataset.id == context_id, Project.owner_id == owner_id)
            .first()
        )
        if ds:
            lines.append(f"ACTIVE DATASET: {ds.name} — {ds.description or 'No description'}")
            for v in sorted(ds.versions, key=lambda x: x.version_number, reverse=True)[:5]:
                lines.append(f"- v{v.version_number}: {v.change_description or 'Snapshot'} (size={v.file_size})")
            meta["label"] = ds.name

    # Global fallback context
    if not lines:
        projects = db.query(Project).filter(Project.owner_id == owner_id).limit(8).all()
        papers = db.query(ResearchDocument).filter(ResearchDocument.owner_id == owner_id).limit(6).all()
        lines.append(f"USER WORKSPACE OVERVIEW: {len(projects)} projects, {len(papers)} research papers.")
        for p in projects:
            lines.append(f"- Project #{p.id}: {p.name} ({p.description or 'no description'})")
        for d in papers:
            lines.append(f"- Paper #{d.id}: {d.title} ({d.status})")
        meta["label"] = "Workspace Overview"

    return "\n".join(lines), meta


def chat_with_milo(
    db: Session,
    owner_id: int,
    message: str,
    mode: str = "auto",
    context_type: str = "global",
    context_id: int | None = None,
    history: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    context_blob, meta = _hydrate_context(db, owner_id, context_type, context_id, message)

    history_text = ""
    if history:
        recent = history[-6:]
        history_text = "\n".join(
            f"{m.get('role', 'user').upper()}: {m.get('content', '')[:500]}" for m in recent
        )

    prompt = ChatPromptTemplate.from_messages([
        ("system", MILO_SYSTEM_PROMPT),
        (
            "human",
            (
                "Requested Mode: {mode}\n\n"
                "Live Workspace Context:\n{context}\n\n"
                "Recent Conversation:\n{history}\n\n"
                "Researcher's Question:\n{message}"
            ),
        ),
    ])

    inputs = {
        "mode": mode,
        "context": context_blob,
        "history": history_text or "(new conversation)",
        "message": message,
    }

    reply = invoke_text_prompt(prompt, inputs, temperature=0.35, timeout=12.0)
    if not reply:
        q_lower = message.lower()
        extra_tip = ""
        if "baseline" in q_lower:
            extra_tip = (
                "\n\n**Strong Baseline Checklist:**\n"
                "- **Clean Dataset Version (`v1`)**: Link an explicit CSV snapshot before any augmentation.\n"
                "- **Simple Interpretable Model**: Start with Logistic Regression or RandomForest before deep tuning.\n"
                "- **Reproducibility Params**: Log `seed`/`random_state`, `max_depth`/`n_estimators`, and train/val split.\n"
                "- **Multi-Metric Eval**: Track `accuracy`, `f1_score`, `precision`, `recall`, `val_loss`, and a confusion matrix."
            )
        reply = (
            f"Here's what I see right now in **{meta.get('label', 'your workspace')}**:\n\n"
            f"{context_blob[:900]}"
            f"{extra_tip}\n\n"
            "*(Live LLM providers are temporarily rate-limited/unavailable, so I'm answering directly from your verified database context.)*"
        )

    return {
        "reply": reply,
        "mode": mode,
        "context_label": meta.get("label", "Workspace"),
    }


def get_milo_suggestions(
    db: Session,
    owner_id: int,
    context_type: str = "global",
    context_id: int | None = None,
) -> list[dict[str, str]]:
    suggestions: list[dict[str, str]] = []

    if context_type == "project" and context_id:
        try:
            inv = investigate_project(db, context_id, owner_id, use_llm=False)
            if inv["reports"]:
                top = inv["reports"][0]
                suggestions.append({
                    "id": f"inv-{top['id']}",
                    "text": f"{top['what_changed']}. Want to investigate what coincided with this shift?",
                    "prompt": f"Investigate {top['title']} and explain what evidence we have.",
                    "mode": "investigate",
                })
            elif inv["total_runs_analyzed"] == 0:
                suggestions.append({
                    "id": f"proj-empty-{context_id}",
                    "text": "You're in the project universe! Create an experiment and launch a baseline run to start tracking.",
                    "prompt": "What should I include in a strong ML baseline experiment?",
                    "mode": "recommend",
                })
        except Exception:
            pass

    elif context_type == "run" and context_id:
        suggestions.append({
            "id": f"run-tip-{context_id}",
            "text": f"Inspecting Run #{context_id}. I can explain its metrics, compare it with earlier runs, or suggest next tweaks.",
            "prompt": f"Analyze Run #{context_id} and recommend the highest-leverage next step.",
            "mode": "recommend",
        })

    elif context_type == "paper" and context_id:
        doc = (
            db.query(ResearchDocument)
            .filter(ResearchDocument.id == context_id, ResearchDocument.owner_id == owner_id)
            .first()
        )
        if doc:
            suggestions.append({
                "id": f"paper-tip-{doc.id}",
                "text": f"Reading \"{doc.title[:48]}\". Want me to connect its ideas to your active projects?",
                "prompt": f"How could the ideas in \"{doc.title}\" apply to my experiments?",
                "mode": "connect",
            })

    if not suggestions:
        suggestions.append({
            "id": "global-welcome",
            "text": "Hi! Click any experiment planet, dataset version, or paper—I can explain metrics or trace why results changed.",
            "prompt": "Summarize my current workspace and suggest what to investigate next.",
            "mode": "recommend",
        })

    return suggestions[:2]
