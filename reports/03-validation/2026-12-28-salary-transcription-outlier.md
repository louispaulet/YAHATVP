# 2026-12-28 salary chart transcription outlier

## Summary

The 65–69 age bin was dominated by a salary value from a HATVP declaration
whose number formatting is inconsistent with two other salary figures in the
same public filing. The source record belongs to Nathalie Goulet's Senate
declaration, UUID `81068658-e43c-4bf2-9947-df3a538b8182`.

The HATVP declaration filed on 13 November 2023 lists the SENAT activity row
at €71,397 net for 2022 and €61,112,258 net for 2023. In the same filing, the
elective-mandate section lists €61,122 net for 2023. A later HATVP modified
declaration also lists the 2023 Senate remuneration as €61,122 net. The
activity-row value is therefore about 1,000 times the corresponding mandate
amount and is strongly consistent with a number-separator or decimal-placement
error. This report does not alter or replace the published source value.

Official source documents:

- [HATVP declaration filed 13 November 2023](https://www.hatvp.fr/livraison/dossiers/goulet-nathalie-dia28532-senateur-61.pdf#page=2)
  shows both the SENAT activity row and the separate mandate remuneration.
- [HATVP modified declaration filed 14 May 2025](https://www.hatvp.fr/livraison/dossiers/goulet-nathalie-diam33392-senateur-61.pdf#page=3)
  retains €61,122 net for 2023 in the mandate section.

## What happened

The dashboard's live simple-analysis response for snapshot `2026-12-28`
reported the 65–69 bin with an average of €633,722.75, a median of €16,500,
and 16,194 nonzero salary rows. That gap was consistent with one or more
extreme values dominating the mean.

The salary chart did not consistently scope its input to the latest active
income declaration for each declarant. Its earlier query joined income and
person rows using declaration UUID and snapshot date but did not require the
exact Bronze source record key, the row's `active_in_gold` state, or an active
income-anomaly registry status. As a result, historical or superseded source
rows were not reliably removed from the chart's input. The age-bin query also
needed a test for matching a source income to its exact declaration version.

The anomaly policy had a related blind spot. `COMP_YOY_CHANGE` was globally
ignored due to false-positive concerns. Numeric and same-period conflict
comparisons used the declared role or source section, without the employer, so
two rows for different employers could share comparison history. The existing
absolute compensation rule flags values above €500,000, but the chart query
should also honor active anomaly records and current Gold eligibility directly.

## Repair

- Numeric comparison context now combines declared role or source section with
  employer, with case and surrounding whitespace normalized. Same-period
  conflict checks use the same context to avoid treating different employers'
  pay as conflicting values for one job.
- Decimal-factor anomalies for the same role and employer remain active, along
  with their year-over-year change evidence. Ordinary year-over-year changes
  remain ignored. The absolute compensation threshold remains active.
- The salary age-bin query selects the latest active current income declaration
  per declarant and joins incomes to people through snapshot date, Bronze
  record key, and declaration UUID. It excludes rows marked ineligible,
  inactive in Gold, or present in the active income-anomaly registry.
- The frontend dashboard schema version was raised from 7 to 8 to avoid reusing
  cached salary-analysis responses after the dashboard release.
- Source values and anomaly evidence remain unchanged and auditable. This
  repair excludes the suspicious amount from metrics and flags it for review.

## Regression coverage and edge cases

`tests/test_income_outlier_regressions.py` covers a synthetic exact 10x change
for the same employer. The row receives both `COMP_FACTOR_ERROR` and an active
`COMP_YOY_CHANGE`, and becomes metric-ineligible. A 2022 row for another
employer is not accepted as comparison history. A separate test checks that an
amount above €500,000 is flagged even when no historical comparison exists.

The employer comparison is based on the source's declared role and employer
strings. Employer aliases, changes in spelling, missing employer names, or
changes in declared role can prevent a match. If employer is missing, rows
with the same declared role can still share an empty-employer comparison key.
Those conditions can cause missed comparisons or broader comparisons and
should remain visible in quality review. The factor rule uses decimal scales
of 10, 100, or 1,000 with a 5% tolerance, so it is designed for likely
separator shifts rather than arbitrary salary changes.

The €500,000 rule can flag a legitimate exceptional amount, so the raw value
should remain available for human review. Statistical high values should not
be silently rewritten or removed from source records. Only metric eligibility
and chart aggregation are affected.

## Verification state

- Local checks passed before the first push: 195 pipeline tests, 15 Worker
  tests, 49 bridge tests, 48 frontend tests, frontend production build, Ruff
  check and format check, and `uv build`.
- The first push's GitHub Actions run
  [52409546370](https://github.com/louispaulet/YAHATVP/actions/runs/52409546370)
  failed in `test_all_tracked_python_files_fit_the_inclusive_budget`. Three
  new Python files were outside the repository's 70–100 physical-line budget.
  Deployment jobs were skipped. The regression and helpers are being moved
  into existing focused modules and the CI retry is pending.
- Before deployment, the live API still returned the old €633,722.75 average
  for ages 65–69. No production dashboard release or ingestion replay has yet
  been verified. Update this section after CI, deployment, replay, and
  cache-busted smoke tests complete.
