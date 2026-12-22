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
    <img src="https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 12" />
    <img src="https://img.shields.io/badge/React-19.3-2563EB?style=flat-square&logo=react&logoColor=white" alt="React 19.3" />
    <img src="https://img.shields.io/badge/Prisma-7.10-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 7.10" />
    <img src="https://img.shields.io/badge/PostgreSQL-18-336791?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 18" />
    <img src="https://img.shields.io/badge/Docker-Air--Gapped-0EA5E9?style=flat-square&logo=docker&logoColor=white" alt="Docker Air-Gapped" />
    <img src="https://img.shields.io/badge/Unit%20%26%20Pilot-31%2F31%20passing-10B981?style=flat-square" alt="31/31 tests passing" />
    <img src="https://img.shields.io/badge/E2E-5%2F5%20suites-7C3AED?style=flat-square" alt="5/5 E2E suites" />
    <img src="https://img.shields.io/badge/License-MIT-3B82F6?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#purpose--vision"><strong>Purpose</strong></a> ·
    <a href="#use-cases"><strong>Use cases</strong></a> ·
    <a href="#comparison"><strong>Comparison</strong></a> ·
    <a href="#visual-tour"><strong>Visual tour</strong></a> ·
    <a href="#real-test-evidence"><strong>Test evidence</strong></a> ·
    <a href="#analyzers--capabilities"><strong>Analyzers</strong></a> ·
    <a href="#architecture"><strong>Architecture</strong></a> ·
    <a href="#local-development"><strong>Development</strong></a>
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

## Purpose & Vision

Evaluating a software repository usually means jumping between GitHub, CLI scanners, spreadsheets, and disconnected alerts. **DevVault** unifies that workflow into a **verifiable, auditable, security-first** platform built on four principles:

1. **Real isolation of analyzed code:** every scan runs inside ephemeral Docker containers with `--network=none`, `--read-only` mounts, CPU/RAM limits, and zero access to databases or credentials.
2. **Traceability & reproducibility:** all four analyzers are pinned by **SHA-256** digest; a failed run never overwrites the last valid result.
3. **Least-privilege GitHub integration:** uses a **read-only GitHub App**, HMAC-SHA256 webhook verification over `rawBody`, and `X-GitHub-Delivery` deduplication.
4. **Editorial Vault identity:** bespoke visual language (`Instrument Serif` + `Instrument Sans` + `Source Code Pro`), complete dark and light themes, and selective Liquid Glass.

> [!TIP]
> **Zero-Trust by architecture:** DevVault never executes install scripts, hooks, or repository builds. Source files are treated strictly as data, and the AI Assistant stays **disabled by default** until explicitly enabled by an `OWNER`/`ADMIN`.

---

## Use Cases

<table>
  <tr>
    <td width="50%">
      <strong>Individual developers &amp; portfolios</strong><br />
      <sub>Connect public or private repositories, generate SPDX SBOM inventories, and prove software quality and security hygiene with real evidence.</sub>
    </td>
    <td width="50%">
      <strong>Tech leads &amp; architects</strong><br />
      <sub>Track multi-ecosystem dependencies (Node, Python, Go), compare historical runs, and prioritize technical debt before each release.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Security teams (AppSec)</strong><br />
      <sub>Triage SAST, OSV, and redacted secret findings across states (<code>open</code>, <code>confirmed</code>, <code>in_review</code>, <code>accepted</code>, <code>mitigated</code>, <code>false_positive</code>).</sub>
    </td>
    <td width="50%">
      <strong>Organizations &amp; auditing</strong><br />
      <sub>Backend-enforced RBAC, <code>AuditEvent</code> logs, and JSON/CSV exports hardened against spreadsheet formula injection.</sub>
    </td>
  </tr>
</table>

---

## Comparison

