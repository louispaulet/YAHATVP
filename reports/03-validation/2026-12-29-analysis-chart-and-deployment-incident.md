# 2026-12-29 analysis chart and deployment incident

## Summary

Two separate problems affected the dashboard's salary analysis. First, a
malformed income value inflated the 65–69 age-bin average because the record
was not flagged in the current Gold snapshot and the chart query could include
stale or superseded income rows. After that data and query repair, the public
panel later failed to load because a cached Worker response had no CORS header.

The source value was retained. The suspicious declaration is now flagged for
review and excluded from chart metrics. The Worker cache behavior and frontend
cache schema were then repaired, tested locally, and deployed. The panel was
verified in fresh browser contexts, including a request served from a Cloudflare
cache hit.

This report joins the incident timeline and troubleshooting lessons. Detailed
row-level evidence is in the [salary transcription outlier report](2026-12-28-salary-transcription-outlier.md).
The request, response-header, and deployment evidence for the loading failure
is in the [CORS cache report](2026-12-29-dashboard-analysis-cors-cache.md).

## Timeline and findings

### Salary spike and data-quality repair

1. The chart screenshot showed a large average-salary spike in ages 65–69.
   The initial investigation suspected Nathalie Goulet's separate €61.1 million
   activity amount. That attribution was wrong. Her row was already
   metric-ineligible and was not the record driving this chart spike.
2. The chart-driving row belonged to Richard Chemla. His 2017
   `activProfCinqDerniereDto` entry reported €9,857,616,834 for
   `Praticien hospitalier`, employer `retraité chu`. He was 66 at the end of
   2017. Its declaration UUID is
   `238c235c-c84e-478a-b4c3-6d2301430a43`.
3. Digits in the reported amount also occur as €98,576 and €16,834 elsewhere
   in the same declaration. This supports a concatenated-value or separator
   error, but does not establish which amount HATVP intended. The raw source
   amount was not rewritten.
4. In the affected snapshot, the row had `active_in_gold=true`,
   `metric_eligible=true`, `anomaly_status=clean`, and no anomaly rule IDs.
   Earlier snapshots had flagged the same amount. The chart also lacked
   sufficient constraints on current activity, source record identity, and
   active anomaly-registry status, allowing stale or superseded rows to affect
   the aggregate.
5. The repair added decimal-factor and implausible-amount findings, retained
   the year-over-year finding, and made chart selection require the latest
   active current income declaration joined by snapshot, Bronze record key,
   and declaration UUID. Active income anomalies and metric-ineligible rows
   are excluded from metrics.
6. A forced replay loaded all 13 BigQuery tables and advanced
   `state/latest.json` to snapshot `2026-12-29`. The Chemla row then had active
   `COMP_CONCATENATED_VALUE`, `COMP_IMPLAUSIBLE_AMOUNT`, and `COMP_YOY_CHANGE`
   findings, with `metric_eligible=false`.

The chart's 65–69 bin settled at 7,906 rows, a €24,260.31 average, and a
€15,570.50 median. The earlier screenshot showed a €633,722.75 average and
16,194 nonzero rows. A later response, after query deployment but before replay,
still showed a €1,303,204.51 average and 7,706 rows. That intermediate result
was not the completed repair.

### CI failure and recovery

