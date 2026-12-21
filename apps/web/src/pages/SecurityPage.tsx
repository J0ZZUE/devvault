import { Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface FindingItem {
  id: string;
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  status: 'OPEN' | 'CONFIRMED' | 'IN_REVIEW' | 'ACCEPTED' | 'MITIGATED' | 'FALSE_POSITIVE';
  title: string;
  message: string;
  sourceTool: string;
  sourceVersion: string;
  filePath: string | null;
  lineNumber: number | null;
  repository: { id: string; fullName: string };
}

const SEVERITIES: FindingItem['severity'][] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

const SEVERITY_BADGE: Record<FindingItem['severity'], string> = {
  CRITICAL: 'dv-badge-critical',
  HIGH: 'dv-badge-critical',
  MEDIUM: 'dv-badge-warning',
  LOW: 'dv-badge-info',
  INFO: 'dv-badge-neutral',
};

const SEVERITY_RAIL: Record<FindingItem['severity'], string> = {
  CRITICAL: 'var(--dv-critical)',
  HIGH: 'var(--dv-warning)',
  MEDIUM: 'var(--dv-secondary)',
  LOW: 'var(--dv-info)',
  INFO: 'var(--dv-text-muted)',
};

export function SecurityPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canTriage = ['OWNER', 'ADMIN', 'MAINTAINER', 'SECURITY_ANALYST'].includes(workspace.role);

  const load = useCallback(async () => {
    setError(null);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    const query = params.toString() ? `?${params.toString()}` : '';
    try {
      const data = await apiRequest<FindingItem[]>(`/workspaces/${workspace.id}/findings${query}`);
      setFindings(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando hallazgos');
    }
  }, [workspace.id, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleStatusChange(findingId: string, status: FindingItem['status']) {
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/workspaces/${workspace.id}/findings/${findingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setFeedback(`Estado actualizado a ${status}.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el estado');
    }
  }

  const counts = SEVERITIES.reduce<Record<string, number>>((acc, sev) => {
    acc[sev] = findings.filter((f) => f.severity === sev).length;
    return acc;
  }, {});

  const q = search.trim().toLowerCase();
  const visible = findings.filter((f) => {
    if (severityFilter && f.severity !== severityFilter) return false;
    if (!q) return true;
    return (
      f.title.toLowerCase().includes(q) ||
      f.repository.fullName.toLowerCase().includes(q) ||
      (f.filePath ?? '').toLowerCase().includes(q)
    );
  });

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

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {SEVERITIES.map((sev) => {
          const active = severityFilter === sev;
          return (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter((prev) => (prev === sev ? '' : sev))}
              className="dv-card-interactive p-4 text-left"
              style={{
                borderColor: active ? SEVERITY_RAIL[sev] : 'var(--dv-border)',
              }}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                {sev}
              </div>
              <div
                className="dv-font-headline dv-tabular mt-1 text-[32px] leading-none"
                style={{ color: counts[sev] > 0 ? SEVERITY_RAIL[sev] : 'var(--dv-text)' }}
              >
                {counts[sev]}
              </div>
            </button>
          );
        })}
      </section>

      <section className="dv-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="dv-font-headline text-[24px]">Hallazgos normalizados</h2>
            <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              {visible.length} hallazgos mostrados · Triage auditable por rol RBAC.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--dv-text-muted)' }}
              />
              <input
                type="search"
                aria-label="Buscar hallazgo"
                placeholder="Buscar título o ruta..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="dv-input rounded-full py-1.5 pl-8 pr-3.5 text-xs"
              />
            </div>
            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="dv-input px-3 py-1.5 text-xs"
            >
              <option value="">Todos los estados</option>
              <option value="OPEN">OPEN</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="IN_REVIEW">IN_REVIEW</option>
              <option value="ACCEPTED">ACCEPTED</option>
              <option value="MITIGATED">MITIGATED</option>
              <option value="FALSE_POSITIVE">FALSE_POSITIVE</option>
            </select>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="dv-empty-state mt-5">
            <ShieldCheck size={24} style={{ color: 'var(--dv-success)' }} />
            <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              No hay hallazgos que coincidan con los filtros actuales.
            </p>
          </div>
        ) : (
          <ul className="mt-5 space-y-3">
            {visible.map((f) => (
              <li
                key={f.id}
                className="relative overflow-hidden rounded-xl border p-4 pl-5"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
              >
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 top-0 w-1"
                  style={{ background: SEVERITY_RAIL[f.severity] }}
                />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`dv-badge ${SEVERITY_BADGE[f.severity]}`}>{f.severity}</span>
                      <span className="text-sm font-semibold">{f.title}</span>
                    </div>
                    <p className="mt-1.5 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                      {f.message}
                    </p>
                    <div className="dv-font-mono mt-2 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                      {f.repository.fullName} · {f.sourceTool} {f.sourceVersion}
                      {f.filePath ? ` · ${f.filePath}${f.lineNumber ? `:${f.lineNumber}` : ''}` : ''}
                    </div>
                  </div>
                  {canTriage ? (
                    <select
                      aria-label={`Estado de ${f.title}`}
                      value={f.status}
                      onChange={(e) =>
                        void handleStatusChange(f.id, e.target.value as FindingItem['status'])
                      }
                      className="dv-input px-2.5 py-1.5 text-xs"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="IN_REVIEW">IN_REVIEW</option>
                      <option value="ACCEPTED">ACCEPTED</option>
                      <option value="MITIGATED">MITIGATED</option>
                      <option value="FALSE_POSITIVE">FALSE_POSITIVE</option>
                    </select>
                  ) : (
                    <span className="dv-badge dv-badge-neutral">{f.status}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
