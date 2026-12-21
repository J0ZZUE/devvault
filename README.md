# DevVault — Repository Intelligence Platform

> Plataforma de inteligencia, análisis y seguridad de repositorios de software (monolito modular + workers aislados).  
> [Read in English](README.en.md)

## Estado del proyecto (`DV-01` a `DV-10`)

| Épica | Alcance | Estado |
| --- | --- | --- |
| Piloto | Corpus `T-01..T-15`, aislamiento Docker (`--read-only --network=none --cap-drop=ALL`) y 4 analizadores reales fijados por digest | Completado |
| `DV-01` | Monorepo (`npm workspaces`), NestJS 12, Prisma 7, PostgreSQL 18, Redis, React 19.3 + Vite 7 + Tailwind CSS 4, CI inicial | Completado |
| `DV-02` | Identidad, sesiones `HttpOnly` revocables, workspaces, RBAC en backend y `AuditEvent` | Completado |
| `DV-03` | Adaptador GitHub App solo lectura, webhooks HMAC-SHA256 con deduplicación `X-GitHub-Delivery` y catálogo de repositorios | Completado |
| `DV-04 / DV-05` | Motor de análisis con BullMQ + Redis, `ScanRunnerService` aislado, `Finding` + triage RBAC y `SbomArtifact` | Completado |
| `DV-06 / DV-08` | `Overview`, inventario de dependencias SBOM, comparativa histórica entre ejecuciones y exportación JSON/CSV | Completado |
| `DV-09 / DV-10` | `AI Assistant` opt-in (desactivado por defecto) basado en evidencias verificables, protección contra prompt injection y docs bilingües | Completado |

## Requisitos locales

- Node.js `>= 22` (validado con `v22.21.0`).
- Docker Desktop activo (Linux Engine).

## Arranque local

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar PostgreSQL 18 (puerto 5439) y Redis (puerto 6380)
npm run infra:up

# 3. Aplicar migraciones y generar Prisma Client 7
cd apps/api && npx prisma migrate dev && npx prisma generate && cd ../..

# 4. Compilar, verificar tipos y correr pruebas unitarias
npm run typecheck
npm run build
npm run test

# 5. Iniciar API (puerto 3001) y Web (puerto 5173)
npm --workspace @devvault/api run start
npm --workspace @devvault/web run dev
```

## Puertos locales por defecto

| Servicio | Puerto |
| --- | --- |
| Web (`apps/web`) | `5173` |
| API (`apps/api`) | `3001` (`/api/v1`, OpenAPI en `/api/v1/docs-json`) |
| PostgreSQL 18 | `5439` |
| Redis | `6380` |

## Seguridad

Consulta [SECURITY.md](SECURITY.md) y la evidencia real del piloto en [docs/validation/pilot-evidence-report.md](docs/validation/pilot-evidence-report.md).
