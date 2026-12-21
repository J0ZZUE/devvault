export interface ComparableFinding {
  id?: string;
  sourceTool: string;
  externalId: string | null;
  filePath: string | null;
  lineNumber: number | null;
  title: string;
  severity: string;
  status?: string;
  category?: string;
  sourceVersion?: string;
}

export interface ComparableComponent {
  name: string;
  version: string | null;
  type?: string | null;
}

function findingKey(f: ComparableFinding): string {
  return [
    f.sourceTool,
    f.externalId ?? '',
    f.filePath ?? '',
    f.lineNumber ?? '',
    f.title,
  ].join('|');
}

export function diffFindings(base: ComparableFinding[], target: ComparableFinding[]) {
  const baseMap = new Map(base.map((f) => [findingKey(f), f]));
  const targetMap = new Map(target.map((f) => [findingKey(f), f]));

  const newFindings: ComparableFinding[] = [];
  const resolvedFindings: ComparableFinding[] = [];
  let unchangedCount = 0;

  for (const [key, item] of targetMap.entries()) {
    if (!baseMap.has(key)) {
      newFindings.push(item);
    } else {
      unchangedCount += 1;
    }
  }

  for (const [key, item] of baseMap.entries()) {
    if (!targetMap.has(key)) {
      resolvedFindings.push(item);
    }
  }

  return { newFindings, resolvedFindings, unchangedCount };
}

function componentKey(c: ComparableComponent): string {
  return `${c.name}@${c.version ?? ''}`;
}

export function diffSbomComponents(base: ComparableComponent[], target: ComparableComponent[]) {
  const baseMap = new Map(base.map((c) => [componentKey(c), c]));
  const targetMap = new Map(target.map((c) => [componentKey(c), c]));

  const added: ComparableComponent[] = [];
  const removed: ComparableComponent[] = [];
  let unchangedCount = 0;

  for (const [key, item] of targetMap.entries()) {
    if (!baseMap.has(key)) {
      added.push(item);
    } else {
      unchangedCount += 1;
    }
  }

  for (const [key, item] of baseMap.entries()) {
    if (!targetMap.has(key)) {
      removed.push(item);
    }
  }

  return { added, removed, unchangedCount };
}

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(formulaSafe)) {
    return `"${formulaSafe.replaceAll('"', '""')}"`;
  }
  return formulaSafe;
}

export function findingsToCsv(findings: ComparableFinding[]): string {
  const headers = [
    'id',
    'severity',
    'status',
    'category',
    'title',
    'sourceTool',
    'sourceVersion',
    'filePath',
    'lineNumber',
  ];
  const rows = [headers.join(',')];
  for (const f of findings) {
    rows.push(
      [
        escapeCsvCell(f.id),
        escapeCsvCell(f.severity),
        escapeCsvCell(f.status),
        escapeCsvCell(f.category),
        escapeCsvCell(f.title),
        escapeCsvCell(f.sourceTool),
        escapeCsvCell(f.sourceVersion),
        escapeCsvCell(f.filePath),
        escapeCsvCell(f.lineNumber),
      ].join(',')
    );
  }
  return `${rows.join('\n')}\n`;
}
