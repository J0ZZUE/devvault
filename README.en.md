<a id="top"></a>
<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/banner-light.svg" />
    <img alt="DevVault — Repository Intelligence, SBOM & Security Analysis Platform" src="docs/banner-dark.svg" width="100%" />
  </picture>

  <br />

  <p>
    <a href="README.md">Español</a> · <strong>English</strong>
  </p>

  <p>
    <a href="https://github.com/J0ZZUE/devvault/actions/workflows/ci.yml"><img src="https://github.com/J0ZZUE/devvault/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
    <img src="https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 12" />
    <img src="https://img.shields.io/badge/React-19.3-2563EB?style=flat-square&logo=react&logoColor=white" alt="React 19.3" />
    <img src="https://img.shields.io/badge/PostgreSQL-18-336791?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 18" />
    <img src="https://img.shields.io/badge/Docker-Air--Gapped-0EA5E9?style=flat-square&logo=docker&logoColor=white" alt="Docker Air-Gapped" />
    <img src="https://img.shields.io/badge/License-MIT-3B82F6?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#live-public-repository-benchmark"><strong>Live Benchmark</strong></a> ·
    <a href="#sha-256-pinned-analyzers"><strong>Analyzers</strong></a> ·
    <a href="#editorial-vault-visual-tour"><strong>Visual Tour</strong></a> ·
    <a href="#zero-trust-isolation-and-architecture"><strong>Architecture</strong></a> ·
    <a href="#quick-start"><strong>Quick Start</strong></a>
  </p>

  <p align="center">
    <sub>
      <strong>DevVault</strong> connects GitHub repositories and runs security analysis, <strong>SPDX SBOM</strong> generation, redacted secret scanning, <strong>SAST</strong>, and vulnerability checks inside <em>air-gapped</em> Docker workers — <strong>with verifiable evidence, historical comparison, and an opt-in AI assistant.</strong>
    </sub>
  </p>
</div>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/overview-light.png" />
    <img alt="DevVault Overview Dashboard — Editorial Vault" src="docs/screenshots/overview-dark.png" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/bento-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/bento-light.svg" />
    <img alt="DevVault Core Pillars" src="docs/bento-dark.svg" width="100%" />
  </picture>
</p>

<br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/divider-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/divider-light.svg" />
  <img alt="" src="docs/divider-dark.svg" width="100%" />
</picture>

## Live Public Repository Benchmark

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/benchmarks-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/benchmarks-light.svg" />
    <img alt="DevVault visual real public repository benchmark" src="docs/benchmarks-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/tests-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/tests-light.svg" />
    <img alt="DevVault verified execution evidence" src="docs/tests-dark.svg" width="100%" />
  </picture>
</p>

Executed via [`scripts/benchmark-public-repos.mjs`](scripts/benchmark-public-repos.mjs) — full report in [`docs/validation/public-repos-benchmark.md`](docs/validation/public-repos-benchmark.md):

| Repository | Branch | Ecosystem | Status | Duration | SBOM Components | Findings |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `expressjs/express` | `master` | Node.js | `COMPLETED` | `68.8s` | `20` | `1` |
| `pallets/flask` | `main` | Python | `COMPLETED` | `12.1s` | `39` | `6` |
| `gin-gonic/gin` | `master` | Go | `COMPLETED` | `8.1s` | `47` | `3` |
| `colinhacks/zod` | `main` | TypeScript | `BLOCKED (Symlink)` | `2.0s` | `0` | `0` |

> [!IMPORTANT]
> **Why `colinhacks/zod` was intentionally blocked:** the repository contains a symlink (`.codex/skills`). DevVault's **Trusted GitHub Snapshot Fetcher** detected and rejected the archive before mounting it into Docker, proving symlink defenses work against real-world repositories.

---

## SHA-256 Pinned Analyzers

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/analyzers-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/analyzers-light.svg" />
    <img alt="DevVault 4 SHA-256 pinned analyzers" src="docs/analyzers-dark.svg" width="100%" />
  </picture>