| Capability | **DevVault** | Isolated CLI scanners / generic dashboards |
| :--- | :---: | :---: |
| **Air-gapped isolation** | ✓ `--network=none` + `--read-only` + RAM/CPU limits | ✗ Often run directly on host |
| **SHA-256 digest-pinned analyzers** | ✓ 4 digest-pinned container images | ~ Floating `latest` tags |
| **Hardened tarball extraction** | ✓ Pure Node POSIX tar guard (`ISO-05..08`) | ~ Relies on OS extraction defaults |
| **Mandatory secret redaction** | ✓ Betterleaks v2 `--redact` JSONL offline | ~ Risk of leaking raw secrets in logs |
| **Historical run comparator** | ✓ Real diff of findings and SBOM | ✗ Ephemeral CLI output |
| **Opt-in AI with guardrails** | ✓ Disabled by default + anti-injection | ✗ Implicit code transmission |
| **Editorial PDF / JSON / Safe CSV reports** | ✓ Zero-dep PDF 1.4 generator + formula-safe CSV | ~ Unsanitized raw exports |
| **Navigation & per-repo detail view** | ✓ `Ctrl+K` palette, SVG trend chart & `ISO-06` modal | ✗ Flat list with no drill-down |

---

## Visual Tour

### Editorial Access & Security From Pixel One

<p align="center">
  <img src="docs/screenshots/auth-dark.png" alt="Editorial Vault Login and Register screen with hexagonal lattice" width="100%" />
</p>

Real **Retina 2× (`2880×1800`)** screenshots captured on the `showcase@devvault.local` workspace populated with **4 real public GitHub repositories** (`expressjs/express`, `pallets/flask`, `gin-gonic/gin`, `colinhacks/zod`), `106` SBOM components, and `10` redacted findings:

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/repositories-dark.png" alt="Real GitHub repository catalog in DevVault" width="100%" />
      <br />
      <sub><strong>Repositories</strong> — Live catalog of 4 public GitHub repos (Node, Python, Go, TS) with <code>ISO-06</code> detail modal and scan triggers.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dependencies-dark.png" alt="Dependencies and SPDX SBOM in DevVault" width="100%" />
      <br />
      <sub><strong>Dependencies &amp; SBOM</strong> — Real inventory of <code>106</code> components in <code>spdx-json · Syft</code> format across 3 ecosystems.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/security-dark.png" alt="Security Center with redacted findings" width="100%" />
      <br />
      <sub><strong>Security Center</strong> — Triage view for redacted findings with severity distribution, rule metadata, and RBAC traceability.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/reports-dark.png" alt="PDF, JSON, CSV reports and run comparator" width="100%" />
      <br />
      <sub><strong>Reports &amp; Exports</strong> — Zero-dep editorial <strong>PDF 1.4</strong> report, technical JSON, safe CSV, and historical run comparator.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/assistant-dark.png" alt="Opt-in AI Assistant with evidence citations" width="100%" />
      <br />
      <sub><strong>AI Assistant (opt-in)</strong> — Disabled by default; answers grounded in real workspace evidence with anti-injection guards.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/settings-dark.png" alt="Workspace Settings, RBAC, and Audit Log" width="100%" />
      <br />
      <sub><strong>Settings &amp; RBAC</strong> — Members, backend-enforced roles, and <code>AuditEvent</code> history.</sub>
    </td>
  </tr>
</table>

---

## Real Test Evidence

### 1. Multi-ecosystem real public GitHub repo benchmark

Executed via [`scripts/benchmark-public-repos.mjs`](scripts/benchmark-public-repos.mjs) — full report in [`docs/validation/public-repos-benchmark.md`](docs/validation/public-repos-benchmark.md):

| Repository | Branch | Ecosystem | Status | Duration | SBOM Components | Findings |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `expressjs/express` | `master` | Node.js | `COMPLETED` | `68.8s` | `20` | `1` |
| `pallets/flask` | `main` | Python | `COMPLETED` | `12.1s` | `39` | `6` |
| `gin-gonic/gin` | `master` | Go | `COMPLETED` | `8.1s` | `47` | `3` |
| `colinhacks/zod` | `main` | TypeScript | `FAILED (ISO-06)` | `2.0s` | `0` | `0` |

