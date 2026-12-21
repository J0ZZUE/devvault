# DevVault — Piloto de validación técnica previo al desarrollo

> **Estado:** Etapa de validación técnica previa a `DV-01` (no es la implementación de la plataforma completa).

Este repositorio contiene el entorno controlado de validación técnica para comprobar, antes de iniciar el desarrollo de DevVault v1.0:

1. **Corpus de repositorios de prueba (`T-01` a `T-15`)** en [`tests/fixtures/corpus/`](tests/fixtures/corpus/README.md).
2. **Reglas propias de Semgrep CE bajo licencia MIT** en [`analyzers/semgrep/rules/devvault-baseline.yaml`](analyzers/semgrep/rules/devvault-baseline.yaml).
3. **Prototipo aislado del Scan Runner** en `pilot/scan-runner/` (validador de snapshots, normalizador estricto, constructor de contenedores Docker endurecidos y runner del piloto).
4. **Suite de pruebas automatizadas** con `node:test` para validar controles de seguridad locales (`ISO-05`, `ISO-06`, `ISO-07`, `ISO-08`, `ISO-12`), redacción obligatoria de secretos y endurecimiento de argumentos Docker.
5. **Documentación base de validación y ADRs** en `docs/`.

## Requisitos locales

- Node.js `>= 22` (detectado en entorno de validación: `v22.21.0`).
- Docker Desktop (opcional para las pruebas unitarias locales; obligatorio para ejecutar contenedores reales de los analizadores).

## Comandos

```bash
# Generar artefactos dinámicos del corpus (T-11, T-12, T-13, T-14) en .tmp/
npm run pilot:corpus:git

# Ejecutar suite de pruebas unitarias y de seguridad locales del piloto
npm run test:pilot

# Ejecutar validación completa del piloto (detecta si Docker está activo)
npm run pilot:run
```

## Estructura

```text
devvault/
├── analyzers/
│   └── semgrep/rules/devvault-baseline.yaml
├── docs/
│   ├── adr/README.md
│   └── validation/
│       ├── environment-audit.md
│       ├── validation-matrix.md
│       └── pilot-evidence-report.md
├── pilot/
│   └── scan-runner/
│       ├── analyzers.mjs
│       ├── docker-runner.mjs
│       ├── normalizer.mjs
│       ├── run-pilot.mjs
│       ├── snapshot-validator.mjs
│       └── test/
├── scripts/
│   └── init-corpus-artifacts.mjs
└── tests/
    └── fixtures/corpus/
```
