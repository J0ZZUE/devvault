<a id="top"></a>
<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/banner-light.svg" />
    <img alt="DevVault — Repository Intelligence, SBOM & Security Analysis Platform" src="docs/banner-dark.svg" width="100%" />
  </picture>

  <br />

  <p><a href="README.md">Español</a> · <strong>English</strong></p>

  <p>
    <a href="https://github.com/J0ZZUE/devvault/actions/workflows/ci.yml"><img src="https://github.com/J0ZZUE/devvault/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
    <img src="https://img.shields.io/badge/NestJS-12-161B24?style=flat-square&amp;labelColor=0D0F14&amp;logo=nestjs&amp;logoColor=CBD5E1" alt="NestJS 12" />
    <img src="https://img.shields.io/badge/PostgreSQL-18-161B24?style=flat-square&amp;labelColor=0D0F14&amp;logo=postgresql&amp;logoColor=CBD5E1" alt="PostgreSQL 18" />
    <img src="https://img.shields.io/badge/Docker-Air--Gapped-161B24?style=flat-square&amp;labelColor=0D0F14&amp;logo=docker&amp;logoColor=CBD5E1" alt="Docker Air-Gapped" />
    <img src="https://img.shields.io/badge/License-MIT-161B24?style=flat-square&amp;labelColor=0D0F14" alt="MIT License" />
    <a href="https://j0zzue.github.io/#lab"><img src="https://img.shields.io/badge/Studio-Interactive%20Lab%20%E2%86%97-1F4E54?style=flat-square&amp;labelColor=0D0F14" alt="Interactive Lab" /></a>
  </p>

  <p>
    <a href="#why-devvault"><strong>Why DevVault</strong></a> ·
    <a href="#quick-start"><strong>Quick Start</strong></a> ·
    <a href="#architecture--decisions"><strong>Architecture</strong></a> ·
    <a href="#telemetry--evidence"><strong>Telemetry</strong></a> ·
    <a href="#interface--scenarios"><strong>Interface &amp; Scenarios</strong></a>
  </p>

  <p>
    <sub>
      <strong>DevVault</strong> connects GitHub repositories and runs <strong>SPDX SBOM</strong> generation, redacted secret scanning, <strong>SAST</strong>, and vulnerability checks inside <em>air-gapped</em> Docker workers pinned by <strong><code>SHA-256</code></strong>.
    </sub>
  </p>
</div>

<p align="center">
  <img src="docs/demo.webp" alt="DevVault — 1440×900 lossless live demo (express, flask, gin & zod symlink block)" width="100%" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/bento-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/bento-light.svg" />
    <img alt="DevVault Core Pillars" src="docs/bento-dark.svg" width="100%" />
  </picture>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/divider-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/divider-light.svg" />
  <img alt="" src="docs/divider-dark.svg" width="100%" />
</picture>

## Why DevVault

Auditing untrusted source code requires strict network and filesystem isolation, pinned scanner versions, and zero raw secret exposure. **DevVault** turns that discipline into a **reproducible, audit-ready** platform:

1. **Air-gapped Docker workers:** every scan runs with `--network=none`, `--read-only`, RAM caps (`2048m` OSV), and zero credentials.
2. **4 digest-pinned `SHA-256` analyzers:** **Syft**, **Semgrep CE**, **Betterleaks**, and **OSV-Scanner** for deterministic results.
3. **Real symlink defense:** the *Trusted GitHub Snapshot Fetcher* rejects external symlinks before mounting archives into Docker (proven on `colinhacks/zod`).
4. **Zero-dependency editorial reports:** native **PDF 1.4** generator (no headless Chromium) and formula-safe CSV exports.

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL 18 (5439:5432) and Redis 7 (6380:6379)
docker compose up -d

