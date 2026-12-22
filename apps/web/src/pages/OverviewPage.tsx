import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  FileText,
  FolderGit2,
  RefreshCw,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Activity, Boxes, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnalysisTrendChart } from '../components/AnalysisTrendChart';
import type { NavItemId } from '../components/AppShell';
import { apiRequest, type WorkspaceSummary } from '../lib/api';

export interface ServiceHealth {
  status: 'up' | 'down';
  latencyMs: number;
  error?: string;
}

export interface HealthPayload {
  status: 'ok' | 'degraded';
  version: string;
  timestamp: string;
  services: {
    postgres: ServiceHealth;
    redis: ServiceHealth;
  };
}

interface WorkspaceOverview {
  repositoriesCount: number;
  analysisRunsCount: number;
  totalDependencies: number;
  openFindingsBySeverity: Record<string, number>;
  recentRuns: {
    id: string;
    status: string;
    createdAt: string;
    repository: { id: string; fullName: string };
    _count: { findings: number; sbomArtifacts: number };
  }[];
}

interface OverviewPageProps {
  workspace: WorkspaceSummary | null;
  loading: boolean;
  error: string | null;
  health: HealthPayload | null;
  onRetry: () => void;
  onNavigate: (id: NavItemId) => void;
}

const SEVERITY_BARS = [
  { key: 'CRITICAL', label: 'Crítico', color: 'var(--dv-critical)' },
  { key: 'HIGH', label: 'Alto', color: 'var(--dv-warning)' },
  { key: 'MEDIUM', label: 'Medio', color: 'var(--dv-secondary)' },
  { key: 'LOW', label: 'Bajo', color: 'var(--dv-info)' },
  { key: 'INFO', label: 'Info', color: 'var(--dv-text-muted)' },
];

