import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FolderGit2, Play, Plus, RefreshCw, Search } from 'lucide-react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface RepoItem {
  id: string;
  fullName: string;
  externalId: string;
  defaultBranch: string;
  isPrivate: boolean;
  lastSyncedAt: string | null;
  syncJobs: { id: string; status: string; trigger: string; errorMessage: string | null }[];
}

export function RepositoriesPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'failed' | 'clean'>('all');
  const [search, setSearch] = useState('');
  const [showImport, setShowImport] = useState(false);

  const [fullName, setFullName] = useState('');
  const [externalId, setExternalId] = useState('');
  const [defaultBranch, setDefaultBranch] = useState('main');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/workspaces/${workspace.id}/repositories/import`, {
        method: 'POST',
        body: JSON.stringify({ fullName, externalId, defaultBranch, isPrivate: false }),
      });
      setFullName('');
      setExternalId('');
      setShowImport(false);
      setFeedback('Repositorio importado en el catálogo.');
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

  async function handleAnalyze(repoId: string) {
    setError(null);
    setFeedback(null);
    try {
      const run = await apiRequest<{ analysisRunId: string; status: string }>(
        `/workspaces/${workspace.id}/repositories/${repoId}/analyses`,
        {
          method: 'POST',
          body: JSON.stringify({
            profile: 'standard',
            modules: ['syft'],
            fixtureId: 'T-02-ts-deps',
          }),
        }
      );
      setFeedback(`Análisis encolado (${run.status}): ${run.analysisRunId}`);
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
              <Plus size={14} /> Importar repositorio
            </button>
          )}
        </div>
      </section>

      {canImport && showImport && (
        <section className="dv-card p-5">
          <h2 className="dv-font-headline text-[22px]">Importar repositorio autorizado</h2>
          <form onSubmit={(e) => void handleImport(e)} className="mt-3 grid gap-3 sm:grid-cols-4">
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
              required
              placeholder="GitHub Repo ID"
              value={externalId}
              onChange={(e) => setExternalId(e.target.value)}
              className="dv-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Rama"
              value={defaultBranch}
              onChange={(e) => setDefaultBranch(e.target.value)}
              className="dv-input px-3 py-2 text-sm"
            />
            <button type="submit" className="dv-btn-primary px-4 py-2 text-sm">
              Importar
            </button>
          </form>
        </section>
      )}

      {visibleRepos.length === 0 ? (
        <section className="dv-card p-10 text-center">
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      background: isFailed ? 'var(--dv-warning-container)' : 'var(--dv-success-container)',
                      color: isFailed ? 'var(--dv-on-warning-container)' : 'var(--dv-on-success-container)',
                    }}
                  >
                    {isFailed ? <AlertCircle size={12} /> : <CheckCircle2 size={12} />}
                    {isFailed ? 'Alerta sync' : 'Listo'}
                  </span>
                </header>

                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                    {lastJob ? `Último sync: ${lastJob.status}` : 'Sin sincronizar todavía'}
                  </span>
                  <svg
                    className="h-5 w-16"
                    style={{ color: isFailed ? 'var(--dv-warning)' : 'var(--dv-primary)' }}
                    viewBox="0 0 64 20"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d={
                        isFailed
                          ? 'M2 12 L14 14 L26 10 L38 15 L50 11 L62 13'
                          : 'M2 15 L14 13 L26 14 L38 9 L50 7 L62 5'
                      }
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {canSync && (
                  <div
                    className="flex items-center gap-2 border-t pt-3"
                    style={{ borderColor: 'var(--dv-border)' }}
                  >
                    <button
                      type="button"
                      onClick={() => void handleAnalyze(repo.id)}
                      className="dv-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      <Play size={12} /> Analizar (Syft)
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
    </div>
  );
}
