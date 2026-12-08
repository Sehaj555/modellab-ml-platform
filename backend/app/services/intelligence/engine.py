"""
Experiment Intelligence Engine
Investigates real relationships across:
Dataset Versions -> Preprocessing/Parameters -> Experiments -> Runs -> Metrics.

Strict scientific principles:
1. Never fabricates metrics, runs, or dataset shifts.
2. Computes deterministic statistical evidence from PostgreSQL + stored CSV files first.
3. Never claims causation without controlled experimental evidence — explicitly frames
   coinciding changes as correlations/hypotheses worth investigating.
"""

from __future__ import annotations

import json
import os
from collections import defaultdict
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, selectinload, joinedload
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate

from app.models.project import Project
from app.models.experiment import Experiment
from app.models.run import Run
from app.models.dataset_version import DatasetVersion
from app.models.investigation_report import InvestigationReport
from app.services.dataset_profiler import (
    DATASET_STORAGE_ROOT,
    profile_csv_bytes,
    compare_csv_profiles,
)
from app.services.storage_service import read_bytes

BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=BASE_DIR / ".env")


class SynthesizedExplanation(BaseModel):
    possible_explanations: list[str] = Field(
        description="2-3 cautious hypotheses using correlational language (never claiming unproven causation)"
    )
    next_steps: list[str] = Field(
        description="2-3 concrete, evidence-backed next experiments or diagnostic checks"
    )


_synthesis_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        (
            "You are ModelLab's Experiment Intelligence Engine. "
            "You analyze verified evidence from ML experiment runs, hyperparameters, and CSV dataset version diffs. "
            "CRITICAL RULES:\n"
            "1. Use ONLY the provided evidence. Never invent metrics, columns, or parameters.\n"
            "2. NEVER claim causation without controlled experimental proof. Say 'coincides with', "
            "'correlates with', or 'may contribute to'.\n"
            "3. Keep explanations crisp, technical, and helpful for an ML researcher.\n"
            "4. Suggest specific controlled ablation or diagnostic next steps."
        ),
    ),
    (
        "human",
        "Structured observation:\n{observation}\n\nGenerate cautious possible_explanations and concrete next_steps.",
    ),
])


def _fmt_metric(name: str, val: float) -> str:
    lower = name.lower()
    if any(k in lower for k in ("acc", "f1", "auc", "precision", "recall")) and 0 <= val <= 1:
        return f"{val * 100:.2f}%"
    return f"{val:.4f}" if abs(val) < 10 else f"{val:.2f}"


def _choose_primary_metric(runs: list[Run]) -> str | None:
    counts: dict[str, int] = defaultdict(int)
    for r in runs:
        for m in r.metrics:
            counts[m.name] += 1
    if not counts:
        return None
    lower_map = {k.lower(): k for k in counts}
    for pref in ("accuracy", "val_accuracy", "f1_score", "f1", "roc_auc", "r2"):
        if pref in lower_map:
            return lower_map[pref]
    non_loss = [k for k in counts if "loss" not in k.lower()]
    pool = non_loss or list(counts.keys())
    return max(pool, key=lambda k: counts[k])


def _diff_params(run_a: Run, run_b: Run) -> dict[str, Any]:
    pa = {p.name: p.value for p in run_a.parameters}
    pb = {p.name: p.value for p in run_b.parameters}
    changed = {}
    added = {}
    removed = {}
    for k in sorted(set(pa) | set(pb)):
        if k in pa and k in pb:
            if pa[k] != pb[k]:
                changed[k] = {"from": pa[k], "to": pb[k]}
        elif k in pb:
            added[k] = pb[k]
        else:
            removed[k] = pa[k]
    return {"changed": changed, "added": added, "removed": removed}


