# DevVault — Repository Intelligence Platform

> Modular monolith + isolated container scan workers for software repository intelligence, dependency inventory, and security analysis.  
> [Leer en español](README.md)

## Implemented Milestones (`DV-01` to `DV-10`)

- **Pilot Validation:** `T-01..T-15` corpus, Docker isolation (`--read-only --network=none --cap-drop=ALL`), and digest-pinned `syft`, `semgrep-ce` (MIT custom rules), `betterleaks`, and `osv-scanner` (offline DB).
- **`DV-01` Foundation:** `npm workspaces` monorepo, NestJS 12, Prisma 7, PostgreSQL 18, Redis, React 19.3 + Vite 7 + Tailwind CSS 4, and minimal-privilege GitHub Actions CI.
- **`DV-02` Auth & RBAC:** `scrypt` password hashing, revocable `HttpOnly` sessions, isolated workspaces, backend RBAC guards, and `AuditEvent` trail.
- **`DV-03` GitHub Integration:** Read-only GitHub App adapter, HMAC-SHA256 webhook verification over raw body with `X-GitHub-Delivery` deduplication, and repository catalog.
- **`DV-04 / DV-05` Analysis Engine:** BullMQ + Redis async queue, isolated `ScanRunnerService`, `Finding` triage with RBAC, and `SbomArtifact` persistence.
- **`DV-06 / DV-08` Reports & SBOM:** Workspace overview metrics, SBOM dependencies explorer, run-to-run diffing, and formula-safe JSON/CSV report exports.
- **`DV-09 / DV-10` AI Assistant & Docs:** Opt-in (disabled by default) evidence-grounded assistant with prompt-injection sanitization and no external code sharing.

## Quick Start

```bash
npm install
npm run infra:up
cd apps/api && npx prisma migrate dev && npx prisma generate && cd ../..
npm run typecheck && npm run build && npm run test
```

Default local ports: Web `5173`, API `3001`, PostgreSQL 18 `5439`, Redis `6380`.
