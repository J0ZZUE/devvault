# Reporte de evidencia — Piloto de validación técnica DevVault

**Fecha:** 2026-12-21  
**Repositorio:** `c:\Users\Jossue\Documents\GitHub\devvault`  
**Node.js:** `v22.21.0`  
**Docker Engine:** `29.10.1` (activo)

---

## 1. Pruebas unitarias y validación estática del corpus

| Verificación | Estado | Evidencia real |
| --- | --- | --- |
| Generación de artefactos dinámicos del corpus (`npm run pilot:corpus:git`) | `PASÓ` | `T-11-large-file` (6 MiB), `T-12-git-history` (2 commits), `T-14-archives` (`1052` bytes -> `1048576` bytes, ratio `996.7x`). `T-13-symlinks` omitido por `EPERM` en Windows sin Modo Desarrollador. |
| Suite de pruebas unitarias y de seguridad locales (`npm run test:pilot`) | `PASÓ` | `13/13` pruebas aprobadas (`0` fallos, `0` omitidas, `379.6 ms`). |
| Validación estática del corpus `T-01`..`T-15` | `PASÓ` | `15/15` directorios de fixtures validados por `snapshot-validator.mjs`. |
| `ISO-05` (path traversal) | `PASÓ` | Bloqueado por `isPathInsideRoot`. |
| `ISO-06` (symlinks / symlink escape) | `PASÓ` | Cubierto mediante prueba unitaria determinista con fallback por `EPERM` de Windows. |
| `ISO-07` (límite de tamaño de archivo) | `PASÓ` | Rechazo con `FILE_SIZE_LIMIT_EXCEEDED`. |
| `ISO-08` (bomba de descompresión) | `PASÓ` | Rechazo con `ARCHIVE_BOMB_DETECTED` y `ARCHIVE_SIZE_LIMIT_EXCEEDED`. |
| `ISO-12` (payloads malformados) | `PASÓ` | Rechazados por los 4 normalizadores con `MalformedAnalyzerOutputError`. |

## 2. Pruebas reales de aislamiento en contenedor (Docker Engine `29.10.1`)

| Prueba | Estado | Evidencia real |
| --- | --- | --- |
| `ISO-RO` (`/workspace:ro`) | `PASÓ` | `touch /workspace/evil.txt` bloqueado (`exitCode=1`). |
| `ISO-04` (`--network=none`) | `PASÓ` | `wget http://1.1.1.1` bloqueado (`exitCode=1`). |
| `ISO-09` (límite RAM `32m`) | `PASÓ` | Asignación real en BusyBox `awk` detenida por OOM killer (`exitCode=137`). |
| `ISO-10 / ISO-14` (timeout y limpieza) | `PASÓ` | `sleep 30` detenido al llegar a `2000 ms` y contenedor eliminado. |

## 3. Ejecución real de analizadores aislados (`--read-only --network=none --cap-drop=ALL`)

| Analizador | Fixture | Estado | Evidencia real |
| --- | --- | --- | --- |
| **Syft** `v1.18.1` | `T-02-ts-deps` | `PASÓ` | `exit=0`, `1374 ms`, `formato=spdx-json`, `componentes=3`. |
| **Semgrep CE** `1.100.0` (reglas propias MIT) | `T-08-insecure-patterns` | `PASÓ` | `exit=0`, `45700 ms`, **`hallazgos=3`** (`eval`, `exec`, `innerHTML`). |
| **Betterleaks** `v2.0.3` | `T-07-fake-secrets` | `PASÓ` | `exit=0`, `550 ms`, `hallazgos=0 \| redacción OK`. Contrato JSONL v2 (incluyendo línea de resumen `{"schema_version":"1","scan":{...}}`) validado y redacción verificada. |
| **OSV-Scanner** `v2.0.0` | `T-06-vuln-dep` | `PASÓ` | `exit=1`, `11576 ms`, **`hallazgos=4`** en `lodash@4.17.20`, ejecutado **100% con `--network=none`** usando la DB offline sincronizada en un contenedor separado y `memory: 2048m`. |

## 4. Puerta de salida del piloto

- **Motor de análisis aislado y los 4 analizadores principales:** `VALIDADOS` en ejecución real sobre Docker.
- **Integración GitHub App (`GH-01`..`GH-14`):** `NO EJECUTADA` (siguiente validación externa cuando se registre la App de solo lectura en GitHub).
- **Recomendación:** Listo para iniciar `DV-01` (Fundación y arquitectura) cuando lo autorices.
