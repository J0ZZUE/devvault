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

const SEVERITY_STYLE: Record<FindingItem['severity'], string> = {
  CRITICAL: 'var(--dv-critical)',
  HIGH: 'var(--dv-critical)',
  MEDIUM: 'var(--dv-warning)',
  LOW: 'var(--dv-accent)',
  INFO: 'var(--dv-text-muted)',
};

export function SecurityPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canTriage = ['OWNER', 'ADMIN', 'MAINTAINER', 'SECURITY_ANALYST'].includes(workspace.role);

  const load = useCallback(async () => {
    setError(null);
    const params = new URLSearchParams();
    if (severityFilter) params.set('severity', severityFilter);
    if (statusFilter) params.set('status', statusFilter);
    const query = params.toString() ? `?${params.toString()}` : '';
    try {
      const data = await apiRequest<FindingItem[]>(`/workspaces/${workspace.id}/findings${query}`);
      setFindings(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando hallazgos');
    }
  }, [workspace.id, severityFilter, statusFilter]);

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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Security Center</h2>
            <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Hallazgos normalizados con evidencia, herramienta y versión.
            </p>
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Filtrar por severidad"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            >
              <option value="">Todas las severidades</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
              <option value="INFO">INFO</option>
            </select>
            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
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

        {findings.length === 0 ? (
          <p className="mt-4 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            No hay hallazgos registrados todavía. Ejecuta un análisis desde Repositories.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {findings.map((f) => (
              <li
                key={f.id}
                className="rounded-xl border p-4"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-elevated)' }}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-md border px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          borderColor: SEVERITY_STYLE[f.severity],
                          color: SEVERITY_STYLE[f.severity],
                        }}
                      >
                        {f.severity}
                      </span>
                      <span className="text-sm font-medium">{f.title}</span>
                    </div>
                    <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                      {f.message}
                    </p>
                    <div className="mt-2 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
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
                      className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                      style={{
                        borderColor: 'var(--dv-border)',
                        background: 'var(--dv-surface-solid)',
                        color: 'var(--dv-text)',
                      }}
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="IN_REVIEW">IN_REVIEW</option>
                      <option value="ACCEPTED">ACCEPTED</option>
                      <option value="MITIGATED">MITIGATED</option>
                      <option value="FALSE_POSITIVE">FALSE_POSITIVE</option>
                    </select>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                      {f.status}
                    </span>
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
