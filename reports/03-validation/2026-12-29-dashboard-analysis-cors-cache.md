# Dashboard analysis failure from a cached CORS variant

## Symptom

On 2026-12-29, the public `/analysis` page showed “This panel could not be
loaded.” The browser console reported that the salary-analysis response lacked
`Access-Control-Allow-Origin`.

## Cause

The Worker set `Vary: Origin` only when a request already had an allowed
`Origin`. It also gave a complete versioned salary-analysis URL a one-week
cache policy when the request had no `Origin`. A cached response from an
originless request therefore had no `Access-Control-Allow-Origin` header and
could not be read by the dashboard browser.

The investigation observed the affected schema-8 URL as a Cloudflare cache hit
with an age of 533 seconds and no `Access-Control-Allow-Origin`. A fresh
origin-bearing request with a unique URL succeeded, which isolated the failure
to the cached response variant. The response could have been seeded by a
request without an `Origin` header. The data endpoint itself returned HTTP 200.

## Repair

- Worker responses now include `Vary: Origin` whether or not a request has an
  allowed origin.
- The Worker applies the one-week cache policy only when the request has an
  allowed browser origin and both snapshot and cache-version parameters are
  valid. Originless and disallowed-origin requests use `Cache-Control:
  no-store`.
- The frontend cache schema increased from 8 to 9 so the browser requests a new
  analysis URL instead of reusing the stale cached response.

## Verification

- `make backend-test` passed with 16 Worker tests, Worker typecheck, and 49
  bridge tests. `make frontend-test` passed with 48 frontend tests and a
  production build.
- A local Vite page connected to the local Worker and fixture bridge. Both
  version and simple-analysis requests returned HTTP 200, the chart rendered,
  and the browser console had no page errors.
- The repository-pinned Wrangler 4.123 runtime could not run the configured
  compatibility date `2026-08-19`. A local rerun with temporary Wrangler 4.177
  used the exact configured date and rendered the chart with both API requests
  returning HTTP 200. No dependency or lockfile change was needed.
- Worker version `9fce2ac4-aaa3-45c2-aeb0-173cc2c8f15b` and the frontend were
  deployed. A request immediately after the GitHub Pages publish still received
  the old HTML from the Pages edge cache. A fresh browser context then loaded
  the new schema-9 asset. The live analysis request returned HTTP 200 with
  `Access-Control-Allow-Origin: https://yahatvp.thefrenchartist.dev`,
  `Vary: Origin`, and `CF-Cache-Status: MISS`. A second fresh browser context
  received the same response from a Cloudflare `HIT` with the correct
  `Access-Control-Allow-Origin` value, and the panel rendered.
- GitHub Actions run
  [52415812124](https://github.com/louispaulet/YAHATVP/actions/runs/52415812124)
  passed its test, deployment-configuration, and deploy jobs for commit
  `5eb28f7`.
- The live 65–69 salary bin remained at 7,906 rows, a €24,260.31 average, and a
  €15,570.50 median. No data replay or bridge deployment was needed for this
  frontend/Worker availability fix.
