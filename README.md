<a id="top"></a>
<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/banner-light.svg" />
    <img alt="DevVault — Repository Intelligence, SBOM & Security Analysis Platform" src="docs/banner-dark.svg" width="100%" />
  </picture>

  <br />

  <p><strong>Español</strong> · <a href="README.en.md">English</a></p>

  <p>
    <a href="https://github.com/J0ZZUE/devvault/actions/workflows/ci.yml"><img src="https://github.com/J0ZZUE/devvault/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
    <img src="https://img.shields.io/badge/NestJS-12-161B24?style=flat-square&amp;labelColor=0D0F14&amp;logo=nestjs&amp;logoColor=CBD5E1" alt="NestJS 12" />
    <img src="https://img.shields.io/badge/PostgreSQL-18-161B24?style=flat-square&amp;labelColor=0D0F14&amp;logo=postgresql&amp;logoColor=CBD5E1" alt="PostgreSQL 18" />
    <img src="https://img.shields.io/badge/Docker-Air--Gapped-161B24?style=flat-square&amp;labelColor=0D0F14&amp;logo=docker&amp;logoColor=CBD5E1" alt="Docker Air-Gapped" />
    <img src="https://img.shields.io/badge/License-MIT-161B24?style=flat-square&amp;labelColor=0D0F14" alt="MIT License" />
    <a href="https://j0zzue.github.io/#lab"><img src="https://img.shields.io/badge/Studio-Interactive%20Lab%20%E2%86%97-1F4E54?style=flat-square&amp;labelColor=0D0F14" alt="Interactive Lab" /></a>
  </p>

  <p>
    <a href="#por-qué-devvault"><strong>Por qué DevVault</strong></a> ·
    <a href="#inicio-rápido"><strong>Inicio rápido</strong></a> ·
    <a href="#arquitectura-y-decisiones"><strong>Arquitectura</strong></a> ·
    <a href="#telemetría-y-evidencia"><strong>Telemetría</strong></a> ·
    <a href="#interfaz-y-escenarios"><strong>Interfaz y escenarios</strong></a>
  </p>

  <p>
    <sub>
      <strong>DevVault</strong> conecta repositorios de GitHub y ejecuta inventario <strong>SBOM SPDX</strong>, detección de secretos redactados, <strong>SAST</strong> y vulnerabilidades dentro de contenedores Docker aislados <em>air-gapped</em> fijados por <strong><code>SHA-256</code></strong>.
    </sub>
  </p>
</div>

<p align="center">
  <img src="docs/demo.webp" alt="DevVault — Demostración lossless 1440×900 (express, flask, gin y bloqueo symlink zod)" width="100%" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/bento-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/bento-light.svg" />
    <img alt="Pilares clave de DevVault" src="docs/bento-dark.svg" width="100%" />
  </picture>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/divider-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/divider-light.svg" />
  <img alt="" src="docs/divider-dark.svg" width="100%" />
</picture>

## Por qué DevVault

Auditar código no confiable exige aislamiento estricto de red y disco, escáneres reproducibles y cero exposición de secretos. **DevVault** convierte esa práctica en una plataforma **verificable, reproducible y lista para auditoría**:

1. **Workers Docker *air-gapped*:** cada escaneo corre con `--network=none`, `--read-only`, límite de RAM (`2048m` OSV) y sin acceso a credenciales.
2. **4 analizadores fijados por digest `SHA-256`:** **Syft**, **Semgrep CE**, **Betterleaks** y **OSV-Scanner** para resultados deterministas.
3. **Defensa anti-symlink real:** el *Trusted GitHub Snapshot Fetcher* bloquea symlinks externos antes de montar el código en Docker (demostrado en `colinhacks/zod`).
4. **Reportes editoriales sin dependencias:** generador **PDF 1.4** propio (sin Chromium headless) y CSV protegido contra *formula injection*.

### Inicio rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar PostgreSQL 18 (5439:5432) y Redis 7 (6380:6379)
docker compose up -d