def _diff_datasets(
    db: Session,
    dv_a: DatasetVersion | None,
    dv_b: DatasetVersion | None,
) -> dict[str, Any] | None:
    if not dv_a or not dv_b or dv_a.id == dv_b.id:
        return None

    result: dict[str, Any] = {
        "dataset_a": f"{dv_a.dataset.name if dv_a.dataset else 'Dataset'} v{dv_a.version_number}",
        "dataset_b": f"{dv_b.dataset.name if dv_b.dataset else 'Dataset'} v{dv_b.version_number}",
        "same_dataset": dv_a.dataset_id == dv_b.dataset_id,
        "change_description_b": dv_b.change_description,
        "csv_analyzed": False,
        "row_delta": None,
        "added_columns": [],
        "removed_columns": [],
        "missing_deltas": {},
        "distribution_shifts": [],
    }

    bytes_a = read_bytes(
        db,
        storage_key=dv_a.file_path,
        legacy_local_path=dv_a.file_path,
        allowed_root=DATASET_STORAGE_ROOT,
    )
    bytes_b = read_bytes(
        db,
        storage_key=dv_b.file_path,
        legacy_local_path=dv_b.file_path,
        allowed_root=DATASET_STORAGE_ROOT,
    )
    if bytes_a and bytes_b:
        try:
            prof_a = profile_csv_bytes(bytes_a)
            prof_b = profile_csv_bytes(bytes_b)
            comp = compare_csv_profiles(prof_a, prof_b)
            cols_a, cols_b = set(prof_a["columns"]), set(prof_b["columns"])
            result.update({
                "csv_analyzed": True,
                "row_count_a": prof_a["row_count"],
                "row_count_b": prof_b["row_count"],
                "row_delta": prof_b["row_count"] - prof_a["row_count"],
                "added_columns": sorted(cols_b - cols_a),
                "removed_columns": sorted(cols_a - cols_b),
                "missing_deltas": comp["missing_deltas"],
                "distribution_shifts": comp["distribution_shifts"],
            })
        except Exception:
            pass

    return result


def _enhance_with_llm(observation_text: str, fallback_explanations: list[str], fallback_steps: list[str]) -> tuple[list[str], list[str]]:
    inputs = {"observation": observation_text}
    try:
        llm = ChatGoogleGenerativeAI(
            model="gemini-3.8-flash",
            google_api_key=os.getenv("GOOGLE_API_KEY"),
            temperature=0.2,
        ).with_structured_output(SynthesizedExplanation)
        out = (_synthesis_prompt | llm).invoke(inputs)
        if out.possible_explanations and out.next_steps:
            return out.possible_explanations[:3], out.next_steps[:3]
    except Exception:
        try:
            groq = ChatGroq(
                model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
                groq_api_key=os.getenv("GROQ_API_KEY"),
                temperature=0.2,
            ).with_structured_output(SynthesizedExplanation)
            out = (_synthesis_prompt | groq).invoke(inputs)
            if out.possible_explanations and out.next_steps:
                return out.possible_explanations[:3], out.next_steps[:3]
        except Exception:
            pass
    return fallback_explanations, fallback_steps


def _run_duration(run: Run) -> float | None:
    if run.started_at and run.completed_at:
        return max(0.0, (run.completed_at - run.started_at).total_seconds())
    return None