</p>

| Analyzer | Version | License | DevVault Policy | SHA-256 Digest |
| :--- | :---: | :---: | :--- | :--- |
| **Syft** | `v1.18.1` | Apache-2.0 | `spdx-json` SBOM generation | `b8c170b8...f6e` |
| **Semgrep CE** | `1.100.0` | LGPL-2.1 (engine) | Custom DevVault rules (no Pro rules) | `7acf76ea...c25` |
| **Betterleaks** | `v2.0.3` | MIT | Offline `--redact --jsonl`, zero HTTP checks | `71cbc4c4...cf3` |
| **OSV-Scanner** | `v2.0.0` | Apache-2.0 | Dedicated offline DB, `2048m` RAM, `--no-ignore` | `ceea4d7c...61f` |

---

## Editorial Vault Visual Tour

<p align="center">
  <img src="docs/demo.webp" alt="DevVault 24-bit live test walkthrough (express, flask, gin benchmark and zod symlink block)" width="100%" />
</p>

### Editorial Sign-In & Security from the First Pixel

<p align="center">
  <img src="docs/screenshots/auth-dark.png" alt="Editorial Vault Sign-In and Register screen with hex-lattice backdrop" width="100%" />
</p>

**Retina `2×` (`2880×1800`)** screenshots captured from the `DevVault Showcase` workspace populated with **4 real public GitHub repositories** (`express`, `flask`, `gin`, `zod`), `106` SBOM components, and `10` redacted findings:

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/repositories-dark.png" alt="Real GitHub repositories catalog in DevVault" width="100%" />
      <br />
      <sub><strong>Repositories</strong> — 4 real public repos (Node, Python, Go, TS) with detail modal and scan triggers.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dependencies-dark.png" alt="Dependencies and SPDX SBOM in DevVault" width="100%" />
      <br />
      <sub><strong>Dependencies &amp; SBOM</strong> — <code>106</code> real components exported as <code>spdx-json · Syft</code> across 3 ecosystems.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/security-dark.png" alt="Security Center with redacted findings" width="100%" />
      <br />
      <sub><strong>Security Center</strong> — Redacted findings triage with severity, rule ID, file path &amp; RBAC audit trail.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/reports-dark.png" alt="PDF, JSON, CSV reports and historical diff" width="100%" />
      <br />
      <sub><strong>Reports &amp; Exports</strong> — Editorial <strong>PDF 1.4</strong> report, JSON, formula-safe CSV &amp; historical run comparison.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/assistant-dark.png" alt="Opt-in AI assistant grounded in real evidence" width="100%" />
      <br />
      <sub><strong>AI Assistant (opt-in)</strong> — Disabled by default; answers grounded in real evidence with anti-injection guards.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/settings-dark.png" alt="Workspace settings, RBAC and audit log" width="100%" />
      <br />
      <sub><strong>Settings &amp; RBAC</strong> — Workspace members, backend-enforced roles &amp; <code>AuditEvent</code> log.</sub>
    </td>
  </tr>
</table>

---

## Zero-Trust Isolation and Architecture

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg" />
    <img alt="DevVault 4-stage architecture workflow" src="docs/workflow-dark.svg" width="100%" />
  </picture>
</p>

> [!TIP]
> **Zero-Trust by architecture:** DevVault never executes install scripts, hooks, or builds from analyzed repositories. Every scan runs inside ephemeral containers with `--network=none`, `--read-only`, and CPU/RAM limits, and the AI assistant stays **disabled by default** until an `OWNER`/`ADMIN` explicitly enables it.

