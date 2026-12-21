# Changelog

Todos los cambios notables de **DevVault** se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto utiliza versionado semántico.

## [1.0.0-alpha] — 2026-12-21

### Agregado
- **Piloto de validación técnica (`T-01..T-15`)**: verificación real en Docker Engine `29.10.1` de los 4 analizadores fijados por digest (`Syft v1.18.1`, `Semgrep CE 1.100.0`, `Betterleaks v2.0.3`, `OSV-Scanner v2.0.0`) y controles de aislamiento (`ISO-RO`, `ISO-04`, `ISO-09` OOM exit `137`, `ISO-10/14`).
- **Fundación del monorepo (`DV-01`)**: NestJS 12, React 19.3 + Vite 7 + Tailwind CSS 4, Prisma ORM 7 (`7.10.1`), PostgreSQL 18 (`5439:5432`), Redis 7 (`6380:6379`) y pipeline de CI en `.github/workflows/ci.yml`.
- **Autenticación, Workspaces y RBAC (`DV-02`)**: hashing con `scrypt`, sesiones revocables `HttpOnly`, roles (`OWNER`, `ADMIN`, `MAINTAINER`, `DEVELOPER`, `VIEWER`, `SECURITY_ANALYST`) y `AuditEvent`.
- **Integración GitHub de solo lectura (`DV-03`)**: adaptador de GitHub App (`RS256` JWT), webhooks con validación HMAC-SHA256 sobre `rawBody`, deduplicación por `X-GitHub-Delivery` y catálogo de repositorios.
- **Motor asíncrono de análisis (`DV-04 / DV-05`)**: colas BullMQ + Redis, `ScanRunnerService` con contenedores efímeros aislados (`--network=none`, `--read-only`, límites de CPU/RAM), triage de hallazgos y artefactos SBOM SPDX.
- **Reportes y exportación (`DV-06 / DV-08`)**: reportes `overview`, `dependencies` y comparador histórico `compare`, además de exportación segura JSON/CSV contra inyección de fórmulas.
- **Asistente IA opt-in (`DV-09`)**: desactivado por defecto, guardas contra prompt-injection y fuga de secretos, respuestas ancladas a evidencia real del workspace.
- **Contrato OpenAPI y documentación (`DV-10`)**: especificación `1.0.0-alpha`, ADRs y guía de configuración de GitHub App.
- **Identidad visual Editorial Vault**: temas completos oscuro (`#0F1118`) y claro (`#FAF8FF`), tipografías `Instrument Serif` + `Instrument Sans` + `Source Code Pro`, emblema Hex-Vault y vistas `ActivityPage` / `QualityPage`.
- **Trusted GitHub Snapshot Fetcher**: descarga real de tarballs de repositorios públicos/privados de GitHub con extractor POSIX tar puro en Node.js y protecciones `ISO-05..ISO-08` (path traversal, symlinks, límites de tamaño).
- **Benchmark real multi-ecosistema**: ejecución sobre `expressjs/express`, `pallets/flask`, `gin-gonic/gin` y `colinhacks/zod` (donde la política `ISO-06` bloqueó el symlink real `.codex/skills`).

### Corregido
- **Betterleaks v2.0.3**: adaptación del CLI (`auto /workspace --redact --jsonl --output /out/report.jsonl --no-banner --exit-code 0`) y filtrado de la línea resumen `schema_version` en el normalizador.
- **OSV-Scanner v2.0.0 offline**: separación de la sincronización de base offline y aumento de memoria del escaneo a `2048m` con `--no-ignore` para evitar OOM (`exit=137`).
- **Compatibilidad de dependencias**: fijado `vite@^7.0.0` (evita conflicto con `@vitejs/plugin-react@4.7.0`) y `prisma@^7.0.0` (compatible con PostgreSQL 18 según ADR-006).
