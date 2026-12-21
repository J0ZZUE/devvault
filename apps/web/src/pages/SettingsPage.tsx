import { ShieldAlert, UserPlus } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface MemberItem {
  id: string;
  role: string;
  user: { id: string; email: string; name: string };
}

interface AuditItem {
  id: string;
  action: string;
  resourceType: string;
  createdAt: string;
  actor: { id: string; email: string; name: string } | null;
}

interface SettingsPageProps {
  workspace: WorkspaceSummary;
  onWorkspaceCreated: (ws: WorkspaceSummary) => void;
}

export function SettingsPage({ workspace, onWorkspaceCreated }: SettingsPageProps) {
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditItem[]>([]);
  const [auditForbidden, setAuditForbidden] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('DEVELOPER');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canManageMembers = workspace.role === 'OWNER' || workspace.role === 'ADMIN';

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const memberData = await apiRequest<MemberItem[]>(`/workspaces/${workspace.id}/members`);
      setMembers(memberData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando miembros');
    }

    try {
      const auditData = await apiRequest<AuditItem[]>(`/workspaces/${workspace.id}/audit-events`);
      setAuditEvents(auditData);
      setAuditForbidden(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setAuditForbidden(true);
        setAuditEvents([]);
      }
    }
  }, [workspace.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      const ws = await apiRequest<WorkspaceSummary>('/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name: newWsName }),
      });
      setNewWsName('');
      setFeedback(`Workspace "${ws.name}" creado.`);
      onWorkspaceCreated(ws);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No fue posible crear el workspace.');
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      await apiRequest(`/workspaces/${workspace.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: memberEmail, role: memberRole }),
      });
      setMemberEmail('');
      setFeedback('Miembro agregado al workspace.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No fue posible agregar al miembro.');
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
        <div className="space-y-6 lg:col-span-7">
          <section className="dv-card p-6">
            <h2 className="dv-font-headline text-[24px]">Nuevo workspace</h2>
            <form onSubmit={(e) => void handleCreateWorkspace(e)} className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                required
                placeholder="Nombre de la organización o equipo"
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                className="dv-input flex-1 px-3 py-2 text-sm"
              />
              <button type="submit" className="dv-btn-primary px-4 py-2 text-sm">
                Crear workspace
              </button>
            </form>
          </section>

          <section className="dv-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="dv-font-headline text-[24px]">Miembros de {workspace.name}</h2>
              <span className="dv-badge dv-badge-info">{workspace.role}</span>
            </div>

            <ul className="mt-4 divide-y" style={{ borderColor: 'var(--dv-border)' }}>
              {members.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full border text-[11px] font-semibold"
                      style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-high)' }}
                    >
                      {m.user.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium">{m.user.name}</div>
                      <div className="dv-font-mono text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                        {m.user.email}
                      </div>
                    </div>
                  </div>
                  <span className="dv-badge dv-badge-neutral">{m.role}</span>
                </li>
              ))}
            </ul>

            {canManageMembers && (
              <form
                onSubmit={(e) => void handleAddMember(e)}
                className="mt-5 flex flex-col gap-3 border-t pt-5 sm:flex-row"
                style={{ borderColor: 'var(--dv-border)' }}
              >
                <input
                  type="email"
                  required
                  placeholder="Correo de usuario registrado"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  className="dv-input flex-1 px-3 py-2 text-sm"
                />
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  className="dv-input px-3 py-2 text-sm"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="MAINTAINER">MAINTAINER</option>
                  <option value="DEVELOPER">DEVELOPER</option>
                  <option value="SECURITY_ANALYST">SECURITY_ANALYST</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
                <button type="submit" className="dv-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm">
                  <UserPlus size={14} /> Agregar
                </button>
              </form>
            )}
          </section>
        </div>

        <section className="dv-card p-6 lg:col-span-5">
          <h2 className="dv-font-headline text-[24px]">Registro de auditoría</h2>
          {auditForbidden ? (
            <div className="dv-empty-state mt-4">
              <ShieldAlert size={22} style={{ color: 'var(--dv-warning)' }} />
              <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                Se requiere rol OWNER, ADMIN o SECURITY_ANALYST para consultar la auditoría.
              </p>
            </div>
          ) : auditEvents.length === 0 ? (
            <p className="mt-3 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Sin eventos registrados todavía.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5 text-xs">
              {auditEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-xl border px-3.5 py-2.5"
                  style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="dv-font-mono font-semibold" style={{ color: 'var(--dv-primary)' }}>
                      {ev.action}
                    </span>
                    <span className="dv-font-mono dv-tabular text-[10px]" style={{ color: 'var(--dv-text-muted)' }}>
                      {new Date(ev.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                    {ev.resourceType}
                    {ev.actor ? ` · ${ev.actor.email}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
