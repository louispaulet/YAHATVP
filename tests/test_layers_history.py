"""Historical loading retains legacy Silver data beside newer Bronze data."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import polars as pl

from hatvp.layers.history import (
    _preferred_history_paths,
    history_row_count,
    history_snapshot_dates,
    load_bronze_history,
    load_registry,
)
from hatvp.storage import LocalArtifactStore
from hatvp.tables import write_table


def income_row(key: str, snapshot: str, value: float) -> dict[str, Any]:
    """Build the minimum source-shaped row accepted by the income schema."""

    return {
        "bronze_record_key": key,
        "declaration_uuid": key,
        "snapshot_date": snapshot,
        "source_section": "revenuMandatDto",
        "income_stream": "revenu_mandat",
        "income_year": "2024",
        "raw_value": str(value),
        "normalized_value": value,
    }


def write_partition(
    store: LocalArtifactStore,
    root: Path,
    layer: str,
    rows: dict[str, Any] | list[dict[str, Any]],
) -> None:
    """Write one fixture partition using the same Parquet contract as production."""

    values = rows if isinstance(rows, list) else [rows]
    source = root / f"{layer}-{values[0]['bronze_record_key']}.parquet"
    write_table(values, "incomes", source)
    store.put_file(
        f"{layer}/incomes/snapshot_date={values[0]['snapshot_date']}/data.parquet", source
    )


def test_latest_cumulative_bronze_includes_legacy_rows_once(tmp_path: Path) -> None:
    store = LocalArtifactStore(tmp_path / "store", "hatvp")
    legacy = income_row("legacy", "2025-01-01", 10.0)
    current = income_row("current", "2026-01-01", 20.0)
    cumulative = [{**legacy, "snapshot_date": "2026-01-01"}, current]

    write_partition(store, tmp_path, "silver", legacy)
    write_partition(store, tmp_path, "bronze", legacy)
    write_partition(store, tmp_path, "bronze", cumulative)
    store.put_bytes("bronze/incomes/snapshot_date=2027-01-01/README.txt", b"not data")

    history = load_bronze_history(store)

    assert {row["bronze_record_key"] for row in history["incomes"]} == {"legacy", "current"}
    assert history_snapshot_dates(history) == ("2026-01-01",)
    assert history_row_count(history) == 2
    silver = [
        f"silver/incomes/snapshot_date={date}/data.parquet" for date in ("2025-01-01", "2026-01-01")
    ]
    assert _preferred_history_paths([], silver) == [silver[-1]]


def test_load_registry_reads_latest_cumulative_partition(tmp_path: Path) -> None:
    store = LocalArtifactStore(tmp_path / "store", "hatvp")
    older = tmp_path / "older.parquet"
    latest = tmp_path / "latest.parquet"
    pl.DataFrame({"anomaly_key": ["old"], "status": ["active"]}).write_parquet(older)
    pl.DataFrame(
        {"anomaly_key": ["old", "new"], "status": ["known/reported", "active"]}
    ).write_parquet(latest)
    store.put_file("anomaly_registry/snapshot_date=2025-01-01/data.parquet", older)
    store.put_file("anomaly_registry/snapshot_date=2026-01-01/data.parquet", latest)

    registry = load_registry(store)

    values = [(row["anomaly_key"], row["status"]) for row in registry]
    assert values == [("new", "active"), ("old", "known/reported")]


def test_history_snapshot_dates_skips_missing_and_uses_source_fallback() -> None:
    history = {
        "incomes": [
            {"bronze_record_key": "missing"},
            {"snapshot_date": "2026-01-01"},
            {"source_snapshot_date": "2024-01-01"},
        ]
    }

    assert history_snapshot_dates(history) == ("2024-01-01", "2026-01-01")
