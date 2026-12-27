<a id="top"></a>
<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/banner-light.svg" />
    <img alt="DevVault — Repository Intelligence, SBOM & Security Analysis Platform" src="docs/banner-dark.svg" width="100%" />
  </picture>

  <br />

  <p>
    <strong>Español</strong> · <a href="README.en.md">English</a>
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
    <a href="#benchmark-en-repositorios-reales"><strong>Benchmark real</strong></a> ·
    <a href="#analizadores-fijados-por-sha-256"><strong>Analizadores</strong></a> ·
    <a href="#recorrido-visual-editorial-vault"><strong>Recorrido visual</strong></a> ·
    <a href="#aislamiento-zero-trust-y-arquitectura"><strong>Arquitectura</strong></a> ·
    <a href="#inicio-rápido"><strong>Inicio rápido</strong></a>
  </p>

  <p align="center">
    <sub>
      <strong>DevVault</strong> conecta repositorios de GitHub y ejecuta análisis de seguridad, inventario <strong>SBOM SPDX</strong>, detección de secretos redactados, <strong>SAST</strong> y vulnerabilidades en contenedores Docker aislados <em>air-gapped</em> — <strong>con evidencia verificable, comparador histórico y asistente IA opt-in.</strong>
    </sub>
  </p>
</div>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/overview-light.png" />
    <img alt="Panel de control de DevVault — Editorial Vault" src="docs/screenshots/overview-dark.png" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/bento-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/bento-light.svg" />
    <img alt="Pilares clave de DevVault" src="docs/bento-dark.svg" width="100%" />
  </picture>
</p>

<br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/divider-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/divider-light.svg" />
  <img alt="" src="docs/divider-dark.svg" width="100%" />
</picture>

## Benchmark en repositorios reales

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/benchmarks-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/benchmarks-light.svg" />
    <img alt="Benchmark visual en repositorios públicos reales de DevVault" src="docs/benchmarks-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/tests-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/tests-light.svg" />
    <img alt="Evidencia verificada de ejecución en DevVault" src="docs/tests-dark.svg" width="100%" />
  </picture>
</p>

Ejecutado mediante [`scripts/benchmark-public-repos.mjs`](scripts/benchmark-public-repos.mjs) — reporte completo en [`docs/validation/public-repos-benchmark.md`](docs/validation/public-repos-benchmark.md):

| Repositorio | Rama | Ecosistema | Estado | Duración | Componentes SBOM | Hallazgos |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `expressjs/express` | `master` | Node.js | `COMPLETED` | `68.8s` | `20` | `1` |
| `pallets/flask` | `main` | Python | `COMPLETED` | `12.1s` | `39` | `6` |
| `gin-gonic/gin` | `master` | Go | `COMPLETED` | `8.1s` | `47` | `3` |
| `colinhacks/zod` | `main` | TypeScript | `BLOCKED (Symlink)` | `2.0s` | `0` | `0` |

> [!IMPORTANT]
> **Por qué `colinhacks/zod` fue bloqueado intencionalmente:** el repositorio contiene un symlink (`.codex/skills`). El **Trusted GitHub Snapshot Fetcher** de DevVault lo detectó y rechazó la extracción antes de montar el snapshot en Docker, demostrando que las protecciones contra symlinks externos funcionan en repositorios reales.

---

## Analizadores fijados por SHA-256

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/analyzers-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/analyzers-light.svg" />
    <img alt="Mapa de los 4 analizadores fijados por digest de DevVault" src="docs/analyzers-dark.svg" width="100%" />
  </picture>
</p>

| Analizador | Versión | Licencia | Política en DevVault | Digest SHA-256 |
| :--- | :---: | :---: | :--- | :--- |
| **Syft** | `v1.18.1` | Apache-2.0 | Generación de SBOM `spdx-json` | `b8c170b8...f6e` |
| **Semgrep CE** | `1.100.0` | LGPL-2.1 (motor) | Reglas propias DevVault (sin reglas Pro) | `7acf76ea...c25` |
| **Betterleaks** | `v2.0.3` | MIT | `--redact --jsonl` offline, sin validar HTTP | `71cbc4c4...cf3` |
| **OSV-Scanner** | `v2.0.0` | Apache-2.0 | Base offline dedicada, `2048m` RAM, `--no-ignore` | `ceea4d7c...61f` |

