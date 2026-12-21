<div align="center">
  <img src="docs/assets/devvault-cover.jpg" alt="DevVault — Repository Intelligence Platform" width="100%" />

  <h1>DevVault</h1>
  <p><strong>Plataforma de inteligencia, análisis SBOM y seguridad de repositorios de software</strong></p>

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
    <a href="README.en.md">English</a> ·
    <a href="docs/validation/public-repos-benchmark.md">Benchmark real</a> ·
    <a href="docs/validation/pilot-evidence-report.md">Evidencia de aislamiento</a> ·
    <a href="docs/guides/github-app-setup.md">Guía GitHub App</a> ·
    <a href="SECURITY.md">Seguridad</a>
  </p>
</div>

---

## Qué es DevVault

**DevVault** conecta repositorios de código (públicos de inmediato y privados mediante GitHub App de solo lectura) y los analiza en **contenedores Docker efímeros y aislados** (`--read-only`, `--network=none`, `--cap-drop=ALL`, usuario no root `65532:65532`).

En lugar de mostrar métricas aisladas o resultados inventados, centraliza **inventario SBOM (SPDX)**, **hallazgos SAST**, **detección de secretos con redacción obligatoria**, **comparativas históricas entre ejecuciones**, **reportes JSON/CSV** y un **asistente IA opt-in** que responde únicamente con hechos verificables de PostgreSQL.

## Vista previa de la interfaz (*Editorial Vault*)

<p align="center">
  <img src="docs/assets/screen-overview-light.png" alt="DevVault Overview — Modo Claro con datos reales" width="100%" />
</p>

*Identidad visual propia (`Instrument Serif` + `Instrument Sans` + `Source Code Pro`), temas oscuro y claro completos, Liquid Glass selectivo en navegación y datos 100% reales de la API.*

## Arquitectura

```mermaid
flowchart LR
  User["Usuario (Web React 19.3 + Vite)"] --> API["API NestJS 12 + RBAC"]
  API --> PG[("PostgreSQL 18 (Prisma 7)")]
  API --> Redis[("Redis + BullMQ")]
  API --> GH["GitHub App (Solo lectura) / Webhooks HMAC"]
  Redis --> Fetcher["Trusted GitHub Snapshot Fetcher"]
  Fetcher -->|"Tarball validado (ISO-05..08)"| Runner["Contenedores Docker aislados (--network=none)"]
  Runner --> Syft["Syft v1.18.1 (SBOM)"]
  Runner --> Semgrep["Semgrep CE (Reglas MIT)"]
  Runner --> Betterleaks["Betterleaks v2.0.3 (Secretos)"]
  Syft --> PG
  Semgrep --> PG
  Betterleaks --> PG
```

## Benchmark real con repositorios públicos multi-ecosistema

Ejecutado contra GitHub real desde la API y los workers aislados locales (`Docker Engine 29.10.1`):

| Repositorio | Rama | Ecosistema | Analizadores | Estado | Duración | Componentes SBOM | Hallazgos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `expressjs/express` | `master` | JavaScript / Node.js | `syft`, `semgrep-ce`, `betterleaks` | `COMPLETED` | `68.8 s` | `20` | `1` |
| `colinhacks/zod` | `main` | TypeScript | `syft`, `betterleaks` | `FAILED` (`ISO-06`) | `2.0 s` | `0` | `0` |
| `pallets/flask` | `main` | Python | `syft`, `betterleaks` | `COMPLETED` | `12.1 s` | `39` | `6` |
| `gin-gonic/gin` | `master` | Go | `syft`, `betterleaks` | `COMPLETED` | `8.1 s` | `47` | `3` |

> **Nota de seguridad real:** `colinhacks/zod` fue bloqueado en `2.0 s` por la política estricta `ISO-06` al detectar un symlink (`.codex/skills`) dentro del tarball, demostrando que la defensa contra escape de directorios opera en vivo.

## Capacidades principales (`DV-01` a `DV-10`)

- **Identidad y RBAC (`DV-02`):** contraseñas con `scrypt` + `timingSafeEqual`, sesiones `HttpOnly` revocables con hash SHA-256, aislamiento estricto por workspace y auditoría (`AuditEvent`).
- **GitHub App y Webhooks (`DV-03`):** permisos exclusivamente de solo lectura, verificación `HMAC-SHA256` sobre `rawBody`, deduplicación por `X-GitHub-Delivery` y revocación en tiempo real.
- **Motor de análisis aislado (`DV-04 / DV-05`):** cola asíncrona BullMQ + Redis, imágenes fijadas por digest `@sha256:...`, **Trusted GitHub Snapshot Fetcher** en Node.js puro (sin shell), bloqueo de path traversal/symlinks/zip-bombs y triage de hallazgos con RBAC.
- **Dependencias, Comparativa y Reportes (`DV-06 / DV-08`):** explorador SBOM filtrable, diff entre ejecuciones y exportación JSON/CSV protegida contra inyección de fórmulas.
- **AI Assistant opt-in (`DV-09`):** desactivado por defecto en cada workspace, sanitización contra prompt injection, sin envío de código privado a terceros y citas verificables.

## Arranque local

### Requisitos
- Node.js `>= 22`
- Docker Desktop activo (Linux Engine)

```bash
# 1. Instalar dependencias del monorepo
npm install

# 2. Levantar PostgreSQL 18 (5439) y Redis (6380)
npm run infra:up

# 3. Configurar entorno y ejecutar migraciones
cp .env.example .env
cp .env.example apps/api/.env
cd apps/api && npx prisma migrate dev && npx prisma generate && cd ../..

# 4. Verificar tipos, compilar y correr pruebas unitarias
npm run typecheck && npm run build && npm run test

# 5. Iniciar API (3001) y Web (5173)
npm --workspace @devvault/api run start
npm --workspace @devvault/web run dev
```

| Servicio | URL / Puerto |
| --- | --- |
| Web (`apps/web`) | `http://127.0.0.1:5173` |
| API (`apps/api`) | `http://127.0.0.1:3001/api/v1` |
| OpenAPI `1.0.0-alpha` | `http://127.0.0.1:3001/api/v1/docs-json` |
| PostgreSQL 18 | `localhost:5439` |
| Redis | `localhost:6380` |

Para conectar **repositorios privados** y webhooks en vivo, sigue [docs/guides/github-app-setup.md](docs/guides/github-app-setup.md).

## Licencia y atribuciones

Publicado bajo licencia [MIT](LICENSE). Las herramientas externas ejecutadas en contenedores aislados mantienen sus propias licencias (ver [NOTICE](NOTICE)).
