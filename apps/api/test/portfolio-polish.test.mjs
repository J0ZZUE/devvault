import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { extractTarBufferSafely } from '../dist/analyses/github-snapshot.fetcher.js';
import { generateEditorialReportPdf } from '../dist/reports/pdf-report.util.js';

function createTarHeader(name, size, typeflag) {
  const header = Buffer.alloc(512, 0);
  header.write(name, 0, 'utf8');
  header.write(size.toString(8).padStart(11, '0'), 124, 'utf8');
  header[156] = typeflag.charCodeAt(0);
  header.write('ustar', 257, 'utf8');
  return header;
}

test('generateEditorialReportPdf produces valid PDF 1.4 with repo name and disclaimer', () => {
  const pdf = generateEditorialReportPdf({
    repositoryName: 'expressjs/express',
    defaultBranch: 'master',
    generatedAt: '2026-12-21T18:00:00Z',
    runId: 'run-123',
    commitSha: 'abcdef1234567890',
    sbomComponentCount: 20,
    findings: [
      {
        severity: 'HIGH',
        ruleId: 'betterleaks.generic-secret',
        filePath: 'test/fixtures/sample.js',
        status: 'OPEN',
        tool: 'betterleaks',
      },
    ],
    disclaimer: 'Not a security certification.',
  });

  assert.ok(Buffer.isBuffer(pdf));
  const text = pdf.toString('utf8');
  assert.ok(text.startsWith('%PDF-1.4\n'), 'Must start with %PDF-1.4 header');
  assert.ok(text.trimEnd().endsWith('%%EOF'), 'Must end with %%EOF');
  assert.ok(text.includes('expressjs/express'), 'Must include repository name');
  assert.ok(text.includes('Not a security certification.'), 'Must include disclaimer');
  assert.ok(text.includes('xref\n'), 'Must include xref table');
});

test('extractTarBufferSafely blocks symlinks by default and skips them when skipSymlinks=true', () => {
  const fileContent = Buffer.from('console.log("ok");\n', 'utf8');
  const paddedFile = Buffer.alloc(Math.ceil(fileContent.length / 512) * 512, 0);
  fileContent.copy(paddedFile);

  const tar = Buffer.concat([
    createTarHeader('repo-main/index.js', fileContent.length, '0'),
    paddedFile,
    createTarHeader('repo-main/link', 0, '2'),
    Buffer.alloc(1024, 0),
  ]);

  const tmpA = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-tar-strict-'));
  const tmpB = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-tar-skip-'));
  try {
    assert.throws(() => extractTarBufferSafely(tar, tmpA), /Symlink\/hardlink bloqueado/);

    const res = extractTarBufferSafely(tar, tmpB, { skipSymlinks: true });
    assert.equal(res.fileCount, 1);
    assert.deepEqual(res.skippedSymlinks, ['repo-main/link']);
  } finally {
    fs.rmSync(tmpA, { recursive: true, force: true });
    fs.rmSync(tmpB, { recursive: true, force: true });
  }
});
