const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/gi,
  /disregard\s+(all\s+)?previous\s+instructions/gi,
  /<\|im_start\|>|<\|im_end\|>/gi,
  /^\s*(system|assistant)\s*:/gim,
];

const SECRET_PATTERNS = [
  /dv_test_synthetic_[A-Za-z0-9_]+/g,
  /SYNTHETIC_TEST_ONLY_[A-Za-z0-9_]+/g,
  /ghp_[A-Za-z0-9]{20,}/g,
  /github_pat_[A-Za-z0-9_]{20,}/g,
  /AKIA[0-9A-Z]{16}/g,
];

export function sanitizeUntrustedText(input: string): string {
  let out = input;
  for (const re of INJECTION_PATTERNS) {
    out = out.replace(re, '[PROMPT_INJECTION_BLOCKED]');
  }
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, '[REDACTED]');
  }
  return out;
}

export interface EvidenceReference {
  type: 'finding' | 'sbom' | 'analysis_run';
  id: string;
  label: string;
}

export interface EvidenceContext {
  repositoriesCount: number;
  findings: {
    id: string;
    severity: string;
    status: string;
    title: string;
    sourceTool: string;
    filePath: string | null;
    lineNumber: number | null;
  }[];
  sboms: {
    id: string;
    format: string;
    componentCount: number;
    repositoryName: string;
  }[];
  latestRun: {
    id: string;
    status: string;
    createdAt: Date;
  } | null;
}

export function synthesizeEvidenceReply(question: string, ctx: EvidenceContext) {
  const safeQuestion = sanitizeUntrustedText(question);
  const references: EvidenceReference[] = [];
  const lines: string[] = [];

  lines.push(`Consulta evaluada: "${safeQuestion}"`);
  lines.push('');
  lines.push('Hechos verificados:');
  lines.push(`- Repositorios en el alcance: ${ctx.repositoriesCount}.`);

  if (ctx.latestRun) {
    references.push({
      type: 'analysis_run',
      id: ctx.latestRun.id,
      label: `Ejecución ${ctx.latestRun.id} (${ctx.latestRun.status})`,
    });
    lines.push(
      `- Última ejecución registrada: ${ctx.latestRun.id} (${ctx.latestRun.status}).`
    );
  } else {
    lines.push('- No hay ejecuciones de análisis registradas todavía.');
  }

  if (ctx.findings.length > 0) {
    lines.push(`- Hallazgos encontrados (${ctx.findings.length} mostrados):`);
    for (const f of ctx.findings.slice(0, 5)) {
      references.push({
        type: 'finding',
        id: f.id,
        label: `[${f.severity}] ${f.title}`,
      });
      const loc = f.filePath ? ` (${f.filePath}${f.lineNumber ? `:${f.lineNumber}` : ''})` : '';
      lines.push(`  • [${f.severity}] ${sanitizeUntrustedText(f.title)} — ${f.status} · ${f.sourceTool}${loc}`);
    }
  } else {
    lines.push('- No hay hallazgos registrados en este alcance.');
  }

  if (ctx.sboms.length > 0) {
    const totalComponents = ctx.sboms.reduce((acc, s) => acc + s.componentCount, 0);
    lines.push(`- Inventarios SBOM disponibles: ${ctx.sboms.length} (${totalComponents} componentes).`);
    for (const s of ctx.sboms.slice(0, 3)) {
      references.push({
        type: 'sbom',
        id: s.id,
        label: `SBOM ${s.repositoryName} (${s.format}, ${s.componentCount})`,
      });
    }
  } else {
    lines.push('- No hay inventarios SBOM generados todavía.');
  }

  lines.push('');
  lines.push('Limitaciones:');
  lines.push(
    '- Esta respuesta se genera únicamente a partir de datos verificables almacenados en DevVault, sin enviar código privado a proveedores externos de IA.'
  );

  return {
    content: lines.join('\n'),
    references,
  };
}
