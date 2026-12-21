# Matriz de validación técnica — DevVault

## 1. Analizadores seleccionados para piloto

| Herramienta | Licencia | Perfil de red | Uso | Estado |
| --- | --- | --- | --- | --- |
| OSV-Scanner | Apache-2.0 | `offline` (DB sincronizada) o `egress` controlado | Vulnerabilidades de dependencias | Aprobado para piloto |
| Semgrep CE | Motor LGPL-2.1 / reglas propias MIT | `offline` | SAST con reglas propias en `analyzers/semgrep/rules/` | Condicionado a reglas propias |
| Betterleaks v2 | MIT | `offline` (validación HTTP desactivada) | Detección de secretos con JSONL redactado | Candidato principal |
| Syft | Apache-2.0 | `offline` | Generación de SBOM (SPDX/CycloneDX) | Aprobado para piloto |
| OpenSSF Scorecard | Apache-2.0 | Requiere API de GitHub | Postura de seguridad (no bloqueante en privados) | Parcial en privados |

## 2. Pruebas de aislamiento (`ISO-01`..`ISO-14`)

- `ISO-01` a `ISO-04`: Aislamiento de red y credenciales dentro de contenedor (requiere Docker Engine activo).
- `ISO-05`: Path traversal bloqueado por `snapshot-validator.mjs`.
- `ISO-06`: Symlink escape bloqueado por `snapshot-validator.mjs`.
- `ISO-07`: Límite de tamaño/conteo de archivos aplicado por `snapshot-validator.mjs`.
- `ISO-08`: Bomba de descompresión detectada por `validateArchiveInflation`.
- `ISO-09` a `ISO-11`, `ISO-13`, `ISO-14`: Límites de CPU/RAM/PIDs/timeout y cancelación en `docker-runner.mjs` (configuración validada unitariamente; ejecución real requiere Docker Engine).
- `ISO-12`: Payload malformado rechazado por `normalizer.mjs` con `MalformedAnalyzerOutputError`.

## 3. Integración GitHub App (`GH-01`..`GH-14`)

Pendiente de registrar una GitHub App de prueba con permisos exclusivamente de solo lectura (`Metadata`, `Contents`, `Pull requests`, `Actions`, `Checks`, `Dependabot alerts`).
