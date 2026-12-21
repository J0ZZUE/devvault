import fs from 'node:fs';
import path from 'node:path';
import { ALPINE_IMAGE_REF, ANALYZERS } from './analyzers.mjs';
import { checkDockerAvailable, runIsolatedContainer } from './docker-runner.mjs';
import { validateSnapshotDirectory } from './snapshot-validator.mjs';

const repoRoot = path.resolve(import.meta.dirname, '..', '..');
const corpusDir = path.join(repoRoot, 'tests', 'fixtures', 'corpus');
const runsRoot = path.join(repoRoot, 'pilot', 'scan-runner', '.tmp', 'runs');

console.log('=== DevVault — Piloto de validación técnica ===');
console.log(`Corpus: ${corpusDir}\n`);

const entries = fs
  .readdirSync(corpusDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .sort((a, b) => a.name.localeCompare(b.name));

let validCount = 0;
for (const entry of entries) {
  const dirPath = path.join(corpusDir, entry.name);
  try {
    const result = validateSnapshotDirectory(dirPath);
    validCount += 1;
    console.log(`[PASÓ] ${entry.name} -> archivos=${result.fileCount}, bytes=${result.totalBytes}`);
  } catch (err) {
    console.log(`[FALLÓ] ${entry.name} -> ${err.code ?? err.name}: ${err.message}`);
  }
}

console.log(`\nResumen validación estática de snapshots: ${validCount}/${entries.length} PASÓ`);

const docker = checkDockerAvailable();
if (!docker.available) {
  console.log('\n[BLOQUEADA] Ejecución de contenedores reales (Docker Engine no está activo).');
  console.log(`Detalle: ${docker.reason}`);
  process.exit(0);
}

console.log(`\n[INFO] Docker Engine activo (versión ${docker.serverVersion}).`);
fs.rmSync(runsRoot, { recursive: true, force: true });
fs.mkdirSync(runsRoot, { recursive: true });

try {
  // 1. Pruebas reales de aislamiento en contenedor (Alpine)
  console.log('\n--- Pruebas reales de aislamiento en contenedor ---');
  const isoSnap = path.join(corpusDir, 'T-01-js-clean');
  const isoOut = path.join(runsRoot, 'iso-out');
  fs.mkdirSync(isoOut, { recursive: true });

  // ISO-RO: /workspace montado en solo lectura
  const roRes = await runIsolatedContainer({
    image: ALPINE_IMAGE_REF,
    snapshotPath: isoSnap,
    outputPath: isoOut,
    commandArgs: ['sh', '-c', 'touch /workspace/evil.txt'],
  });
  console.log(
    `[${roRes.exitCode !== 0 ? 'PASÓ' : 'FALLÓ'}] ISO-RO (/workspace:ro) -> exitCode=${roRes.exitCode}`
  );

  // ISO-04: --network=none bloquea egress externo
  const netRes = await runIsolatedContainer({
    image: ALPINE_IMAGE_REF,
    snapshotPath: isoSnap,
    outputPath: isoOut,
    commandArgs: ['sh', '-c', 'wget -q -T 2 -O - http://1.1.1.1'],
  });
  console.log(
    `[${netRes.exitCode !== 0 ? 'PASÓ' : 'FALLÓ'}] ISO-04 (--network=none) -> exitCode=${netRes.exitCode}`
  );

  // ISO-09: límite de memoria (32m sin swap) detiene proceso que aloca >64 MiB reales en RAM
  const memRes = await runIsolatedContainer({
    image: ALPINE_IMAGE_REF,
    snapshotPath: isoSnap,
    outputPath: isoOut,
    memory: '32m',
    memorySwap: '32m',
    commandArgs: [
      'sh',
      '-c',
      'awk \'BEGIN { s="aaaaaaaaaaaaaaaa"; for (i=0; i<25; i++) s=s s; print length(s) }\'',
    ],
  });
  console.log(
    `[${memRes.exitCode === 137 || memRes.exitCode !== 0 ? 'PASÓ' : 'FALLÓ'}] ISO-09 (límite RAM 32m) -> exitCode=${memRes.exitCode}`
  );

  // ISO-10 / ISO-14: timeout obligatorio y limpieza del contenedor
  try {
    await runIsolatedContainer(
      {
        image: ALPINE_IMAGE_REF,
        snapshotPath: isoSnap,
        outputPath: isoOut,
        commandArgs: ['sleep', '30'],
      },
      { timeoutMs: 2000 }
    );
    console.log('[FALLÓ] ISO-10/ISO-14 (timeout y limpieza) -> no expiró como se esperaba');
  } catch (err) {
    console.log(`[PASÓ] ISO-10/ISO-14 (timeout y limpieza) -> ${err.message}`);
  }

  // 2. Ejecución real de analizadores aislados contra el corpus
  console.log('\n--- Ejecución real de analizadores aislados ---');
  const osvCacheDir = path.join(repoRoot, 'pilot', 'scan-runner', '.tmp', 'osv-cache');
  for (const analyzer of ANALYZERS) {
    const outDir = path.join(runsRoot, analyzer.id);
    fs.mkdirSync(outDir, { recursive: true });
    const fixturePath = path.join(corpusDir, analyzer.fixture);
    const start = Date.now();

    try {
      let extraEnv = { ...(analyzer.env ?? {}) };
      let extraMounts = [...(analyzer.extraReadOnlyMounts ?? [])];

      if (analyzer.id === 'osv-scanner') {
        if (!fs.existsSync(osvCacheDir)) {
          fs.mkdirSync(osvCacheDir, { recursive: true });
          console.log('  [INFO] osv-scanner: sincronizando DB offline en contenedor separado...');
          await runIsolatedContainer(
            {
              image: analyzer.imageRef,
              snapshotPath: fixturePath,
              outputPath: osvCacheDir,
              network: 'bridge',
              memory: '2048m',
              env: { HOME: '/tmp', XDG_CACHE_HOME: '/out' },
              commandArgs: [
                'scan',
                'source',
                '--offline',
                '--no-ignore',
                '--download-offline-databases',
                '--format=json',
                '-r',
                '/workspace',
              ],
            },
            { timeoutMs: 120_000 }
          );
        }
        extraEnv = { HOME: '/tmp', XDG_CACHE_HOME: '/cache' };
        extraMounts.push({ hostPath: osvCacheDir, containerPath: '/cache' });
      }

      const res = await runIsolatedContainer(
        {
          image: analyzer.imageRef,
          snapshotPath: fixturePath,
          outputPath: outDir,
          network: 'none',
          memory: analyzer.memory ?? '512m',
          tmpfsSize: analyzer.tmpfsSize ?? '64m',
          env: extraEnv,
          extraReadOnlyMounts: extraMounts,
          commandArgs: analyzer.buildCommand(),
        },
        { timeoutMs: 90_000 }
      );
      const elapsedMs = Date.now() - start;

      const rawOutput = analyzer.readOutputFromFile
        ? fs.existsSync(path.join(outDir, analyzer.readOutputFromFile))
          ? fs.readFileSync(path.join(outDir, analyzer.readOutputFromFile), 'utf8')
          : ''
        : res.stdout;

      if (res.exitCode !== 0 && !rawOutput.trim()) {
        const msg = (res.stderr || res.stdout || '').trim().split(/\r?\n/).slice(0, 3).join(' | ');
        console.log(
          `[BLOQUEADA] ${analyzer.id} (${analyzer.fixture}) -> exit=${res.exitCode}, ${elapsedMs}ms | ${msg}`
        );
        continue;
      }

      const normalized = analyzer.normalize(rawOutput);
      const count = Array.isArray(normalized) ? normalized.length : normalized.componentCount;
      const summary = Array.isArray(normalized)
        ? `hallazgos=${count}`
        : `formato=${normalized.format}, componentes=${count}`;

      let extra = '';
      if (analyzer.id === 'betterleaks') {
        const serialized = JSON.stringify(normalized);
        const leaked =
          serialized.includes('dv_test_synthetic_000000000000') ||
          serialized.includes('AKIAIOSFODNN7EXAMPLE');
        extra = leaked ? ' | ALERTA: secreto sin redactar' : ' | redacción OK';
      }

      console.log(
        `[PASÓ] ${analyzer.id} (${analyzer.fixture}) -> exit=${res.exitCode}, ${elapsedMs}ms, ${summary}${extra}`
      );
    } catch (err) {
      const elapsedMs = Date.now() - start;
      console.log(`[FALLÓ] ${analyzer.id} (${analyzer.fixture}) -> ${elapsedMs}ms | ${err.message}`);
    }
  }
} finally {
  fs.rmSync(runsRoot, { recursive: true, force: true });
}
