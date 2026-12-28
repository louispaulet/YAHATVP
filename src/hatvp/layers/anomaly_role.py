"""Normalize declared role and employer comparison context."""

from __future__ import annotations

import json
from typing import Any


def role_name(row: dict[str, Any]) -> str:
    """Return the declared role and employer used as comparison context."""

    role = row.get("income_type") or row.get("source_section") or ""
    raw_record = row.get("raw_record_json") or {}
    if isinstance(raw_record, str):
        try:
            raw_record = json.loads(raw_record)
        except json.JSONDecodeError:
            raw_record = {}
    employer = (
        raw_record.get("employeur", raw_record.get("employer", ""))
        if isinstance(raw_record, dict)
        else ""
    )
    return f"{str(role).strip().casefold()}|{str(employer).strip().casefold()}"
