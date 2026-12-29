# 2026-12-28 salary chart transcription outlier

## Summary

The salary-distribution spike is from Richard Chemla's 2017 HATVP income row,
not Nathalie Goulet's separate €61.1 million row. The Chemla record reports
€9,857,616,834 for `Praticien hospitalier`, employer `retraité chu`, in
`activProfCinqDerniereDto`. Its declaration UUID is
`238c235c-c84e-478a-b4c3-6d2301430a43`. Born on 24 October 1951, he was 66 at
the end of 2017, which places this row in the chart's 65–69 bin.

The raw value's digits can be split into `98 576` and `16 834`, both of which
appear elsewhere in the same declaration. The €16,834 row is also labelled
`retraité chu`. The €98,576 row is labelled `CHU`, so that segment has a
different employer label. The evidence strongly suggests a concatenated-value
or number-separator error. It does not prove which value HATVP intended.

The source is the HATVP declarations XML feed at
[hatvp.fr/livraison/merge/declarations.xml](https://www.hatvp.fr/livraison/merge/declarations.xml).
In the ingested 2026-12-28 snapshot, the exact source location is
`declarations.xml#/declaration[3124]/activProfCinqDerniereDto[item=1]`.

An earlier check focused on Nathalie Goulet because her 2023 declaration has a
separate €61,112,258 activity amount beside a €61,122 mandate amount. That was
an incorrect attribution for this chart. In Gold, her €61,112,258 row was
already marked metric-ineligible with active anomaly rules. It was not the
record that passed the salary chart filter. Her
[2023 HATVP declaration](https://www.hatvp.fr/livraison/dossiers/goulet-nathalie-dia28532-senateur-61.pdf#page=2)
shows the distinct activity and mandate amounts.

## What happened

The screenshot's pre-fix response for snapshot `2026-12-28` reported the 65–69
bin with an average of €633,722.75, a median of €16,500, and 16,194 nonzero
salary rows. After the new latest-declaration query was deployed but before
the forced replay completed, a schema-8 live response still reported a high
average of €1,303,204.51, median €15,599, and 7,706 rows.

Before the replay, BigQuery showed the Chemla 2017 row as `active_in_gold=true`,
`metric_eligible=true`, `anomaly_status=clean`, and `anomaly_rule_ids=[]` in
snapshot `2026-12-28`. The same value in earlier snapshots had been flagged
with `COMP_CONCATENATED_VALUE` and `COMP_IMPLAUSIBLE_AMOUNT`. The latest
snapshot therefore lost an anomaly classification that had existed before,
which is why the row passed the chart's anomaly and eligibility filters.

After the forced replay, the 2026-12-29 Gold row is flagged with
`COMP_CONCATENATED_VALUE`, `COMP_IMPLAUSIBLE_AMOUNT`, and `COMP_YOY_CHANGE`.
Its `metric_eligible` value is false, and its raw value remains unchanged.

The old chart query also did not require the exact Bronze source record key,
current Gold activity state, or an active income-anomaly registry status when
joining salary rows to declarants. Historical and superseded rows could
therefore enter the calculation. The chart query has now been updated to pick
the latest active current income declaration per declarant and join through
snapshot date, Bronze record key, and declaration UUID.

## Repair

- Numeric and same-period conflict comparisons now include declared role or
  source section plus employer. Role and employer strings are trimmed and
  case-folded before comparison.
- Tenfold and other decimal-factor errors for the same role and employer stay
  active with their year-over-year evidence. Ordinary year-over-year changes
  remain ignored. The absolute compensation threshold and concatenated-value
  rules remain active.
- The chart query checks current Gold activity and active anomaly-registry
  records as well as metric eligibility. The frontend schema was raised from 7
  to 8 to bypass old cached salary-analysis responses after deployment.
- The source amount is retained unchanged. The intended result is to flag it
  for review and keep it out of chart metrics, without silently correcting it.

## Regression coverage and edge cases

`tests/test_income_outlier_regressions.py` covers two cases. A synthetic exact
10x change for the same employer receives `COMP_FACTOR_ERROR` and an active
`COMP_YOY_CHANGE`, then becomes metric-ineligible. A second fixture uses the
€9,857,616,834-shaped value with same-employer history of €16,834 and verifies
that `COMP_IMPLAUSIBLE_AMOUNT` and `COMP_CONCATENATED_VALUE` are retained.

The actual declaration has multiple `Praticien hospitalier` rows with
employer labels `CHU` and `retraité chu`. This matters because a role-only
comparison can join unrelated employers, while strict string matching can
miss aliases or spelling changes. Missing employer names also leave a broader
same-role comparison key. These cases should stay in data-quality review.

The amount threshold can flag a legitimate exceptional income. High values
should remain available for human review, and source records should not be
silently changed. Statistical outliers are different from obvious source
transcription anomalies and should not be clipped automatically.

## Verification state

- Local checks passed after the module-budget correction: 196 pipeline tests,
  15 Worker tests, 49 bridge tests, 48 frontend tests, frontend production
  build, Ruff check and format check, and `uv build`.
- GitHub Actions run
  [52409546370](https://github.com/louispaulet/YAHATVP/actions/runs/52409546370)
  initially failed because three new Python files violated the repository's
  70–100 physical-line module budget. Its deploy jobs were skipped. The
  follow-up run
  [52410667467](https://github.com/louispaulet/YAHATVP/actions/runs/52410667467)
  passed and deployed the ingestion image from commit `53b5ccc`.
- The follow-up regression and documentation commit `327c78b` passed GitHub
  Actions run
  [52412891399](https://github.com/louispaulet/YAHATVP/actions/runs/52412891399).
- The dashboard bridge is serving Cloud Run revision
  `hatvp-dashboard-api-00040-x59`. Worker version
  `1565d2b6-20c2-4a49-8c6d-23aaaf6f2ead` and the GitHub Pages frontend were
  published. The Worker health route, frontend, and schema-8 salary-analysis
  route returned HTTP 200.
- Forced replay `hatvp-ingestion-vwsjf` succeeded with
  `SUCCESS_WITH_WARNINGS`, loaded all 13 BigQuery tables including
  `anomaly_registry`, and advanced `state/latest.json` to `2026-12-29`.
- The refreshed Gold row is metric-ineligible with the concatenated-value,
  implausible-amount, and year-over-year rules active. A versioned
  schema-8 request returned `CF-Cache-Status: MISS`. The 65–69 bin now reports
  7,906 rows, a €24,260.31 average, and a €15,570.50 median.
