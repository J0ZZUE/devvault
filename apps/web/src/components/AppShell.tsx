import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Boxes,
  ChevronsUpDown,
  FileText,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plug,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import type { AuthUser, WorkspaceSummary } from '../lib/api';
import { BrandMark } from './BrandMark';

export type NavItemId =
  | 'overview'
  | 'repositories'
  | 'activity'
  | 'security'
  | 'quality'
  | 'dependencies'
  | 'assistant'
  | 'reports'
  | 'integrations'
  | 'settings';

interface NavGroup {
  label: string;
  items: { id: NavItemId; label: string; icon: React.ComponentType<{ size?: number }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Plataforma',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'repositories', label: 'Repositories', icon: FolderGit2 },
      { id: 'activity', label: 'Activity', icon: Activity },
    ],
  },
  {
    label: 'Inteligencia',
    items: [
      { id: 'security', label: 'Security', icon: ShieldCheck },
      { id: 'quality', label: 'Code Quality', icon: BarChart3 },
      { id: 'dependencies', label: 'Dependencies', icon: Boxes },
      { id: 'assistant', label: 'AI Assistant', icon: Bot },
      { id: 'reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { id: 'integrations', label: 'Integrations', icon: Plug },
      { id: 'settings', label: 'Workspace Settings', icon: Settings },
    ],
  },
];

const PAGE_TITLES: Record<NavItemId, { title: string; subtitle: string }> = {
  overview: { title: 'Panel de control', subtitle: 'Estado real de servicios y telemetría del workspace' },
  repositories: { title: 'Catálogo de repositorios', subtitle: 'Repositorios autorizados, sincronización y análisis aislado' },
  activity: { title: 'Actividad y evolución', subtitle: 'Historial de cambios y trazabilidad técnica' },
  security: { title: 'Security Center', subtitle: 'Hallazgos normalizados, severidades y triage verificable' },
  quality: { title: 'Calidad de código', subtitle: 'Métricas estáticas, mantenibilidad y cobertura' },
  dependencies: { title: 'Dependencias y SBOM', subtitle: 'Inventario SPDX de componentes generados por Syft' },
  assistant: { title: 'Asistente IA', subtitle: 'Consultas opt-in fundamentadas exclusivamente en evidencia' },
  reports: { title: 'Informes y comparativas', subtitle: 'Exportación PDF/JSON/CSV y delta histórico entre ejecuciones' },
  integrations: { title: 'Integraciones', subtitle: 'GitHub App de solo lectura y estado de instalaciones' },
  settings: { title: 'Configuración del workspace', subtitle: 'Miembros, roles RBAC y registro de auditoría' },
};

