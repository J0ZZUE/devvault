import { CheckCircle2, Lock, Plug, Trash2 } from 'lucide-react';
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

const READ_ONLY_PERMISSIONS = [
  { name: 'Metadata', scope: 'Read-only' },
  { name: 'Contents', scope: 'Read-only' },
  { name: 'Pull requests', scope: 'Read-only' },
  { name: 'Actions', scope: 'Read-only' },
  { name: 'Checks', scope: 'Read-only' },
  { name: 'Dependabot alerts', scope: 'Read-only' },
];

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

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="dv-card p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="dv-font-headline text-[24px]">GitHub App</h2>
            <span className={`dv-badge ${data?.githubAppConfigured ? 'dv-badge-success' : 'dv-badge-warning'}`}>
              {data?.githubAppConfigured ? <><CheckCircle2 size={11} /> Configurada</> : 'Sin credenciales'}
            </span>
          </div>
          <p className="mt-2 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            Permisos mínimos de solo lectura exigidos por diseño (sin acceso de escritura).
          </p>

          <ul className="mt-4 space-y-2">
            {READ_ONLY_PERMISSIONS.map((perm) => (
              <li
                key={perm.name}
                className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
              >
                <span className="flex items-center gap-2 font-medium">
                  <Lock size={12} style={{ color: 'var(--dv-primary)' }} />
                  {perm.name}
                </span>
                <span className="dv-badge dv-badge-info dv-font-mono">{perm.scope}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="dv-card p-6 lg:col-span-7">
          <h2 className="dv-font-headline text-[24px]">Instalaciones conectadas</h2>
          {!data || data.installations.length === 0 ? (
            <div className="dv-empty-state mt-4">
              <Plug size={22} style={{ color: 'var(--dv-text-muted)' }} />
              <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
                No hay instalaciones registradas en este workspace.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5 text-sm">
              {data.installations.map((inst) => (
                <li
                  key={inst.id}
                  className="flex items-center justify-between rounded-xl border px-4 py-3"
                  style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
                >
                  <div>
                    <div className="font-semibold">
                      {inst.accountLogin} · <span className="font-normal">{inst.accountType}</span>
                    </div>
                    <div className="dv-font-mono text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                      ID externo: {inst.externalInstallationId}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`dv-badge ${inst.status === 'ACTIVE' ? 'dv-badge-success' : 'dv-badge-neutral'}`}>
                      {inst.status}
                    </span>
                    {canManage && inst.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => void handleRevoke(inst.id)}
                        className="dv-btn-danger inline-flex items-center gap-1 px-2.5 py-1 text-xs"
                      >
                        <Trash2 size={12} /> Revocar
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {canManage && (
            <form onSubmit={(e) => void handleConnect(e)} className="mt-5 grid gap-3 border-t pt-5 sm:grid-cols-4" style={{ borderColor: 'var(--dv-border)' }}>
              <input
                type="text"
                required
                placeholder="Installation ID"
                value={externalInstallationId}
                onChange={(e) => setExternalInstallationId(e.target.value)}
                className="dv-input px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Cuenta / Org"
                value={accountLogin}
                onChange={(e) => setAccountLogin(e.target.value)}
                className="dv-input px-3 py-2 text-sm"
              />
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as 'User' | 'Organization')}
                className="dv-input px-3 py-2 text-sm"
              >
                <option value="User">User</option>
                <option value="Organization">Organization</option>
              </select>
              <button type="submit" className="dv-btn-primary px-4 py-2 text-sm">
                Conectar
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
