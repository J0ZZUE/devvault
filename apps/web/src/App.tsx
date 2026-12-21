import { useCallback, useEffect, useState } from 'react';
import { AppShell, type NavItemId } from './components/AppShell';
import { type HealthPayload, OverviewPage } from './pages/OverviewPage';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeNav, setActiveNav] = useState<NavItemId>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/health');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as HealthPayload;
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth]);

  const connectionOk = loading ? null : health?.status === 'ok';
  const connectionLabel = loading
    ? 'Verificando...'
    : health?.status === 'ok'
      ? 'Servicios operativos'
      : 'Degradado / desconectado';

  return (
    <AppShell
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      connectionLabel={connectionLabel}
      connectionOk={connectionOk}
    >
      {activeNav === 'overview' ? (
        <OverviewPage loading={loading} error={error} health={health} onRetry={() => void fetchHealth()} />
      ) : (
        <div className="dv-card p-6">
          <h2 className="text-base font-semibold capitalize">{activeNav}</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            Este módulo se implementará en las siguientes fases del roadmap de DevVault. No se muestran datos ficticios.
          </p>
        </div>
      )}
    </AppShell>
  );
}
