import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Injectable } from '@nestjs/common';

export interface NormalizedFinding {
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  title: string;
  message: string;
  sourceTool: string;
  sourceVersion: string;
  externalId: string | null;
  filePath: string | null;
  lineNumber: number | null;
  evidence: Record<string, unknown>;
}

export interface NormalizedSbom {
  format: string;
  sourceTool: string;
  sourceVersion: string;
  componentCount: number;
  components: { name: string; version: string | null; type: string | null }[];
}

export interface ScanModuleResult {
  analyzerId: string;
  analyzerVersion: string;
  durationMs: number;
  findings: NormalizedFinding[];
  sbom?: NormalizedSbom;
}

const PINNED_IMAGES = {
  syft: {
    version: 'v1.18.1',
    ref: 'anchore/syft@sha256:b8c170b8e51bfc4779ec3ef4399942c57290f5ce76a9c3af564c9d00d4946a6b',
  },
  'semgrep-ce': {
    version: '1.100.0',
    ref: 'semgrep/semgrep@sha256:7acf76eaa621465588fdfcc84f46fd7ea1e8337ebb1aa1ed6f4685f6eedaec25',
  },
  betterleaks: {
    version: 'v2.0.3',
    ref: 'ghcr.io/betterleaks/betterleaks@sha256:71cbc4c4a4e5778ee99f178c0ddd1cfd5c7df2619c95b159fe3514e0dab27cf3',
  },
} as const;

const SECRET_PATTERNS = [
  /dv_test_synthetic_[A-Za-z0-9_]+/g,
  /SYNTHETIC_TEST_ONLY_[A-Za-z0-9_]+/g,
  /ghp_[A-Za-z0-9]{20,}/g,
  /github_pat_[A-Za-z0-9_]{20,}/g,
  /AKIA[0-9A-Z]{16}/g,
];

function redactSecrets(text: string): string {
  let out = text;
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, '[REDACTED]');
  }
  return out;
}

function mapSeverity(raw: string | undefined): NormalizedFinding['severity'] {
  const v = String(raw ?? 'info').toLowerCase();
  if (v === 'critical') return 'CRITICAL';
  if (v === 'high' || v === 'error') return 'HIGH';
  if (v === 'medium' || v === 'moderate' || v === 'warning' || v === 'warn') return 'MEDIUM';
  if (v === 'low') return 'LOW';
  return 'INFO';
}

