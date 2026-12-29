# YAHATVP TODO

This is the active execution plan. Superseded status and completed work are in
[`documentation_archive/20261121T192159Z_TODO.md`](documentation_archive/20261121T192159Z_TODO.md)
and earlier TODO archives.

## Current status

The latest fully processed production snapshot is 2026-12-29. Production
`state/latest.json` records the HATVP website and both Wayback sources, and the
dashboard API reports the same snapshot. The Dec 21 transient HATVP failure and
recovery are documented in the
[Dec 21 failure investigation](reports/03-validation/2026-12-21-pipeline-failure-investigation.md).

## Open work

- [ ] Reconcile the current HATVP `liste.csv` `open_data` index with
  `merge/declarations.xml`. The current per-document Fabienne Keller file is
  absent from the merged feed used by lifecycle status, so the latest-online
  analysis cannot show that filing until the pipeline indexes it.
- [ ] Label the one current legacy root-path declaration whose
  `ingestion_source` is null; its XML loads, but the detail page reports no
  source name. Infer the source only from the documented legacy object path.
- [ ] Review the 2026-12-04 quality report and quarantine records; investigate
  warning fingerprints and confirm whether the repeated-warning alert can be
  resolved after the next clean or reviewed snapshot.
- [ ] On the next changed HATVP source snapshot, verify all 13 BigQuery loads,
  `pipeline_complete`, state advancement, and cache-version rotation after full
  success. Confirm cumulative publication/search behavior remains intact.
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

- [x] Fixed the analysis panel's CORS/cache failure. Originless requests no
  longer populate the shared one-week cache, and the frontend uses cache schema
  10. Local fixture-backed page and tests passed. Worker version
  `9fce2ac4-aaa3-45c2-aeb0-173cc2c8f15b` and the frontend are deployed; a fresh
  public page rendered the salary chart with HTTP 200. See the
  [CORS cache report](reports/03-validation/2026-12-29-dashboard-analysis-cors-cache.md).
- [x] Made the Population & Pay analysis publication-aware. It defaults to
  the latest currently online filing per normalized name, surname, and
  birth day/month, with an unchecked option for earlier versions confirmed as
  published. Root tests passed (196), frontend tests (49), Worker tests (16),
  frontend build, Worker typecheck, and Ruff checks passed. The local preview
  verified both modes with synthetic rows, and PR
  [#55](https://github.com/louispaulet/YAHATVP/pull/55) is open. No production
  deployment was performed. GitHub Actions run
  [52426502689](https://github.com/louispaulet/YAHATVP/actions/runs/52426502689)
  passed its test and deployment-configuration jobs. Deployment was skipped.
- [x] Corrected the salary age-bin chart and its anomaly coverage. The actual
  65–69 spike was Richard Chemla's €9,857,616,834 income row, which now has
  active concatenated-value, implausible-amount, and year-over-year findings
  and is metric-ineligible. CI run `52410667467` passed; replay
  `hatvp-ingestion-vwsjf` loaded all 13 tables and advanced state to 2026-12-29.
  The deployed schema-8 analysis returned a cache miss and a 65–69 mean of
  €24,260.31. See the
  [salary outlier case report](reports/03-validation/2026-12-28-salary-transcription-outlier.md).
- [x] Added one-week Cloudflare Workers caching for requested fixed summary and
  chart slices. Cache URLs include the snapshot date and SHA-256 digest of the
  fully-published GCS state marker, so a successful state change moves requests
  to fresh entries even when the date stays the same. Health, search,
  person-specific analysis, and declaration detail remain uncached. The bridge,
  Worker, and frontend are deployed, and live requests confirmed the one-week
  cache HIT and the uncached route behavior. The next successful state advance
  will verify cache-version rotation.
- [x] Fixed declaration detail lookup for preserved sources in PR #54, deployed
  the bridge and frontend, and verified matching XML for both Wayback streams.
  Production has 11,296 archive-only declaration UUIDs in snapshot `2026-12-28`;
  all 10 dashboard data routes and `/healthz` returned HTTP 200.
- [x] Added bounded exponential backoff, `Retry-After` handling, and three
  regression tests for transient HATVP download failures. Full local checks
  pass (194 tests, Ruff, format check, package build). GitHub Actions run
  `50820244712` deployed the repair; manual execution `hatvp-ingestion-rmbdl`
  succeeded with `NO_CHANGE` after both source downloads returned HTTP 200.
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
