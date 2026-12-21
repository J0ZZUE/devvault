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
        <h2 className="text-base font-semibold">Nuevo workspace</h2>
        <form onSubmit={(e) => void handleCreateWorkspace(e)} className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            placeholder="Nombre de la organización o equipo"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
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
            Crear workspace
          </button>
        </form>
      </section>

      <section className="dv-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Miembros de {workspace.name}</h2>
          <span className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            Tu rol: {workspace.role}
          </span>
        </div>

        <ul className="mt-4 divide-y" style={{ borderColor: 'var(--dv-border)' }}>
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <div className="font-medium">{m.user.name}</div>
                <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                  {m.user.email}
                </div>
              </div>
              <span
                className="rounded-full border px-2.5 py-0.5 text-xs"
                style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}
              >
                {m.role}
              </span>
            </li>
          ))}
        </ul>

        {canManageMembers && (
          <form onSubmit={(e) => void handleAddMember(e)} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              placeholder="Correo de usuario registrado"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
            <select
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            >
              <option value="ADMIN">ADMIN</option>
              <option value="MAINTAINER">MAINTAINER</option>
              <option value="DEVELOPER">DEVELOPER</option>
              <option value="SECURITY_ANALYST">SECURITY_ANALYST</option>
              <option value="VIEWER">VIEWER</option>
            </select>
            <button
              type="submit"
              className="rounded-lg px-4 py-2 text-sm font-medium text-white"
              style={{ background: 'var(--dv-accent)' }}
            >
              Agregar
            </button>
          </form>
        )}
      </section>

      <section className="dv-card p-6">
        <h2 className="text-base font-semibold">Registro de auditoría</h2>
        {auditForbidden ? (
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            Permisos insuficientes: se requiere rol OWNER, ADMIN o SECURITY_ANALYST para consultar la auditoría.
          </p>
        ) : auditEvents.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            Sin eventos registrados todavía.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-xs">
            {auditEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between rounded-lg border px-3 py-2"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-elevated)' }}
              >
                <span>
                  <strong>{ev.action}</strong> · {ev.resourceType}
                  {ev.actor ? ` · ${ev.actor.email}` : ''}
                </span>
                <span style={{ color: 'var(--dv-text-muted)' }}>
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
