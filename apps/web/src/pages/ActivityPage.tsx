import { Activity, Clock, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface AuditItem {
  id: string;
  action: string;
  resourceType: string;
  createdAt: string;
  actor: { email: string; name: string } | null;
}

interface RecentRun {
  id: string;
  status: string;
  createdAt: string;
  repository: { fullName: string };
}

export function ActivityPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [auditEvents, setAuditEvents] = useState<AuditItem[]>([]);
  const [recentRuns, setRecentRuns] = useState<RecentRun[]>([]);
  const [auditForbidden, setAuditForbidden] = useState(false);

  useEffect(() => {
    void apiRequest<{ recentRuns: RecentRun[] }>(`/workspaces/${workspace.id}/overview`)
      .then((ov) => setRecentRuns(ov.recentRuns ?? []))
      .catch(() => setRecentRuns([]));

    void apiRequest<AuditItem[]>(`/workspaces/${workspace.id}/audit-events`)
      .then((evs) => {
        setAuditEvents(evs);
        setAuditForbidden(false);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 403) {
          setAuditForbidden(true);
        }
        setAuditEvents([]);
      });
  }, [workspace.id]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="dv-card p-6 lg:col-span-7">
        <div className="flex items-center gap-2">
          <Activity size={17} style={{ color: 'var(--dv-primary)' }} />
          <h2 className="dv-font-headline text-[24px]">Auditoría del workspace</h2>
        </div>

        {auditForbidden ? (
          <div className="dv-empty-state mt-4">
            <ShieldAlert size={22} style={{ color: 'var(--dv-warning)' }} />
            <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Se requiere rol OWNER, ADMIN o SECURITY_ANALYST para consultar la auditoría administrativa.
            </p>
          </div>
        ) : auditEvents.length === 0 ? (
          <div className="dv-empty-state mt-4">
            <Clock size={22} style={{ color: 'var(--dv-text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Aún no hay eventos registrados en este workspace.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {auditEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
              >
                <div>
                  <span className="dv-font-mono font-semibold" style={{ color: 'var(--dv-primary)' }}>
                    {ev.action}
                  </span>
                  <span style={{ color: 'var(--dv-text-muted)' }}> · {ev.resourceType}</span>
                  {ev.actor && (
                    <div className="mt-0.5" style={{ color: 'var(--dv-text-muted)' }}>
                      {ev.actor.name} ({ev.actor.email})
                    </div>
                  )}
                </div>
                <span className="dv-font-mono dv-tabular" style={{ color: 'var(--dv-text-muted)' }}>
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dv-card p-6 lg:col-span-5">
        <h2 className="dv-font-headline text-[24px]">Ejecuciones recientes</h2>
        {recentRuns.length === 0 ? (
          <p className="mt-3 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            No hay análisis recientes.
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {recentRuns.map((run) => (
              <li
                key={run.id}
                className="flex items-center justify-between rounded-xl border px-4 py-3 text-xs"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
              >
                <div>
                  <div className="dv-font-mono font-medium">{run.repository.fullName}</div>
                  <div className="mt-0.5" style={{ color: 'var(--dv-text-muted)' }}>
                    {new Date(run.createdAt).toLocaleString()}
                  </div>
                </div>
                <span className={`dv-badge ${run.status === 'COMPLETED' ? 'dv-badge-success' : 'dv-badge-info'}`}>
                  {run.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