> [!IMPORTANT]
> **Why `colinhacks/zod` intentionally failed (`ISO-06`):** the real repository contains a symlink (`.codex/skills`). DevVault's **Trusted GitHub Snapshot Fetcher** detected and rejected the tarball before mounting it into Docker, proving symlink protections work against real repositories.

### 2. Isolation controls & automated test suites

| Suite / Control | Status | Verified evidence |
| :--- | :---: | :--- |
| `npm run typecheck` | `PASSED` | Strict TypeScript across the monorepo |
| `npm run build` | `PASSED` | Production builds for `apps/api` and `apps/web` |
| `npm run test` (Pilot + API Unit) | `PASSED` | **31/31 tests** (`13` pilot + `18` API unit, incl. PDF 1.4 & `skipSymlinks`) |
| Live E2E (`auth-rbac`, `integrations-repos`, `analysis-engine`, `reports-and-compare`, `ai-assistant`) | `PASSED` | **5/5 suites** on real PostgreSQL 18 and Redis 7 |
| `ISO-RO` / `ISO-04` (Read-only / No network) | `PASSED` | Docker Engine `29.10.1` blocks writes and egress |
| `ISO-05..08` (Path traversal / symlinks / tar limits) | `PASSED` | Verified with fixture and real `colinhacks/zod` |
| `ISO-09` (Memory limit) | `PASSED` | Over-limit process killed by kernel (`exit=137`) |
| `ISO-10/14` (Timeout & cancellation) | `PASSED` | Ephemeral containers cleaned up reliably |

---

## Analyzers & Capabilities

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/analyzers-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/analyzers-light.svg" />
    <img alt="DevVault 4 digest-pinned analyzers map" src="docs/analyzers-dark.svg" width="100%" />
  </picture>
</p>

| Analyzer | Version | License | DevVault Policy | SHA-256 Digest |
| :--- | :---: | :---: | :--- | :--- |
| **Syft** | `v1.18.1` | Apache-2.0 | `spdx-json` SBOM generation | `b8c170b8...f6e` |
| **Semgrep CE** | `1.100.0` | LGPL-2.1 (engine) | DevVault-owned rules only (no Pro rules) | `7acf76ea...c25` |
| **Betterleaks** | `v2.0.3` | MIT | Offline `--redact --jsonl`, no HTTP validation | `71cbc4c4...cf3` |
| **OSV-Scanner** | `v2.0.0` | Apache-2.0 | Dedicated offline DB, `2048m` RAM, `--no-ignore` | `ceea4d7c...61f` |

---

## Architecture

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg" />
    <img alt="DevVault 4-stage execution architecture" src="docs/workflow-dark.svg" width="100%" />
  </picture>
</p>

- **Backend:** NestJS 12, strict TypeScript, Prisma ORM 7 (`7.10.1`), PostgreSQL 18, Redis 7, BullMQ, OpenAPI `1.0.0-alpha`.
- **Frontend:** React 19.3, Vite 7, Tailwind CSS 4, **Editorial Vault** visual system.
- **Workers & Security:** Docker Engine with SHA-256 pinned images, pure Node POSIX tar extractor, and `AuditEvent` logging.

---

## Local Development

```bash
npm install
docker compose up -d
npm run prisma:generate --workspace=@devvault/api
npm run prisma:migrate --workspace=@devvault/api
npm run typecheck
npm run build
npm run test
npm run dev:api
npm run dev:web
```

> [!NOTE]
> Default local ports: **PostgreSQL 18 `5439`**, **Redis 7 `6380`**, **API `3001`**, **Web `5173`**.

---

## License

Released under the **MIT License**. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/footer-light.svg" />
    <img alt="DevVault — Built for verifiable repository intelligence" src="docs/footer-dark.svg" width="100%" />
  </picture>
  <br />
  <a href="#top"><sub>↑ Back to top</sub></a>
</div>
