# Guía de configuración: GitHub App (solo lectura)

## 1. Permisos mínimos requeridos

En **GitHub → Settings → Developer settings → GitHub Apps → New GitHub App**, configura únicamente permisos de **solo lectura**:

| Permiso | Nivel |
| --- | --- |
| Metadata | Read-only |
| Contents | Read-only |
| Pull requests | Read-only |
| Actions | Read-only |
| Checks | Read-only |
| Dependabot alerts | Read-only |

No habilites permisos de escritura (`Write`), ni acceso a secretos o administración de la organización.

## 2. Eventos de webhook

Suscríbete únicamente a:
- `installation`
- `installation_repositories`
- `push`
- `pull_request`
- `release`
- `check_suite`
- `workflow_run`

## 3. Codificar la llave privada en PowerShell

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("ruta\a\tu-app.private-key.pem"))
```

## 4. Variables en `.env` y `apps/api/.env`

```env
GITHUB_APP_ID=123456
GITHUB_APP_PRIVATE_KEY_BASE64=<salida_base64>
GITHUB_WEBHOOK_SECRET=<secreto_aleatorio_largo>
```
