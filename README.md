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
    <a href="#propósito-y-visión"><strong>Propósito</strong></a> ·
    <a href="#casos-de-uso"><strong>Casos de uso</strong></a> ·
    <a href="#comparativa"><strong>Ventajas</strong></a> ·
    <a href="#recorrido-visual"><strong>Recorrido</strong></a> ·
    <a href="#evidencia-real-de-pruebas"><strong>Evidencia real</strong></a> ·
    <a href="#analizadores-y-capacidades"><strong>Analizadores</strong></a> ·
    <a href="#arquitectura"><strong>Arquitectura</strong></a> ·
    <a href="#desarrollo-local"><strong>Desarrollo</strong></a>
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

## Propósito y visión

Evaluar la salud real de un repositorio suele exigir saltar entre GitHub, escáneres de CLI, hojas de cálculo y alertas sueltas que no se hablan entre sí. **DevVault** nació para unificar ese ciclo en una plataforma **verificable, auditable y segura por diseño**, basada en cuatro principios:

1. **Aislamiento real del código analizado:** cada escaneo corre en contenedores Docker efímeros con `--network=none`, sistema de archivos en solo lectura (`--read-only`), límites de CPU/RAM y cero acceso a la base de datos o credenciales.
2. **Trazabilidad y reproducibilidad:** los cuatro analizadores están fijados por digest **SHA-256**; un análisis fallido nunca sobrescribe ni borra el último resultado válido.
3. **Integración GitHub de mínimo privilegio:** utiliza una GitHub App de **solo lectura**, webhooks con validación HMAC-SHA256 sobre `rawBody` y deduplicación por `X-GitHub-Delivery`.
4. **Estética Editorial Vault:** identidad visual propia inspirada en la sobriedad editorial (`Instrument Serif` + `Instrument Sans` + `Source Code Pro`), modo oscuro/claro completos y Liquid Glass selectivo.

> [!TIP]
> **Seguridad Zero-Trust por arquitectura:** DevVault nunca ejecuta scripts de instalación, hooks ni `builds` del repositorio analizado. Los archivos se tratan estrictamente como datos, y el asistente IA permanece **desactivado por defecto** hasta que un `OWNER`/`ADMIN` lo habilita explícitamente.

---

## Casos de uso

<table>
  <tr>
    <td width="50%">
      <strong>Desarrollador individual y portafolio</strong><br />
      <sub>Conecta repositorios públicos o privados, genera inventarios SBOM SPDX y demuestra buenas prácticas de seguridad e ingeniería con evidencia real.</sub>
    </td>
    <td width="50%">
      <strong>Tech Lead y arquitectura</strong><br />
      <sub>Supervisa dependencias multi-ecosistema (Node, Python, Go), compara ejecuciones históricas y prioriza deuda técnica antes de cada release.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Equipos de seguridad (AppSec)</strong><br />
      <sub>Centraliza hallazgos de SAST, OSV y secretos redactados con estados de triage (<code>abierto</code>, <code>confirmado</code>, <code>en revisión</code>, <code>aceptado</code>, <code>mitigado</code>, <code>falso positivo</code>).</sub>
    </td>
    <td width="50%">
      <strong>Organizaciones y auditoría</strong><br />
      <sub>Control de acceso basado en roles (RBAC) en backend, registro <code>AuditEvent</code> y exportaciones JSON/CSV protegidas contra inyección de fórmulas.</sub>
    </td>
  </tr>
</table>

---

## Comparativa

| Capacidad | **DevVault** | Escáneres CLI aislados / dashboards genéricos |
| :--- | :---: | :---: |
| **Aislamiento `air-gapped` del código analizado** | ✓ `--network=none` + `--read-only` + límites RAM/CPU | ✗ Suelen correr en el mismo entorno del host |
| **Analizadores fijados por SHA-256** | ✓ 4 imágenes fijadas por digest | ~ Versiones flotantes (`latest`) |
| **Protección de extracción de tarballs** | ✓ Extractor POSIX propio (`ISO-05..08`) | ~ Depende de utilidades del sistema |
| **Redacción obligatoria de secretos** | ✓ Betterleaks v2 `--redact` JSONL offline | ~ Riesgo de exponer secretos en logs |
| **Comparador histórico entre ejecuciones** | ✓ Diff real de hallazgos y SBOM | ✗ Salidas efímeras sin historial |
| **Asistente IA con guardas y opt-in** | ✓ Desactivado por defecto + anti-injection | ✗ Envío implícito de código a terceros |
| **Reportes PDF / JSON / CSV seguros** | ✓ Generador PDF 1.4 editorial + CSV anti-formula injection | ~ Exportación cruda sin sanitizar |
| **Navegación y ficha por repositorio** | ✓ Paleta `Ctrl+K`, gráfica SVG y ficha con historial `ISO-06` | ✗ Lista plana sin detalle |