def _build_pair_report(
    db: Session,
    run_a: Run,
    run_b: Run,
    metric_name: str,
    use_llm: bool = True,
) -> dict[str, Any]:
    metrics_a = {m.name: float(m.value) for m in run_a.metrics}
    metrics_b = {m.name: float(m.value) for m in run_b.metrics}

    val_a = metrics_a.get(metric_name)
    val_b = metrics_b.get(metric_name)
    delta = (val_b - val_a) if (val_a is not None and val_b is not None) else None
    is_loss = "loss" in metric_name.lower()
    improved = None if delta is None else (delta < 0 if is_loss else delta > 0)

    dur_a = _run_duration(run_a)
    dur_b = _run_duration(run_b)
    dur_delta = (dur_b - dur_a) if (dur_a is not None and dur_b is not None) else None

    param_diff = _diff_params(run_a, run_b)
    dataset_diff = _diff_datasets(db, run_a.dataset_version, run_b.dataset_version)
    model_changed = run_a.model_name != run_b.model_name

    # Collect concrete supporting evidence items
    evidence: list[str] = []
    if val_a is not None and val_b is not None:
        direction = "decreased" if delta < 0 else "increased"
        evidence.append(
            f"{metric_name} {direction} from {_fmt_metric(metric_name, val_a)} (Run #{run_a.id}) "
            f"to {_fmt_metric(metric_name, val_b)} (Run #{run_b.id})."
        )
    if model_changed:
        evidence.append(f"Model architecture changed from {run_a.model_name} to {run_b.model_name}.")
    if dur_a is not None and dur_b is not None:
        evidence.append(
            f"Training duration shifted from {dur_a:.1f}s (Run #{run_a.id}) to {dur_b:.1f}s (Run #{run_b.id}) ({dur_delta:+.1f}s)."
        )

    if dataset_diff:
        evidence.append(
            f"Dataset version changed from {dataset_diff['dataset_a']} to {dataset_diff['dataset_b']}."
        )
        if dataset_diff.get("change_description_b"):
            evidence.append(f"Dataset version note: \"{dataset_diff['change_description_b']}\".")
        if dataset_diff.get("csv_analyzed"):
            if dataset_diff.get("row_delta"):
                evidence.append(
                    f"Dataset row count changed from {dataset_diff['row_count_a']} to "
                    f"{dataset_diff['row_count_b']} ({dataset_diff['row_delta']:+d} rows)."
                )
            if dataset_diff.get("added_columns") or dataset_diff.get("removed_columns"):
                evidence.append(
                    f"Schema changed: +{len(dataset_diff['added_columns'])} added columns, "
                    f"-{len(dataset_diff['removed_columns'])} removed columns."
                )
            if dataset_diff.get("missing_deltas"):
                top_miss = list(dataset_diff["missing_deltas"].items())[:3]
                miss_str = ", ".join(f"{c} ({d:+d})" for c, d in top_miss)
                evidence.append(f"Missing-value counts shifted in: {miss_str}.")
            for shift in (dataset_diff.get("distribution_shifts") or [])[:3]:
                if shift["kind"] == "numeric":
                    evidence.append(
                        f"Feature '{shift['column']}' mean shifted from {shift['mean_a']} to "
                        f"{shift['mean_b']} (standardized shift {shift['standardized_shift']}σ)."
                    )
                else:
                    evidence.append(
                        f"Column '{shift['column']}' class/category distribution shifted by up to "
                        f"{shift['max_proportion_shift'] * 100:.1f} percentage points."
                    )

    for k, diff in list(param_diff["changed"].items())[:5]:
        evidence.append(f"Parameter '{k}' changed from {diff['from']} to {diff['to']}.")
    for k, val in list(param_diff["added"].items())[:3]:
        evidence.append(f"Parameter '{k}' was added in Run #{run_b.id} with value {val}.")
    for k, val in list(param_diff["removed"].items())[:3]:
        evidence.append(f"Parameter '{k}' (was {val}) is absent in Run #{run_b.id}.")

    # Deterministic cautious explanations & next steps
    fallback_explanations: list[str] = []
    fallback_steps: list[str] = []

    if dataset_diff and (dataset_diff.get("distribution_shifts") or dataset_diff.get("missing_deltas")):
        fallback_explanations.append(
            f"The {metric_name} shift between Run #{run_a.id} and Run #{run_b.id} coincides with "
            f"measured distribution or missing-value changes between {dataset_diff['dataset_a']} and {dataset_diff['dataset_b']}."
        )
        fallback_steps.append(
            f"Re-evaluate {run_a.model_name} with identical hyperparameters on both {dataset_diff['dataset_a']} "
            f"and {dataset_diff['dataset_b']} to isolate data-shift impact from training variance."
        )
    elif dataset_diff:
        fallback_explanations.append(
            f"Run #{run_a.id} and Run #{run_b.id} used different dataset versions ({dataset_diff['dataset_a']} vs "
            f"{dataset_diff['dataset_b']}), which may contribute to the observed metric change."
        )
        fallback_steps.append(
            "Compare CSV column profiles and class balance between both dataset versions in the Datasets view."
        )

    if param_diff["changed"] or param_diff["added"] or param_diff["removed"]:
        changed_keys = ", ".join(list(param_diff["changed"].keys())[:4]) or "recorded settings"
        fallback_explanations.append(
            f"Hyperparameter or preprocessing differences ({changed_keys}) coincide with the performance shift and "
            "may have altered optimization dynamics or regularization strength."
        )
        fallback_steps.append(
            f"Run a one-factor-at-a-time ablation on {changed_keys} while holding the dataset version fixed."
        )

    if model_changed:
        fallback_explanations.append(
            f"Switching architectures from {run_a.model_name} to {run_b.model_name} introduces a different inductive bias "
            "that may respond differently to the current feature set."
        )
        fallback_steps.append(
            f"Benchmark both {run_a.model_name} and {run_b.model_name} on the same dataset split and seed."
        )

    if not fallback_explanations:
        fallback_explanations.append(
            "No dataset version or logged parameter differences were recorded between these two runs; "
            "the metric shift could reflect stochastic training variance, unlogged preprocessing changes, or data split differences."
        )
        fallback_steps.append(
            "Log random seed, preprocessing steps, and link explicit dataset versions to both runs for stronger attribution."
        )

    explanations, next_steps = fallback_explanations, fallback_steps
    if use_llm and evidence:
        obs_summary = "\n".join(f"- {item}" for item in evidence)
        explanations, next_steps = _enhance_with_llm(obs_summary, fallback_explanations, fallback_steps)

    # Severity & concise headline
    severity = "info"
    if delta is not None and val_a not in (None, 0):
        rel = abs(delta) / max(abs(val_a), 1e-6)
        if not improved and rel >= 0.05:
            severity = "warning"
        elif improved and rel >= 0.03:
            severity = "positive"

    what_changed = (
        f"{metric_name.replace('_', ' ').title()} moved from {_fmt_metric(metric_name, val_a)} "
        f"to {_fmt_metric(metric_name, val_b)} between Run #{run_a.id} and Run #{run_b.id}"
        if (val_a is not None and val_b is not None)
        else f"Configuration comparison between Run #{run_a.id} and Run #{run_b.id}"
    )

    if dataset_diff and param_diff["changed"]:
        category = "Dataset + Parameter Co-Shift"
    elif dataset_diff:
        category = "Dataset Version Shift"
    elif param_diff["changed"] or param_diff["added"]:
        category = "Hyperparameter Shift"
    elif model_changed:
        category = "Architecture Change"
    else:
        category = "Unattributed Metric Variance"

    # Question 6: Explicitly articulate what remains unknown
    what_remains_unknown: list[str] = []
    changed_dimensions = sum([
        bool(dataset_diff),
        bool(param_diff["changed"] or param_diff["added"] or param_diff["removed"]),
        bool(model_changed),
    ])
    if changed_dimensions > 1:
        what_remains_unknown.append(
            "Multiple factors changed simultaneously (confounding variables); observational comparison alone cannot isolate which single change drove the metric shift."
        )
    all_param_names = {p.name.lower() for p in run_a.parameters} | {p.name.lower() for p in run_b.parameters}
    if not any(k in all_param_names for k in ("seed", "random_state", "random_seed")):
        what_remains_unknown.append(
            "No random seed or train/validation split identifier was logged, so stochastic initialization or split variance cannot be ruled out."
        )
    if not run_a.dataset_version_id or not run_b.dataset_version_id:
        what_remains_unknown.append(
            "At least one run is not linked to an explicit dataset version, leaving upstream data or preprocessing changes unverified."
        )
    elif dataset_diff and not dataset_diff.get("csv_analyzed"):
        what_remains_unknown.append(
            "Raw CSV profiles were unavailable for one or both linked dataset versions, so feature-level distribution drift could not be measured."
        )
    what_remains_unknown.append(
        "This comparison evaluates two individual runs without repeated multi-seed trials, so statistical significance has not yet been established."
    )

    return {
        "id": f"pair-{run_a.id}-{run_b.id}",
        "title": f"{category}: Run #{run_a.id} → Run #{run_b.id}",
        "category": category,
        "severity": severity,
        "metric_name": metric_name,
        "metric_delta": round(delta, 5) if delta is not None else None,
        "duration_delta_seconds": round(dur_delta, 2) if dur_delta is not None else None,
        "what_changed": what_changed,
        "affected_runs": [
            {
                "id": run_a.id,
                "experiment_id": run_a.experiment_id,
                "experiment_name": run_a.experiment.name if run_a.experiment else None,
                "model_name": run_a.model_name,
                "metric_value": val_a,
                "duration_seconds": dur_a,
                "dataset_label": f"{run_a.dataset_version.dataset.name} v{run_a.dataset_version.version_number}"
                if run_a.dataset_version and run_a.dataset_version.dataset
                else None,
            },
            {
                "id": run_b.id,
                "experiment_id": run_b.experiment_id,
                "experiment_name": run_b.experiment.name if run_b.experiment else None,
                "model_name": run_b.model_name,
                "metric_value": val_b,
                "duration_seconds": dur_b,
                "dataset_label": f"{run_b.dataset_version.dataset.name} v{run_b.dataset_version.version_number}"
                if run_b.dataset_version and run_b.dataset_version.dataset
                else None,
            },
        ],
        "evidence": evidence,
        "parameter_diff": param_diff,
        "dataset_diff": dataset_diff,
        "possible_explanations": explanations,
        "next_steps": next_steps,
        "what_remains_unknown": what_remains_unknown,
        "epistemic_note": "Observed coincidence based on recorded runs and data profiles — verify with a controlled ablation before concluding causation.",
    }


