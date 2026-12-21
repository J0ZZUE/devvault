import path from 'node:path';
import {
  normalizeBetterleaksOutput,
  normalizeOsvOutput,
  normalizeSemgrepOutput,
  normalizeSyftOutput,
} from './normalizer.mjs';

const repoRoot = path.resolve(import.meta.dirname, '..', '..');

export const ALPINE_IMAGE_REF =
  'alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab';

export const ANALYZERS = [
  {
    id: 'syft',
    name: 'Syft',
    version: 'v1.18.1',
    license: 'Apache-2.0',
    networkProfile: 'offline',
    fixture: 'T-02-ts-deps',
    imageRef:
      'anchore/syft@sha256:b8c170b8e51bfc4779ec3ef4399942c57290f5ce76a9c3af564c9d00d4946a6b',
    env: {
      HOME: '/tmp',
      SYFT_CHECK_FOR_APP_UPDATE: 'false',
    },
    buildCommand: () => ['dir:/workspace', '-o', 'spdx-json'],
    normalize: (stdout) => normalizeSyftOutput(stdout, { version: 'v1.18.1' }),
  },
  {
    id: 'semgrep-ce',
    name: 'Semgrep CE (reglas propias MIT)',
    version: '1.100.0',
    license: 'Engine LGPL-2.1 / Rules MIT',
    networkProfile: 'offline',
    fixture: 'T-08-insecure-patterns',
    imageRef:
      'semgrep/semgrep@sha256:7acf76eaa621465588fdfcc84f46fd7ea1e8337ebb1aa1ed6f4685f6eedaec25',
    tmpfsSize: '128m',
    memory: '1024m',
    env: {
      HOME: '/tmp',
      XDG_CACHE_HOME: '/tmp/.cache',
      SEMGREP_SEND_METRICS: 'off',
    },
    extraReadOnlyMounts: [
      {
        hostPath: path.join(repoRoot, 'analyzers', 'semgrep', 'rules'),
        containerPath: '/rules',
      },
    ],
    buildCommand: () => [
      'semgrep',
      'scan',
      '--config',
      '/rules/devvault-baseline.yaml',
      '--json',
      '--metrics=off',
      '/workspace',
    ],
    normalize: (stdout) => normalizeSemgrepOutput(stdout, { version: '1.100.0' }),
  },
  {
    id: 'betterleaks',
    name: 'Betterleaks v2',
    version: 'v2.0.3',
    license: 'MIT',
    networkProfile: 'offline',
    fixture: 'T-07-fake-secrets',
    imageRef:
      'ghcr.io/betterleaks/betterleaks@sha256:71cbc4c4a4e5778ee99f178c0ddd1cfd5c7df2619c95b159fe3514e0dab27cf3',
    env: {
      HOME: '/tmp',
    },
    buildCommand: () => [
      'auto',
      '/workspace',
      '--redact',
      '--jsonl',
      '--output',
      '/out/report.jsonl',
      '--no-banner',
      '--exit-code',
      '0',
    ],
    readOutputFromFile: 'report.jsonl',
    normalize: (raw) => normalizeBetterleaksOutput(raw, { version: 'v2.0.3' }),
  },
  {
    id: 'osv-scanner',
    name: 'OSV-Scanner',
    version: 'v2.0.0',
    license: 'Apache-2.0',
    networkProfile: 'offline-with-db-sync',
    fixture: 'T-06-vuln-dep',
    imageRef:
      'ghcr.io/google/osv-scanner@sha256:ceea4d7c57dcb4ab65453445f7a3155d0cc9ccef66a098a516ac264677d4b61f',
    memory: '2048m',
    tmpfsSize: '128m',
    env: {
      HOME: '/tmp',
      XDG_CACHE_HOME: '/tmp/.cache',
    },
    buildCommand: () => ['scan', 'source', '--offline', '--no-ignore', '--format=json', '-r', '/workspace'],
    normalize: (stdout) => normalizeOsvOutput(stdout, { version: 'v2.0.0' }),
  },
];