---

## Recorrido visual

### Acceso editorial y seguridad desde el primer píxel

<p align="center">
  <img src="docs/screenshots/auth-dark.png" alt="Pantalla de inicio de sesión y registro Editorial Vault con red hexagonal" width="100%" />
</p>

Capturas reales en **alta resolución Retina 2× (`2880×1800`)** sobre el workspace `showcase@devvault.local` poblado con **4 repositorios públicos reales de GitHub** (`expressjs/express`, `pallets/flask`, `gin-gonic/gin`, `colinhacks/zod`), `106` componentes SBOM y `10` hallazgos redactados:

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/repositories-dark.png" alt="Catálogo de repositorios reales en DevVault" width="100%" />
      <br />
      <sub><strong>Repositorios</strong> — Catálogo real de 4 repos públicos de GitHub (Node, Python, Go, TS) con ficha de detalle <code>ISO-06</code> y disparo de análisis.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dependencies-dark.png" alt="Dependencias y SBOM SPDX en DevVault" width="100%" />
      <br />
      <sub><strong>Dependencias y SBOM</strong> — Inventario real de <code>106</code> componentes en formato <code>spdx-json · Syft</code> a través de 3 ecosistemas.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/security-dark.png" alt="Security Center con hallazgos redactados" width="100%" />
      <br />
      <sub><strong>Security Center</strong> — Triage de hallazgos redactados con severidad, regla, archivo, estado y trazabilidad RBAC.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/reports-dark.png" alt="Reportes PDF, JSON, CSV y comparador histórico" width="100%" />
      <br />
      <sub><strong>Reportes y exportación</strong> — Informe editorial <strong>PDF 1.4</strong>, JSON técnico, CSV seguro y comparador histórico de ejecuciones.</sub>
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

## Evidencia real de pruebas

### 1. Benchmark en repositorios públicos reales de GitHub

Ejecutado mediante [`scripts/benchmark-public-repos.mjs`](scripts/benchmark-public-repos.mjs) — reporte completo en [`docs/validation/public-repos-benchmark.md`](docs/validation/public-repos-benchmark.md):

| Repositorio | Rama | Ecosistema | Estado | Duración | Componentes SBOM | Hallazgos |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `expressjs/express` | `master` | Node.js | `COMPLETED` | `68.8s` | `20` | `1` |
| `pallets/flask` | `main` | Python | `COMPLETED` | `12.1s` | `39` | `6` |
| `gin-gonic/gin` | `master` | Go | `COMPLETED` | `8.1s` | `47` | `3` |
| `colinhacks/zod` | `main` | TypeScript | `FAILED (ISO-06)` | `2.0s` | `0` | `0` |

> [!IMPORTANT]
> **Por qué `colinhacks/zod` falló intencionalmente (`ISO-06`):** el repositorio real contiene un symlink (`.codex/skills`). El **Trusted GitHub Snapshot Fetcher** de DevVault lo detectó y rechazó la extracción antes de montar el snapshot en Docker, demostrando que las protecciones contra symlinks externos funcionan en repositorios reales.

### 2. Controles de aislamiento y suites automatizadas

| Suite / Control | Resultado | Evidencia verificada |
| :--- | :---: | :--- |
| `npm run typecheck` | `PASÓ` | TypeScript estricto sin errores en monorepo |
| `npm run build` | `PASÓ` | Build de producción API (`apps/api`) y Web (`apps/web`) |
| `npm run test` (Pilot + API Unit) | `PASÓ` | **31/31 pruebas** (`13` piloto + `18` API unit, incluyendo PDF 1.4 y `skipSymlinks`) |
| E2E en vivo (`auth-rbac`, `integrations-repos`, `analysis-engine`, `reports-and-compare`, `ai-assistant`) | `PASÓ` | **5/5 suites** sobre PostgreSQL 18 y Redis 7 reales |
| `ISO-RO` / `ISO-04` (Solo lectura / Sin red) | `PASÓ` | Docker Engine `29.10.1` bloquea escritura y tráfico saliente |
| `ISO-05..08` (Path traversal / symlinks / límites tar) | `PASÓ` | Validado con fixture y repo real `colinhacks/zod` |
| `ISO-09` (Límite de memoria) | `PASÓ` | Proceso excesivo detenido por kernel (`exit=137`) |
| `ISO-10/14` (Timeout y cancelación) | `PASÓ` | Limpieza efectiva de contenedores efímeros |

