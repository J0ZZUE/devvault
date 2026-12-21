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
            color: 'var(--dv-critical)',
            background: 'var(--dv-surface-solid)',
          }}
        >
          {error}
        </div>
      )}

      <section className="dv-card p-6">
        <h2 className="text-base font-semibold">Exportación de reportes</h2>
        <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
          Los reportes reflejan únicamente los analizadores ejecutados sobre el snapshot indicado y no constituyen una certificación de seguridad.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            aria-label="Seleccionar repositorio"
            value={selectedRepoId}
            onChange={(e) => setSelectedRepoId(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm outline-none"
            style={{
              borderColor: 'var(--dv-border)',
              background: 'var(--dv-surface-elevated)',
              color: 'var(--dv-text)',
            }}
          >
            {repos.length === 0 && <option value="">Sin repositorios</option>}
            {repos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.fullName}
              </option>
            ))}
          </select>

          {selectedRepoId && (
            <>
              <a
                href={`/api/v1/workspaces/${workspace.id}/repositories/${selectedRepoId}/reports/export?format=json`}
                className="rounded-lg px-4 py-2 text-center text-sm font-medium text-white"
                style={{ background: 'var(--dv-accent)' }}
              >
                Exportar JSON
              </a>
              <a
                href={`/api/v1/workspaces/${workspace.id}/repositories/${selectedRepoId}/reports/export?format=csv`}
                className="rounded-lg border px-4 py-2 text-center text-sm font-medium"
                style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text)' }}
              >
                Exportar CSV
              </a>
            </>
          )}
        </div>
      </section>

      <section className="dv-card p-6">
        <h2 className="text-base font-semibold">Comparativa histórica de ejecuciones</h2>
        {runs.length < 2 ? (
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            Se necesitan al menos 2 ejecuciones de análisis en este repositorio para comparar.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={baseRunId}
                onChange={(e) => setBaseRunId(e.target.value)}
                className="flex-1 rounded-lg border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--dv-border)',
                  background: 'var(--dv-surface-elevated)',
                  color: 'var(--dv-text)',
                }}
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
                className="flex-1 rounded-lg border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--dv-border)',
                  background: 'var(--dv-surface-elevated)',
                  color: 'var(--dv-text)',
                }}
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    Actual: {r.id} ({r.status})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleCompare()}
                className="rounded-lg px-4 py-2 text-sm font-medium text-white"
                style={{ background: 'var(--dv-accent)' }}
              >
                Comparar
              </button>
            </div>

            {comparison && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-4 text-xs" style={{ borderColor: 'var(--dv-border)' }}>
                  <div className="font-semibold">Hallazgos</div>
                  <div className="mt-1">Nuevos: {comparison.findings.newFindings.length}</div>
                  <div>Resueltos: {comparison.findings.resolvedFindings.length}</div>
                  <div>Sin cambios: {comparison.findings.unchangedCount}</div>
                </div>
                <div className="rounded-lg border p-4 text-xs" style={{ borderColor: 'var(--dv-border)' }}>
                  <div className="font-semibold">Dependencias SBOM</div>
                  <div className="mt-1">Agregadas: {comparison.dependencies.added.length}</div>
                  <div>Eliminadas: {comparison.dependencies.removed.length}</div>
                  <div>Sin cambios: {comparison.dependencies.unchangedCount}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
