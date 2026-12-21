import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MalformedAnalyzerOutputError,
  normalizeBetterleaksOutput,
  normalizeOsvOutput,
  normalizeSemgrepOutput,
  normalizeSyftOutput,
  redactSecrets,
} from '../normalizer.mjs';

test('redactSecrets oculta patrones sintéticos conocidos', () => {
  const input = 'key=dv_test_synthetic_000000000000000000000000';
  const output = redactSecrets(input);
  assert.equal(output.includes('000000000000'), false);
  assert.equal(output.includes('[REDACTED]'), true);
});

test('normalizeOsvOutput convierte resultados válidos', () => {
  const raw = JSON.stringify({
    results: [
      {
        source: { path: 'package-lock.json' },
        packages: [
          {
            package: { name: 'lodash', version: '4.17.20', ecosystem: 'npm' },
            vulnerabilities: [
              { id: 'GHSA-35jh-r3h4-6jhm', summary: 'Command injection', database_specific: { severity: 'HIGH' } },
            ],
          },
        ],
      },
    ],
  });
  const findings = normalizeOsvOutput(raw, { version: '2.0.0' });
  assert.equal(findings.length, 1);
  assert.equal(findings[0].sourceTool, 'osv-scanner');
  assert.equal(findings[0].severity, 'high');
  assert.equal(findings[0].externalId, 'GHSA-35jh-r3h4-6jhm');
});

test('normalizeSemgrepOutput convierte resultados válidos', () => {
  const raw = JSON.stringify({
    results: [
      {
        check_id: 'devvault-js-eval-usage',
        path: 'src/unsafe.js',
        start: { line: 5 },
        extra: {
          severity: 'ERROR',
          message: 'Uso de eval()',
          lines: 'return eval(userInput);',
          metadata: { license: 'MIT' },
        },
      },
    ],
  });
  const findings = normalizeSemgrepOutput(raw, { version: '1.100.0' });
  assert.equal(findings.length, 1);
  assert.equal(findings[0].severity, 'high');
  assert.equal(findings[0].evidence.license, 'MIT');
});

test('normalizeBetterleaksOutput siempre redacta el secreto e ignora línea de resumen v2', () => {
  const rawSecret = 'dv_test_synthetic_000000000000000000000000';
  const jsonl = [
    JSON.stringify({ schema_version: '1', scan: { state: 'complete', num_findings: 1 } }),
    JSON.stringify({
      RuleID: 'generic-api-key',
      Description: `Found token ${rawSecret}`,
      File: 'config.sample.env',
      StartLine: 3,
      Secret: rawSecret,
      Fingerprint: 'abc123',
    }),
  ].join('\n');
  const findings = normalizeBetterleaksOutput(jsonl, { version: '2.0.3' });
  assert.equal(findings.length, 1);
  assert.equal(JSON.stringify(findings).includes(rawSecret), false);
  assert.equal(findings[0].evidence.redactedMatch, '[REDACTED]');
});

test('normalizeSyftOutput reconoce SPDX JSON', () => {
  const raw = JSON.stringify({
    spdxVersion: 'SPDX-2.3',
    packages: [{ name: 'zod', versionInfo: '3.24.2' }],
  });
  const sbom = normalizeSyftOutput(raw, { version: '1.18.1' });
  assert.equal(sbom.format, 'spdx-json');
  assert.equal(sbom.componentCount, 1);
});

test('ISO-12: los normalizadores rechazan payloads malformados', () => {
  assert.throws(() => normalizeOsvOutput('{broken'), MalformedAnalyzerOutputError);
  assert.throws(() => normalizeSemgrepOutput('{"results":"not-array"}'), MalformedAnalyzerOutputError);
  assert.throws(() => normalizeBetterleaksOutput('{"noRule":true}'), MalformedAnalyzerOutputError);
  assert.throws(() => normalizeSyftOutput('{"unknown":true}'), MalformedAnalyzerOutputError);
});
