import React, { useCallback, useEffect, useState } from 'react';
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

  return (
    <div className="space-y-6">
      {(feedback || error) && (
        <div
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: error ? 'var(--dv-critical)' : 'var(--dv-success)',
            color: error ? 'var(--dv-critical)' : 'var(--dv-success)',
            background: 'var(--dv-surface-solid)',
          }}
        >
          {error ?? feedback}
        </div>
      )}

      {canImport && (
        <section className="dv-card p-6">
          <h2 className="text-base font-semibold">Importar repositorio</h2>
          <form onSubmit={(e) => void handleImport(e)} className="mt-3 grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="owner/repo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
            <input
              type="text"
              required
              placeholder="GitHub Repo ID"
              value={externalId}
              onChange={(e) => setExternalId(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
            <input
              type="text"
              required
              placeholder="Rama"
              value={defaultBranch}
              onChange={(e) => setDefaultBranch(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
            <button
              type="submit"
              className="rounded-lg px-4 py-2 text-sm font-medium text-white"
              style={{ background: 'var(--dv-accent)' }}
            >
              Importar
            </button>
          </form>
        </section>
      )}

      <section className="dv-card p-6">
        <h2 className="text-base font-semibold">Catálogo de repositorios</h2>
        {repos.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            No hay repositorios importados en este workspace.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {repos.map((repo) => {
              const lastJob = repo.syncJobs[0];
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

  return (
                <li
                  key={repo.id}
                  className="flex flex-col gap-2 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-elevated)' }}
                >
                  <div>
                    <div className="font-medium">{repo.fullName}</div>
                    <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                      Rama: {repo.defaultBranch} · ID externo: {repo.externalId}
                      {lastJob ? ` · Último sync: ${lastJob.status} (${lastJob.trigger})` : ''}
                    </div>
                  </div>
                  {canSync && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleAnalyze(repo.id)}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-white"
                        style={{ background: 'var(--dv-accent)' }}
                      >
                        Analizar (Syft)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSync(repo.id)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                        style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text)' }}
                      >
                        Sincronizar
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
