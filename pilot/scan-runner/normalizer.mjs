export class MalformedAnalyzerOutputError extends Error {
  constructor(analyzerId, message, details = {}) {
    super(`[${analyzerId}] ${message}`);
    this.name = 'MalformedAnalyzerOutputError';
    this.analyzerId = analyzerId;
    this.details = details;
  }
}

const SECRET_PATTERNS = [
  /dv_test_synthetic_[A-Za-z0-9_]+/g,
  /SYNTHETIC_TEST_ONLY_[A-Za-z0-9_]+/g,
  /ghp_[A-Za-z0-9]{20,}/g,
  /github_pat_[A-Za-z0-9_]{20,}/g,
  /AKIA[0-9A-Z]{16}/g,
];

export function redactSecrets(input) {
  if (typeof input !== 'string') return '';
  let result = input;
  for (const pattern of SECRET_PATTERNS) {
    result = result.replace(pattern, '[REDACTED]');
  }
  return result;
}

function parseJsonStrict(analyzerId, raw) {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch (err) {
      throw new MalformedAnalyzerOutputError(analyzerId, `JSON inválido: ${err.message}`);
    }
  }
  if (raw && typeof raw === 'object') return raw;
  throw new MalformedAnalyzerOutputError(analyzerId, 'Salida vacía o de tipo no soportado.');
}

function mapSeverity(value) {
  const normalized = String(value ?? 'info').toLowerCase();
  if (['critical'].includes(normalized)) return 'critical';
  if (['high', 'error'].includes(normalized)) return 'high';
  if (['medium', 'moderate', 'warning', 'warn'].includes(normalized)) return 'medium';
  if (['low'].includes(normalized)) return 'low';
  return 'info';
}

export function normalizeOsvOutput(raw, meta = {}) {
  const data = parseJsonStrict('osv-scanner', raw);
  if (!Array.isArray(data.results)) {
    throw new MalformedAnalyzerOutputError('osv-scanner', 'Se esperaba la propiedad "results" como arreglo.');
  }

  const findings = [];
  for (const result of data.results) {
    const file = result?.source?.path ?? null;
    for (const pkgEntry of result?.packages ?? []) {
      const pkgName = pkgEntry?.package?.name ?? 'unknown';
      const pkgVersion = pkgEntry?.package?.version ?? 'unknown';
      for (const vuln of pkgEntry?.vulnerabilities ?? []) {
        findings.push({
          category: 'dependency_vulnerability',
          sourceTool: 'osv-scanner',
          sourceVersion: meta.version ?? 'unknown',
          externalId: vuln.id ?? null,
          severity: mapSeverity(vuln.database_specific?.severity ?? 'high'),
          title: `Vulnerabilidad en ${pkgName}@${pkgVersion}`,
          message: redactSecrets(vuln.summary ?? vuln.details ?? 'Vulnerabilidad conocida reportada por OSV.'),
          location: { file, line: null },
          evidence: {
            package: pkgName,
            installedVersion: pkgVersion,
            ecosystem: pkgEntry?.package?.ecosystem ?? null,
          },
        });
      }
    }
  }
  return findings;
}

export function normalizeSemgrepOutput(raw, meta = {}) {
  const data = parseJsonStrict('semgrep-ce', raw);
  if (!Array.isArray(data.results)) {
    throw new MalformedAnalyzerOutputError('semgrep-ce', 'Se esperaba la propiedad "results" como arreglo.');
  }

  return data.results.map((item) => ({
    category: 'sast',
    sourceTool: 'semgrep-ce',
    sourceVersion: meta.version ?? 'unknown',
    externalId: item.check_id ?? null,
    severity: mapSeverity(item.extra?.severity ?? 'warning'),
    title: item.check_id ?? 'Patrón estático detectado',
    message: redactSecrets(item.extra?.message ?? 'Coincidencia de regla SAST.'),
    location: {
      file: item.path ?? null,
      line: item.start?.line ?? null,
    },
    evidence: {
      snippet: redactSecrets(item.extra?.lines ?? ''),
      license: item.extra?.metadata?.license ?? 'unknown',
    },
  }));
}

export function normalizeBetterleaksOutput(rawJsonl, meta = {}) {
  if (typeof rawJsonl !== 'string') {
    throw new MalformedAnalyzerOutputError('betterleaks', 'Se esperaba salida JSONL en texto.');
  }

  const lines = rawJsonl
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const findings = [];
  for (let i = 0; i < lines.length; i += 1) {
    let entry;
    try {
      entry = JSON.parse(lines[i]);
    } catch (err) {
      throw new MalformedAnalyzerOutputError(
        'betterleaks',
        `Línea JSONL inválida en índice ${i}: ${err.message}`
      );
    }

    if (
      entry &&
      typeof entry === 'object' &&
      entry.scan &&
      typeof entry.scan === 'object' &&
      !entry.RuleID &&
      !entry.rule_id &&
      !entry.ruleID &&
      !entry.finding
    ) {
      // Línea de resumen del escaneo de Betterleaks v2.
      continue;
    }

    const item = entry && typeof entry === 'object' && entry.finding ? entry.finding : entry;
    const ruleId = item?.RuleID ?? item?.rule_id ?? item?.ruleID ?? null;
    if (!item || typeof item !== 'object' || !ruleId) {
      throw new MalformedAnalyzerOutputError(
        'betterleaks',
        `Entrada JSONL sin "RuleID" en índice ${i}.`
      );
    }

    // Defensa en profundidad: jamás conservar el secreto en texto plano.
    findings.push({
      category: 'secret_exposure',
      sourceTool: 'betterleaks',
      sourceVersion: meta.version ?? 'unknown',
      externalId: ruleId,
      severity: 'high',
      title: `Posible secreto expuesto (${ruleId})`,
      message: redactSecrets(item.Description ?? item.description ?? 'Coincidencia de patrón de secreto.'),
      location: {
        file: item.File ?? item.file ?? null,
        line: item.StartLine ?? item.start_line ?? item.startLine ?? null,
      },
      evidence: {
        redactedMatch: '[REDACTED]',
        fingerprint: item.Fingerprint ?? item.fingerprint ?? null,
      },
    });
  }

  return findings;
}

export function normalizeSyftOutput(raw, meta = {}) {
  const data = parseJsonStrict('syft', raw);

  if (Array.isArray(data.artifacts)) {
    return {
      format: 'syft-json',
      sourceTool: 'syft',
      sourceVersion: meta.version ?? 'unknown',
      componentCount: data.artifacts.length,
      components: data.artifacts.map((a) => ({
        name: a.name ?? 'unknown',
        version: a.version ?? null,
        type: a.type ?? null,
      })),
    };
  }

  if (Array.isArray(data.packages) && data.spdxVersion) {
    return {
      format: 'spdx-json',
      sourceTool: 'syft',
      sourceVersion: meta.version ?? 'unknown',
      componentCount: data.packages.length,
      components: data.packages.map((p) => ({
        name: p.name ?? 'unknown',
        version: p.versionInfo ?? null,
        type: 'spdx-package',
      })),
    };
  }

  if (Array.isArray(data.components) && data.bomFormat === 'CycloneDX') {
    return {
      format: 'cyclonedx-json',
      sourceTool: 'syft',
      sourceVersion: meta.version ?? 'unknown',
      componentCount: data.components.length,
      components: data.components.map((c) => ({
        name: c.name ?? 'unknown',
        version: c.version ?? null,
        type: c.type ?? null,
      })),
    };
  }

  throw new MalformedAnalyzerOutputError('syft', 'Formato SBOM no reconocido.');
}
