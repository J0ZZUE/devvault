import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  assertValidRepoRef,
  extractTarBufferSafely,
} from '../dist/analyses/github-snapshot.fetcher.js';

function makeTarEntry(name, content = '', typeflag = '0') {
  const header = Buffer.alloc(512, 0);
  const data = Buffer.from(content, 'utf8');
  header.write(name, 0, Math.min(name.length, 100), 'utf8');
  header.write('0000644\0', 100, 8, 'utf8');
  header.write(data.length.toString(8).padStart(11, '0') + '\0', 124, 12, 'utf8');
  header[156] = typeflag.charCodeAt(0);
  const padLen = (512 - (data.length % 512)) % 512;
  return Buffer.concat([header, data, Buffer.alloc(padLen, 0)]);
}

function makeTar(entries) {
  return Buffer.concat([...entries, Buffer.alloc(1024, 0)]);
}

test('assertValidRepoRef permite refs válidos y bloquea SSRF / path traversal', () => {
  assert.doesNotThrow(() => assertValidRepoRef('octocat/Hello-World', 'main'));
  assert.throws(() => assertValidRepoRef('../evil/repo', 'main'));
  assert.throws(() => assertValidRepoRef('octocat/repo', '../secret'));
});

test('extractTarBufferSafely extrae archivo válido quitando prefijo raíz de GitHub', () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-tar-ok-'));
  try {
    const tar = makeTar([makeTarEntry('owner-repo-abc123/src/index.js', 'export const x = 1;')]);
    const res = extractTarBufferSafely(tar, dest);
    assert.equal(res.fileCount, 1);
    assert.equal(fs.readFileSync(path.join(dest, 'src', 'index.js'), 'utf8'), 'export const x = 1;');
  } finally {
    fs.rmSync(dest, { recursive: true, force: true });
  }
});

test('extractTarBufferSafely bloquea path traversal, symlinks y exceso de tamaño', () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-tar-sec-'));
  try {
    const traversal = makeTar([makeTarEntry('owner-repo-sha/../../evil.txt', 'bad')]);
    assert.throws(() => extractTarBufferSafely(traversal, dest), /traversal/i);

    const symlink = makeTar([makeTarEntry('owner-repo-sha/link', '', '2')]);
    assert.throws(() => extractTarBufferSafely(symlink, dest), /symlink/i);

    const oversized = makeTar([makeTarEntry('owner-repo-sha/big.txt', '1234567890')]);
    assert.throws(
      () => extractTarBufferSafely(oversized, dest, { maxFileSizeBytes: 5 }),
      /demasiado grande/i
    );
  } finally {
    fs.rmSync(dest, { recursive: true, force: true });
  }
});