def investigate_project(
    db: Session,
    project_id: int,
    owner_id: int,
    run_a_id: int | None = None,
    run_b_id: int | None = None,
    use_llm: bool = True,
) -> dict[str, Any]:
    project = (
        db.query(Project)
        .options(
            selectinload(Project.experiments)
            .selectinload(Experiment.runs)
            .options(
                selectinload(Run.metrics),
                selectinload(Run.parameters),
                joinedload(Run.dataset_version).joinedload(DatasetVersion.dataset),
                joinedload(Run.experiment),
            )
        )
        .filter(Project.id == project_id, Project.owner_id == owner_id)
        .first()
    )

    if not project:
        raise ValueError("Project not found")

    all_runs: list[Run] = []
    for exp in project.experiments:
        all_runs.extend(exp.runs)
    all_runs.sort(key=lambda r: r.id)

    primary_metric = _choose_primary_metric(all_runs)
    reports: list[dict[str, Any]] = []

    if run_a_id and run_b_id:
        run_map = {r.id: r for r in all_runs}
        ra = run_map.get(run_a_id)
        rb = run_map.get(run_b_id)
        if not ra or not rb:
            raise ValueError("One or both specified runs were not found in this project.")
        metric_key = primary_metric or next(iter([m.name for m in ra.metrics]), "metric")
        reports.append(_build_pair_report(db, ra, rb, metric_key, use_llm=use_llm))
    elif primary_metric and len(all_runs) >= 2:
        scored_runs = [
            r for r in all_runs if any(m.name == primary_metric for m in r.metrics)
        ]

        # 1. Inspect largest consecutive drops or jumps (prioritizing regressions & dataset switches)
        candidates = []
        for i in range(len(scored_runs) - 1):
            ra = scored_runs[i]
            rb = scored_runs[i + 1]
            va = next(m.value for m in ra.metrics if m.name == primary_metric)
            vb = next(m.value for m in rb.metrics if m.name == primary_metric)
            diff = abs(vb - va)
            ds_switch = ra.dataset_version_id != rb.dataset_version_id and (ra.dataset_version_id or rb.dataset_version_id)
            score = diff + (0.15 if ds_switch else 0.0)
            candidates.append((score, ra, rb))

        # Also compare best run vs worst run if distinct from consecutive pairs
        if len(scored_runs) >= 3:
            sorted_by_score = sorted(
                scored_runs,
                key=lambda r: next(m.value for m in r.metrics if m.name == primary_metric),
            )
            worst_r, best_r = sorted_by_score[0], sorted_by_score[-1]
            if worst_r.id != best_r.id:
                vw = next(m.value for m in worst_r.metrics if m.name == primary_metric)
                vb = next(m.value for m in best_r.metrics if m.name == primary_metric)
                candidates.append((abs(vb - vw) + 0.05, worst_r, best_r))

        candidates.sort(key=lambda x: x[0], reverse=True)
        seen_pairs = set()
        for idx, (_, ra, rb) in enumerate(candidates):
            key = tuple(sorted((ra.id, rb.id)))
            if key in seen_pairs:
                continue
            seen_pairs.add(key)
            # Use LLM synthesis on top 2 findings to stay fast and responsive
            reports.append(_build_pair_report(db, ra, rb, primary_metric, use_llm=(use_llm and idx < 2)))
            if len(reports) >= 4:
                break

    dataset_shifts_count = sum(
        1 for rep in reports if rep.get("dataset_diff") and rep["dataset_diff"].get("distribution_shifts")
    )
    param_changes_count = sum(
        1
        for rep in reports
        if rep.get("parameter_diff")
        and (rep["parameter_diff"]["changed"] or rep["parameter_diff"]["added"])
    )

    return {
        "project_id": project.id,
        "project_name": project.name,
        "primary_metric": primary_metric,
        "total_runs_analyzed": len(all_runs),
        "summary": {
            "reports_count": len(reports),
            "dataset_shifts_detected": dataset_shifts_count,
            "parameter_changes_detected": param_changes_count,
        },
        "runs_index": [
            {
                "id": r.id,
                "experiment_name": r.experiment.name if r.experiment else None,
                "model_name": r.model_name,
                "status": r.status,
                "primary_value": next(
                    (m.value for m in r.metrics if primary_metric and m.name == primary_metric),
                    None,
                ),
            }
            for r in reversed(all_runs)
        ],
        "reports": reports,
    }