# 3. Generar cliente Prisma, migrar y arrancar API (3001) + Web (5173)
npm run db:generate && npm run db:migrate && npm run dev
```

---

## Arquitectura y decisiones

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg" />
    <img alt="Flujo de arquitectura de DevVault en 4 etapas" src="docs/workflow-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/analyzers-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/analyzers-light.svg" />
    <img alt="Mapa de los 4 analizadores fijados por SHA-256 de DevVault" src="docs/analyzers-dark.svg" width="100%" />
  </picture>
</p>

| Decisión | Por qué se eligió | Trade-off aceptado y mitigación |
| :--- | :--- | :--- |
| **4 contenedores fijados por `SHA-256` con `--network=none`** | Reproducibilidad determinista y cero exfiltración al auditar repos externos. | Overhead de arranque por escáner y rotación explícita de digests. |
| **Redacción previa a persistencia + guardia anti-symlink** | Evita filtrar secretos crudos en BD, logs o reportes CSV/PDF. | El revisor inspecciona extractos redactados en lugar del secreto literal. |
| **Generador editorial PDF 1.4 sin dependencias** | Sin Chromium headless: menor RAM, menor superficie de ataque y CI liviano. | Diseño más acotado frente a HTML/CSS arbitrario; prioriza portabilidad. |
| **Orquestación asíncrona con BullMQ + NestJS + Prisma 7** | Aísla escaneos pesados de la API HTTP con colas y reintentos controlados. | Requiere operar worker y broker en producción. |

<details>
<summary><strong>Endpoints principales y contrato OpenAPI (<code>/api/v1</code>)</strong></summary>

<br />

| Área | Rutas |
| :--- | :--- |
| **Auth y Workspaces** | `POST /auth/register`, `/login`, `/logout`, `GET /workspaces`, `/:id/members` |
| **GitHub App y repos** | `POST /integrations/github/webhooks`, `GET /workspaces/:id/repositories`, `POST /repositories/public` |
| **Análisis y triage** | `POST /repositories/:id/analyses`, `GET /analyses/:runId`, `PATCH /findings/:id/triage` |
| **Reportes e IA opt-in** | `GET /reports/overview`, `/dependencies`, `/compare`, `/export`, `POST /workspaces/:id/ai/query` |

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
├── apps/api/                     # NestJS 12, Prisma 7, BullMQ, ScanRunner, Fetcher
├── apps/web/                     # React 19.3 + Vite 7 + Tailwind CSS 4 (Editorial Vault)
├── docs/                         # adr/, guides/, screenshots/, validation/ y SVGs
└── scripts/                      # Benchmark multi-ecosistema real
```

</details>

---

## Telemetría y evidencia

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/tests-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/tests-light.svg" />
    <img alt="Evidencia verificada de ejecución en DevVault" src="docs/tests-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/benchmarks-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/benchmarks-light.svg" />
    <img alt="Benchmark visual en repositorios públicos reales de DevVault" src="docs/benchmarks-dark.svg" width="100%" />
  </picture>
</p>

> [!IMPORTANT]
> **Por qué `colinhacks/zod` fue bloqueado intencionalmente (`2.0s`):** contiene un symlink externo (`.codex/skills`). El *Trusted GitHub Snapshot Fetcher* lo detectó y abortó el montaje antes de ejecutar Docker. Reporte completo: [`docs/validation/public-repos-benchmark.md`](docs/validation/public-repos-benchmark.md).

---

## Interfaz y escenarios

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/overview-dark.png" alt="Panel de control DevVault" width="100%" />
      <br />
      <sub><strong>Overview (Oscuro)</strong> — Telemetría de 4 repos y <code>106</code> SBOM.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/repositories-dark.png" alt="Catálogo de repositorios reales" width="100%" />
      <br />
      <sub><strong>Repositorios</strong> — Node, Python, Go y bloqueo TS.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/dependencies-dark.png" alt="Dependencias y SBOM SPDX" width="100%" />
      <br />
      <sub><strong>Dependencias y SBOM</strong> — Inventario <code>spdx-json · Syft</code>.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/security-dark.png" alt="Security Center con hallazgos redactados" width="100%" />
      <br />
      <sub><strong>Seguridad</strong> — Triage de hallazgos redactados con RBAC.</sub>
    </td>
  </tr>
</table>

<details open>
<summary><strong>Escenario 1 — Auditoría air-gapped en <code>express</code>, <code>flask</code> y <code>gin</code></strong></summary>

```bash
node scripts/benchmark-public-repos.mjs
# [express] COMPLETED 68.8s sbom=20 findings=1 | [flask] COMPLETED 12.1s sbom=39 findings=6 | [gin] COMPLETED 8.1s sbom=47 findings=3
```

</details>

<details>
<summary><strong>Escenario 2 — Bloqueo real de symlink en <code>colinhacks/zod</code></strong></summary>

```text
[zod] BLOCKED (Symlink) 2.0s reason="External symlink detected: .codex/skills"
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
PDF : editorial-report.pdf (PDF 1.4 zero-dependency generator)
CSV : '=CMD|'/C calc'!A0' -> neutralized with leading apostrophe
```

</details>

---

## Licencia

Distribuido bajo licencia **[MIT](LICENSE)**.

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/footer-light.svg" />
    <img alt="DevVault Footer" src="docs/footer-dark.svg" width="100%" />
  </picture>
  <br />
  <a href="#top"><sub>↑ Volver arriba</sub></a>
</div>
