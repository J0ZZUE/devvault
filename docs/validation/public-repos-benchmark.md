# Benchmark real con repositorios públicos multi-ecosistema

**Fecha:** 2026-12-21  
**Entorno:** Local (`Docker Engine 29.10.1`, PostgreSQL 18, Redis + BullMQ, `--read-only --network=none --cap-drop=ALL`)

| Repositorio | Rama | Ecosistema | Analizadores | Estado | Duración | Componentes SBOM | Hallazgos | Nota |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `expressjs/express` | `master` | JavaScript / Node.js | `syft`, `semgrep-ce`, `betterleaks` | `COMPLETED` | `68.8 s` | `20` | `1` | Escaneo completo offline |
| `colinhacks/zod` | `main` | TypeScript | `syft`, `betterleaks` | `FAILED` (`ISO-06`) | `2.0 s` | `0` | `0` | Bloqueado por política estricta de symlinks (`.codex/skills`) |
| `pallets/flask` | `main` | Python | `syft`, `betterleaks` | `COMPLETED` | `12.1 s` | `39` | `6` | Escaneo completo offline |
| `gin-gonic/gin` | `master` | Go | `syft`, `betterleaks` | `COMPLETED` | `8.1 s` | `47` | `3` | Escaneo completo offline |

## Verificaciones adicionales en el mismo workspace

- **Overview:** `repos=4`, `runs=4`, `sbomComponents=106`.
- **Dependencies:** `106` filas SPDX reales.
- **AI Assistant:** consulta ejecutada con `9` referencias de evidencia verificables (`finding`, `sbom`, `analysis_run`).