---

## Recorrido visual Editorial Vault

<p align="center">
  <img src="docs/demo.webp" alt="Demostración en vivo 24-bit de DevVault ejecutando pruebas reales (express, flask, gin y bloqueo symlink zod)" width="100%" />
</p>

### Acceso editorial y seguridad desde el primer píxel

<p align="center">
  <img src="docs/screenshots/auth-dark.png" alt="Pantalla de inicio de sesión y registro Editorial Vault con red hexagonal" width="100%" />
</p>

Capturas reales en **Retina `2×` (`2880×1800`)** sobre el workspace `DevVault Showcase` poblado con **4 repositorios públicos reales de GitHub** (`express`, `flask`, `gin`, `zod`), `106` componentes SBOM y `10` hallazgos redactados:

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/repositories-dark.png" alt="Catálogo de repositorios reales en DevVault" width="100%" />
      <br />
      <sub><strong>Repositorios</strong> — Catálogo real de 4 repos públicos (Node, Python, Go, TS) con ficha de detalle y disparo de análisis.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dependencies-dark.png" alt="Dependencias y SBOM SPDX en DevVault" width="100%" />
      <br />
      <sub><strong>Dependencias y SBOM</strong> — Inventario real de <code>106</code> componentes en formato <code>spdx-json · Syft</code> en 3 ecosistemas.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/security-dark.png" alt="Security Center con hallazgos redactados" width="100%" />
      <br />
      <sub><strong>Seguridad</strong> — Triage de hallazgos redactados con severidad, regla, archivo, estado y trazabilidad RBAC.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/reports-dark.png" alt="Reportes PDF, JSON, CSV y comparador histórico" width="100%" />
      <br />
      <sub><strong>Reportes y exportación</strong> — Informe editorial <strong>PDF 1.4</strong>, JSON técnico, CSV seguro y comparador histórico.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/assistant-dark.png" alt="Asistente IA opt-in con evidencia verificable" width="100%" />
      <br />
      <sub><strong>Asistente IA (opt-in)</strong> — Desactivado por defecto; respuestas ancladas a evidencia real y guardas anti-injection.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/settings-dark.png" alt="Configuración del workspace, RBAC y auditoría" width="100%" />
      <br />
      <sub><strong>Configuración y RBAC</strong> — Miembros, roles aplicados en backend y registro <code>AuditEvent</code>.</sub>
    </td>
  </tr>
</table>

---

## Aislamiento Zero-Trust y arquitectura

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg" />
    <img alt="Flujo de arquitectura de DevVault en 4 etapas" src="docs/workflow-dark.svg" width="100%" />
  </picture>
</p>

> [!TIP]
> **Seguridad Zero-Trust por arquitectura:** DevVault nunca ejecuta scripts de instalación, hooks ni `builds` del repositorio analizado. Cada escaneo corre en contenedores efímeros con `--network=none`, `--read-only` y límites de CPU/RAM, y el asistente IA permanece **desactivado por defecto** hasta que un `OWNER`/`ADMIN` lo habilita explícitamente.

| Capacidad | **DevVault** | Escáneres CLI aislados / dashboards genéricos |
| :--- | :---: | :---: |
| **Aislamiento `air-gapped` del código analizado** | ✓ `--network=none` + `--read-only` + límites RAM/CPU | ✗ Suelen correr en el mismo entorno del host |
| **Analizadores fijados por SHA-256** | ✓ 4 imágenes fijadas por digest | ~ Versiones flotantes (`latest`) |
| **Protección de extracción de tarballs** | ✓ Extractor POSIX propio (sin symlinks / path traversal) | ~ Depende de utilidades del sistema |
| **Redacción obligatoria de secretos** | ✓ Betterleaks v2 `--redact` JSONL offline | ~ Riesgo de exponer secretos en logs |
| **Comparador histórico entre ejecuciones** | ✓ Diff real de hallazgos y SBOM | ✗ Salidas efímeras sin historial |
| **Asistente IA con guardas y opt-in** | ✓ Desactivado por defecto + anti-injection | ✗ Envío implícito de código a terceros |
| **Reportes PDF / JSON / CSV seguros** | ✓ Generador PDF 1.4 editorial + CSV anti-formula injection | ~ Exportación cruda sin sanitizar |

