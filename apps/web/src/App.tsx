import { useCallback, useEffect, useState } from 'react';
import { AppShell, type NavItemId } from './components/AppShell';
import { CommandPalette } from './components/CommandPalette';
import { apiRequest, type AuthUser, type MeResponse, type WorkspaceSummary } from './lib/api';
import { ActivityPage } from './pages/ActivityPage';
import { AssistantPage } from './pages/AssistantPage';
import { AuthPage } from './pages/AuthPage';
import { DependenciesPage } from './pages/DependenciesPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { type HealthPayload, OverviewPage } from './pages/OverviewPage';
import { QualityPage } from './pages/QualityPage';
import { ReportsPage } from './pages/ReportsPage';
import { RepositoriesPage } from './pages/RepositoriesPage';
import { SecurityPage } from './pages/SecurityPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('devvault-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignorar
    }
    return 'dark';
  });
  const [activeNav, setActiveNav] = useState<NavItemId>('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [navCounts, setNavCounts] = useState({ repositoriesCount: 0, openFindingsCount: 0 });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('devvault-theme', theme);
    } catch {
      // ignorar
    }
  }, [theme]);

  const loadSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const me = await apiRequest<MeResponse>('/users/me');
      setUser(me.user);
      const list = me.memberships.map((m) => ({
        ...m.workspace,
        role: m.role,
      }));
      setWorkspaces(list);
      setActiveWorkspaceId((prev) => prev ?? list[0]?.id ?? null);
    } catch {
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspaceId(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const fetchHealth = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await apiRequest<HealthPayload>('/health');
      setHealth(data);
      setLastUpdatedAt(new Date());
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
    void fetchHealth();
  }, [loadSession, fetchHealth]);

  const refreshCounts = useCallback(async (wsId: string) => {
    try {
      const ov = await apiRequest<{
        repositoriesCount: number;
        openFindingsBySeverity: Record<string, number>;
      }>(`/workspaces/${wsId}/overview`);
      setNavCounts({
        repositoriesCount: ov.repositoriesCount,
        openFindingsCount: Object.values(ov.openFindingsBySeverity).reduce((a, b) => a + b, 0),
      });
    } catch {
      // conservar valores previos si falla el refresco silencioso
    }
  }, []);

  useEffect(() => {
    if (!activeWorkspaceId) {
      setNavCounts({ repositoriesCount: 0, openFindingsCount: 0 });
      return;
    }
    void refreshCounts(activeWorkspaceId);
  }, [activeWorkspaceId, refreshCounts]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void fetchHealth(true);
      if (activeWorkspaceId) {
        void refreshCounts(activeWorkspaceId);
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [activeWorkspaceId, fetchHealth, refreshCounts]);

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspaceId(null);
    }
  }

  if (authLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center text-sm"
        style={{ background: 'var(--dv-bg)', color: 'var(--dv-text-muted)' }}
      >
        Verificando sesión...
      </div>
    );
  }

  const connectionOk = loading ? null : health?.status === 'ok';
  const connectionLabel = loading
    ? 'Verificando...'
    : health?.status === 'ok'
      ? 'Servicios operativos'
      : 'Degradado / desconectado';

  if (!user) {
    return (
      <AuthPage
        onAuthenticated={() => void loadSession()}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        connectionOk={connectionOk}
        connectionLabel={connectionLabel}
      />
    );
  }

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  return (
    <AppShell
      user={user}
      workspaces={workspaces}
      activeWorkspace={activeWorkspace}
      onSelectWorkspace={setActiveWorkspaceId}
      onLogout={() => void handleLogout()}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      connectionLabel={connectionLabel}
      connectionOk={connectionOk}
      lastUpdatedAt={lastUpdatedAt}
      refreshing={refreshing}
      onRefresh={() => {
        void fetchHealth(true);
        if (activeWorkspaceId) void refreshCounts(activeWorkspaceId);
      }}
      onOpenPalette={() => setPaletteOpen(true)}
      repositoriesCount={navCounts.repositoriesCount}
      openFindingsCount={navCounts.openFindingsCount}
    >
      {activeNav === 'overview' ? (
        <OverviewPage
          workspace={activeWorkspace}
          loading={loading}
          error={error}
          health={health}
          onRetry={() => void fetchHealth()}
          onNavigate={setActiveNav}
        />
      ) : activeNav === 'repositories' && activeWorkspace ? (
        <RepositoriesPage workspace={activeWorkspace} />
      ) : activeNav === 'activity' && activeWorkspace ? (
        <ActivityPage workspace={activeWorkspace} />
      ) : activeNav === 'security' && activeWorkspace ? (
        <SecurityPage workspace={activeWorkspace} />
      ) : activeNav === 'quality' && activeWorkspace ? (
        <QualityPage workspace={activeWorkspace} />
      ) : activeNav === 'dependencies' && activeWorkspace ? (
        <DependenciesPage workspace={activeWorkspace} onNavigate={setActiveNav} />
      ) : activeNav === 'reports' && activeWorkspace ? (
        <ReportsPage workspace={activeWorkspace} />
      ) : activeNav === 'assistant' && activeWorkspace ? (
        <AssistantPage workspace={activeWorkspace} />
      ) : activeNav === 'integrations' && activeWorkspace ? (
        <IntegrationsPage workspace={activeWorkspace} />
      ) : activeNav === 'settings' && activeWorkspace ? (
        <SettingsPage
          workspace={activeWorkspace}
          onWorkspaceCreated={(ws) => {
            setWorkspaces((prev) => [...prev, ws]);
            setActiveWorkspaceId(ws.id);
          }}
        />
      ) : (
        <div className="dv-card p-6">
          <h2 className="text-base font-semibold capitalize">{activeNav}</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            Este módulo se implementará en las siguientes fases del roadmap de DevVault. No se muestran datos ficticios.
          </p>
        </div>
      )}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectNav={setActiveNav}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        theme={theme}
      />
    </AppShell>
  );
}
