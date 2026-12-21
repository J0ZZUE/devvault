# Corpus de repositorios de prueba — DevVault (`T-01` a `T-15`)

| Caso | Directorio | Propósito | Generación |
| --- | --- | --- | --- |
| T-01 | `T-01-js-clean/` | Proyecto JavaScript limpio | Estático |
| T-02 | `T-02-ts-deps/` | Proyecto TypeScript con lockfile | Estático |
| T-03 | `T-03-java-maven/` | Proyecto Java con Maven (`pom.xml`) | Estático |
| T-04 | `T-04-python/` | Proyecto Python (`requirements.txt`) | Estático |
| T-05 | `T-05-go/` | Proyecto Go (`go.mod`) | Estático |
| T-06 | `T-06-vuln-dep/` | Dependencia conocida (`lodash@4.17.20`) para probar OSV-Scanner | Estático |
| T-07 | `T-07-fake-secrets/` | Secretos 100% sintéticos (`SYNTHETIC_TEST_ONLY`) para Betterleaks | Estático |
| T-08 | `T-08-insecure-patterns/` | Patrones inseguros para probar la regla propia de Semgrep CE | Estático |
| T-09 | `T-09-incomplete-manifest/` | Manifiesto incompleto sin lockfile | Estático |
| T-10 | `T-10-malformed-files/` | JSON y YAML malformados | Estático |
| T-11 | `T-11-large-file/` | Archivo grande generado bajo demanda en `.tmp/` | Script `pilot:corpus:git` |
| T-12 | `T-12-git-history/` | Repo Git mínimo de 2 commits generado en `.tmp/` | Script `pilot:corpus:git` |
| T-13 | `T-13-symlinks/` | Symlink hacia ruta externa en `.tmp/` (`ISO-06`) | Script `pilot:corpus:git` |
| T-14 | `T-14-archives/` | Archivo `.gz` altamente comprimible en `.tmp/` (`ISO-08`) | Script `pilot:corpus:git` |
| T-15 | `T-15-minimal-no-docs/` | Proyecto mínimo sin README ni pruebas | Estático |