| Capability | **DevVault** | Isolated CLI scanners / generic dashboards |
| :--- | :---: | :---: |
| **`air-gapped` scan isolation** | ✓ `--network=none` + `--read-only` + RAM/CPU caps | ✗ Often runs on host |
| **SHA-256 pinned analyzers** | ✓ 4 digest-pinned container images | ~ Floating `latest` tags |
| **Safe tarball extraction** | ✓ Pure Node POSIX extractor (blocks symlinks/traversal) | ~ System tar defaults |
| **Mandatory secret redaction** | ✓ Betterleaks v2 `--redact` offline JSONL | ~ Risk of leaking raw secrets |
| **Historical run comparison** | ✓ Real findings &amp; SBOM diff | ✗ Ephemeral CLI output |
| **Opt-in guarded AI assistant** | ✓ Disabled by default + anti-injection | ✗ Implicit code upload |
| **Safe PDF / JSON / CSV exports** | ✓ Editorial PDF 1.4 + formula-safe CSV | ~ Unsanitized exports |

| Suite / Control | Result | Verified Evidence |
| :--- | :---: | :--- |
| **`npm run typecheck` + `npm run build`** | `PASSED` | Strict TypeScript &amp; production builds for `apps/api` and `apps/web`. |
| **`npm run test` (Pilot + API Unit)** | `PASSED` | **31/31 tests** (`13` pilot + `18` API unit, including PDF 1.4 &amp; `skipSymlinks`). |
| **Live E2E (5 suites)** | `PASSED` | `auth-rbac`, `integrations-repos`, `analysis-engine`, `reports-and-compare`, `ai-assistant`. |
| **Docker isolation controls** | `PASSED` | Read-only FS, no outbound network, symlink/traversal block, RAM cap (`exit=137`) &amp; cancel. |

<details>
<summary><strong>Core OpenAPI Endpoints</strong></summary>

<br />

| Area | Sample Routes (`/api/v1`) |
| :--- | :--- |
| **Auth &amp; sessions** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| **Workspaces &amp; RBAC** | `GET /workspaces`, `POST /workspaces/:id/members`, `GET /workspaces/:id/audit-events` |
| **GitHub App &amp; repos** | `POST /integrations/github/webhooks`, `GET /workspaces/:id/repositories`, `POST /repositories/public` |
| **Analysis &amp; triage** | `POST /repositories/:id/analyses`, `GET /analyses/:runId`, `PATCH /findings/:id/triage` |
| **Reports &amp; SBOM** | `GET /reports/overview`, `GET /reports/dependencies`, `GET /reports/compare`, `GET /reports/export` |
| **AI Assistant (opt-in)** | `PATCH /workspaces/:id/ai-settings`, `POST /workspaces/:id/ai/query` |

</details>

<details>
<summary><strong>Keyboard Shortcuts &amp; Editorial Vault UX</strong></summary>

<br />

| Feature | Detail |
| :--- | :--- |
| **`Ctrl + K` / `Cmd + K`** | Opens command palette to jump across all 10 views or toggle theme |
| **Live auto-refresh** | Polls `/health` and workspace metrics every 30 s while tab is visible |
| **PDF 1.4 export** | Zero-dependency editorial PDF generator alongside JSON and formula-safe CSV |
| **Accessibility** | Full `prefers-reduced-motion`, visible focus rings &amp; calibrated Dark/Light themes |

</details>

<details>
<summary><strong>Design System &amp; Editorial Vault Tokens</strong></summary>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/palette-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/palette-light.svg" />
    <img alt="Editorial Vault color tokens" src="docs/palette-dark.svg" width="100%" />
  </picture>
</p>

</details>

<details>
<summary><strong>Monorepo Structure</strong></summary>

<br />

