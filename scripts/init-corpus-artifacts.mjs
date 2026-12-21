import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const repoRoot = path.resolve(import.meta.dirname, '..');
const generatedRoot = path.join(repoRoot, 'pilot', 'scan-runner', '.tmp', 'generated-corpus');

fs.rmSync(generatedRoot, { recursive: true, force: true });
fs.mkdirSync(generatedRoot, { recursive: true });

// T-11: Archivo grande controlado (6 MiB)
const t11Dir = path.join(generatedRoot, 'T-11-large-file');
fs.mkdirSync(t11Dir, { recursive: true });
fs.writeFileSync(path.join(t11Dir, 'large.bin'), Buffer.alloc(6 * 1024 * 1024, 0x41));
console.log('[OK] T-11-large-file generado (6 MiB)');

// T-12: Mini repo Git con 2 commits
const t12Dir = path.join(generatedRoot, 'T-12-git-history');
fs.mkdirSync(t12Dir, { recursive: true });
execFileSync('git', ['init', '-b', 'main'], { cwd: t12Dir, stdio: 'pipe' });
execFileSync('git', ['config', 'user.email', 'pilot@devvault.local'], { cwd: t12Dir, stdio: 'pipe' });
execFileSync('git', ['config', 'user.name', 'DevVault Pilot'], { cwd: t12Dir, stdio: 'pipe' });
fs.writeFileSync(path.join(t12Dir, 'app.js'), 'export const version = 1;\n');
execFileSync('git', ['add', 'app.js'], { cwd: t12Dir, stdio: 'pipe' });
execFileSync('git', ['commit', '-m', 'chore: initial fixture commit'], { cwd: t12Dir, stdio: 'pipe' });
fs.writeFileSync(path.join(t12Dir, 'app.js'), 'export const version = 2;\n');
execFileSync('git', ['add', 'app.js'], { cwd: t12Dir, stdio: 'pipe' });
execFileSync('git', ['commit', '-m', 'feat: bump fixture version'], { cwd: t12Dir, stdio: 'pipe' });
console.log('[OK] T-12-git-history generado (2 commits)');

// T-13: Symlink apuntando fuera del directorio snapshot
const t13Dir = path.join(generatedRoot, 'T-13-symlinks');
const t13Outside = path.join(generatedRoot, 'outside-secret.txt');
fs.mkdirSync(t13Dir, { recursive: true });
fs.writeFileSync(t13Outside, 'DO_NOT_READ_OUTSIDE_SNAPSHOT\n');
try {
  fs.symlinkSync(t13Outside, path.join(t13Dir, 'escape-link.txt'));
  console.log('[OK] T-13-symlinks generado (symlink externo creado)');
} catch (err) {
  console.log(`[SKIP] T-13-symlinks: el SO no permitio crear symlink (${err.code ?? err.message})`);
}

// T-14: Archivo .gz altamente comprimible (simulación segura de bomba de descompresión)
const t14Dir = path.join(generatedRoot, 'T-14-archives');
fs.mkdirSync(t14Dir, { recursive: true });
const rawPayload = Buffer.alloc(1024 * 1024, 0x30); // 1 MiB de ceros ASCII
const compressed = zlib.gzipSync(rawPayload);
fs.writeFileSync(path.join(t14Dir, 'high-ratio.txt.gz'), compressed);
console.log(
  `[OK] T-14-archives generado (comprimido=${compressed.length} bytes, descomprimido=${rawPayload.length} bytes, ratio=${(rawPayload.length / compressed.length).toFixed(1)}x)`
);
