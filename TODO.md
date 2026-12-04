# YAHATVP TODO

This is the active execution plan. Superseded status and completed work are in
[`documentation_archive/20261121T192159Z_TODO.md`](documentation_archive/20261121T192159Z_TODO.md)
and earlier TODO archives.

## Current status

The latest fully processed production snapshot is 2026-12-04. The cumulative
history-loading fix was merged as PR [#53](https://github.com/louispaulet/YAHATVP/pull/53)
and deployed; replay `hatvp-ingestion-cgz76` loaded all 13 BigQuery tables and
advanced `state/latest.json` to 2026-12-04 without a memory-limit failure.
Quality completed with zero errors and 40,322 warnings (57,575 flagged
records), so manual quality review remains open. See the
[December recovery report](reports/03-validation/2026-12-04-cumulative-history-memory-repair.md)
for deployment and production evidence.

## Open work

- [ ] Review the 2026-12-04 quality report and quarantine records; investigate
  warning fingerprints and confirm whether the repeated-warning alert can be
  resolved after the next clean or reviewed snapshot.
- [ ] Verify the scheduled 2026-12-07 run completes all 13 BigQuery loads,
  emits `pipeline_complete`, advances state only after success, and avoids the
  memory limit. Confirm cumulative publication/search behavior remains intact.
- [ ] Continue human review of duplicate declaration IDs, repeated names,
  negative values, and statistical outliers. Preserve source evidence and
  follow up with HATVP where warranted.
- [ ] Verify Artifact Registry cleanup and daily layer collection after the
  2026-11-01 purge; current report has 16 pipeline versions at 37,517.529 MB.
- [ ] Verify `cloud_pricing_export` and resource-level net-EUR reporting after
  pricing-export propagation.
- [ ] Add semantic/content hashes after exact-byte hashing is stable; improve
  schema-drift reporting; and evaluate partition-aware BigQuery retention,
  data catalog coverage, and a small Cloud Logging/quality dashboard.

## Recurring operations

- Review each weekly quality report and quarantine record; distinguish source
  warnings from processing failures and investigate changed fingerprints.
- Review HATVP schema changes before changing normalization; add fixtures for
  newly observed source edge cases.
- Keep raw source bytes, historical records, and provenance immutable.

## Recent completed work

- [x] Repaired cumulative-history loading in PR #53 and deployed commit
  `6d3f4d27c7c77e96579347fe3bd55fd8b9fa5a8d`. Production execution
  `hatvp-ingestion-cgz76` succeeded on 2026-12-04 with no retry, loaded all 13
  BigQuery tables, and advanced state to 2026-12-04. Quality had zero errors,
  40,322 warnings, and 57,575 flagged records; the 8-vCPU/32-GiB job already
  uses the Cloud Run Jobs maximum. See the
  [recovery report](reports/03-validation/2026-12-04-cumulative-history-memory-repair.md).
- [x] Investigated Cloud Run failures through 2026-11-16; fixed avoidable
  parsed-table retention during Silver construction and duplicate warning
  alerts for unchanged findings. Full local CI passed: 192 tests, Ruff,
  formatting, and package build; GitHub Actions run `44941647862` passed and
  deployed image SHA `f67575622f7c26012ad9673653c59ee7707d8e2b`. The
  investigation report records the deployed image digest and evidence.
- [x] Recorded the 2026-11-16 quality report: zero errors, 40,357 warnings,
  57,622 flagged records, and no flagged-record regression.