# 3. Generate Prisma client, migrate & start API (3001) + Web (5173)
npm run db:generate && npm run db:migrate && npm run dev
```

---

## Architecture & Decisions

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg" />
    <img alt="DevVault 4-stage architecture workflow" src="docs/workflow-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/analyzers-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/analyzers-light.svg" />
    <img alt="DevVault 4 SHA-256 pinned analyzers" src="docs/analyzers-dark.svg" width="100%" />
  </picture>
</p>

| Decision | Why it was chosen | Accepted trade-off & mitigation |
| :--- | :--- | :--- |
| **4 `SHA-256`-pinned containers with `--network=none`** | Deterministic reproducibility & zero exfiltration on untrusted repos. | Per-scanner startup overhead & explicit digest rotation. |
| **Pre-persistence redaction + symlink guard** | Prevents raw secrets from reaching DB, logs, or CSV/PDF exports. | Reviewers inspect redacted excerpts instead of raw secret values. |
| **Zero-dependency PDF 1.4 generator** | No headless Chromium: lower RAM, smaller attack surface & light CI. | More constrained layout than arbitrary HTML/CSS; favors stability. |
| **Async BullMQ + NestJS + Prisma 7 orchestration** | Isolates heavy scans from HTTP API with controlled retries & queues. | Requires running worker & broker in production. |

<details>
<summary><strong>Core Endpoints &amp; OpenAPI Contract (<code>/api/v1</code>)</strong></summary>

<br />

| Area | Routes |
| :--- | :--- |
| **Auth &amp; Workspaces** | `POST /auth/register`, `/login`, `/logout`, `GET /workspaces`, `/:id/members` |
| **GitHub App &amp; repos** | `POST /integrations/github/webhooks`, `GET /workspaces/:id/repositories`, `POST /repositories/public` |
| **Analyses &amp; triage** | `POST /repositories/:id/analyses`, `GET /analyses/:runId`, `PATCH /findings/:id/triage` |
| **Reports &amp; opt-in AI** | `GET /reports/overview`, `/dependencies`, `/compare`, `/export`, `POST /workspaces/:id/ai/query` |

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
├── apps/api/                     # NestJS 12, Prisma 7, BullMQ, ScanRunner, Fetcher
├── apps/web/                     # React 19.3 + Vite 7 + Tailwind CSS 4 (Editorial Vault)
├── docs/                         # adr/, guides/, screenshots/, validation/ & SVGs
└── scripts/                      # Real multi-ecosystem benchmark
```

</details>

---

## Telemetry & Evidence

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/tests-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/tests-light.svg" />
    <img alt="DevVault verified execution evidence" src="docs/tests-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/benchmarks-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/benchmarks-light.svg" />
    <img alt="DevVault visual real public repository benchmark" src="docs/benchmarks-dark.svg" width="100%" />
  </picture>
</p>

> [!IMPORTANT]
> **Why `colinhacks/zod` was intentionally blocked (`2.0s`):** it contains an external symlink (`.codex/skills`). The *Trusted GitHub Snapshot Fetcher* rejected the archive before mounting it into Docker. Full report: [`docs/validation/public-repos-benchmark.md`](docs/validation/public-repos-benchmark.md).

---

## Interface & Scenarios

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/overview-dark.png" alt="DevVault overview dashboard" width="100%" />
      <br />
      <sub><strong>Overview (Dark)</strong> — 4-repo telemetry &amp; <code>106</code> SBOM items.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/repositories-dark.png" alt="Real repositories catalog" width="100%" />
      <br />
      <sub><strong>Repositories</strong> — Node, Python, Go &amp; TS block.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/dependencies-dark.png" alt="Dependencies and SPDX SBOM" width="100%" />
      <br />
      <sub><strong>Dependencies &amp; SBOM</strong> — <code>spdx-json · Syft</code> inventory.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/security-dark.png" alt="Security Center redacted findings" width="100%" />
      <br />
      <sub><strong>Security</strong> — Redacted triage with RBAC trail.</sub>
    </td>
  </tr>
</table>

<details open>
<summary><strong>Scenario 1 — Air-Gapped Audit on <code>express</code>, <code>flask</code>, and <code>gin</code></strong></summary>

```bash
node scripts/benchmark-public-repos.mjs
# [express] COMPLETED 68.8s sbom=20 findings=1 | [flask] COMPLETED 12.1s sbom=39 findings=6 | [gin] COMPLETED 8.1s sbom=47 findings=3
```

</details>

<details>
<summary><strong>Scenario 2 — Real Symlink Block on <code>colinhacks/zod</code></strong></summary>

```text
[zod] BLOCKED (Symlink) 2.0s reason="External symlink detected: .codex/skills"
      Docker mount aborted before scanner execution.
```

</details>

<details>
<summary><strong>Scenario 3 — Offline Secret Detection &amp; Redaction via Betterleaks</strong></summary>

```json
{"rule":"generic-api-key","file":"src/config.ts","line":14,"match":"API_KEY=[REDACTED]","offline":true}
```

</details>

<details>
<summary><strong>Scenario 4 — Editorial PDF 1.4 &amp; Formula-Safe CSV Export</strong></summary>

```text
PDF : editorial-report.pdf (PDF 1.4 zero-dependency generator)
CSV : '=CMD|'/C calc'!A0' -> neutralized with leading apostrophe
```

</details>

---

## License

Licensed under **[MIT](LICENSE)**.

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/footer-light.svg" />
    <img alt="DevVault Footer" src="docs/footer-dark.svg" width="100%" />
  </picture>
  <br />
  <a href="#top"><sub>↑ Back to top</sub></a>
</div>
