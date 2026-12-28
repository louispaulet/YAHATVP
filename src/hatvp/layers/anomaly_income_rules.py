"""Apply narrow false-positive exceptions to numeric income anomalies."""

from __future__ import annotations

from typing import Any

IGNORED_INCOME_RULE_IDS = frozenset({"COMP_DIGIT_EDIT", "COMP_YOY_CHANGE"})


def active_numeric_anomalies(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Keep implausible same-row changes while ignoring ordinary income changes."""

    suspicious_values = {
        (item["record_ref"], item["period"], item["observed_value"])
        for item in items
        if item["rule_id"] in {"COMP_IMPLAUSIBLE_AMOUNT", "COMP_FACTOR_ERROR"}
    }
    return [
        item
        for item in items
        if item["rule_id"] not in IGNORED_INCOME_RULE_IDS
        or (
            item["rule_id"] == "COMP_YOY_CHANGE"
            and (item["record_ref"], item["period"], item["observed_value"]) in suspicious_values
        )
    ]