def persist_investigation_reports(
    db: Session,
    owner_id: int,
    project_id: int,
    result: dict[str, Any],
) -> list[int]:
    """Persist structured investigation reports to PostgreSQL for future inspection."""
    saved_ids: list[int] = []
    for rep in result.get("reports") or []:
        affected = rep.get("affected_runs") or []
        run_a_id = affected[0]["id"] if len(affected) > 0 else None
        run_b_id = affected[1]["id"] if len(affected) > 1 else None
        record = InvestigationReport(
            owner_id=owner_id,
            project_id=project_id,
            run_a_id=run_a_id,
            run_b_id=run_b_id,
            title=str(rep.get("title", "Investigation Report"))[:255],
            category=str(rep.get("category", "Analysis"))[:80],
            severity=str(rep.get("severity", "info"))[:24],
            primary_metric=rep.get("metric_name"),
            report_json=json.dumps(rep, default=str),
        )
        db.add(record)
        db.flush()
        saved_ids.append(record.id)
    if saved_ids:
        db.commit()
    return saved_ids


def list_investigation_history(
    db: Session,
    owner_id: int,
    project_id: int,
    limit: int = 20,
) -> list[dict[str, Any]]:
    records = (
        db.query(InvestigationReport)
        .filter(
            InvestigationReport.owner_id == owner_id,
            InvestigationReport.project_id == project_id,
        )
        .order_by(InvestigationReport.created_at.desc())
        .limit(min(max(limit, 1), 100))
        .all()
    )
    items: list[dict[str, Any]] = []
    for rec in records:
        try:
            report_body = json.loads(rec.report_json)
        except (ValueError, TypeError):
            report_body = {}
        items.append({
            "saved_id": rec.id,
            "project_id": rec.project_id,
            "run_a_id": rec.run_a_id,
            "run_b_id": rec.run_b_id,
            "title": rec.title,
            "category": rec.category,
            "severity": rec.severity,
            "primary_metric": rec.primary_metric,
            "created_at": rec.created_at.isoformat() if rec.created_at else None,
            "report": report_body,
        })
    return items
