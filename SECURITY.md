# Política de seguridad — DevVault (Piloto)

## Regla fundamental

DevVault trata todo repositorio analizado como **dato no confiable**. Ningún analizador ni script del piloto tiene autorización para:

- Ejecutar scripts de instalación, hooks, builds o comandos definidos en un repositorio objetivo.
- Acceder al Docker socket del host desde dentro de un contenedor de análisis.
- Exponer tokens de GitHub, credenciales de base de datos o secretos de aplicación al contenedor de análisis.
- Persistir o imprimir secretos detectados sin redactar (`[REDACTED]`).

## Secretos de prueba

Todos los valores incluidos en `tests/fixtures/corpus/T-07-fake-secrets/` son **100% sintéticos** y están marcados como `SYNTHETIC_TEST_ONLY`. No se utilizan credenciales reales en este repositorio.

## Reporte de vulnerabilidades

Antes de publicar este repositorio de forma pública se definirá un canal dedicado de divulgación coordinada.