export function OverviewPage({
  workspace,
  loading,
  error,
  health,
  onRetry,
  onNavigate,
}: OverviewPageProps) {
  const [overview, setOverview] = useState<WorkspaceOverview | null>(null);

  useEffect(() => {
    if (!workspace) {
      setOverview(null);
      return;
    }
    void apiRequest<WorkspaceOverview>(`/workspaces/${workspace.id}/overview`)
      .then(setOverview)
      .catch(() => setOverview(null));
  }, [workspace]);

  const totalOpen = overview
    ? Object.values(overview.openFindingsBySeverity).reduce((a, b) => a + b, 0)
    : 0;
  const maxSeverity = Math.max(
    1,
    ...(overview ? Object.values(overview.openFindingsBySeverity) : [1])
  );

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
          No fue posible consultar <code className="dv-font-mono">/api/v1/health</code>: {error}
        </div>
      )}

      <section className="dv-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button type="button" onClick={() => onNavigate('repositories')} className="dv-card-interactive group p-5 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="dv-label">Repositorios</span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ background: 'color-mix(in srgb, var(--dv-primary-container) 18%, transparent)', color: 'var(--dv-primary)' }}
            >
              <FolderGit2 size={15} />
            </span>
          </div>
          <div className="dv-font-headline dv-tabular mt-3 text-[40px] leading-none">
            {overview?.repositoriesCount ?? 0}
          </div>
          <div className="mt-2.5 text-xs transition-transform duration-150 group-hover:translate-x-0.5" style={{ color: 'var(--dv-primary)' }}>
            Ver catálogo →
          </div>
        </button>

        <button type="button" onClick={() => onNavigate('activity')} className="dv-card-interactive group p-5 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="dv-label">Análisis ejecutados</span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ background: 'var(--dv-info-container)', color: 'var(--dv-on-info-container)' }}
            >
              <Activity size={15} />
            </span>
          </div>
          <div className="dv-font-headline dv-tabular mt-3 text-[40px] leading-none">
            {overview?.analysisRunsCount ?? 0}
          </div>
          <div className="mt-2.5 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            Historial real del workspace
          </div>
        </button>

        <button type="button" onClick={() => onNavigate('dependencies')} className="dv-card-interactive group p-5 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="dv-label">Componentes SBOM</span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ background: 'var(--dv-success-container)', color: 'var(--dv-on-success-container)' }}
            >
              <Boxes size={15} />
            </span>
          </div>
          <div className="dv-font-headline dv-tabular mt-3 text-[40px] leading-none">
            {overview?.totalDependencies ?? 0}
          </div>
          <div className="mt-2.5 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            Inventario SPDX (Syft)
          </div>
        </button>

        <button type="button" onClick={() => onNavigate('security')} className="dv-card-interactive group p-5 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="dv-label">Hallazgos abiertos</span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{
                background: totalOpen > 0 ? 'var(--dv-warning-container)' : 'var(--dv-success-container)',
                color: totalOpen > 0 ? 'var(--dv-on-warning-container)' : 'var(--dv-on-success-container)',
              }}
            >
              <ShieldAlert size={15} />
            </span>
          </div>
          <div
            className="dv-font-headline dv-tabular mt-3 text-[40px] leading-none"
            style={{ color: totalOpen > 0 ? 'var(--dv-warning)' : 'var(--dv-success)' }}
          >
            {totalOpen}
          </div>
          <div className="mt-2.5 text-xs transition-transform duration-150 group-hover:translate-x-0.5" style={{ color: totalOpen > 0 ? 'var(--dv-warning)' : 'var(--dv-success)' }}>
            {totalOpen > 0 ? 'Requieren revisión →' : 'Sin hallazgos activos'}
          </div>
        </button>
      </section>

      <AnalysisTrendChart
        data={(overview?.recentRuns ?? []).map((run) => ({
          label: run.repository?.fullName ?? run.id.slice(0, 8),
          sbomCount: run._count?.sbomArtifacts ?? 0,
          findingsCount: run._count?.findings ?? 0,
          status: run.status,
        }))}
        title="Evolución por ejecución"
        subtitle="Artefactos SBOM generados frente a hallazgos detectados por repositorio"
      />

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="dv-card p-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="dv-font-headline text-[24px]">Distribución por severidad</h2>
              <span className="dv-font-mono text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                {totalOpen} abiertos
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {SEVERITY_BARS.map(({ key, label, color }) => {
                const count = overview?.openFindingsBySeverity[key] ?? 0;
                const pct = count === 0 ? 0 : Math.max(6, Math.round((count / maxSeverity) * 100));
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span style={{ color: 'var(--dv-text-muted)' }}>{label}</span>
                      <span className="dv-font-mono dv-tabular font-medium">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--dv-surface-highest)' }}>
                      <div className="dv-bar-grow h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="dv-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="dv-font-headline text-[24px]">Últimas ejecuciones</h2>
              <button
                type="button"
                onClick={() => onNavigate('activity')}
                className="dv-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 text-xs"
              >
                Ver todo <ArrowRight size={13} />
              </button>
            </div>
            {!overview || overview.recentRuns.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
                Aún no se ha ejecutado ningún análisis en este workspace.
              </p>
            ) : (
              <ul className="mt-4 divide-y" style={{ borderColor: 'var(--dv-border)' }}>
                {overview.recentRuns.map((run) => (
                  <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                    <div>
                      <div className="dv-font-mono font-medium">{run.repository.fullName}</div>
                      <div className="mt-0.5" style={{ color: 'var(--dv-text-muted)' }}>
                        {new Date(run.createdAt).toLocaleString()} · {run._count.findings} hallazgos ·{' '}
                        {run._count.sbomArtifacts} SBOM
                      </div>
                    </div>
                    <span
                      className={`dv-badge ${
                        run.status === 'COMPLETED'
                          ? 'dv-badge-success'
                          : run.status === 'FAILED'
                            ? 'dv-badge-critical'
                            : 'dv-badge-info'
                      }`}
                    >
                      {run.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="dv-card p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="dv-font-headline text-[24px]">Infraestructura en vivo</h2>
              <button
                type="button"
                onClick={onRetry}
                className="dv-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                Probar
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {[
                {
                  title: 'API NestJS 12',
                  sub: health ? `v${health.version}` : '/api/v1/health',
                  icon: Server,
                  up: loading ? null : Boolean(health),
                  metric: health ? `${new Date(health.timestamp).toLocaleTimeString()}` : 'Sin respuesta',
                },
                {
                  title: 'PostgreSQL 18',
                  sub: 'Prisma ORM 7',
                  icon: Database,
                  up: loading ? null : health?.services.postgres.status === 'up',
                  metric:
                    health?.services.postgres.status === 'up'
                      ? `${health.services.postgres.latencyMs} ms`
                      : 'Sin conexión',
                },
                {
                  title: 'Redis',
                  sub: 'Colas BullMQ',
                  icon: Zap,
                  up: loading ? null : health?.services.redis.status === 'up',
                  metric:
                    health?.services.redis.status === 'up'
                      ? `${health.services.redis.latencyMs} ms`
                      : 'Sin conexión',
                },
              ].map(({ title, sub, icon: Icon, up, metric }) => (
                <div
                  key={title}
                  className="flex items-center justify-between rounded-xl border p-3.5"
                  style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{
                        background: 'color-mix(in srgb, var(--dv-primary-container) 18%, transparent)',
                        color: 'var(--dv-primary)',
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-semibold">{title}</div>
                      <div className="dv-font-mono text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                        {sub}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`dv-badge ${up === null ? 'dv-badge-neutral' : up ? 'dv-badge-success' : 'dv-badge-critical'}`}>
                      {up === null ? 'Probando' : up ? <><CheckCircle2 size={11} /> Activo</> : <><AlertCircle size={11} /> Caído</>}
                    </span>
                    <div className="dv-font-mono dv-tabular mt-1 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                      {metric}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="dv-card p-6">
            <h2 className="dv-font-headline text-[24px]">Accesos rápidos</h2>
            <div className="mt-4 grid gap-2.5">
              {[
                { id: 'repositories' as NavItemId, label: 'Importar o analizar repositorio', icon: FolderGit2 },
                { id: 'security' as NavItemId, label: 'Revisar Security Center', icon: ShieldCheck },
                { id: 'reports' as NavItemId, label: 'Exportar reporte JSON / CSV', icon: FileText },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className="dv-btn-secondary flex items-center justify-between px-4 py-2.5 text-xs"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={15} />
                    {label}
                  </span>
                  <ArrowRight size={13} style={{ color: 'var(--dv-text-muted)' }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
