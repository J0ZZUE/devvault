import { AlertTriangle, FileJson, FileSpreadsheet, FileText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

export interface RepoDetailTarget {
  id: string;
  fullName: string;
  defaultBranch?: string | null;
  provider?: string;
}

interface RepoRunRow {
  id: string;
  status: string;
  commitSha?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

export function RepositoryDetailModal({
  workspaceId,
  repo,
  onClose,
}: {
  workspaceId: string;
  repo: RepoDetailTarget | null;
  onClose: () => void;
}) {
  const [runs, setRuns] = useState<RepoRunRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!repo) return;
    setLoading(true);
    void apiRequest<RepoRunRow[]>(`/workspaces/${workspaceId}/repositories/${repo.id}/analyses`)
      .then((list) => setRuns(list))
      .catch(() => setRuns([]))
      .finally(() => setLoading(false));
  }, [workspaceId, repo]);

  if (!repo) return null;

  const baseExport = `/api/v1/workspaces/${workspaceId}/repositories/${repo.id}/reports/export`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de ${repo.fullName}`}
      onClick={onClose}
    >
      <div
        className="dv-card dv-modal-enter w-full max-w-2xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--dv-primary)' }}>
              Ficha del repositorio
            </p>
            <h2 className="dv-font-headline mt-1 text-[26px]">{repo.fullName}</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Rama: <code>{repo.defaultBranch ?? 'main'}</code> · Proveedor: {repo.provider ?? 'GITHUB'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha"
            className="rounded-lg p-1.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <a href={`${baseExport}?format=pdf`} className="dv-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium">
            <FileText className="h-3.5 w-3.5" />
            Exportar PDF
          </a>
          <a href={`${baseExport}?format=json`} className="dv-input inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium">
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </a>
          <a href={`${baseExport}?format=csv`} className="dv-input inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV seguro
          </a>
        </div>

        <div className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
            Historial de ejecuciones
          </h3>
          {loading ? (
            <p className="mt-3 text-xs" style={{ color: 'var(--dv-text-muted)' }}>Cargando historial...</p>
          ) : runs.length === 0 ? (
            <p className="mt-3 text-xs" style={{ color: 'var(--dv-text-muted)' }}>Sin ejecuciones registradas aún.</p>
          ) : (
            <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
              {runs.map((r) => {
                const isIso06 = r.errorMessage?.toLowerCase().includes('symlink');
                return (
                  <li
                    key={r.id}
                    className="rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{ borderColor: 'var(--dv-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold">{r.status}</span>
                      <span style={{ color: 'var(--dv-text-muted)' }}>
                        {new Date(r.createdAt).toLocaleString('es-MX')}
                      </span>
                    </div>
                    {isIso06 && (
                      <div
                        className="mt-1.5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium"
                        style={{
                          background: 'var(--dv-critical-container)',
                          color: 'var(--dv-on-critical-container)',
                        }}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        ISO-06: Symlink bloqueado por política de seguridad
                      </div>
                    )}
                    {r.errorMessage && !isIso06 && (
                      <p className="mt-1 opacity-80">{r.errorMessage}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