interface AppShellProps {
  user: AuthUser;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  onSelectWorkspace: (id: string) => void;
  onLogout: () => void;
  activeNav: NavItemId;
  onSelectNav: (id: NavItemId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  connectionLabel: string;
  connectionOk: boolean | null;
  lastUpdatedAt?: Date | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  onOpenPalette?: () => void;
  repositoriesCount: number;
  openFindingsCount: number;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'DV';
}

export function AppShell({
  user,
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  onLogout,
  activeNav,
  onSelectNav,
  theme,
  onToggleTheme,
  connectionLabel,
  connectionOk,
  lastUpdatedAt,
  refreshing = false,
  onRefresh,
  onOpenPalette,
  repositoriesCount,
  openFindingsCount,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = PAGE_TITLES[activeNav];

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      <aside
        className="dv-glass flex w-full shrink-0 flex-col justify-between border-b lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r"
        style={{ borderColor: 'var(--dv-border)' }}
      >
        <div className="flex flex-col gap-5 p-4">
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex-1 rounded-xl border p-2.5"
              style={{
                background: 'var(--dv-surface-lowest)',
                borderColor: 'var(--dv-border)',
              }}
            >
              <BrandMark />
              {workspaces.length > 0 && (
                <div className="relative mt-2.5 flex items-center">
                  <span
                    className="pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full"
                    style={{ background: connectionOk ? 'var(--dv-success)' : 'var(--dv-warning)' }}
                  />
                  <select
                    aria-label="Workspace activo"
                    value={activeWorkspace?.id ?? ''}
                    onChange={(e) => onSelectWorkspace(e.target.value)}
                    className="w-full appearance-none rounded-lg border py-1.5 pl-6 pr-7 text-xs font-medium outline-none"
                    style={{
                      background: 'var(--dv-surface-low)',
                      borderColor: 'var(--dv-border)',
                      color: 'var(--dv-text)',
                    }}
                  >
                    {workspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name} · {ws.role}
                      </option>
                    ))}
                  </select>
                  <ChevronsUpDown
                    size={13}
                    className="pointer-events-none absolute right-2"
                    style={{ color: 'var(--dv-text-muted)' }}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label={mobileOpen ? 'Ocultar menú' : 'Mostrar menú'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="dv-btn-secondary inline-flex h-10 w-10 items-center justify-center lg:hidden"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <nav
            aria-label="Navegación principal"
            className={`${mobileOpen ? 'flex' : 'hidden'} flex-col gap-4 lg:flex`}
          >
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="flex flex-col gap-1">
                <span
                  className="px-2.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--dv-text-muted)' }}
                >
                  {group.label}
                </span>
                {group.items.map(({ id, label, icon: Icon }) => {
                  const active = activeNav === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        onSelectNav(id);
                        setMobileOpen(false);
                      }}
                      className="dv-nav-item flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[13px] font-medium transition-colors"
                      style={{
                        background: active ? 'var(--dv-surface-high)' : 'transparent',
                        borderColor: active ? 'var(--dv-border-strong)' : 'transparent',
                        color: active ? 'var(--dv-primary)' : 'var(--dv-text-muted)',
                      }}
                    >
                      {active && <span className="dv-nav-active-rail" aria-hidden="true" />}
                      <span className="flex items-center gap-2.5">
                        <span
                          className="inline-flex h-6 w-6 items-center justify-center rounded-lg"
                          style={{
                            background: active
                              ? 'color-mix(in srgb, var(--dv-primary-container) 22%, transparent)'
                              : 'transparent',
                          }}
                        >
                          <Icon size={15} />
                        </span>
                        <span>{label}</span>
                      </span>

                      {id === 'repositories' && repositoriesCount > 0 && (
                        <span
                          className="dv-font-mono dv-tabular rounded-md px-1.5 py-0.5 text-[11px]"
                          style={{
                            background: 'var(--dv-surface)',
                            color: active ? 'var(--dv-primary)' : 'var(--dv-text-muted)',
                          }}
                        >
                          {repositoriesCount}
                        </span>
                      )}

                      {id === 'security' && openFindingsCount > 0 && (
                        <span
                          className="dv-font-mono dv-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            background: 'var(--dv-critical-container)',
                            color: 'var(--dv-on-critical-container)',
                          }}
                        >
                          {openFindingsCount}
                        </span>
                      )}

                      {id === 'integrations' && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            background: connectionOk ? 'var(--dv-success)' : 'var(--dv-warning)',
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div
          className="hidden flex-col gap-3 border-t p-4 lg:flex"
          style={{ borderColor: 'var(--dv-border)' }}
        >
          <div
            className="rounded-xl border p-3"
            style={{ background: 'var(--dv-surface)', borderColor: 'var(--dv-border)' }}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: 'var(--dv-text-muted)' }}>Servicios locales</span>
              <span
                className="dv-font-mono dv-tabular font-medium"
                style={{
                  color:
                    connectionOk === null
                      ? 'var(--dv-warning)'
                      : connectionOk
                        ? 'var(--dv-success)'
                        : 'var(--dv-critical)',
                }}
              >
                {connectionOk === null ? 'Verificando' : connectionOk ? '2/2 activos' : 'Degradado'}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
              style={{ background: 'var(--dv-surface-highest)' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: connectionOk ? '100%' : connectionOk === false ? '35%' : '55%',
                  background: connectionOk ? 'var(--dv-success)' : 'var(--dv-warning)',
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold"
                style={{
                  background: 'var(--dv-surface-high)',
                  borderColor: 'var(--dv-border)',
                  color: 'var(--dv-text)',
                }}
              >
                {getInitials(user.name)}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-xs font-semibold">{user.name}</div>
                <div className="truncate text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                  {activeWorkspace?.role ?? 'USER'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors"
              style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="dv-glass sticky top-0 z-20 border-b px-6 py-4"
          style={{ borderColor: 'var(--dv-border)' }}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: 'var(--dv-primary)' }}
                />
                <span
                  className="dv-font-mono text-[11px] font-medium uppercase tracking-[0.18em]"
                  style={{ color: 'var(--dv-primary)' }}
                >
                  DevVault · Intelligence
                </span>
              </div>
              <h1 className="dv-font-headline mt-0.5 text-[32px] leading-tight">
                {meta.title}
              </h1>
              <p className="text-[13px]" style={{ color: 'var(--dv-text-muted)' }}>
                {meta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {onOpenPalette && (
                <button
                  type="button"
                  onClick={onOpenPalette}
                  aria-label="Abrir paleta de comandos"
                  className="dv-btn-secondary hidden h-9 items-center gap-2 px-3 text-xs md:inline-flex"
                  style={{ color: 'var(--dv-text-muted)' }}
                >
                  <Search size={13} />
                  <span>Buscar...</span>
                  <kbd
                    className="dv-font-mono rounded border px-1.5 py-0.5 text-[10px]"
                    style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-low)' }}
                  >
                    Ctrl K
                  </kbd>
                </button>
              )}

              <span
                title={
                  lastUpdatedAt
                    ? `Última actualización: ${lastUpdatedAt.toLocaleTimeString('es-MX')}`
                    : 'Estado de servicios'
                }
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
                style={{
                  background: 'var(--dv-surface-low)',
                  borderColor: 'var(--dv-border)',
                  color: 'var(--dv-text-muted)',
                }}
              >
                <span
                  className={`h-2 w-2 rounded-full ${connectionOk ? 'dv-live-dot' : ''}`}
                  style={{
                    color:
                      connectionOk === null
                        ? 'var(--dv-warning)'
                        : connectionOk
                          ? 'var(--dv-success)'
                          : 'var(--dv-critical)',
                    background:
                      connectionOk === null
                        ? 'var(--dv-warning)'
                        : connectionOk
                          ? 'var(--dv-success)'
                          : 'var(--dv-critical)',
                  }}
                />
                {connectionLabel}
              </span>

              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  title="Actualizar estado"
                  aria-label="Actualizar estado"
                  className="dv-btn-secondary inline-flex h-9 w-9 items-center justify-center"
                >
                  <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="dv-btn-secondary inline-flex h-9 items-center gap-2 px-3 text-xs"
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span className="hidden sm:inline">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-6">
          <div key={activeNav} className="dv-page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
