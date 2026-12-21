import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface DependencyItem {
  repositoryId: string;
  repositoryName: string;
  format: string;
  sourceTool: string;
  sourceVersion: string;
  name: string;
  version: string | null;
  type: string | null;
}

export function DependenciesPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [items, setItems] = useState<DependencyItem[]>([]);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await apiRequest<DependencyItem[]>(`/workspaces/${workspace.id}/dependencies`);
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando dependencias');
    }
  }, [workspace.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const query = filter.trim().toLowerCase();
  const visible = query
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(query) ||
          i.repositoryName.toLowerCase().includes(query)
      )
    : items;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: 'var(--dv-critical)',
            color: 'var(--dv-critical)',
            background: 'var(--dv-surface-solid)',
          }}
        >
          {error}
        </div>
      )}

      <section className="dv-card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Dependencias e inventario SBOM</h2>
            <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Componentes extraídos del último SBOM generado por Syft en cada repositorio.
            </p>
          </div>
          <input
            type="search"
            placeholder="Filtrar paquete o repo..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              borderColor: 'var(--dv-border)',
              background: 'var(--dv-surface-elevated)',
              color: 'var(--dv-text)',
            }}
          />
        </div>

        {visible.length === 0 ? (
          <p className="mt-4 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            No hay componentes SBOM registrados. Ejecuta un análisis con Syft desde Repositories.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}>
                  <th className="py-2 pr-4 font-medium">Paquete</th>
                  <th className="py-2 pr-4 font-medium">Versión</th>
                  <th className="py-2 pr-4 font-medium">Repositorio</th>
                  <th className="py-2 pr-4 font-medium">Formato</th>
                  <th className="py-2 font-medium">Origen</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--dv-border)' }}>
                {visible.map((item, idx) => (
                  <tr key={`${item.repositoryId}-${item.name}-${idx}`}>
                    <td className="py-2.5 pr-4 font-medium">{item.name}</td>
                    <td className="py-2.5 pr-4">{item.version ?? 'n/a'}</td>
                    <td className="py-2.5 pr-4" style={{ color: 'var(--dv-text-muted)' }}>
                      {item.repositoryName}
                    </td>
                    <td className="py-2.5 pr-4">{item.format}</td>
                    <td className="py-2.5" style={{ color: 'var(--dv-text-muted)' }}>
                      {item.sourceTool} {item.sourceVersion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
