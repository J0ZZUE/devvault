import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface Installation {
  id: string;
  provider: string;
  externalInstallationId: string;
  accountLogin: string;
  accountType: string;
  status: string;
  createdAt: string;
}

interface IntegrationsResponse {
  githubAppConfigured: boolean;
  installations: Installation[];
}

export function IntegrationsPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [data, setData] = useState<IntegrationsResponse | null>(null);
  const [externalInstallationId, setExternalInstallationId] = useState('');
  const [accountLogin, setAccountLogin] = useState('');
  const [accountType, setAccountType] = useState<'User' | 'Organization'>('User');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canManage = workspace.role === 'OWNER' || workspace.role === 'ADMIN';

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await apiRequest<IntegrationsResponse>(`/workspaces/${workspace.id}/integrations`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando integraciones');
    }
  }, [workspace.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/workspaces/${workspace.id}/integrations/github/installations`, {
        method: 'POST',
        body: JSON.stringify({ externalInstallationId, accountLogin, accountType }),
      });
      setExternalInstallationId('');
      setAccountLogin('');
      setFeedback('Instalación de GitHub registrada (solo lectura).');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error registrando instalación');
    }
  }

  async function handleRevoke(integrationId: string) {
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/workspaces/${workspace.id}/integrations/${integrationId}`, {
        method: 'DELETE',
      });
      setFeedback('Integración revocada.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error revocando integración');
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

      <section className="dv-card p-6">
        <h2 className="text-base font-semibold">GitHub App (solo lectura)</h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
          Estado de credenciales en backend:{' '}
          <strong>{data?.githubAppConfigured ? 'Configuradas' : 'No configuradas en este entorno'}</strong>
        </p>
      </section>

      <section className="dv-card p-6">
        <h2 className="text-base font-semibold">Instalaciones conectadas</h2>
        {!data || data.installations.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            No hay instalaciones registradas en este workspace.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {data.installations.map((inst) => (
              <li
                key={inst.id}
                className="flex items-center justify-between rounded-lg border px-4 py-3"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-elevated)' }}
              >
                <div>
                  <div className="font-medium">
                    {inst.accountLogin} ({inst.accountType})
                  </div>
                  <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                    ID externo: {inst.externalInstallationId} · Estado: {inst.status}
                  </div>
                </div>
                {canManage && inst.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() => void handleRevoke(inst.id)}
                    className="rounded-lg border px-3 py-1 text-xs"
                    style={{ borderColor: 'var(--dv-critical)', color: 'var(--dv-critical)' }}
                  >
                    Revocar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {canManage && (
          <form onSubmit={(e) => void handleConnect(e)} className="mt-5 grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Installation ID"
              value={externalInstallationId}
              onChange={(e) => setExternalInstallationId(e.target.value)}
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
              placeholder="Cuenta / Org"
              value={accountLogin}
              onChange={(e) => setAccountLogin(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as 'User' | 'Organization')}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            >
              <option value="User">User</option>
              <option value="Organization">Organization</option>
            </select>
            <button
              type="submit"
              className="rounded-lg px-4 py-2 text-sm font-medium text-white"
              style={{ background: 'var(--dv-accent)' }}
            >
              Conectar
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
