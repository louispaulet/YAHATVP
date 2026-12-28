"""Regression coverage for obvious income transcription outliers."""

from __future__ import annotations

import json

from hatvp.layers.silver import build_silver
from tests.layers_support import declaration, income, people


def test_comma_shifted_same_job_income_is_flagged_and_ineligible() -> None:
    current_declaration = declaration("senate", "2026-12-28", "2023-11-13")
    current_declaration["declaration_uuid"] = "senate-declaration"
    current_person = people("senate", "2026-12-28", "1958-05-24")
    current_person["declaration_uuid"] = "senate-declaration"
    incomes = [
        income("senate", "2026-12-28", 6_000, year="2022", raw="6 000"),
        income("senate", "2026-12-28", 60_000, year="2023", raw="60 000"),
        income("senate", "2026-12-28", 10_000, year="2022", raw="10 000"),
    ]
    for row in incomes:
        employer = "OTHER" if row["normalized_value"] == 10_000 else "SENAT"
        row.update(
            {
                "declaration_uuid": "senate-declaration",
                "source_section": "activProfCinqDerniereDto",
                "income_stream": "activity_remuneration",
                "income_type": "SENATEUR",
                "source_item_index": 0,
                "raw_record_json": f'{{"employeur":"{employer}"}}',
            }
        )
    current = {
        "declarations": [current_declaration],
        "people": [current_person],
        "incomes": incomes,
        "assets": [],
    }

    silver, _, _ = build_silver(current, {}, snapshot_date="2026-12-28")

    outlier = next(row for row in silver["incomes"] if row["normalized_value"] == 60_000)
    rules = json.loads(outlier["anomaly_rule_ids"])
    evidence = json.loads(outlier["anomaly_evidence_json"])
    assert "COMP_FACTOR_ERROR" in rules
    assert "COMP_YOY_CHANGE" in rules
    change = next(item for item in evidence if item["rule_id"] == "COMP_YOY_CHANGE")
    assert change["period"] == "2023"
    assert change["evidence"]["prior_values"] == [6_000.0]
    assert outlier["metric_eligible"] is False


def test_concatenated_billions_value_is_flagged_against_same_job_history() -> None:
    declaration_row = declaration("high-income", "2026-12-28", "2023-11-13")
    declaration_row["declaration_uuid"] = "high-income-declaration"
    person_row = people("high-income", "2026-12-28", "1958-05-24")
    person_row["declaration_uuid"] = "high-income-declaration"
    incomes = [
        income("high-income", "2026-12-28", 16_834, year="2021", raw="16 834"),
        income("high-income", "2026-12-28", 9_857_616_834, year="2017", raw="9 857 616 834"),
    ]
    for row in incomes:
        row.update(
            {
                "declaration_uuid": "high-income-declaration",
                "source_section": "activProfCinqDerniereDto",
                "income_type": "Praticien hospitalier",
                "raw_record_json": '{"employeur":"retraité chu"}',
            }
        )
    current = {
        "declarations": [declaration_row],
        "people": [person_row],
        "incomes": incomes,
        "assets": [],
    }

    silver, _, _ = build_silver(current, {}, snapshot_date="2026-12-28")
    flagged = next(row for row in silver["incomes"] if row["normalized_value"] == 9_857_616_834)
    rules = json.loads(flagged["anomaly_rule_ids"])

    assert "COMP_IMPLAUSIBLE_AMOUNT" in rules
    assert "COMP_CONCATENATED_VALUE" in rules
    assert flagged["metric_eligible"] is False
