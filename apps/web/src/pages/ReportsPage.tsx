import { Download, FileJson, FileSpreadsheet, FileText, GitCompare } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface RepoOption {
  id: string;
  fullName: string;
}

interface RunOption {
  id: string;
  status: string;
  createdAt: string;
}

interface CompareResult {
  baseRunId: string;
  targetRunId: string;
  findings: {
    newFindings: unknown[];
    resolvedFindings: unknown[];
    unchangedCount: number;
  };
  dependencies: {
    added: unknown[];
    removed: unknown[];
    unchangedCount: number;
  };
  disclaimer: string;
}

export function ReportsPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [repos, setRepos] = useState<RepoOption[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState('');
  const [runs, setRuns] = useState<RunOption[]>([]);
  const [baseRunId, setBaseRunId] = useState('');
  const [targetRunId, setTargetRunId] = useState('');
  const [comparison, setComparison] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRepos = useCallback(async () => {
    try {
      const list = await apiRequest<RepoOption[]>(`/workspaces/${workspace.id}/repositories`);
      setRepos(list);
      setSelectedRepoId((prev) => prev || list[0]?.id || '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando repositorios');
    }
  }, [workspace.id]);

  const loadRuns = useCallback(async () => {
    if (!selectedRepoId) {
      setRuns([]);
      return;
    }
    try {
      const list = await apiRequest<RunOption[]>(
        `/workspaces/${workspace.id}/repositories/${selectedRepoId}/analyses`
      );
      setRuns(list);
      if (list.length >= 2) {
        setBaseRunId(list[1].id);
        setTargetRunId(list[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando ejecuciones');
    }
  }, [workspace.id, selectedRepoId]);

  useEffect(() => {
    void loadRepos();
  }, [loadRepos]);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  async function handleCompare() {
    if (!selectedRepoId || !baseRunId || !targetRunId) return;
    setError(null);
    try {
      const res = await apiRequest<CompareResult>(
        `/workspaces/${workspace.id}/repositories/${selectedRepoId}/compare?baseRunId=${encodeURIComponent(baseRunId)}&targetRunId=${encodeURIComponent(targetRunId)}`
      );
      setComparison(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error comparando ejecuciones');
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: 'var(--dv-critical)',
            color: 'var(--dv-on-critical-container)',
            background: 'var(--dv-critical-container)',
          }}
        >
          {error}
        </div>
      )}

      <section className="dv-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="dv-font-headline text-[26px]">Exportación de reportes</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Incluye metodología, fecha y limitaciones explícitas. Cada descarga se registra en auditoría.
            </p>
          </div>
          <select
            aria-label="Seleccionar repositorio"
            value={selectedRepoId}
            onChange={(e) => setSelectedRepoId(e.target.value)}
            className="dv-input px-3 py-2 text-sm"
          >
            {repos.length === 0 && <option value="">Sin repositorios</option>}
            {repos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div
            className="flex items-center justify-between rounded-xl border p-5"
            style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  background: 'var(--dv-critical-container)',
                  color: 'var(--dv-on-critical-container)',
                }}
              >
                <FileText size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold">Informe editorial PDF</div>
                <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                  Portada, analizadores por digest y hallazgos
                </div>
              </div>
            </div>
            {selectedRepoId && (
              <a
                href={`/api/v1/workspaces/${workspace.id}/repositories/${selectedRepoId}/reports/export?format=pdf`}
                className="dv-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Download size={13} /> PDF
              </a>
            )}
          </div>

          <div
            className="flex items-center justify-between rounded-xl border p-5"
            style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  background: 'color-mix(in srgb, var(--dv-primary-container) 20%, transparent)',
                  color: 'var(--dv-primary)',
                }}
              >
                <FileJson size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold">Reporte técnico JSON</div>
                <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                  Snapshot completo, hallazgos y último SBOM
                </div>
              </div>
            </div>
            {selectedRepoId && (
              <a
                href={`/api/v1/workspaces/${workspace.id}/repositories/${selectedRepoId}/reports/export?format=json`}
                className="dv-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Download size={13} /> JSON
              </a>
            )}
          </div>

          <div
            className="flex items-center justify-between rounded-xl border p-5"
            style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  background: 'var(--dv-success-container)',
                  color: 'var(--dv-on-success-container)',
                }}
              >
                <FileSpreadsheet size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold">Matriz tabular CSV</div>
                <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                  Protegida contra inyección de fórmulas
                </div>
              </div>
            </div>
            {selectedRepoId && (
              <a
                href={`/api/v1/workspaces/${workspace.id}/repositories/${selectedRepoId}/reports/export?format=csv`}
                className="dv-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Download size={13} /> CSV
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="dv-card p-6">
        <div className="flex items-center gap-2">
          <GitCompare size={18} style={{ color: 'var(--dv-primary)' }} />
          <h2 className="dv-font-headline text-[24px]">Comparativa histórica de ejecuciones</h2>
        </div>

        {runs.length < 2 ? (
          <div className="dv-empty-state mt-4">
            <GitCompare size={22} style={{ color: 'var(--dv-text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Se necesitan al menos 2 ejecuciones de análisis en este repositorio para calcular el delta.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={baseRunId}
                onChange={(e) => setBaseRunId(e.target.value)}
                className="dv-input dv-font-mono flex-1 px-3 py-2 text-xs"
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    Base: {r.id} ({r.status})
                  </option>
                ))}
              </select>
              <select
                value={targetRunId}
                onChange={(e) => setTargetRunId(e.target.value)}
                className="dv-input dv-font-mono flex-1 px-3 py-2 text-xs"
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    Actual: {r.id} ({r.status})
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => void handleCompare()} className="dv-btn-primary px-4 py-2 text-sm">
                Comparar
              </button>
            </div>

            {comparison && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div
                  className="rounded-xl border p-4"
                  style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
                >
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                    Hallazgos
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="dv-font-headline text-[28px]" style={{ color: 'var(--dv-critical)' }}>
                        +{comparison.findings.newFindings.length}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>Nuevos</div>
                    </div>
                    <div>
                      <div className="dv-font-headline text-[28px]" style={{ color: 'var(--dv-success)' }}>
                        -{comparison.findings.resolvedFindings.length}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>Resueltos</div>
                    </div>
                    <div>
                      <div className="dv-font-headline text-[28px]">{comparison.findings.unchangedCount}</div>
                      <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>Sin cambios</div>
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
                >
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                    Dependencias SBOM
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="dv-font-headline text-[28px]" style={{ color: 'var(--dv-info)' }}>
                        +{comparison.dependencies.added.length}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>Agregadas</div>
                    </div>
                    <div>
                      <div className="dv-font-headline text-[28px]" style={{ color: 'var(--dv-warning)' }}>
                        -{comparison.dependencies.removed.length}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>Eliminadas</div>
                    </div>
                    <div>
                      <div className="dv-font-headline text-[28px]">{comparison.dependencies.unchangedCount}</div>
                      <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>Sin cambios</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
