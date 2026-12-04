"""Read retained Bronze partitions for historical anomaly comparisons."""

from __future__ import annotations

from io import BytesIO
from typing import Any

import polars as pl

from ..storage import ArtifactStore

HISTORY_TABLES = ("declarations", "people", "incomes", "assets")


def load_bronze_history(store: ArtifactStore) -> dict[str, list[dict[str, Any]]]:
    """Load the latest cumulative Bronze state, falling back to legacy Silver."""

    history: dict[str, list[dict[str, Any]]] = {name: [] for name in HISTORY_TABLES}
    list_paths = getattr(store, "list_paths", None)
    if list_paths is None:
        return history
    for name in HISTORY_TABLES:
        paths = _preferred_history_paths(
            list_paths(f"bronze/{name}/"), list_paths(f"silver/{name}/")
        )
        for path in paths:
            history[name].extend(_read_partition(store, path))
    return history


def _preferred_history_paths(bronze: list[str], silver: list[str]) -> list[str]:
    """Load only the newest cumulative state, preferring Bronze on a date tie."""

    preferred = {}
    for layer, paths in (("silver", silver), ("bronze", bronze)):
        for path in paths:
            snapshot = next(
                (
                    part.partition("=")[2]
                    for part in path.split("/")
                    if part.startswith("snapshot_date=")
                ),
                None,
            )
            if path.endswith("data.parquet") and snapshot:
                if snapshot not in preferred or layer == "bronze":
                    preferred[snapshot] = path
    if preferred:
        return [preferred[max(preferred)]]
    return sorted(path for path in bronze if path.endswith("data.parquet")) or sorted(
        path for path in silver if path.endswith("data.parquet")
    )


def load_registry(store: ArtifactStore) -> list[dict[str, Any]]:
    """Load the latest cumulative registry state for lifecycle updates."""

    list_paths = getattr(store, "list_paths", None)
    if list_paths is None:
        return []
    paths = sorted(
        path for path in list_paths("anomaly_registry/") if path.endswith("data.parquet")
    )
    return _latest_registry_rows(_read_partition(store, paths[-1])) if paths else []


def _read_partition(store: ArtifactStore, path: str) -> list[dict[str, Any]]:
    """Read one Parquet object without requiring a cloud filesystem mount."""

    payload = store.read_bytes(path)
    return pl.read_parquet(BytesIO(payload)).to_dicts()


def history_snapshot_dates(history: dict[str, list[dict[str, Any]]]) -> tuple[str, ...]:
    """Return the retained snapshot range used in backfill evidence."""

    dates = {
        str(row.get("snapshot_date") or row.get("source_snapshot_date"))
        for rows in history.values()
        for row in rows
        if row.get("snapshot_date") or row.get("source_snapshot_date")
    }
    return tuple(sorted(dates))


def history_row_count(history: dict[str, list[dict[str, Any]]]) -> int:
    """Count all retained source rows for the quality/backfill report."""

    return sum(len(rows) for rows in history.values())


def _latest_registry_rows(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Collapse duplicate anomaly keys within a cumulative state partition."""

    latest: dict[str, dict[str, Any]] = {}
    for row in rows:
        key = str(row.get("anomaly_key") or row.get("anomaly_id") or "")
        if key:
            latest[key] = row
    return sorted(latest.values(), key=lambda row: str(row.get("anomaly_key")))
