# T-13 — Symlink externo (generado bajo demanda)

La prueba de symlink apuntando fuera del snapshot raíz (`ISO-06`) se genera en `pilot/scan-runner/.tmp/generated-corpus/T-13-symlinks/` al ejecutar:

```bash
npm run pilot:corpus:git
```

En Windows sin Modo Desarrollador, `fs.symlinkSync` puede devolver `EPERM`; en ese caso la validación reporta el estado del SO y las pruebas unitarias cubren el bloqueo de forma determinista.
