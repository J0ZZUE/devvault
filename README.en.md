<div align="center">
  <img src="docs/assets/devvault-cover.jpg" alt="DevVault — Repository Intelligence Platform" width="100%" />

  <h1>DevVault</h1>
  <p><strong>Software repository intelligence, SBOM inventory, and isolated security analysis platform</strong></p>

  <p>
    <img src="https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 12" />
    <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=0F1118" alt="React 19.3" />
    <img src="https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 7" />
    <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 18" />
    <img src="https://img.shields.io/badge/BullMQ-Redis-DC382D?style=flat-square&logo=redis&logoColor=white" alt="BullMQ + Redis" />
    <img src="https://img.shields.io/badge/Docker-Isolated_Workers-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Isolated Workers" />
    <img src="https://img.shields.io/badge/License-MIT-B4C5FF?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="README.md">Español</a> ·
    <a href="docs/validation/public-repos-benchmark.md">Benchmark</a> ·
    <a href="docs/validation/pilot-evidence-report.md">Isolation Evidence</a> ·
    <a href="docs/guides/github-app-setup.md">GitHub App Guide</a> ·
    <a href="SECURITY.md">Security</a>
  </p>
</div>

---

## Overview

**DevVault** connects authorized GitHub repositories (public immediately, private via a read-only GitHub App) and analyzes them inside **ephemeral, isolated Docker containers** (`--read-only`, `--network=none`, `--cap-drop=ALL`, non-root `65532:65532`).

It unifies **SPDX SBOM inventory**, **SAST findings**, **redacted secret detection**, **run-to-run diffs**, **formula-safe JSON/CSV report exports**, and an **opt-in evidence-grounded AI Assistant**.

## Interface Preview (*Editorial Vault*)

<p align="center">
  <img src="docs/assets/screen-overview-light.png" alt="DevVault Overview — Light Mode with live data" width="100%" />
</p>

## Live Multi-Ecosystem Benchmark

| Repository | Branch | Ecosystem | Modules | Status | Duration | SBOM Components | Findings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `expressjs/express` | `master` | JavaScript / Node.js | `syft`, `semgrep-ce`, `betterleaks` | `COMPLETED` | `68.8 s` | `20` | `1` |
| `colinhacks/zod` | `main` | TypeScript | `syft`, `betterleaks` | `FAILED` (`ISO-06`) | `2.0 s` | `0` | `0` |
| `pallets/flask` | `main` | Python | `syft`, `betterleaks` | `COMPLETED` | `12.1 s` | `39` | `6` |
| `gin-gonic/gin` | `master` | Go | `syft`, `betterleaks` | `COMPLETED` | `8.1 s` | `47` | `3` |

## Quick Start

```bash
npm install
npm run infra:up
cp .env.example .env && cp .env.example apps/api/.env
cd apps/api && npx prisma migrate dev && npx prisma generate && cd ../..
npm run typecheck && npm run build && npm run test
```

Default local ports: Web `5173`, API `3001`, PostgreSQL 18 `5439`, Redis `6380`.

## License & Notices

Released under the [MIT License](LICENSE). Third-party container analyzers retain their respective licenses (see [NOTICE](NOTICE)).