| Suite / Control | Resultado | Evidencia verificada |
| :--- | :---: | :--- |
| **`npm run typecheck` + `npm run build`** | `PASÓ` | TypeScript estricto y builds de producción API (`apps/api`) y Web (`apps/web`). |
| **`npm run test` (Pilot + API Unit)** | `PASÓ` | **31/31 pruebas** (`13` piloto + `18` API unit, incluyendo PDF 1.4 y `skipSymlinks`). |
| **E2E en vivo (5 suites)** | `PASÓ` | `auth-rbac`, `integrations-repos`, `analysis-engine`, `reports-and-compare`, `ai-assistant`. |
| **Controles de aislamiento Docker** | `PASÓ` | Solo lectura, sin red saliente, bloqueo de symlinks/traversal, límite RAM (`exit=137`) y cancelación. |

<details>
<summary><strong>Endpoints principales y contrato OpenAPI</strong></summary>

<br />

| Área | Ejemplos de rutas (`/api/v1`) |
| :--- | :--- |
| **Auth y sesiones** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| **Workspaces y RBAC** | `GET /workspaces`, `POST /workspaces/:id/members`, `GET /workspaces/:id/audit-events` |
| **GitHub App y repos** | `POST /integrations/github/webhooks`, `GET /workspaces/:id/repositories`, `POST /repositories/public` |
| **Análisis y triage** | `POST /repositories/:id/analyses`, `GET /analyses/:runId`, `PATCH /findings/:id/triage` |
| **Reportes y SBOM** | `GET /reports/overview`, `GET /reports/dependencies`, `GET /reports/compare`, `GET /reports/export` |
| **Asistente IA (opt-in)** | `PATCH /workspaces/:id/ai-settings`, `POST /workspaces/:id/ai/query` |

</details>

<details>
<summary><strong>Atajos de teclado y experiencia Editorial Vault</strong></summary>

<br />

| Función | Detalle |
| :--- | :--- |
| **`Ctrl + K` / `Cmd + K`** | Abre la paleta de comandos para saltar entre las 10 vistas o cambiar tema |
| **Auto-refresco en vivo** | Actualiza `/health` y contadores del workspace cada 30 s cuando la pestaña está visible |
| **Exportación PDF 1.4** | Generador editorial sin dependencias externas junto a JSON y CSV anti-formula injection |
| **Accesibilidad** | Soporte completo para `prefers-reduced-motion`, foco visible y temas claro/oscuro reales |

</details>

<details>
<summary><strong>Sistema de diseño y tokens Editorial Vault</strong></summary>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/palette-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/palette-light.svg" />
    <img alt="Tokens de color Editorial Vault" src="docs/palette-dark.svg" width="100%" />
  </picture>
</p>

</details>

<details>
<summary><strong>Estructura principal del monorepo</strong></summary>

<br />

```text
devvault/
├── analyzers/semgrep/rules/      # Reglas propias SAST (devvault-baseline.yaml)
├── apps/
│   ├── api/                      # NestJS 12, Prisma 7, BullMQ, ScanRunner, Fetcher
│   └── web/                      # React 19.3 + Vite 7 + Tailwind CSS 4 (Editorial Vault)
├── docs/
│   ├── adr/                      # Decisiones de arquitectura (ADR)
│   ├── guides/                   # Guía de configuración de GitHub App
│   ├── screenshots/              # Capturas reales Retina 2× (dark/light)
│   ├── social-preview.*          # Tarjeta OpenGraph 1280×640 para GitHub Social Preview
│   └── validation/               # Reportes del piloto y benchmark público
├── pilot/scan-runner/            # Arneses de validación y pruebas de aislamiento
├── scripts/                      # Benchmark multi-ecosistema real
└── tests/fixtures/corpus/        # Corpus de validación de analizadores
```

