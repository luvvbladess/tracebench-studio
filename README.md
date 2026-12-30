# Tracebench Studio

A local React and TypeScript viewer for JSON reports from [Tracebench](https://github.com/luvvbladess/tracebench). It provides a way to inspect failures across agent runs without scrolling through CLI output.

The sample is an actual JSON export from the synthetic regression fixture in Tracebench. The viewer shows case totals, searches failure messages, filters cases by status and renders budget comparisons when the report contains numeric limit failures.

## Run locally

    npm ci
    npm run dev

Open the URL Vite prints. The sample is loaded on startup. To inspect your own run, export it from the Tracebench repo:

    python -m tracebench examples/cases.jsonl examples/regressed.jsonl --baseline examples/baseline.jsonl --json > report.json

A failing regression run exits with status 1 but still writes the report. Import that file using the button in Studio.

## Checks

    npm test
    npm run build

The parser verifies each case and checks the aggregate counts before replacing the current report. File imports are limited to 5 MB. No model calls, servers or account credentials are needed. Reports are read into memory and never uploaded. The report schema only has failure text, so successful latency and cost measurements are intentionally not charted.
