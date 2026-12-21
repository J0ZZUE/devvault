import { Boxes, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { NavItemId } from '../components/AppShell';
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

export function DependenciesPage({
  workspace,
  onNavigate,
}: {
  workspace: WorkspaceSummary;
  onNavigate?: (id: NavItemId) => void;
}) {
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

  const uniqueRepos = new Set(items.map((i) => i.repositoryId)).size;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: 'var(--dv-critical)',
            color: 'var(--dv-on-critical-container)',
            background: 'var(--dv-critical-container)',
          }}
        >
          {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="dv-card p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
            Componentes totales
          </div>
          <div className="dv-font-headline dv-tabular mt-1.5 text-[36px] leading-none">
            {items.length}
          </div>
        </div>
        <div className="dv-card p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
            Repositorios con SBOM
          </div>
          <div className="dv-font-headline dv-tabular mt-1.5 text-[36px] leading-none">
            {uniqueRepos}
          </div>
        </div>
        <div className="dv-card p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
            Estándar de inventario
          </div>
          <div className="dv-font-mono mt-2.5 text-sm font-semibold" style={{ color: 'var(--dv-primary)' }}>
            spdx-json · Syft
          </div>
        </div>
      </section>

      <section className="dv-card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="dv-font-headline text-[24px]">Inventario de dependencias</h2>
            <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Extraído del último SBOM verificado en cada repositorio.
            </p>
          </div>
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--dv-text-muted)' }}
            />
            <input
              type="search"
              placeholder="Filtrar paquete o repo..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="dv-input rounded-full py-1.5 pl-8 pr-3.5 text-xs"
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="dv-empty-state mt-5">
            <Boxes size={24} style={{ color: 'var(--dv-primary)' }} />
            <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              No hay componentes SBOM registrados todavía.
            </p>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('repositories')}
                className="dv-btn-primary px-4 py-2 text-xs"
              >
                Ir a Repositories
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}>
                  <th className="py-2.5 pr-4 font-semibold uppercase tracking-wider">Paquete</th>
                  <th className="py-2.5 pr-4 font-semibold uppercase tracking-wider">Versión</th>
                  <th className="py-2.5 pr-4 font-semibold uppercase tracking-wider">Repositorio</th>
                  <th className="py-2.5 pr-4 font-semibold uppercase tracking-wider">Formato</th>
                  <th className="py-2.5 font-semibold uppercase tracking-wider">Origen</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--dv-border)' }}>
                {visible.map((item, idx) => (
                  <tr key={`${item.repositoryId}-${item.name}-${idx}`}>
                    <td className="py-3 pr-4 font-medium">{item.name}</td>
                    <td className="py-3 pr-4">
                      <span className="dv-badge dv-badge-neutral dv-font-mono">{item.version ?? 'n/a'}</span>
                    </td>
                    <td className="dv-font-mono py-3 pr-4" style={{ color: 'var(--dv-text-muted)' }}>
                      {item.repositoryName}
                    </td>
                    <td className="py-3 pr-4">{item.format}</td>
                    <td className="dv-font-mono py-3" style={{ color: 'var(--dv-text-muted)' }}>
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