The first pipeline CI run, [52409546370](https://github.com/louispaulet/YAHATVP/actions/runs/52409546370),
failed the repository's Python module line-budget check. Its deployment jobs
were skipped, so that run did not deploy the repair. The follow-up
[52410667467](https://github.com/louispaulet/YAHATVP/actions/runs/52410667467)
passed and deployed the ingestion image. The replay and resulting data checks
then confirmed that production processing completed. The follow-up regression
and documentation run [52412891399](https://github.com/louispaulet/YAHATVP/actions/runs/52412891399)
also passed.

When a CI email reports failure, inspect the run's failed job and downstream
job status. A failed test or validation job can prevent deployment. A later
green run is separate evidence and should be checked for the expected commit,
deployment job, and runtime result before calling the issue fixed.

### Public panel loading failure

After the salary result was corrected, the public analysis panel showed “This
panel could not be loaded.” This was a separate availability issue. The API
endpoint itself returned HTTP 200, but the browser refused to read the response
because `Access-Control-Allow-Origin` was absent.

The affected schema-8 URL was observed as a Cloudflare `HIT`, age 533 seconds,
without the CORS header. The Worker had only set `Vary: Origin` when an allowed
origin was present, while still applying a one-week cache policy to a complete
versioned request without an `Origin` header. The cached response could have
been seeded by an originless request. Evidence isolated the fault to the
cached response variant, but did not identify the exact request that populated
it.

The repair made `Vary: Origin` unconditional and limited week-long caching to
complete versioned requests from an allowed browser origin. Originless and
disallowed-origin requests now use `Cache-Control: no-store`. The frontend
cache schema changed from 8 to 9 to bypass the stale URL.

## Local and production verification

- Before deployment, Worker tests passed (16), Worker typecheck passed, bridge
  tests passed (49), frontend tests passed (48), and the production frontend
  build passed. A local Vite page with the local Worker and fixture bridge
  rendered the salary chart with successful version and analysis requests.
- The repository-pinned Wrangler 4.123 could not start the configured
  compatibility date `2026-08-19`. The first local run used a temporary
  compatibility-date override to `2026-08-18`. After deployment, a local rerun
  with temporary Wrangler 4.177 used the exact configured date and rendered
  successfully. No dependency or lockfile change was made. For future releases,
  resolve this runtime mismatch and complete the exact-date local check before
  deploying.
- Worker version `9fce2ac4-aaa3-45c2-aeb0-173cc2c8f15b` and the frontend were
  deployed. The bridge was not redeployed and ingestion was not replayed for
  this CORS/cache repair.
- Immediately after publishing GitHub Pages, one request still received old
  HTML from the Pages edge cache. A fresh browser context loaded the schema-9
  asset. Its analysis request returned HTTP 200 with the expected
  `Access-Control-Allow-Origin`, `Vary: Origin`, and `CF-Cache-Status: MISS`.
  A second fresh browser context received a `CF-Cache-Status: HIT` with the
  same correct CORS header, and the panel rendered.
- GitHub Actions run
  [52415812124](https://github.com/louispaulet/YAHATVP/actions/runs/52415812124)
  passed its test, deployment-configuration, and deploy jobs.

## Troubleshooting checklist

1. **Separate chart data from panel availability.** A visible but distorted
   chart points to query or data quality. A panel error points first to the
   browser console and network response. An HTTP 200 alone does not mean the
   browser can use a cross-origin response.
2. **For a panel error, inspect the exact browser request and response.** Check
   status, `Origin`, `Access-Control-Allow-Origin`, `Vary`,
   `Cache-Control`, `CF-Cache-Status`, and `Age`. Compare an allowed-origin
   request with an originless request and a fresh cache-busted URL. Verify that
   a repeated cache `HIT` retains the correct CORS header.
3. **For a chart spike, trace one exact source row.** Record the declaration
   UUID, source section and item, raw value, income year, and age-bin logic.
   Check current Gold activity, exact Bronze source record key, metric
   eligibility, and active anomaly-registry findings in the same snapshot.
4. **Check aggregation joins and selection.** Ensure the chart selects the
   latest active income declaration, does not combine superseded or duplicate
   source rows, and uses the same snapshot and source keys through each join.
5. **Keep source evidence separate from disposition.** A suspicious amount
   should retain its original source value and receive review findings. A
   plausible statistical outlier is not automatically a transcription error.
   The filter should use explicit data-quality findings and eligibility, with
   edge cases covered by fixtures.
6. **Verify the full release chain.** Run local fixture-backed tests and the
   page with the configured runtime version and compatibility date. Then check
   the CI run for the expected commit and deployment job. Finally verify the
   deployed asset/version, live response headers, cache MISS and HIT behavior,
   and rendered panel.
7. **Preserve local configuration during testing.** The fixture run in this
   incident wrote `.dev.vars` and `frontend/.env.local` without first capturing
   their prior contents, then restored documented defaults. Any custom local
   values would have been lost. For future runs, inspect and back up existing
   environment files before changing them, and restore the original contents.

## Related records

- [Salary transcription outlier](2026-12-28-salary-transcription-outlier.md)
- [Dashboard analysis CORS cache failure](2026-12-29-dashboard-analysis-cors-cache.md)
- [`TODO.md`](../../TODO.md) for active follow-up work
