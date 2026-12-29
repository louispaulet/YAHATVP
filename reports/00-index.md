# HATVP report index

This directory contains source-linked analysis and review evidence. Start here
before opening a report. Folders are numbered by purpose, and report filenames
use `YYYY-MM-DD-topic` so snapshots sort naturally within each topic.

## Report map

| Folder | Use it for | Current contents |
| --- | --- | --- |
| [`01-quality/`](01-quality/) | Snapshot-wide quality review | [`2026-08-18-weekly-monitoring.md`](01-quality/2026-08-18-weekly-monitoring.md) is the latest weekly operational review; [`2026-08-16-quality-triage.md`](01-quality/2026-08-16-quality-triage.md) is the first-snapshot human-readable review; [`2026-08-16-quality-triage.json`](01-quality/2026-08-16-quality-triage.json) is the complete first-snapshot machine-readable register. |
| [`02-outliers/`](02-outliers/) | Statistical and source-pattern investigations | Asset outliers are one analysis in Markdown, portable HTML, and artifact JSON. Income outliers is the detailed `revenuMandatDto` appendix; revenue-stream outliers is the combined effective register for both income streams. |
| [`03-validation/`](03-validation/) | Pipeline and curated-layer validation | [`2026-12-29-analysis-chart-and-deployment-incident.md`](03-validation/2026-12-29-analysis-chart-and-deployment-incident.md) connects the salary outlier and later CORS/cache panel failure, CI recovery, local checks, deployment evidence, and troubleshooting checklist; [`2026-12-21-pipeline-failure-investigation.md`](03-validation/2026-12-21-pipeline-failure-investigation.md) lists the ten preceding failed executions, distinguishes prior memory causes from the Dec 21 HATVP HTTP 503, and records the retry repair; [`2026-12-04-cumulative-history-memory-repair.md`](03-validation/2026-12-04-cumulative-history-memory-repair.md) records the repaired cumulative-history load and production replay; [`2026-11-21-ingestion-quality-alert-investigation.md`](03-validation/2026-11-21-ingestion-quality-alert-investigation.md) records the prior incident timeline and memory failures; [`2026-10-27-publication-search-validation.md`](03-validation/2026-10-27-publication-search-validation.md) records Silver/Gold and publication-search verification; [`2026-10-06-ingestion-memory-recovery.md`](03-validation/2026-10-06-ingestion-memory-recovery.md) records the earlier history-loading repair. |
| [`04-manual-review/`](04-manual-review/) | Small, source-linked declaration bundles | The `2026-08-17/6dcd326d-e076-4d7a-a428-15075a15dddd/` bundle contains a summary, selected XML, and parsed JSON for the Rachida Dati declaration. |
| [`05-schema/`](05-schema/) | Source-schema and raw-archive reviews | [`2026-08-18-schema-review.md`](05-schema/2026-08-18-schema-review.md) records the source inventory and raw-object evidence; [`2026-08-18-bronze-contract.md`](05-schema/2026-08-18-bronze-contract.md) defines the version-complete BigQuery Bronze boundary. |
| [`06-hatvp/`](06-hatvp/) | Current anomaly handoff candidates | [`2026-08-19-hatvp-anomaly-shortlist.md`](06-hatvp/2026-08-19-hatvp-anomaly-shortlist.md) documents the exclusion-aware BigQuery review and ten latest-per-name declarations selected for human HATVP follow-up; the paired SQL is reproducible evidence. |

## Recommended reading order

1. Read the snapshot-wide disposition in `01-quality/`.
2. Read the latest recovery report in `03-validation/` for production
   deployment and replay evidence; use the earlier investigations for incident
   history and prior replay details.
3. Use the focused reports in `02-outliers/` for source-level investigations.
4. Open a bundle in `04-manual-review/` only when a concrete declaration needs
   XML-to-normalized-row inspection.
5. Read `06-hatvp/` when preparing a current, source-linked handoff to HATVP.

## Naming and provenance rules

- Keep related representations under one topic folder and use the same date
  and stem. The asset outlier Markdown, HTML, and artifact JSON are deliberate
  format variants of one analysis, not separate findings.
- Merge overlapping validation notes into the canonical validation report
  before adding another snapshot-level summary.
- Keep report evidence immutable in meaning: retain snapshot dates, source
  hashes, GCS paths, stable declaration identifiers, and supersession notes.
- Suspicious values are review flags; report organization must never imply that
  a row was deleted or corrected in the source or normalized data.