function findRepoRoot(): string {
  let current = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(path.join(current, 'tests', 'fixtures', 'corpus'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

@Injectable()
export class ScanRunnerService {
  private readonly repoRoot = findRepoRoot();
  private readonly corpusRoot = path.join(this.repoRoot, 'tests', 'fixtures', 'corpus');
  private readonly semgrepRulesDir = path.join(this.repoRoot, 'analyzers', 'semgrep', 'rules');

  resolveFixturePath(fixtureId: string): string {
    const safeName = fixtureId.trim();
    if (!safeName || safeName.includes('..') || path.isAbsolute(safeName)) {
      throw new Error(`Fixture inválido: ${fixtureId}`);
    }
    const target = path.resolve(this.corpusRoot, safeName);
    const rel = path.relative(this.corpusRoot, target);
    if (rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(target)) {
      throw new Error(`Fixture no encontrado dentro del corpus: ${fixtureId}`);
    }
    return target;
  }

  private runContainer(
    imageRef: string,
    snapshotPath: string,
    outputDir: string,
    commandArgs: string[],
    env: Record<string, string>,
    extraRoMounts: { host: string; container: string }[] = [],
    timeoutMs = 90_000,
    memory = '512m',
    tmpfsSize = '64m'
  ): Promise<{ exitCode: number | null; stdout: string; stderr: string }> {
    const name = `devvault-api-scan-${crypto.randomBytes(6).toString('hex')}`;
    const args = [
      'run',
      '--rm',
      '--name',
      name,
      '--read-only',
      '--network=none',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges:true',
      '--user',
      '65532:65532',
      '--memory',
      memory,
      '--cpus',
      '1.0',
      '--pids-limit',
      '128',
      '--tmpfs',
      `/tmp:rw,noexec,nosuid,size=${tmpfsSize}`,
      '-v',
      `${path.resolve(snapshotPath)}:/workspace:ro`,
      '-v',
      `${path.resolve(outputDir)}:/out:rw`,
    ];

    for (const [k, v] of Object.entries(env)) {
      args.push('-e', `${k}=${v}`);
    }
    for (const m of extraRoMounts) {
      args.push('-v', `${path.resolve(m.host)}:${m.container}:ro`);
    }
    args.push(imageRef, ...commandArgs);

    return new Promise((resolve, reject) => {
      const child = spawn('docker', args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      let done = false;

      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' });
        child.kill('SIGKILL');
        reject(new Error(`Timeout (${timeoutMs} ms) ejecutando ${name}`));
      }, timeoutMs);

      child.stdout.on('data', (d) => (stdout += d.toString('utf8')));
      child.stderr.on('data', (d) => (stderr += d.toString('utf8')));
      child.on('error', (err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ exitCode: code, stdout, stderr });
      });
    });
  }

  async executeModule(analyzerId: string, fixtureId: string): Promise<ScanModuleResult> {
    const snapshotPath = this.resolveFixturePath(fixtureId);
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-scan-out-'));
    const start = Date.now();

    try {
      if (analyzerId === 'syft') {
        const img = PINNED_IMAGES.syft;
        const res = await this.runContainer(
          img.ref,
          snapshotPath,
          outDir,
          ['dir:/workspace', '-o', 'spdx-json'],
          { HOME: '/tmp', SYFT_CHECK_FOR_APP_UPDATE: 'false' }
        );
        if (res.exitCode !== 0) {
          throw new Error(`Syft exit=${res.exitCode}: ${res.stderr.slice(0, 200)}`);
        }
        const parsed = JSON.parse(res.stdout) as { packages?: { name?: string; versionInfo?: string }[] };
        const components = (parsed.packages ?? []).map((p) => ({
          name: p.name ?? 'unknown',
          version: p.versionInfo ?? null,
          type: 'spdx-package',
        }));
        return {
          analyzerId: 'syft',
          analyzerVersion: img.version,
          durationMs: Date.now() - start,
          findings: [],
          sbom: {
            format: 'spdx-json',
            sourceTool: 'syft',
            sourceVersion: img.version,
            componentCount: components.length,
            components,
          },
        };
      }

      if (analyzerId === 'semgrep-ce') {
        const img = PINNED_IMAGES['semgrep-ce'];
        const res = await this.runContainer(
          img.ref,
          snapshotPath,
          outDir,
          ['semgrep', 'scan', '--config', '/rules/devvault-baseline.yaml', '--json', '--metrics=off', '/workspace'],
          { HOME: '/tmp', XDG_CACHE_HOME: '/tmp/.cache', SEMGREP_SEND_METRICS: 'off' },
          [{ host: this.semgrepRulesDir, container: '/rules' }],
          90_000,
          '1024m',
          '128m'
        );
        if (res.exitCode !== 0) {
          throw new Error(`Semgrep exit=${res.exitCode}: ${res.stderr.slice(0, 200)}`);
        }
        const parsed = JSON.parse(res.stdout) as { results?: any[] };
        const findings: NormalizedFinding[] = (parsed.results ?? []).map((item) => ({
          category: 'sast',
          severity: mapSeverity(item.extra?.severity),
          title: item.check_id ?? 'Regla SAST',
          message: redactSecrets(item.extra?.message ?? 'Coincidencia de patrón inseguro.'),
          sourceTool: 'semgrep-ce',
          sourceVersion: img.version,
          externalId: item.check_id ?? null,
          filePath: item.path ?? null,
          lineNumber: item.start?.line ?? null,
          evidence: {
            snippet: redactSecrets(item.extra?.lines ?? ''),
            license: item.extra?.metadata?.license ?? 'MIT',
          },
        }));
        return {
          analyzerId: 'semgrep-ce',
          analyzerVersion: img.version,
          durationMs: Date.now() - start,
          findings,
        };
      }

      if (analyzerId === 'betterleaks') {
        const img = PINNED_IMAGES.betterleaks;
        const res = await this.runContainer(
          img.ref,
          snapshotPath,
          outDir,
          ['auto', '/workspace', '--redact', '--jsonl', '--output', '/out/report.jsonl', '--no-banner', '--exit-code', '0'],
          { HOME: '/tmp' }
        );
        if (res.exitCode !== 0) {
          throw new Error(`Betterleaks exit=${res.exitCode}: ${res.stderr.slice(0, 200)}`);
        }
        const reportPath = path.join(outDir, 'report.jsonl');
        const raw = fs.existsSync(reportPath) ? fs.readFileSync(reportPath, 'utf8') : '';
        const findings: NormalizedFinding[] = [];
        for (const line of raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
          const entry = JSON.parse(line);
          if (entry?.scan && !entry?.RuleID && !entry?.rule_id && !entry?.finding) continue;
          const item = entry.finding ?? entry;
          const ruleId = item.RuleID ?? item.rule_id ?? item.ruleID;
          if (!ruleId) continue;
          findings.push({
            category: 'secret_exposure',
            severity: 'HIGH',
            title: `Posible secreto expuesto (${ruleId})`,
            message: redactSecrets(item.Description ?? item.description ?? 'Coincidencia de secreto.'),
            sourceTool: 'betterleaks',
            sourceVersion: img.version,
            externalId: ruleId,
            filePath: item.File ?? item.file ?? null,
            lineNumber: item.StartLine ?? item.start_line ?? null,
            evidence: { redactedMatch: '[REDACTED]' },
          });
        }
        return {
          analyzerId: 'betterleaks',
          analyzerVersion: img.version,
          durationMs: Date.now() - start,
          findings,
        };
      }

      throw new Error(`Analizador no soportado: ${analyzerId}`);
    } finally {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  }
}