---

## Analizadores y capacidades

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

## Arquitectura

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/workflow-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/workflow-light.svg" />
    <img alt="Flujo de arquitectura de DevVault en 4 etapas" src="docs/workflow-dark.svg" width="100%" />
  </picture>
</p>

- **Backend:** NestJS 12, TypeScript estricto, Prisma ORM 7 (`7.10.1`), PostgreSQL 18, Redis 7, BullMQ, OpenAPI `1.0.0-alpha`.
- **Frontend:** React 19.3, Vite 7, Tailwind CSS 4, identidad visual **Editorial Vault** (`Instrument Serif` + `Instrument Sans` + `Source Code Pro`).
- **Workers y seguridad:** Docker Engine con imágenes fijadas por SHA-256, extractor POSIX tar puro en Node.js y `AuditEvent` por acción sensible.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/divider-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/divider-light.svg" />
  <img alt="" src="docs/divider-dark.svg" width="100%" />
</picture>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/palette-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/palette-light.svg" />
    <img alt="Tokens de color Editorial Vault" src="docs/palette-dark.svg" width="100%" />
  </picture>
</p>

<details>
<summary><strong>Endpoints principales y contrato OpenAPI (1.0.0-alpha)</strong></summary>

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
| **`Ctrl + K` / `Cmd + K`** | Abre la paleta de comandos para saltar entre las 10 pestañas o cambiar tema |
| **Auto-refresco en vivo** | Actualiza `/health` y contadores del workspace cada 30 s cuando la pestaña está visible |
| **Login / Registro** | Fondo con red hexagonal y orbes ambientales, medidor de fortaleza de contraseña y tarjeta de aislamiento |
| **Exportación PDF 1.4** | Generador editorial sin dependencias externas junto a JSON y CSV anti-formula injection |
| **Accesibilidad** | Soporte completo para `prefers-reduced-motion`, foco visible y temas claro/oscuro reales |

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
│   ├── screenshots/              # Capturas reales (dark/light)
│   └── validation/               # Reportes del piloto y benchmark público
├── pilot/scan-runner/            # Arneses de validación y pruebas de aislamiento
├── scripts/                      # Benchmark multi-ecosistema real
└── tests/fixtures/corpus/        # Corpus T-01..T-15
```

</details>

---

## Novedades

### `v1.0.0-alpha`
- Piloto completo validado en Docker Engine `29.10.1` (`T-01..T-15` + `ISO-RO/04/05..08/09/10/14`).
- Implementación integral `DV-01` a `DV-10` con NestJS 12, React 19.3, Prisma 7, PostgreSQL 18 y BullMQ.
- Rediseño **Editorial Vault** completo en modo oscuro y claro.
- **Trusted GitHub Snapshot Fetcher** para análisis de repositorios públicos y privados reales.
- Consulta el detalle completo en [CHANGELOG.md](CHANGELOG.md).

---

## Desarrollo local

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar PostgreSQL 18 (5439:5432) y Redis 7 (6380:6379)
docker compose up -d

# 3. Generar cliente Prisma y aplicar migraciones
npm run prisma:generate --workspace=@devvault/api
npm run prisma:migrate --workspace=@devvault/api

# 4. Compilar y ejecutar verificación
npm run typecheck
npm run build
npm run test

# 5. Iniciar API (3001) y Web (5173)
npm run dev:api
npm run dev:web
```

> [!NOTE]
> Para evitar conflictos con servicios locales habituales, DevVault utiliza **PostgreSQL 18 en `5439`**, **Redis 7 en `6380`**, **API en `3001`** y **Web en `5173`**.

---

## Licencia

Distribuido bajo licencia **MIT**. Consulta [LICENSE](LICENSE) y [NOTICE](NOTICE) para atribución de herramientas externas.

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