</details>

---

## Decisiones de diseño y trade-offs

| Decisión | Por qué se eligió | Trade-off aceptado y mitigación |
| :--- | :--- | :--- |
| **4 contenedores fijados por `SHA-256` con `--network=none` y `--read-only`** ([`ADRs`](docs/adr/README.md)) | Reproducibilidad determinista y cero exfiltración al auditar repositorios no confiables. | Overhead de arranque por escáner y rotación explícita de digests; garantiza aislamiento real. |
| **Redacción previa a persistencia + guardia anti-symlink** | Evita filtrar secretos crudos en base de datos, logs o reportes CSV/PDF. | El revisor inspecciona extractos redactados en lugar del secreto literal. |
| **Generador editorial PDF 1.4 sin dependencias externas** | Sin Chromium headless en backend: menor memoria, superficie de ataque mínima y CI liviano. | Diseño más acotado frente a HTML/CSS arbitrario; prioriza estabilidad y portabilidad. |
| **Orquestación asíncrona con BullMQ + NestJS + Prisma 7** | Aísla escaneos pesados de la API HTTP con colas y reintentos controlados. | Requiere operar worker y broker en producción. |

---

## Casos de uso reales (Escenarios)

<details open>
<summary><strong>Escenario 1 — Auditoría air-gapped completa en <code>expressjs/express</code> y <code>gin-gonic/gin</code></strong></summary>

```bash
node scripts/benchmark-public-repos.mjs
```

```text
[express] COMPLETED  68.8s  sbom=20  findings=1  isolation=--network=none,--read-only
[flask]   COMPLETED  12.1s  sbom=39  findings=6  isolation=--network=none,--read-only
[gin]     COMPLETED   8.1s  sbom=47  findings=3  isolation=--network=none,--read-only
```

</details>

<details>
<summary><strong>Escenario 2 — Bloqueo real de symlink en <code>colinhacks/zod</code></strong></summary>

```text
[zod] BLOCKED (Symlink)  2.0s  reason="External symlink detected: .codex/skills"
      Docker mount aborted before scanner execution.
```

</details>

<details>
<summary><strong>Escenario 3 — Detección y redacción de secretos offline con Betterleaks</strong></summary>

```json
{"rule":"generic-api-key","file":"src/config.ts","line":14,"match":"API_KEY=[REDACTED]","offline":true}
```

</details>

<details>
<summary><strong>Escenario 4 — Exportación editorial PDF 1.4 y CSV protegido contra fórmulas</strong></summary>

```text
PDF  : editorial-report.pdf  (PDF 1.4 zero-dependency generator, no headless Chromium)
CSV  : '=CMD|'/C calc'!A0'  -> neutralized with leading apostrophe before export
```

</details>

---

## Inicio rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar PostgreSQL 18 (5439:5432) y Redis 7 (6380:6379)
docker compose up -d

# 3. Generar cliente Prisma y aplicar migraciones
npm run prisma:generate --workspace=@devvault/api
npm run prisma:migrate --workspace=@devvault/api

# 4. Compilar y verificar
npm run typecheck && npm run build && npm run test

# 5. Iniciar API (3001) y Web (5173)
npm run dev:api
npm run dev:web
```

## Licencia

Distribuido bajo licencia **MIT**. Consulta [LICENSE](LICENSE), [CONTRIBUTING.md](CONTRIBUTING.md), [NOTICE](NOTICE) y [SECURITY.md](SECURITY.md).

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/footer-light.svg" />
    <img alt="DevVault — Diseñado para analizar repositorios reales con evidencia verificable" src="docs/footer-dark.svg" width="100%" />
  </picture>
  <br />
  <a href="#top"><sub>↑ Volver arriba</sub></a>
</div>
