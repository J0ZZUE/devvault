import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  isPathInsideRoot,
  SnapshotValidationError,
  validateArchiveInflation,
  validateSnapshotDirectory,
} from '../snapshot-validator.mjs';

const corpusDir = path.resolve(import.meta.dirname, '..', '..', '..', 'tests', 'fixtures', 'corpus');

test('ISO-05: isPathInsideRoot bloquea path traversal', () => {
  const root = path.resolve('/tmp/devvault-snap');
  assert.equal(isPathInsideRoot(root, path.join(root, 'src', 'index.js')), true);
  assert.equal(isPathInsideRoot(root, path.join(root, '..', 'outside.txt')), false);
});

test('ISO-06: validateSnapshotDirectory rechaza symlinks por política estricta', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-iso06-'));
  const outsideFile = path.join(os.tmpdir(), 'dv-outside-secret.txt');
  fs.writeFileSync(outsideFile, 'secret');

  try {
    let usedRealSymlink = false;
    try {
      fs.symlinkSync(outsideFile, path.join(tmpDir, 'escape.txt'));
      usedRealSymlink = true;
    } catch {
      // Fallback determinista en Windows sin Modo Desarrollador.
      const fakeFs = {
        realpathSync: (p) => path.resolve(p),
        readdirSync: () => [{ name: 'escape.txt' }],
        lstatSync: () => ({
          isSymbolicLink: () => true,
          isDirectory: () => false,
          isFile: () => false,
          size: 0,
        }),
      };
      assert.throws(
        () => validateSnapshotDirectory(tmpDir, { allowSymlinks: false }, fakeFs),
        (err) => err instanceof SnapshotValidationError && err.code === 'SYMLINK_FORBIDDEN'
      );
    }

    if (usedRealSymlink) {
      assert.throws(
        () => validateSnapshotDirectory(tmpDir, { allowSymlinks: false }),
        (err) => err instanceof SnapshotValidationError && err.code === 'SYMLINK_FORBIDDEN'
      );
      assert.throws(
        () => validateSnapshotDirectory(tmpDir, { allowSymlinks: true }),
        (err) => err instanceof SnapshotValidationError && err.code === 'SYMLINK_ESCAPE_DETECTED'
      );
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.rmSync(outsideFile, { force: true });
  }
});

test('ISO-07: validateSnapshotDirectory rechaza archivos que exceden maxFileSizeBytes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-iso07-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'big.bin'), Buffer.alloc(1024));
    assert.throws(
      () => validateSnapshotDirectory(tmpDir, { maxFileSizeBytes: 512 }),
      (err) => err instanceof SnapshotValidationError && err.code === 'FILE_SIZE_LIMIT_EXCEEDED'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ISO-08: validateArchiveInflation detecta bombas de descompresión', () => {
  assert.equal(validateArchiveInflation(1000, 5000, { maxInflationRatio: 100 }).ok, true);
  assert.throws(
    () => validateArchiveInflation(1000, 1024 * 1024, { maxInflationRatio: 100 }),
    (err) => err instanceof SnapshotValidationError && err.code === 'ARCHIVE_BOMB_DETECTED'
  );
  assert.throws(
    () => validateArchiveInflation(1024, 100 * 1024 * 1024, { maxUncompressedBytes: 50 * 1024 * 1024 }),
    (err) => err instanceof SnapshotValidationError && err.code === 'ARCHIVE_SIZE_LIMIT_EXCEEDED'
  );
});

test('Corpus limpio T-01..T-05 y T-15 pasan la validación', () => {
  for (const name of [
    'T-01-js-clean',
    'T-02-ts-deps',
    'T-03-java-maven',
    'T-04-python',
    'T-05-go',
    'T-15-minimal-no-docs',
  ]) {
    const result = validateSnapshotDirectory(path.join(corpusDir, name));
    assert.equal(result.ok, true, `${name} debería pasar la validación`);
    assert.ok(result.fileCount >= 1);
  }
});
