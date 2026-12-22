import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FolderGit2, Play, Plus, RefreshCw, Search } from 'lucide-react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';
import { RepositoryDetailModal, type RepoDetailTarget } from '../components/RepositoryDetailModal';

interface RepoItem {
  id: string;
  fullName: string;
  externalId: string;
  defaultBranch: string;
  isPrivate: boolean;
  description: string | null;
  lastSyncedAt: string | null;
  syncJobs: { id: string; status: string; trigger: string; errorMessage: string | null }[];
}

const AVAILABLE_MODULES = [
  { id: 'syft', label: 'Syft (SBOM)' },
  { id: 'semgrep-ce', label: 'Semgrep CE (SAST)' },
  { id: 'betterleaks', label: 'Betterleaks (Secretos)' },
] as const;

export function RepositoriesPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'failed' | 'clean'>('all');
  const [search, setSearch] = useState('');
  const [showImport, setShowImport] = useState(false);

  const [fullName, setFullName] = useState('');
  const [branchOverride, setBranchOverride] = useState('');
  const [selectedModules, setSelectedModules] = useState<string[]>(['syft', 'semgrep-ce', 'betterleaks']);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedRepo, setSelectedRepo] = useState<RepoDetailTarget | null>(null);

  const canImport = ['OWNER', 'ADMIN', 'MAINTAINER'].includes(workspace.role);
  const canSync = ['OWNER', 'ADMIN', 'MAINTAINER', 'DEVELOPER'].includes(workspace.role);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await apiRequest<RepoItem[]>(`/workspaces/${workspace.id}/repositories`);
      setRepos(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando repositorios');
    }
  }, [workspace.id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!activeRunId) return;
    const timer = setInterval(() => {
      void apiRequest<{
        id: string;
        status: string;
        errorMessage: string | null;
        findings: unknown[];
        sbomArtifacts: { componentCount: number }[];
      }>(`/workspaces/${workspace.id}/analyses/${activeRunId}`)
        .then((run) => {
          if (['COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED'].includes(run.status)) {
            setActiveRunId(null);
            if (run.status === 'FAILED') {
              setError(run.errorMessage ?? 'El análisis falló.');
            } else {
              const comps = run.sbomArtifacts[0]?.componentCount ?? 0;
              setFeedback(
                `Análisis ${run.status}: ${run.findings.length} hallazgos · ${comps} componentes SBOM.`
              );
            }
            void load();
          } else {
            setFeedback(`Análisis en progreso (${run.status})...`);
          }
        })
        .catch(() => setActiveRunId(null));
    }, 2000);
    return () => clearInterval(timer);
  }, [activeRunId, workspace.id, load]);

  function toggleModule(id: string) {
    setSelectedModules((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((m) => m !== id)
          : prev
        : [...prev, id]
    );
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const repo = await apiRequest<RepoItem>(`/workspaces/${workspace.id}/repositories/import`, {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          ...(branchOverride.trim() ? { defaultBranch: branchOverride.trim() } : {}),
        }),
      });
      setFullName('');
      setBranchOverride('');
      setShowImport(false);
      setFeedback(`Repositorio "${repo.fullName}" importado (rama ${repo.defaultBranch}).`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error importando repositorio');
    }
  }

  async function handleSync(repoId: string) {
    setError(null);
    setFeedback(null);
    try {
      const job = await apiRequest<{ status: string; errorMessage: string | null }>(
        `/workspaces/${workspace.id}/repositories/${repoId}/sync`,
        { method: 'POST' }
      );
      if (job.status === 'FAILED') {
        setError(job.errorMessage ?? 'Sincronización fallida');
      } else {
        setFeedback(`Sincronización: ${job.status}`);
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error sincronizando repositorio');
    }
  }

  async function handleAnalyze(repo: RepoItem) {
    setError(null);
    setFeedback('Descargando snapshot real de GitHub y encolando análisis...');
    try {
      const run = await apiRequest<{ analysisRunId: string; status: string }>(
        `/workspaces/${workspace.id}/repositories/${repo.id}/analyses`,
        {
          method: 'POST',
          body: JSON.stringify({
            profile: 'standard',
            branch: repo.defaultBranch,
            modules: selectedModules,
          }),
        }
      );
      setActiveRunId(run.analysisRunId);
      setFeedback(`Análisis real encolado (${run.status}): ${run.analysisRunId}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error encolando análisis');
    }
  }

  const query = search.trim().toLowerCase();
  const visibleRepos = repos.filter((repo) => {
    const lastStatus = repo.syncJobs[0]?.status;
    if (filter === 'failed' && lastStatus !== 'FAILED') return false;
    if (filter === 'clean' && lastStatus === 'FAILED') return false;
    if (!query) return true;
    return (
      repo.fullName.toLowerCase().includes(query) ||
      repo.defaultBranch.toLowerCase().includes(query)
    );
  });

  const failedCount = repos.filter((r) => r.syncJobs[0]?.status === 'FAILED').length;

  return (
    <div className="space-y-6">
      {(feedback || error) && (
        <div
          role={error ? 'alert' : 'status'}
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: error ? 'var(--dv-critical)' : 'var(--dv-success)',
            color: error ? 'var(--dv-on-critical-container)' : 'var(--dv-on-success-container)',
            background: error ? 'var(--dv-critical-container)' : 'var(--dv-success-container)',
          }}
        >
          {error ?? feedback}
        </div>
      )}

      <section className="dv-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
          Analizadores para escaneo real:
        </span>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_MODULES.map((m) => {
            const active = selectedModules.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleModule(m.id)}
                className={`dv-badge transition-colors ${active ? 'dv-badge-info' : 'dv-badge-neutral'}`}
              >
                {active ? '✓ ' : '+ '}
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filtrar repositorios"
          className="inline-flex items-center rounded-full border p-1"
          style={{ background: 'var(--dv-surface)', borderColor: 'var(--dv-border)' }}
        >
          {[
            { id: 'all', label: `Todos (${repos.length})` },
            { id: 'failed', label: `Con alertas (${failedCount})` },
            { id: 'clean', label: `Estables (${repos.length - failedCount})` },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id as typeof filter)}
                className="rounded-full px-3.5 py-1 text-xs font-semibold transition-colors"
                style={{
                  background: active ? 'var(--dv-surface-high)' : 'transparent',
                  color: active ? 'var(--dv-text)' : 'var(--dv-text-muted)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--dv-text-muted)' }}
            />
            <input
              type="search"
              aria-label="Buscar repositorio"
              placeholder="Filtrar por nombre o rama..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="dv-input rounded-full py-1.5 pl-8 pr-3.5 text-xs"
            />
          </div>

          {canImport && (
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="dv-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              <Plus size={14} /> Importar de GitHub
            </button>
          )}
        </div>
      </section>

      {canImport && showImport && (
        <section className="dv-card p-5">
          <h2 className="dv-font-headline text-[22px]">Importar repositorio real de GitHub</h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            Ingresa <code>owner/repo</code> (por ejemplo <code>expressjs/express</code>). DevVault obtiene el ID, rama y descripción reales desde GitHub.
          </p>
          <form onSubmit={(e) => void handleImport(e)} className="mt-3 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="owner/repo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="dv-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Rama (opcional, auto-detecta)"
              value={branchOverride}
              onChange={(e) => setBranchOverride(e.target.value)}
              className="dv-input px-3 py-2 text-sm"
            />
            <button type="submit" className="dv-btn-primary px-4 py-2 text-sm">
              Importar
            </button>
          </form>
        </section>
      )}

      {visibleRepos.length === 0 ? (
        <section className="dv-empty-state">
          <FolderGit2 size={24} style={{ color: 'var(--dv-primary)' }} />
          <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            No hay repositorios que coincidan con el filtro actual.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleRepos.map((repo) => {
            const lastJob = repo.syncJobs[0];
            const isFailed = lastJob?.status === 'FAILED';
            return (
              <article key={repo.id} className="dv-card-interactive flex flex-col justify-between gap-4 p-5">
                <header className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        background: 'color-mix(in srgb, var(--dv-primary-container) 20%, transparent)',
                        color: 'var(--dv-primary)',
                      }}
                    >
                      <FolderGit2 size={17} />
                    </div>
                    <div className="min-w-0">
                      <div className="dv-font-mono truncate text-[13px] font-medium">
                        {repo.fullName}
                      </div>
                      <div className="dv-font-mono text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                        {repo.defaultBranch} · ID {repo.externalId}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`dv-badge shrink-0 ${isFailed ? 'dv-badge-warning' : 'dv-badge-success'}`}
                  >
                    {isFailed ? <AlertCircle size={12} /> : <CheckCircle2 size={12} />}
                    {isFailed ? 'Alerta sync' : 'Listo'}
                  </span>
                </header>

                {repo.description && (
                  <p className="line-clamp-2 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                    {repo.description}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                    {lastJob ? `Último sync: ${lastJob.status}` : 'Listo para analizar'}
                  </span>
                </div>

                {canSync && (
                  <div
                    className="flex items-center gap-2 border-t pt-3"
                    style={{ borderColor: 'var(--dv-border)' }}
                  >
                    <button
                      type="button"
                      disabled={Boolean(activeRunId)}
                      onClick={() => void handleAnalyze(repo)}
                      className="dv-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-60"
                    >
                      <Play size={12} /> Analizar ahora
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRepo({
                          id: repo.id,
                          fullName: repo.fullName,
                          defaultBranch: repo.defaultBranch,
                          provider: 'GITHUB',
                        })
                      }
                      className="dv-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      Ver ficha
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSync(repo.id)}
                      className="dv-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      <RefreshCw size={12} /> Sync
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
      <RepositoryDetailModal
        workspaceId={workspace.id}
        repo={selectedRepo}
        onClose={() => setSelectedRepo(null)}
      />
    </div>
  );
}
