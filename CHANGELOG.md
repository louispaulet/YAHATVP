# Changelog

The complete earlier release history is preserved in
[`documentation_archive/20261121T192159Z_CHANGELOG.md`](documentation_archive/20261121T192159Z_CHANGELOG.md).

## 2026-12-29 — Scope age analysis to HATVP publication history

### Changed

- Group declarants by accent-insensitive first name, surname, and birth
  day/month. The year is excluded so a corrected birth year stays attached to
  the same person.
- Make the Population & Pay view show each person’s latest currently online
  filing by default. Add an unchecked option for earlier versions confirmed as
  published by HATVP. Archive records without publication evidence stay out.
- Apply the day/month key to declarant profiles and the “Most amended public
  records” history. The latter counts only versions with HATVP publication
  evidence.
- Bump the dashboard cache schema to 10 and update the bilingual publication
  scope copy and tone guidance.

### Verified

- Root tests passed (196), Ruff check and format passed, frontend tests passed
  (49), frontend production build passed, Worker tests passed (16), and Worker
  typecheck passed.
- The local fixture-backed browser preview verified the default unchecked mode
  and the opt-in history mode. PR
  [#55](https://github.com/louispaulet/YAHATVP/pull/55) is open. This change
  has not been deployed.
- GitHub Actions run
  [52426502689](https://github.com/louispaulet/YAHATVP/actions/runs/52426502689)
  passed its test and deployment-configuration jobs. Deployment was skipped.

## 2026-12-29 — Prevent CORS cache failures in analysis

### Changed

- Always vary Worker responses by `Origin`, and only give the week-long cache
  policy to complete snapshot URLs requested from an allowed browser origin.
  Other requests use `no-store` so an originless request cannot populate a
  response without the dashboard's CORS header.
- Bumped the frontend cache schema from 8 to 9 to bypass the stale response.
- Documented the diagnosis and local/production checks in the
  [analysis CORS cache report](reports/03-validation/2026-12-29-dashboard-analysis-cors-cache.md).
- Added an end-to-end incident timeline and troubleshooting checklist in the
  [analysis chart and deployment report](reports/03-validation/2026-12-29-analysis-chart-and-deployment-incident.md).

### Verified

- Local Worker tests passed (16), Worker typecheck passed, bridge tests passed
  (49), frontend tests passed (48), and the production frontend build passed.
  A local Vite page with a fixture bridge rendered the salary chart without
  browser errors.
- Worker version `9fce2ac4-aaa3-45c2-aeb0-173cc2c8f15b` was deployed and the
  frontend was published to GitHub Pages. A fresh public page loaded schema 9;
  the analysis response returned HTTP 200 with the expected CORS headers and
  `CF-Cache-Status: MISS`. A second fresh browser context received a cache hit
  with the same CORS header and loaded the panel. The 65–69 bin remained at
  7,906 rows, a €24,260.31 average, and a €15,570.50 median.
- GitHub Actions run
  [52415812124](https://github.com/louispaulet/YAHATVP/actions/runs/52415812124)
  passed its test, deployment-configuration, and deploy jobs for commit
  `5eb28f7`.

## 2026-12-28 — Exclude salary transcription outliers

### Changed

- Flag decimal-factor changes for the same declared role and employer, and keep
  their year-over-year anomaly active. A regression fixture verifies a 10x
  change is flagged and excluded from metrics while another employer's amount
  is not treated as the prior value.
- Build the age-bin salary chart from each declarant's latest active income
  declaration, joined through its source record key. Exclude active income
  anomaly records and ineligible values, and bump the frontend cache schema to
  8 so cached chart results are bypassed after deployment.
- Record the source comparison, cause, regression evidence, and data-quality
  edge cases in the
  [salary outlier case report](reports/03-validation/2026-12-28-salary-transcription-outlier.md).
- Correct the initial attribution: the chart spike is the €9.86 billion
  Richard Chemla record. The previously suspected €61.1 million row was already
  metric-ineligible in Gold.

### Verified

- Full pipeline tests passed (196), Worker tests passed (15), bridge tests
  passed (49), frontend tests passed (48), and the frontend production build
  succeeded. Ruff check and format check passed, and `uv build` produced the
  source distribution and wheel.
- The first CI run
  [52409546370](https://github.com/louispaulet/YAHATVP/actions/runs/52409546370)
  failed the Python module line-budget check and skipped deployment. The
  follow-up runs below passed after the rules were integrated into existing
  modules.
- GitHub Actions run
  [52410667467](https://github.com/louispaulet/YAHATVP/actions/runs/52410667467)
  passed and deployed the ingestion image from `53b5ccc`. Forced execution
  `hatvp-ingestion-vwsjf` completed `SUCCESS_WITH_WARNINGS`, loaded all 13
  BigQuery tables including `anomaly_registry`, and advanced
  `state/latest.json` to snapshot `2026-12-29`.
- The follow-up regression/documentation commit also passed GitHub Actions run
  [52412891399](https://github.com/louispaulet/YAHATVP/actions/runs/52412891399).
- Gold now flags Richard Chemla's €9,857,616,834 2017 income with
  `COMP_CONCATENATED_VALUE`, `COMP_IMPLAUSIBLE_AMOUNT`, and
  `COMP_YOY_CHANGE`. `metric_eligible` is false.
- Dashboard bridge revision `hatvp-dashboard-api-00040-x59`, Worker version
  `1565d2b6-20c2-4a49-8c6d-23aaaf6f2ead`, and the GitHub Pages frontend are
  deployed. The schema-8 cache-busted analysis returned `CF-Cache-Status: MISS`
  for snapshot `2026-12-29`; the 65–69 bin now has 7,906 rows, a €24,260.31
  average, and a €15,570.50 median. Frontend and Worker health returned HTTP
  200. Detailed evidence is in the
  [case report](reports/03-validation/2026-12-28-salary-transcription-outlier.md).

## 2026-12-28 — Cache dashboard slices by published snapshot

### Changed

- Enabled Cloudflare Workers Cache with a one-week TTL for requested fixed
  summary and chart slices. The frontend reads the uncached snapshot date and
  SHA-256 digest of `state/latest.json` from the bridge and includes both in
  cacheable data URLs. After the pipeline advances state on full success,
  requests use fresh cache keys, including for a same-date replay with changed
  state.
- Kept pipeline health, declaration search and details, and person-specific
  age analysis uncached. Data remains request-driven and is not prewarmed.

### Verified

- Worker tests passed (15), Worker TypeScript checks passed, bridge tests passed
  (49), frontend tests passed (48), and the frontend production build passed.
  Wrangler's local dry run also built the configured Worker successfully.
- GitHub Actions run
  [52392862438](https://github.com/louispaulet/YAHATVP/actions/runs/52392862438)
  passed its test, deployment-config, and deploy jobs. The bridge deployed as
  revision `hatvp-dashboard-api-00039-2r6`; Worker version
  `8340cbd7-4ed8-44ed-831a-95c2e2fc5464` was published, and the frontend is live
  at [yahatvp.thefrenchartist.dev](https://yahatvp.thefrenchartist.dev/).
- Live smoke tests returned HTTP 200 for all seven cacheable dashboard slices,
  the version, health, search, person-specific analysis, and declaration-detail
  routes, plus `/healthz`. The version route reported snapshot `2026-12-28`.
  Repeated overview requests returned `CF-Cache-Status: HIT` with
  `max-age=604800, s-maxage=604800`; version and dynamic dashboard responses
  returned `Cache-Control: no-store`.
- No ingestion execution was triggered. Cache-version rotation will be verified
  when the next successful pipeline run advances the published state, as tracked
  in `TODO.md`.

## 2026-12-28 — Load preserved declaration details

### Changed

- Declaration detail lookups now include preserved Wayback sources and prefer
  an official HATVP record when a UUID exists in multiple sources. The detail
  view labels the selected source in English and French.

### Verified

- `make backend-test` passed: 13 Worker tests, TypeScript checks, and 48 bridge
  tests. `make frontend-test` passed: 47 tests and a production build. Ruff
  checks and formatting checks passed for the changed bridge modules.
- PR [#54](https://github.com/louispaulet/YAHATVP/pull/54) merged as
  `c587b7bc93891921c3f5e4caefedf5f9b778b00e`. GitHub Actions run
  [52387872875](https://github.com/louispaulet/YAHATVP/actions/runs/52387872875)
  passed. The bridge deployed as `hatvp-dashboard-api-00038-m4x`, and the
  frontend was published at `efcc8413ce1b2f7eadcc43f6cc2cecc75f9b8048`.
- Production detail requests returned HTTP 200 with matching XML for the
  reported Wayback declaration and representative records from both Wayback
  streams. All 10 dashboard data routes and `/healthz` returned HTTP 200 on
  snapshot `2026-12-28`. BigQuery identified 11,296 archive-only declaration
  UUIDs in that snapshot; every selected detail row had a source object.

## 2026-12-21 — Back off on transient HATVP download failures

### Changed

- Increased source-download attempts from three to five. Failed attempts now
  wait with capped exponential backoff and use HATVP's `Retry-After` hint when
  present.
- Documented the Dec 21 HTTP 503 incident, the ten latest preceding failed
  executions, and the distinct memory causes in the
  [investigation report](reports/03-validation/2026-12-21-pipeline-failure-investigation.md).

### Verified

- Full local checks passed: `uv sync --locked`, Ruff check and format check,
  `uv build`, and `uv run pytest` (194 passed). GitHub Actions run
  [50820244712](https://github.com/louispaulet/YAHATVP/actions/runs/50820244712)
  passed and deployed commit `f84dd5390a327924e53c5fe58d4b3de595522ecd`.
  Manual Cloud Run execution `hatvp-ingestion-rmbdl` then downloaded both
  sources on the first attempt and emitted `pipeline_complete: NO_CHANGE`;
  hashes matched the Dec 4 state. The next changed-source processing check
  remains open in `TODO.md`.

## 2026-12-04 — Restore ingestion after cumulative-history memory failures

### Changed

- Load only the newest cumulative Bronze and anomaly-registry partitions
  during layer construction. Keep immutable historical objects and use the
  legacy Silver fallback when a Bronze partition is absent.
- Keep Cloud Run at 8 vCPU and 32 GiB: the job was already at the documented
  Cloud Run Jobs limits, so the repair reduced history reads instead of
  attempting an unavailable resize.

### Verified

- PR [#53](https://github.com/louispaulet/YAHATVP/pull/53) merged as
  `6d3f4d27c7c77e96579347fe3bd55fd8b9fa5a8d`. Local CI passed (191 tests,
  Ruff check and format, and package build); deployment run
  [47362424587](https://github.com/louispaulet/YAHATVP/actions/runs/47362424587)
  passed.
- Production execution `hatvp-ingestion-cgz76` completed on 2026-12-04 in
  12m36s with no retry or memory-limit failure. It emitted
  `pipeline_complete: SUCCESS_WITH_WARNINGS`, loaded all 13 Bronze/Silver/Gold
  and anomaly-registry tables to BigQuery, and advanced `state/latest.json`
  from 2026-11-02 to 2026-12-04. Quality recorded zero errors, 40,322
  warnings, and 57,575 flagged records; human quality review remains open.
  Details are in the
  [recovery report](reports/03-validation/2026-12-04-cumulative-history-memory-repair.md).

## 2026-11-21 — Reduce ingestion memory and repeated quality alerts

### Changed

- Release Bronze-only parsed rows after Bronze persistence and before Silver
  construction; preserve all source tables in Bronze.
- Make same-date warning-streak processing idempotent and emit repeated-warning
  events only for changed finding fingerprints. Quality checks and Monitoring
  policies are unchanged.
- Updated monitoring guidance and documented the read-only production
  investigation. No production replay, source rewrite, or alert-policy change
  was performed.

### Verified

- Focused regression tests: 15 passed. The full local CI sequence passed:
  `uv sync --locked`, Ruff check, Ruff format check, `uv build`, and
  `uv run pytest` (192 passed on Python 3.14.7). The push-triggered GitHub
  Actions run [`44941647862`](https://github.com/louispaulet/YAHATVP/actions/runs/44941647862)
  passed and deployed the Cloud Run Job image. The job is Ready on commit
  `f675756`; deployment did not start ingestion. Full digest and config are in
  [`the investigation report`](reports/03-validation/2026-11-21-ingestion-quality-alert-investigation.md).
- Production state remains at 2026-11-02; the next scheduled run is
  2026-11-23 06:00 UTC and requires review after deployment.

## 2026-11-01 — Retain recent pipeline images

- Enabled and verified Artifact Registry cleanup policies for the pipeline and
  dashboard API images. The follow-up storage measurement remains open in
  `TODO.md`; detailed evidence is preserved in the archived changelog.
