# 2026-12-21 pipeline failure investigation and repair

## Current incident

The scheduled Cloud Run execution `hatvp-ingestion-228j9` failed at
2026-12-21 06:00 UTC. Both Cloud Run task attempts failed before raw-source
archival because `https://www.hatvp.fr/livraison/opendata/liste.csv` returned
HTTP 503. Each process made three immediate download attempts and then exited
with code 1. Cloud Run's single task retry repeated those requests without a
cooldown. No source was parsed, no tables were published, and
`state/latest.json` remained at snapshot 2026-12-04.

The cause was a temporary HATVP service outage combined with a downloader retry
policy that gave the service no recovery interval. The parser, data quality,
memory limit, BigQuery, and state-update gates were not reached. The CSV URL
returned HTTP 200 again when checked during this investigation.

## Ten most recent earlier failed executions

Cloud Run execution records provide the ten most recent failed executions
before Dec 21. A Cloud Run task may contain two attempts because the job's
`maxRetries` is 1. Root causes are classified from the retained execution
records and structured logs, plus the dated recovery reports linked below.

| UTC date | Execution | Failure and cause | Repair/evidence |
| --- | --- | --- | --- |
| Nov 30 | `hatvp-ingestion-lwnb7` | Task attempts were terminated by signal 9 while building Silver, consistent with the confirmed 32 GiB memory exhaustion. The loader re-read all cumulative historical partitions. | Dec 4 fix loads only the newest cumulative Bronze partition and newest anomaly-registry partition. Successful replay `hatvp-ingestion-cgz76`; see [cumulative-history repair](2026-12-04-cumulative-history-memory-repair.md). |
| Nov 23 | `hatvp-ingestion-m594k` | Same cumulative-history Silver build exhausted memory; both task attempts were terminated by signal 9. | Same Dec 4 cumulative-history fix and replay evidence. |
| Nov 16 | `hatvp-ingestion-mhrc2` | Both attempts hit the 32 GiB limit in Silver construction. Six parsed Bronze-only tables remained live after Bronze persistence, adding about 753,751 current rows during Silver construction. | Nov 21 repair released Bronze-only parsed rows before Silver construction; see [incident investigation](2026-11-21-ingestion-quality-alert-investigation.md). The later Nov 23 and Nov 30 failures had a separate history-loading cause. |
| Oct 26 | `hatvp-ingestion-fs2z7` | Both attempts hit the 32 GiB limit during Silver construction/serialization. Serialization held overlapping in-memory representations of large layer data. | Lower-memory layer writes were deployed; replay `hatvp-ingestion-fzrln` succeeded. See [publication validation](2026-10-27-publication-search-validation.md). |
| Oct 6 | `hatvp-ingestion-4tsx8` | The replay still hit the 32 GiB limit after the initial 4 GiB failure. Historical dates present in both Bronze and Silver were loaded twice before deduplication. | Prefer Bronze for dates with Bronze data and retain Silver-only legacy history; `hatvp-ingestion-pjq2w` then loaded all 13 BigQuery tables and advanced state. See [Oct 6 recovery](2026-10-06-ingestion-memory-recovery.md). |
| Oct 5 | `hatvp-ingestion-gjt24` | New source bytes required a full rebuild, which hit the configured 4 GiB limit. Later evidence tied the excessive working set to duplicate Bronze and Silver history reads. | The history-load repair and 8-vCPU/32-GiB job profile were deployed; see [Oct 6 recovery](2026-10-06-ingestion-memory-recovery.md). |
| Aug 30 | `hatvp-ingestion-grhrr` | Cloud Run reported the 4 GiB memory limit. Retained stage logs do not establish the exact allocation that triggered it. | Later execution `qhb9x` completed at 32 GiB. This was a resource-limit mitigation; a detailed code-level cause was not established in retained evidence. |
| Aug 27 | `hatvp-ingestion-q57qq` | Cloud Run reported the 16 GiB memory limit. Retained stage logs do not establish the exact allocation that triggered it. | Later execution `hrrp5` completed at 32 GiB. Subsequent October incidents identified and fixed avoidable historical duplication and serialization pressure. |
| Aug 27 | `hatvp-ingestion-h8j9n` | Cloud Run reported the 4 GiB memory limit. Retained stage logs do not establish the exact allocation that triggered it. | Later execution `hrrp5` completed at 32 GiB; the specific cause of this attempt remains unconfirmed. |
| Aug 24 | `hatvp-ingestion-7nddf` | Cloud Run reported the 8 GiB memory limit. Retained stage logs do not establish the exact allocation that triggered it. | Later execution `zsmlc` completed at 16 GiB; the specific cause of this attempt remains unconfirmed. |

These are not ten unrelated defects. Most were resource exhaustion at different
memory profiles as retained history and per-snapshot data grew. Repairs landed
in stages because each investigation found a distinct source of avoidable
memory use: duplicate Bronze/Silver history, serialization copies, parsed
Bronze-only rows, and finally repeated loading of cumulative partitions. The
August failures lack enough retained logs to claim a more specific code-level
cause. The Dec 21 outage is a different failure class: upstream HTTP 503.

## Repair for Dec 21

The downloader now makes five bounded attempts instead of three and waits with
capped exponential backoff (2, 4, 8, and 16 seconds). When HATVP supplies a
valid `Retry-After`, it is used up to a 60-second cap. Network and HTTP errors
continue to fail closed after the bounded attempts; invalid or error-page
responses are never archived. The extra delay is limited to 30 seconds in the
normal case and remains inside the Cloud Run task timeout.

This gives a transient source outage time to clear across attempts. It cannot
guarantee success during a persistent upstream outage; the safe behavior in
that case remains a non-zero failure with the previously processed state
preserved.

## Verification

Local verification passed on Python 3.14.7: `uv sync --locked`, Ruff check,
Ruff format check, `uv build`, and `uv run pytest` (194 passed). The focused
download/configuration tests passed (16 passed), including server-directed,
HTTP-date, capped, and exponential retry timing.

GitHub Actions deployment run [50820244712](https://github.com/louispaulet/YAHATVP/actions/runs/50820244712)
passed tests, deployment configuration, image build, and Cloud Run Job update
for commit `f84dd5390a327924e53c5fe58d4b3de595522ecd`. The deployed image digest
is `sha256:59d1607f9dd15d55ab6bceccfb84aa07b1c8bc95c509981f37c81713cd85338c`.

The requested manual production execution `hatvp-ingestion-rmbdl` then
completed at 2026-12-21 14:20:28 UTC in 16.4 seconds. It downloaded both
`liste.csv` and `declarations.xml` successfully on attempt 1, logged their
hashes as equal to `state/latest.json`, and emitted `pipeline_complete: NO_CHANGE`.
This confirms one successful run after the upstream endpoint
recovered. No BigQuery tables were rebuilt and state correctly remained at
2026-12-04 because the source bytes were unchanged. A full 13-table load and
state advancement remain to be verified on the next changed source snapshot.

This verifies the repaired run once; no client retry policy can guarantee that
an external HATVP service will never have another persistent outage. The
bounded retries now leave a transient outage time to recover and preserve the
last successful state if it does not.
