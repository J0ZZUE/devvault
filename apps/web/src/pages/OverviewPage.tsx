import { AlertCircle, CheckCircle2, Database, RefreshCw, Server, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type WorkspaceSummary } from '../lib/api';

interface WorkspaceOverview {
  repositoriesCount: number;
  analysisRunsCount: number;
  totalDependencies: number;
  openFindingsBySeverity: Record<string, number>;
}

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
    <div className="dv-card p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ background: 'var(--dv-surface-elevated)', color: 'var(--dv-accent)' }}
          >
            <Icon size={18} />
          </div>
          <div>
            <div className="text-sm font-semibold">{title}</div>
            <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              {subtitle}
            </div>
          </div>
        </div>
        {status === 'loading' ? (
          <div className="h-5 w-16 animate-pulse rounded-full" style={{ background: 'var(--dv-surface-elevated)' }} />
        ) : status === 'up' ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--dv-success)' }}>
            <CheckCircle2 size={14} /> Activo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--dv-critical)' }}>
            <AlertCircle size={14} /> Sin conexión
          </span>
        )}
      </div>
      <div className="mt-4 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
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

  return (
    <div className="space-y-6">
      <section className="dv-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Estado real de la plataforma</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Supervisión directa de la fundación <code>DV-01</code> sin datos ficticios ni simulaciones.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            style={{ background: 'var(--dv-accent)' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Reintentar
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border p-3 text-sm"
            style={{
              borderColor: 'var(--dv-critical)',
              color: 'var(--dv-critical)',
              background: 'var(--dv-surface-elevated)',
            }}
          >
            No fue posible consultar <code>/api/v1/health</code>: {error}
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
              ? `Versión ${health.version} · Última lectura ${new Date(health.timestamp).toLocaleTimeString()}`
              : 'Esperando respuesta de la API local.'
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
              : health?.services.postgres.error ?? 'Verifica que Docker Compose esté activo.'
          }
        />
        <StatusCard
          title="Redis"
          subtitle="Caché y colas BullMQ"
          icon={Zap}
          status={loading ? 'loading' : health?.services.redis.status ?? 'down'}
          detail={
            health?.services.redis.status === 'up'
              ? `Latencia: ${health.services.redis.latencyMs} ms`
              : health?.services.redis.error ?? 'Verifica que Docker Compose esté activo.'
          }
        />
      </section>

      {workspace && overview && (
        <section className="dv-card p-6">
          <h3 className="text-base font-semibold">Resumen de {workspace.name}</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border p-3" style={{ borderColor: 'var(--dv-border)' }}>
              <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>Repositorios</div>
              <div className="mt-1 text-xl font-semibold">{overview.repositoriesCount}</div>
            </div>
            <div className="rounded-lg border p-3" style={{ borderColor: 'var(--dv-border)' }}>
              <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>Análisis</div>
              <div className="mt-1 text-xl font-semibold">{overview.analysisRunsCount}</div>
            </div>
            <div className="rounded-lg border p-3" style={{ borderColor: 'var(--dv-border)' }}>
              <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>Componentes SBOM</div>
              <div className="mt-1 text-xl font-semibold">{overview.totalDependencies}</div>
            </div>
            <div className="rounded-lg border p-3" style={{ borderColor: 'var(--dv-border)' }}>
              <div className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>Hallazgos abiertos</div>
              <div className="mt-1 text-xl font-semibold">
                {Object.values(overview.openFindingsBySeverity).reduce((a, b) => a + b, 0)}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
