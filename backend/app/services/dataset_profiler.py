"""
Real CSV dataset statistical profiling & version comparison service.
Shared by Dataset Versions API and the Experiment Intelligence Engine.
Never fabricates statistics — reads strictly from validated CSV files inside storage/datasets.
"""

from __future__ import annotations

import csv
import io
import math
from collections import Counter
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATASET_STORAGE_ROOT = (PROJECT_ROOT / "storage" / "datasets").resolve()


def resolve_dataset_csv_path(relative_file_path: str | None) -> Path | None:
    if not relative_file_path:
        return None
    candidate = (PROJECT_ROOT / relative_file_path).resolve()
    if not candidate.is_relative_to(DATASET_STORAGE_ROOT):
        return None
    if not candidate.is_file():
        return None
    return candidate


def _try_float(val: str) -> float | None:
    try:
        num = float(val)
        if math.isfinite(num):
            return num
        return None
    except (ValueError, TypeError):
        return None


def profile_csv_file(file_path: Path) -> dict[str, Any]:
    """
    Analyze a CSV file from disk and return real row counts, missing values,
    duplicates, numeric summary statistics, and categorical/class value distributions.
    """
    return profile_csv_bytes(file_path.read_bytes())


def profile_csv_bytes(raw_bytes: bytes) -> dict[str, Any]:
    """
    Analyze raw UTF-8 CSV bytes (from S3/R2, PostgreSQL stored_files, or disk)
    and return real dataset quality and distribution statistics.
    """
    decoded = raw_bytes.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(decoded))
    if not reader.fieldnames:
        raise ValueError("CSV header is missing")
    columns = list(reader.fieldnames)
    rows = list(reader)

    row_count = len(rows)
    missing_values: dict[str, int] = {}
    column_profiles: dict[str, dict[str, Any]] = {}

    # Count duplicates
    seen = set()
    duplicate_rows = 0
    for row in rows:
        tup = tuple(row.get(col, "") for col in columns)
        if tup in seen:
            duplicate_rows += 1
        else:
            seen.add(tup)

    # Profile each column
    for col in columns:
        raw_vals = [(row.get(col) or "").strip() for row in rows]
        non_empty = [v for v in raw_vals if v != ""]
        missing_count = row_count - len(non_empty)
        missing_values[col] = missing_count
        missing_rate = round(missing_count / row_count, 4) if row_count > 0 else 0.0

        # Attempt numeric parse
        numeric_vals = [_try_float(v) for v in non_empty]
        valid_nums = [v for v in numeric_vals if v is not None]
        is_numeric = len(non_empty) > 0 and (len(valid_nums) / len(non_empty)) >= 0.9

        counts = Counter(non_empty)
        unique_count = len(counts)

        if is_numeric and unique_count > 12:
            n = len(valid_nums)
            mean_val = sum(valid_nums) / n
            variance = sum((x - mean_val) ** 2 for x in valid_nums) / n
            std_val = math.sqrt(variance)
            column_profiles[col] = {
                "kind": "numeric",
                "missing_count": missing_count,
                "missing_rate": missing_rate,
                "unique_count": unique_count,
                "mean": round(mean_val, 5),
                "std": round(std_val, 5),
                "min": round(min(valid_nums), 5),
                "max": round(max(valid_nums), 5),
            }
        else:
            # Categorical or discrete (including class labels like 0/1 or text classes)
            top_items = counts.most_common(12)
            total_non_empty = max(1, len(non_empty))
            proportions = {
                k: round(cnt / total_non_empty, 4) for k, cnt in top_items
            }
            profile: dict[str, Any] = {
                "kind": "categorical" if not is_numeric else "discrete_numeric",
                "missing_count": missing_count,
                "missing_rate": missing_rate,
                "unique_count": unique_count,
                "top_counts": {k: cnt for k, cnt in top_items},
                "proportions": proportions,
            }
            if is_numeric and valid_nums:
                n = len(valid_nums)
                mean_val = sum(valid_nums) / n
                profile["mean"] = round(mean_val, 5)
            column_profiles[col] = profile

    return {
        "columns": columns,
        "row_count": row_count,
        "missing_values": missing_values,
        "duplicate_rows": duplicate_rows,
        "column_profiles": column_profiles,
    }


def compare_csv_profiles(profile_a: dict[str, Any], profile_b: dict[str, Any]) -> dict[str, Any]:
    """
    Compute structured deltas between two CSV profiles:
    schema changes, missingness changes, numeric feature mean/std shifts,
    and categorical/class proportion shifts.
    """
    cols_a = set(profile_a["columns"])
    cols_b = set(profile_b["columns"])
    shared = sorted(cols_a & cols_b)

    missing_deltas: dict[str, int] = {}
    distribution_shifts: list[dict[str, Any]] = []

    for col in shared:
        ma = profile_a["missing_values"].get(col, 0)
        mb = profile_b["missing_values"].get(col, 0)
        if ma != mb:
            missing_deltas[col] = mb - ma

        pa = profile_a["column_profiles"].get(col, {})
        pb = profile_b["column_profiles"].get(col, {})

        if pa.get("kind") == "numeric" and pb.get("kind") == "numeric":
            mean_a = pa.get("mean", 0.0)
            mean_b = pb.get("mean", 0.0)
            std_a = pa.get("std", 0.0)
            delta = round(mean_b - mean_a, 5)
            # Standardized shift (z-shift) or relative shift
            norm_shift = abs(delta) / std_a if std_a > 1e-9 else (abs(delta) / max(abs(mean_a), 1e-9) if abs(delta) > 0 else 0.0)
            if norm_shift >= 0.15:
                distribution_shifts.append({
                    "column": col,
                    "kind": "numeric",
                    "mean_a": mean_a,
                    "mean_b": mean_b,
                    "std_a": std_a,
                    "std_b": pb.get("std", 0.0),
                    "mean_delta": delta,
                    "standardized_shift": round(norm_shift, 3),
                    "severity": "high" if norm_shift >= 0.5 else "moderate",
                })
        elif "proportions" in pa and "proportions" in pb:
            props_a = pa["proportions"]
            props_b = pb["proportions"]
            all_keys = sorted(set(props_a.keys()) | set(props_b.keys()))
            if len(all_keys) <= 25:
                max_shift = 0.0
                class_deltas = {}
                for k in all_keys:
                    va = props_a.get(k, 0.0)
                    vb = props_b.get(k, 0.0)
                    diff = round(vb - va, 4)
                    class_deltas[k] = {"version_a": va, "version_b": vb, "delta": diff}
                    max_shift = max(max_shift, abs(diff))
                if max_shift >= 0.04:
                    distribution_shifts.append({
                        "column": col,
                        "kind": pa.get("kind", "categorical"),
                        "max_proportion_shift": round(max_shift, 4),
                        "classes": class_deltas,
                        "severity": "high" if max_shift >= 0.12 else "moderate",
                    })

    distribution_shifts.sort(
        key=lambda item: item.get("max_proportion_shift", item.get("standardized_shift", 0)),
        reverse=True,
    )

    return {
        "missing_deltas": missing_deltas,
        "distribution_shifts": distribution_shifts,
    }
