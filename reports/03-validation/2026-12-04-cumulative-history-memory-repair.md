# 2026-12-04 cumulative-history memory repair and production replay

## Outcome

The ingestion repair is deployed and the user-authorized production replay
completed. Cloud Run execution `hatvp-ingestion-cgz76` succeeded on commit
`6d3f4d27c7c77e96579347fe3bd55fd8b9fa5a8d`, loaded all 13 BigQuery tables,
emitted `pipeline_complete: SUCCESS_WITH_WARNINGS`, and advanced
`gs://yahatvp-pipeline-eu-data/hatvp/state/latest.json` from 2026-11-02 to
2026-12-04. It did not hit the memory limit and did not need a retry.

Processing completed with zero quality errors, 40,322 warnings, and 57,575
flagged records. The repeated quality-warning email is therefore a real
quality-review signal; it is separate from the fixed execution failure.

## Root cause and repair

Scheduled runs on Nov 16, Nov 23, and Nov 30 exhausted the Cloud Run job's
32 GiB memory limit while building Silver. They repeatedly loaded every
historical cumulative partition to reconstruct history, although each latest
partition already contains cumulative state. The retained Bronze history
spanned 585.72 MiB, while the newest cumulative partition was 53.88 MiB.

PR [#53](https://github.com/louispaulet/YAHATVP/pull/53) changed history
loading to select only the newest cumulative Bronze partition and newest
anomaly-registry partition. If a Bronze partition is absent for a legacy date,
the loader falls back to Silver. Historical raw and layer objects remain
untouched. Fixture tests cover latest-partition selection, legacy fallback,
and filtering non-Parquet objects.

The Cloud Run job already had 8 vCPU and 32 GiB, the documented limits for
Cloud Run Jobs ([memory](https://docs.cloud.google.com/run/docs/configuring/jobs/memory-limits),
[CPU](https://docs.cloud.google.com/run/docs/configuring/jobs/cpu)). No resize
was available; reducing unnecessary historical reads was the viable repair.

## Verification

- PR #53 merged as `6d3f4d27c7c77e96579347fe3bd55fd8b9fa5a8d`.
- Local checks passed: `uv sync --locked`, `ruff check`, `ruff format --check`,
  `uv build`, and `uv run pytest` (191 passed); the focused history and
  publication checks passed (12 passed).
- GitHub Actions deployment run
  [47362424587](https://github.com/louispaulet/YAHATVP/actions/runs/47362424587)
  passed and deployed the merged image.
- Cloud Run execution `hatvp-ingestion-cgz76` started at 2026-12-04
  15:15:53 UTC and completed at 15:28:30 UTC (12m36.67s); one task succeeded,
  zero failed, and no retry was used. The job remained at 8 vCPU/32 GiB.
- HATVP CSV and XML fetches returned HTTP 200. This source snapshot's hashes
  differ from the Nov 30 snapshot, so the run rebuilt layers rather than taking
  a no-change path.
- All 10 Bronze tables (53.88 MiB), all 4 Silver tables (30.89 MiB), all 4
  Gold tables (21.79 MiB), and the anomaly registry (1.54 MiB) were written.
  `bigquery_load_complete` listed all 13 tables:
  `declarations`, `people`, `incomes`, `assets`, `silver_declarations`,
  `silver_people`, `silver_incomes`, `silver_assets`, `gold_declarations`,
  `gold_people`, `gold_incomes`, `gold_assets`, and `anomaly_registry`.
- `pipeline_complete` reported `SUCCESS_WITH_WARNINGS` and
  `elapsed_seconds: 734.193`. `quality_complete` reported 0 errors, 40,322
  warnings, 57,575 flagged records, `quality_regression: false`, an increase
  ratio of 0.2141%, and warning streak 26.
- `state/latest.json` now records snapshot date 2026-12-04 and pipeline SHA
  `6d3f4d27c7c77e96579347fe3bd55fd8b9fa5a8d`.

## Alert and follow-up

Gmail received a Google Cloud Monitoring notification at 2026-12-04 15:20 UTC
for “HATVP repeated quality warnings.” Its condition is “quality warning
streak reached two snapshots”; its incident metadata still gives a Nov 16
start time. It is not evidence that the Dec 4 Cloud Run execution failed. The
Dec 4 quality report remains warning-bearing, so review the finding
fingerprints and quarantine records before treating the warning alert as
resolved.

Verify the scheduled Dec 7 run completes all 13 BigQuery loads, emits
`pipeline_complete`, advances state only after success, and remains within the
memory limit. Reconfirm cumulative publication and search behavior. This
replay demonstrates successful stage completion on this snapshot; it does not
include a separate peak-RSS measurement.
