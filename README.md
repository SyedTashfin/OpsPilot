# OpsPilot — Local-first AI incident investigation

[![CI](https://github.com/SyedTashfin/OpsPilot/actions/workflows/ci.yml/badge.svg)](https://github.com/SyedTashfin/OpsPilot/actions/workflows/ci.yml)

When a software release slows an online store's recommendations, an on-call engineer must piece together log messages, performance metrics, deployment history and runbooks. **OpsPilot brings those clues into one investigation, uses a local model to suggest a likely cause and next checks, and keeps the original evidence available for review.** It does not automatically repair the service, or treat a model's explanation as proof.

This is an open-source engineering prototype for incident responders and platform engineers. Try the recorded synthetic investigation in your browser, or run the application and an independent MCP evidence reviewer locally.

**[Product overview](https://syedtashfin.github.io/OpsPilot/product/) · [Open interactive demo](https://syedtashfin.github.io/OpsPilot/) · [Watch 31-second walkthrough](docs/assets/demo/opspilot-notebook-walkthrough-2026-12-23.mp4) · [Quick start](#quick-start)**

## What the engineering evidence shows

| Evidence                    | Observed result                                                                                                                                                                                                                                                                               |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bounded investigation       | Four evidence queries (logs, metrics, deployments, runbooks), then one structured model generation and persisted report.                                                                                                                                                                      |
| Recorded local run          | **19.82 s** for one synthetic incident, including local `qwen2.5:3b-instruct`, PostgreSQL/pgvector and local embeddings. [Original saved record](docs/assets/demo/opspilot-recorded-run-2026-12-23.json).                                                                                     |
| Independent MCP reviewer    | Flagged the recorded claim that p95 latency rose from 420 to 2,130 ms: min/max values do not establish chronological change. Missing-reference and fabricated-quote controls also flagged; aggregate-only wording control produced no temporal warning.                                       |
| Real API-to-MCP integration | [CI](https://github.com/SyedTashfin/OpsPilot/actions/runs/51425035025) verified a completed synthetic investigation persisted in PostgreSQL 16/pgvector, exported through Fastify, then independently reviewed over MCP stdio. Integration used a deterministic test LLM, not live inference. |

The 19.82 s number is one measured workflow duration on a synthetic run, not a latency benchmark, time-saving claim or accuracy score. No production traffic, users, adoption or automatic remediation are claimed. The model's reported confidence is not calibrated.

![Recorded OpsPilot notebook: incident timeline, source evidence and report](docs/assets/screenshots/dashboard-notebook-2026-12-23/overview.png)

## Quick start

### 1. Explore without installing anything

Open the [interactive recorded notebook](https://syedtashfin.github.io/OpsPilot/). Inspect the 12 individual log latencies on a proportional UTC time axis, then open the report and compare its citations with the saved source records. GitHub Pages serves only the recorded example: no model calls, database access, login or live remediation.

### 2. Review a saved investigation from an MCP client

Install Node.js 22+ and pnpm 9.15.5, then from a local clone:

```bash
pnpm install --frozen-lockfile
pnpm --filter @opspilot/evidence-reviewer build
pnpm --filter @opspilot/evidence-reviewer test
```

Configure a local MCP client to launch `node /absolute/path/to/OpsPilot/apps/evidence-reviewer/dist/main.js`. By default it verifies the pinned synthetic record. To use one authorized saved local investigation, append `--bundle /path/to/detail.json`.

| Read-only tool  | What it provides                                                                         |
| --------------- | ---------------------------------------------------------------------------------------- |
| `get_report`    | Report, metadata, model-reported confidence, evidence citations and proposed diagnostics |
| `list_evidence` | Source-specific canonical identifiers and aliases                                        |
| `read_evidence` | One recorded item by exact reference                                                     |
| `check_report`  | Deterministic reference, runbook quote and aggregate-only temporal wording checks        |

The reviewer reads one explicitly selected startup file; its tools do not connect to a database, network or model, access other files, or execute a diagnostic. Check results establish reference existence or literal quote matches, not semantic or causal validity. Export only authorized data; free-text may remain sensitive and your host could send its outputs to a model provider. [MCP configuration, existing API export instructions and test limitations](docs/evidence-reviewer.md).

### 3. Run the full local application

Prerequisites: Node.js 22+, pnpm 9.15.5, Docker Desktop / Docker Engine. Start in a fresh local development checkout, not a production or shared environment.

```bash
pnpm install --frozen-lockfile
cp .env.example .env
pnpm docker:config
pnpm docker:build
pnpm docker:up
```

Pull the configured local models into the Compose Ollama instance (first download requires internet; no paid API key):

```bash
docker exec opspilot-ollama ollama pull qwen2.5:7b-instruct
docker exec opspilot-ollama ollama pull nomic-embed-text
```

If a host Ollama process already uses port 11434, use `OLLAMA_PORT=11435 pnpm docker:up` and point host-side demo commands at port 11435.

| Service             | Local endpoint           |
| ------------------- | ------------------------ |
| Dashboard           | <http://localhost:3000>  |
| Fastify API         | <http://localhost:4000>  |
| Langfuse (optional) | <http://localhost:3001>  |
| Ollama              | <http://localhost:11434> |
| PostgreSQL          | `localhost:5432`         |

**Demo reset warning:** the following script drops the configured database schema, migrates, seeds fictional BeautyCorp telemetry and runbooks, detects a synthetic incident, runs an investigation and prints its report. Use only a fresh disposable local OpsPilot database. Do not point it at existing or production data.

Deterministic smoke path (no model generation):

```bash
DATABASE_URL=postgres://opspilot:opspilot@localhost:5432/opspilot \
RAG_EMBEDDING_PROVIDER=deterministic \
OPSPILOT_DEMO_FAKE_LLM=true \
pnpm demo:investigation
```

Local Ollama path (one generation; default demo script uses deterministic embeddings unless explicitly configured):

```bash
DATABASE_URL=postgres://opspilot:opspilot@localhost:5432/opspilot \
OLLAMA_BASE_URL=http://localhost:11434 \
RAG_EMBEDDING_PROVIDER=ollama \
pnpm demo:investigation
```

The report includes the investigation ID, incident, summary, probable cause, model estimate, citations and suggested diagnostics. View the persisted result in the dashboard or export it using the [MCP reviewer instructions](docs/evidence-reviewer.md). Stop the stack with `pnpm docker:down`.

## Architecture

```mermaid
flowchart LR
  Demo[BeautyCorp demo service] -->|synthetic telemetry| API[Fastify API]
  Web[OpsPilot dashboard] -->|REST| API
  API --> DB[(PostgreSQL + pgvector)]
  API --> RAG[Runbook RAG]
  RAG --> DB
  API --> LLM[Provider abstraction]
  LLM --> Ollama[Ollama / local model]
  LLM -. optional .-> Gemini[Gemini]
  API -. optional traces .-> Langfuse[Langfuse]
  API -->|explicit saved export| Bundle[Investigation JSON]
  Bundle --> Reviewer[Read-only MCP reviewer]
  Host[MCP client] <-->|stdio| Reviewer
```

The application owns the investigation order. The model receives a bounded evidence context and returns structured JSON; the database preserves the evidence and report. The MCP reviewer is separately started from an explicitly chosen saved file and has no access to the live API, database or model.

```mermaid
sequenceDiagram
  participant User as Dashboard/API caller
  participant API as Fastify API
  participant DB as PostgreSQL + pgvector
  participant RAG as Runbook RAG
  participant LLM as LLM Provider
  participant LF as Langfuse optional
  User->>API: POST /api/incidents/:id/investigations
  API->>DB: Load incident
  API->>DB: Query logs
  API->>DB: Query metrics
  API->>DB: Query deployments
  API->>RAG: Search runbooks
  RAG->>DB: Vector search
  API->>LLM: One structured JSON generation
  API->>DB: Persist steps, evidence, report
  API-->>LF: Trace workflow/tool/generation metadata
  API-->>User: investigationId + report
```

See the [complete architecture diagrams](docs/architecture/README.md) and [architecture decision records](docs/adr/). V1 uses TypeScript, Fastify, PostgreSQL/pgvector, a typed Ollama/Gemini provider abstraction, optional Langfuse, Docker Compose, and the official MCP TypeScript SDK v2.6.0 with Zod 4 validation for the independent reviewer.

## Engineering decisions and tradeoffs

| Decision                                                | Why                                                                                                                   | Tradeoff                                                                                                                             |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Application-owned sequence; one structured generation   | Makes the evidence inputs repeatable, limits model calls and preserves diagnostic provenance.                         | Not a general autonomous incident agent: it cannot explore arbitrary services or execute remediation.                                |
| Local Ollama, pgvector and provider abstraction         | Supports a local-first workflow and permits controlled experimentation with providers.                                | Local model download, hardware requirements and variable latency; optional external providers need explicit data-handling decisions. |
| Independent read-only MCP reviewer                      | Checks actual cited records and literal quotations without asking the model to grade itself.                          | Cannot establish semantic entailment, root cause or calibrated confidence. Human review remains necessary.                           |
| Static recorded Pages demo and disposable Compose stack | Makes the existing investigation inspectable without credentials and gives developers a repeatable local environment. | The public demo is a replay, not live inference; local deployment lacks production identity, isolation and operational controls.     |

See the [monorepo decision](docs/adr/0001-monorepo.md) and [observability decision](docs/adr/0002-langfuse-observability.md) for the architecture rationale.

## Trust, deployment and scope

- **Local app:** Docker Compose development environment, synthetic telemetry, one fixed evidence-collection sequence. Optional Gemini and Langfuse are separately configured; if enabled, they may transmit content. For local-only work use Ollama and disable remote tracing. The default development credentials and unauthenticated services are not suitable for public or production exposure. Compose publishes the local endpoints on IPv4 loopback (`127.0.0.1`) only. The API rejects unrelated browser origins before executing request handlers; the documented dashboard origins remain available. The API also rate-limits each client IP to 120 requests per minute in the single local process. These controls do not authenticate local callers or provide distributed rate limiting. Do not remove the boundaries or expose the development stack publicly.
- **Public demo:** static, read-only replay on GitHub Pages. Original recorded fixture hash is checked by the exporter. Restrictive CSP, relative assets, content-hashed product resources. No backend or API is exposed by Pages.
- **Reviewer:** one bounded regular JSON file loaded at startup, strict typed tool arguments, finite paginated outputs, official stdio SDK, no live database/model queries or arbitrary file access through tools. Unknown references are explicit; source data is not an instruction. Host sandboxing and privacy settings remain your responsibility.
- **Out of scope:** production integrations, authentication/RBAC, multi-tenancy, automated remediation, multi-agent planning, general semantic/cause verification and broad evaluation benchmarks. Later platform work is separate from this public prototype.

## Quality gates and developer reference

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format:check
```

GitHub Actions runs a high/critical dependency advisory gate, lint, typecheck, unit/protocol tests, build, format, static export verification, a rendered Compose loopback-binding check, and a DB-gated integration against fresh PostgreSQL/pgvector. Workflow actions and the CI database image are pinned. See the [security policy](SECURITY.md) for the trust boundary and reporting guidance. The reviewer has eight targeted tests, including adversarial data, malformed exports, unknown references and actual official client/server stdio; the DB integration additionally exercises the serialized Fastify response through the compiled reviewer. [Reviewer test results and reproduction](docs/evidence-reviewer.md).

To export the read-only public demo locally:

```bash
pnpm demo:export /tmp/opspilot-public-demo
python3 -m http.server 8080 --bind 127.0.0.1 --directory /tmp/opspilot-public-demo
```

The directory must be empty. Open `http://127.0.0.1:8080/`; the product page is at `/product/`. Optional browser regression uses Playwright + Chromium installed separately: `node scripts/dev/verify-recorded-dashboard.mjs /tmp/opspilot-public-demo` (override `PLAYWRIGHT_MODULE_PATH` if required). For the real local dashboard with mocked synthetic HTTP responses, build `@opspilot/web` and run `node scripts/dev/verify-dashboard.mjs`. These checks cover navigation, evidence escaping, filters, replay/download and responsive widths without invoking a model. For the historical HTML replay, `node scripts/dev/verify-archive-replay.mjs` runs a separate browser regression with inert markup in an in-memory copy of the archived data.

<details>
<summary>API, local configuration and project layout</summary>

### API surface

```text
GET  /api/health
GET  /api/llm/status
GET  /api/incidents
POST /api/incidents/:incidentId/investigations
GET  /api/investigations/:investigationId
GET  /api/investigations/:investigationId/report
GET  /api/runbooks/search?q=feature%20store%20timeout&limit=5
```

Report fields: `summary`, `probableRootCause`, `confidence`, `evidence[]`, `citedRunbooks[]`, `recommendedNextDiagnostics[]`, and optional `langfuseTraceId`.

### Configuration

Local defaults: [.env.example](.env.example). `DATABASE_URL`, `API_AUTO_MIGRATE`, `LLM_PROVIDER`, `OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, `LLM_TIMEOUT_MS`, `RAG_EMBEDDING_PROVIDER`, `WEB_PUBLIC_API_URL` configure the core workflow. Optional tracing uses `LANGFUSE_ENABLED`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_BASE_URL`, `LANGFUSE_ENVIRONMENT`. Set `LANGFUSE_ENABLED=false` or clear credentials to disable tracing; the workflow continues if Langfuse is unavailable. The dashboard links to trace IDs when available rather than embedding Langfuse.

### Repository layout

```text
apps/        api, demo-service, web, evidence-reviewer
packages/    contracts, database, domain, llm, rag, telemetry
scripts/     db, demo, rag, dev verification
infra/       Docker Compose and app Dockerfiles
docs/        architecture, ADRs, reviewer usage, releases, recorded assets
```

See [project workflow](docs/github-workflow.md), [issues](https://github.com/SyedTashfin/OpsPilot/issues), [release notes](RELEASE_NOTES_v1.md) and [roadmap direction](DIRECTION.md). Release smoke checks include Compose config/build/startup, deterministic investigation, optional Langfuse trace verification and browser smoke. They are distinct from source CI.

</details>

## Recorded media and provenance

The current 31-second walkthrough and notebook captures show the exact recorded synthetic investigation from 23 December; no model ran during video capture. The chart dots are individual timestamped log observations, not p95 aggregates or continuous traffic. Langfuse was disabled for that run.

- [Walkthrough](docs/assets/demo/opspilot-notebook-walkthrough-2026-12-23.mp4) · [English captions](docs/assets/demo/opspilot-notebook-walkthrough-2026-12-23.en.vtt) · [French captions](docs/assets/demo/opspilot-notebook-walkthrough-2026-12-23.fr.vtt) · [transcript](docs/assets/demo/opspilot-notebook-walkthrough-2026-12-23-transcript.md) · [poster](docs/assets/demo/opspilot-notebook-walkthrough-2026-12-23-poster.jpg).
- [Overview](docs/assets/screenshots/dashboard-notebook-2026-12-23/overview.png) · [Investigation](docs/assets/screenshots/dashboard-notebook-2026-12-23/investigation.png) · [Timeline](docs/assets/screenshots/dashboard-notebook-2026-12-23/timeline.png) · [Evidence](docs/assets/screenshots/dashboard-notebook-2026-12-23/evidence.png).
- [Earlier 23 December recording](docs/assets/demo/opspilot-app-walkthrough-2026-12-23.mp4) and [screenshots](docs/assets/screenshots/dashboard-2026-12-23/) show a previous interface with the same saved investigation.
- [4 December recording](docs/assets/demo/opspilot-recorded-demo.mp4), [interactive replay](docs/assets/demo/opspilot-recorded-replay.html) and [earlier dashboard captures](docs/assets/screenshots/issue-010-dashboard/) document a separate run and earlier interface.

## License and related work

MIT. See [LICENSE](LICENSE). [Engineering case study](https://syedtashfin.com/case-studies/opspilot-local-first-ai-operations-copilot) · [GitHub profile](https://github.com/SyedTashfin) · [Portfolio](https://syedtashfin.com) · [Open-source contributions](https://syedtashfin.com/open-source).
