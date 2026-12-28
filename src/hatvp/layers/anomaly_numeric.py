"""Numeric historical anomaly rules for income values."""

from __future__ import annotations

from collections import defaultdict
from typing import Any

from .anomaly_support import declarant_key, numeric_value, occurrence, role_name
from .rules import concatenated_rule, digit_edit_rule, factor_rule, ratio_rule

IGNORED_INCOME_RULE_IDS = frozenset({"COMP_DIGIT_EDIT", "COMP_YOY_CHANGE"})


def numeric_anomalies(
    rows: list[dict[str, Any]], parents: dict[str, dict[str, Any]]
) -> list[dict[str, Any]]:
    """Compare each value with all historical values for the same source role."""

    history = _history_by_identity(rows, parents)
    occurrences: list[dict[str, Any]] = []
    for row in rows:
        parent = parents.get(row.get("bronze_record_key", ""), {})
        value = numeric_value(row)
        if value is None:
            continue
        prior = _prior_values(row, parent, history, value)
        if ratio_rule(value, prior):
            occurrences.append(
                occurrence(
                    "COMP_YOY_CHANGE", row, parent, "normalized_value", {"prior_values": prior}
                )
            )
        if value > 500_000:
            occurrences.append(
                occurrence(
                    "COMP_IMPLAUSIBLE_AMOUNT",
                    row,
                    parent,
                    "normalized_value",
                    {"threshold": 500_000},
                )
            )
        candidates = (
            ("COMP_FACTOR_ERROR", factor_rule(value, prior)),
            ("COMP_DIGIT_EDIT", digit_edit_rule(value, prior)),
            ("COMP_CONCATENATED_VALUE", concatenated_rule(value, prior, row.get("raw_value"))),
        )
        for rule, found in candidates:
            if found:
                occurrences.append(
                    occurrence(rule, row, parent, "normalized_value", {"candidates": found})
                )
    return occurrences


def _history_by_identity(
    rows: list[dict[str, Any]], parents: dict[str, dict[str, Any]]
) -> defaultdict[tuple[str, str], list[float]]:
    history: defaultdict[tuple[str, str], list[float]] = defaultdict(list)
    for row in rows:
        parent = parents.get(row.get("bronze_record_key", ""), {})
        value = numeric_value(row)
        if value is not None:
            history[(declarant_key(row, parent), role_name(row))].append(value)
    return history


def _prior_values(
    row: dict[str, Any],
    parent: dict[str, Any],
    history: defaultdict[tuple[str, str], list[float]],
    value: float,
) -> list[float]:
    return [old for old in history[(declarant_key(row, parent), role_name(row))] if old != value]


def active_numeric_anomalies(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Keep extreme and decimal-factor changes active while ignoring ordinary changes."""

    suspicious = {
        (item["record_ref"], item["period"], item["observed_value"])
        for item in items
        if item["rule_id"] in {"COMP_IMPLAUSIBLE_AMOUNT", "COMP_FACTOR_ERROR"}
    }
    return [
        item
        for item in items
        if item["rule_id"] not in IGNORED_INCOME_RULE_IDS
        or item["rule_id"] == "COMP_YOY_CHANGE"
        and (item["record_ref"], item["period"], item["observed_value"]) in suspicious
    ]


__all__ = ["IGNORED_INCOME_RULE_IDS", "active_numeric_anomalies", "numeric_anomalies"]
