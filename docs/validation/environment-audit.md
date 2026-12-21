# Auditoría del entorno local

**Fecha:** 2026-12-21  
**Directorio:** `c:\Users\Jossue\Documents\GitHub\devvault`

| Herramienta | Detectada | Objetivo documental | Estado / Nota |
| --- | --- | --- | --- |
| Node.js | `v22.21.0` | Node.js 26 LTS | Compatible para ejecutar el piloto (`node:test`, ESM). Actualizar o alinear antes de congelar lockfile en `DV-01`. |
| npm | `10.9.4` | Gestor de workspaces | Disponible. |
| pnpm | No instalado | Opcional | No se instaló globalmente sin autorización. El piloto no requiere dependencias externas. |
| Git | `2.53.0.windows.2` | Git vigente | Disponible. |
| Docker CLI | `29.10.1` | Docker vigente | Disponible. |
| Docker Engine | `29.10.1` (activo) | Activo para piloto en contenedores | Activo y verificado ejecutando contenedores endurecidos (`--read-only`, `--network=none`, `--cap-drop=ALL`). |

## Imágenes descargadas y fijadas por digest (`@sha256`)

| Imagen | Digest verificado |
| --- | --- |
| `alpine:3.21` | `alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab` |
| `anchore/syft:v1.18.1` | `anchore/syft@sha256:b8c170b8e51bfc4779ec3ef4399942c57290f5ce76a9c3af564c9d00d4946a6b` |
| `ghcr.io/google/osv-scanner:v2.0.0` | `ghcr.io/google/osv-scanner@sha256:ceea4d7c57dcb4ab65453445f7a3155d0cc9ccef66a098a516ac264677d4b61f` |
| `semgrep/semgrep:1.100.0` | `semgrep/semgrep@sha256:7acf76eaa621465588fdfcc84f46fd7ea1e8337ebb1aa1ed6f4685f6eedaec25` |
| `ghcr.io/betterleaks/betterleaks:v2.0.3` | `ghcr.io/betterleaks/betterleaks@sha256:71cbc4c4a4e5778ee99f178c0ddd1cfd5c7df2619c95b159fe3514e0dab27cf3` |
