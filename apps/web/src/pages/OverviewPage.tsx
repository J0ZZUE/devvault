import { AlertCircle, CheckCircle2, Database, RefreshCw, Server, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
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
}

interface OverviewPageProps {
  workspace: WorkspaceSummary | null;
  loading: boolean;
  error: string | null;
  health: HealthPayload | null;
  onRetry: () => void;
}

function StatusCard({
  title,
  subtitle,
  icon: Icon,
  status,
  detail,
}: {
  title: string;
  subtitle: string;
  icon: typeof Server;
  status: 'up' | 'down' | 'loading';
  detail: string;
}) {
  return (
    <div className="dv-card-interactive p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background: 'color-mix(in srgb, var(--dv-primary-container) 18%, transparent)',
              color: 'var(--dv-primary)',
            }}
          >
            <Icon size={18} />
          </div>
          <div>
            <div className="text-sm font-semibold">{title}</div>
            <div className="dv-font-mono text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
              {subtitle}
            </div>
          </div>
        </div>
        {status === 'loading' ? (
          <div
            className="h-6 w-20 animate-pulse rounded-full"
            style={{ background: 'var(--dv-surface-high)' }}
          />
        ) : status === 'up' ? (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{
              background: 'var(--dv-success-container)',
              color: 'var(--dv-on-success-container)',
            }}
          >
            <CheckCircle2 size={12} /> Activo
          </span>
        ) : (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{
              background: 'var(--dv-critical-container)',
              color: 'var(--dv-on-critical-container)',
            }}
          >
            <AlertCircle size={12} /> Caído
          </span>
        )}
      </div>
      <div className="dv-font-mono dv-tabular mt-4 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
        {detail}
      </div>
    </div>
  );
}

export function OverviewPage({ workspace, loading, error, health, onRetry }: OverviewPageProps) {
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

  return (
    <div className="space-y-6">
      <section className="dv-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="dv-font-headline text-[26px] leading-tight">
              Telemetría de infraestructura
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Lectura en vivo de los servicios locales de DevVault sin datos simulados.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="dv-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-sm"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Actualizar estado
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border px-3.5 py-2.5 text-sm"
            style={{
              borderColor: 'var(--dv-critical)',
              color: 'var(--dv-on-critical-container)',
              background: 'var(--dv-critical-container)',
            }}
          >
            No fue posible consultar <code className="dv-font-mono">/api/v1/health</code>: {error}
          </div>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <StatusCard
          title="API NestJS 12"
          subtitle="/api/v1/health"
          icon={Server}
          status={loading ? 'loading' : health ? 'up' : 'down'}
          detail={
            health
              ? `v${health.version} · ${new Date(health.timestamp).toLocaleTimeString()}`
              : 'Esperando respuesta local.'
          }
        />
        <StatusCard
          title="PostgreSQL 18"
          subtitle="Prisma ORM 7"
          icon={Database}
          status={loading ? 'loading' : health?.services.postgres.status ?? 'down'}
          detail={
            health?.services.postgres.status === 'up'
              ? `Latencia: ${health.services.postgres.latencyMs} ms`
              : health?.services.postgres.error ?? 'Verifica Docker Compose.'
          }
        />
        <StatusCard
          title="Redis"
          subtitle="Colas BullMQ"
          icon={Zap}
          status={loading ? 'loading' : health?.services.redis.status ?? 'down'}
          detail={
            health?.services.redis.status === 'up'
              ? `Latencia: ${health.services.redis.latencyMs} ms`
              : health?.services.redis.error ?? 'Verifica Docker Compose.'
          }
        />
      </section>

      {workspace && overview && (
        <section className="dv-card p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="dv-font-headline text-[24px]">Resumen de {workspace.name}</h3>
            <span className="dv-font-mono text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              {workspace.slug}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                Repositorios
              </div>
              <div className="dv-font-headline dv-tabular mt-1 text-[34px] leading-none">
                {overview.repositoriesCount}
              </div>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                Análisis ejecutados
              </div>
              <div className="dv-font-headline dv-tabular mt-1 text-[34px] leading-none">
                {overview.analysisRunsCount}
              </div>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                Componentes SBOM
              </div>
              <div className="dv-font-headline dv-tabular mt-1 text-[34px] leading-none">
                {overview.totalDependencies}
              </div>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                Hallazgos abiertos
              </div>
              <div
                className="dv-font-headline dv-tabular mt-1 text-[34px] leading-none"
                style={{ color: totalOpen > 0 ? 'var(--dv-warning)' : 'var(--dv-success)' }}
              >
                {totalOpen}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
