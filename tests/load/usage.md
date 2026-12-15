# Load Test Usage Guide

## Quick Start

### Run the Homepage Tests

```bash
make test-load
```

`homepage.js` requests `/` against the `prod` container in every iteration and checks a `200`.
Results land in `tests/load/results/homepage.html`.

### Run the Error-Page Tests

```bash
make test-load-error-pages
```

`error-pages.js` requests `/forbidden` (403), `/server-error` (5xx) and the catch-all 404 at
`/definitely-not-a-route` in every iteration against the `prod` container, checking a `200` for
each: `serve -s` answers every SPA route with the shell and the router renders the page. Each
request carries a `page` tag, so the dashboard splits latency per page. Results land in
`tests/load/results/error-pages.html`.

## Scenarios

Every target runs all four scenarios — smoke, average, stress and spike. `utils/scenario-utils.js`
reads `run_smoke`, `run_average`, `run_stress` and `run_spike` from the k6 environment, but the k6
compose service forwards none of them, so the Make targets always run the full set.

## Test Output

Each suite prints the performance metrics (avg, min, med, max, p95, p99), serves a real-time web
dashboard and exports an HTML summary report. Open the report in a browser:

```bash
open tests/load/results/homepage.html
```

## Configuration

Tests use configuration from `tests/load/config.json` or `tests/load/config.json.dist`. An
endpoint inherits the top-level `host` and `port` unless it declares its own.

## Performance Thresholds (issue #148)

Every budget in `config.json.dist` and in the fallback tables of
`utils/thresholds-builder.js` is derived from a measured baseline, not from a worst case the
CI runner might one day produce. The gate the `load testing` workflow enforces is
`http_req_duration{scenario:X}: p(99) < threshold`, plus a failure-rate ceiling and a
check-pass-rate floor per scenario.

### Measured baseline

Five consecutive green `load testing` runs on `ubuntu-latest` (2026-09-10 → 2026-09-13),
each against the local `prod` (`serve`) container, ~6 200 homepage iterations per run.
`p(99)` is the per-scenario value k6 printed for the threshold; `max` is the highest single
request k6 reported for the suite.

| Endpoint | Scenario | p(99) range | Failures | Checks | Highest `max` seen |
| -------- | -------- | ----------- | -------- | ------ | ------------------ |
| homepage | smoke    | 2.1–2.7 ms  | 0.00 %   | 100 %  | < 60 ms            |
| homepage | average  | 2.2–2.7 ms  | 0.00 %   | 100 %  | < 60 ms            |
| homepage | stress   | 2.0–2.4 ms  | 0.00 %   | 100 %  | < 60 ms            |
| homepage | spike    | 1.8–2.4 ms  | 0.00 %   | 100 %  | < 60 ms            |

### Budgets and their rationale

| Endpoint   | Scenario | p(99)    | Failures | Checks | Why                              |
| ---------- | -------- | -------- | -------- | ------ | -------------------------------- |
| homepage   | smoke    | 1 000 ms | 0 %      | 99 %   | gate: static-page SLO, 400× base |
| homepage   | average  | 1 500 ms | 1 %      | 99 %   | gate: 15 rps sustained, 550×     |
| homepage   | stress   | 3 000 ms | 5 %      | 95 %   | capacity: 75 rps, 1 200×         |
| homepage   | spike    | 5 000 ms | 10 %     | 90 %   | capacity: 0→150 rps ramp, 2 000× |
| errorPages | smoke    | 1 000 ms | 0 %      | 99 %   | homepage budgets, same shell     |
| errorPages | average  | 1 500 ms | 1 %      | 99 %   | homepage budgets, same shell     |
| errorPages | stress   | 3 000 ms | 5 %      | 95 %   | homepage budgets, same shell     |
| errorPages | spike    | 5 000 ms | 10 %     | 90 %   | homepage budgets, same shell     |

`errorPages` takes the homepage budgets unchanged because `serve -s` answers all three error
routes with the same static shell; it has no CI baseline of its own yet. A local run against the
`prod` image (2026-10-07, all four scenarios, 18 600 requests) measured p(99) 2.34 / 2.09 / 1.68 /
1.48 ms for smoke / average / stress / spike with 0.00 % failures and 100 % checks; record the
first five CI runs in the baseline table above before tightening anything.

The two tiers are deliberate:

- **Gate scenarios (smoke, average)** run at low, stable virtual-user counts and are what a
  regression must fail. Their latency budgets are the user-facing SLO for a cached static
  page — low seconds, not the 15–44 s a shared runner might survive —
  and their failure ceiling is zero (smoke) or one percent (average). The baseline is 0.00 %
  across every run; a failed request here is a defect, not noise. The check floor is 99 %
  rather than 100 % because a scenario runs a few hundred checks and one transient
  connection reset on a shared runner must not fail an unrelated pull request; two would.
- **Capacity scenarios (stress, spike)** still gate — the same workflow fails on them — but
  with budgets that measure capacity rather than latency: hundreds of times the baseline,
  a failure ceiling that tolerates transient connection resets under a 75–150 rps burst on a
  shared runner (5–10 %), and a 90–95 % check floor. They exist to catch a regression that
  only shows under load (an event-loop stall, a connection leak), not to assert an SLO the
  runner cannot promise.

Every value here is guarded by the gate ratchet (`config/gate-thresholds.manifest.json`):
raising a latency budget, raising a failure ceiling, or lowering a check floor is a relaxation
that the `gate ratchet` check surfaces for review. Tighten by editing `config.json.dist`
(per-endpoint values) or the fallback tables in `utils/thresholds-builder.js` (every endpoint
that does not override them), and update this table in the same change.

### Targeting a deployed environment

The suite reads `LOAD_TARGET_URL`, passed through the k6 compose service: the SPA origin, used
by every endpoint that inherits the top-level `host` of the config (today: `homepage` and
`errorPages`). An endpoint that declares its own `host` is a different service, so the generic
variable never repoints it; it takes its own `LOAD_TARGET_URL_<ENDPOINT>`.

```bash
LOAD_TARGET_URL=https://staging.vilnacrm.example make test-load
```

Values must be an absolute `http(s)` origin with an optional path prefix — no credentials, query
string, fragment, or whitespace (a trailing slash is stripped); anything else aborts the run
before the first request. Plain `http://` is accepted only for `localhost`, `127.x` and
single-label container hosts (`prod`, `mockoon`); a remote target must be `https://` or the run
aborts. TLS certificates are verified for every remote target; verification is skipped only for
those local hosts. The Makefile targets still boot the local `prod` container (the k6 service
depends on a healthy `prod`), so a remote run costs one local build. Budgets were measured
against the local stack: a deployed origin adds real network latency, so treat a first remote run
as a baseline to record here before tightening anything for that environment.

## Prerequisites

- Docker and Docker Compose installed
- Production environment running (automatically started by make commands)
- K6 load testing tool (runs via Docker)

## Troubleshooting

### Tests don't start

Ensure production service is healthy:

```bash
make start-prod
make wait-for-prod-health
```

### Results directory missing

Create it manually:

```bash
mkdir -p tests/load/results
```

## CI/CD Integration

The `load testing` workflow runs `make test-load` and `make test-load-error-pages` as a matrix.
