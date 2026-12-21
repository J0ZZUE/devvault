import assert from 'node:assert/strict';
import test from 'node:test';
import {
  diffFindings,
  diffSbomComponents,
  escapeCsvCell,
  findingsToCsv,
} from '../dist/reports/reports.util.js';

test('diffFindings identifica hallazgos nuevos, resueltos y sin cambios', () => {
  const base = [
    { sourceTool: 'semgrep-ce', externalId: 'r1', filePath: 'a.js', lineNumber: 1, title: 'R1', severity: 'HIGH' },
    { sourceTool: 'semgrep-ce', externalId: 'r2', filePath: 'b.js', lineNumber: 2, title: 'R2', severity: 'LOW' },
  ];
  const target = [
    { sourceTool: 'semgrep-ce', externalId: 'r1', filePath: 'a.js', lineNumber: 1, title: 'R1', severity: 'HIGH' },
    { sourceTool: 'semgrep-ce', externalId: 'r3', filePath: 'c.js', lineNumber: 3, title: 'R3', severity: 'MEDIUM' },
  ];
  const diff = diffFindings(base, target);
  assert.equal(diff.unchangedCount, 1);
  assert.equal(diff.newFindings.length, 1);
  assert.equal(diff.newFindings[0].externalId, 'r3');
  assert.equal(diff.resolvedFindings.length, 1);
  assert.equal(diff.resolvedFindings[0].externalId, 'r2');
});

test('diffSbomComponents detecta dependencias agregadas y eliminadas', () => {
  const diff = diffSbomComponents(
    [{ name: 'zod', version: '3.24.0' }, { name: 'old', version: '1.0.0' }],
    [{ name: 'zod', version: '3.24.0' }, { name: 'new', version: '2.0.0' }]
  );
  assert.equal(diff.unchangedCount, 1);
  assert.equal(diff.added.length, 1);
  assert.equal(diff.removed.length, 1);
});

test('escapeCsvCell neutraliza inyección de fórmulas y findingsToCsv genera CSV válido', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  const csv = findingsToCsv([
    {
      id: 'f1',
      severity: 'HIGH',
      status: 'OPEN',
      category: 'sast',
      title: 'Eval, unsafe',
      sourceTool: 'semgrep-ce',
      sourceVersion: '1.100.0',
      filePath: 'src/a.js',
      lineNumber: 10,
      externalId: 'r1',
    },
  ]);
  assert.equal(csv.includes('"Eval, unsafe"'), true);
  assert.equal(csv.startsWith('id,severity,status,category,title,'), true);
});