```text
devvault/
├── analyzers/semgrep/rules/      # Custom SAST rules (devvault-baseline.yaml)
├── apps/
│   ├── api/                      # NestJS 12, Prisma 7, BullMQ, ScanRunner, Fetcher
│   └── web/                      # React 19.3 + Vite 7 + Tailwind CSS 4 (Editorial Vault)
├── docs/
│   ├── adr/                      # Architecture Decision Records (ADR)
│   ├── guides/                   # GitHub App setup guide
│   ├── screenshots/              # Retina 2× real screenshots (dark/light)
│   ├── social-preview.*          # GitHub OpenGraph 1280×640 social preview card
│   └── validation/               # Pilot & public benchmark reports
├── pilot/scan-runner/            # Isolation verification harnesses
├── scripts/                      # Multi-ecosystem real benchmark runner
└── tests/fixtures/corpus/        # Analyzer validation corpus
```

</details>

---

## Architectural Design Trade-offs

| Decision | Why It Was Chosen | Accepted Trade-off & Mitigation |
| :--- | :--- | :--- |
| **4 `SHA-256`-pinned containers with `--network=none` & `--read-only`** ([`ADRs`](docs/adr/README.md)) | Deterministic reproducibility and zero exfiltration when auditing untrusted repos. | Startup overhead per scanner and explicit digest rotation; guarantees real isolation. |
| **Pre-persistence secret redaction + symlink guard** | Prevents raw secrets from leaking into DB, logs, or CSV/PDF exports. | Reviewers inspect redacted excerpts rather than literal secret strings. |
| **Zero-dependency PDF 1.4 editorial generator** | No headless Chromium in backend: lower memory, smaller attack surface, faster CI. | Focused layout scope compared to arbitrary HTML/CSS; prioritizes reliability. |
| **Async orchestration with BullMQ + NestJS + Prisma 7** | Isolates heavy scans from HTTP API with controlled queues and retries. | Requires operating a worker and broker in production. |

---

## Real-World Usage Scenarios

<details open>
<summary><strong>Scenario 1 — Full air-gapped audit on <code>expressjs/express</code> & <code>gin-gonic/gin</code></strong></summary>

```text
[express] COMPLETED  68.8s  sbom=20  findings=1  isolation=--network=none,--read-only
[flask]   COMPLETED  12.1s  sbom=39  findings=6  isolation=--network=none,--read-only
[gin]     COMPLETED   8.1s  sbom=47  findings=3  isolation=--network=none,--read-only
```

</details>

<details>
<summary><strong>Scenario 2 — Real symlink attack block on <code>colinhacks/zod</code></strong></summary>

```text
[zod] BLOCKED (Symlink)  2.0s  reason="External symlink detected: .codex/skills"
      Docker mount aborted before scanner execution.
```

</details>

<details>
<summary><strong>Scenario 3 — Offline secret detection & redaction (Betterleaks)</strong></summary>

```json
{"rule":"generic-api-key","file":"src/config.ts","line":14,"match":"API_KEY=[REDACTED]","offline":true}
```

</details>

<details>
<summary><strong>Scenario 4 — Zero-dependency PDF 1.4 & formula-safe CSV export</strong></summary>

```text
PDF  : editorial-report.pdf (PDF 1.4 zero-dep generator, no headless Chromium)
CSV  : '=CMD|'/C calc'!A0' -> neutralized with leading apostrophe before export
```

</details>

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL 18 (5439:5432) and Redis 7 (6380:6379)
docker compose up -d

# 3. Generate Prisma client and apply migrations
npm run prisma:generate --workspace=@devvault/api
npm run prisma:migrate --workspace=@devvault/api

# 4. Typecheck, build and test
npm run typecheck && npm run build && npm run test

# 5. Start API (3001) and Web (5173)
npm run dev:api
npm run dev:web
```

## License

Licensed under **MIT**. See [LICENSE](LICENSE), [CONTRIBUTING.md](CONTRIBUTING.md), [NOTICE](NOTICE), and [SECURITY.md](SECURITY.md).

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/footer-light.svg" />
    <img alt="DevVault — Built to analyze real repositories with verifiable evidence" src="docs/footer-dark.svg" width="100%" />
  </picture>
  <br />
  <a href="#top"><sub>↑ Back to top</sub></a>
</div>
