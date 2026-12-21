import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Boxes,
  FileText,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Moon,
  Plug,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { AuthUser, WorkspaceSummary } from '../lib/api';

export type NavItemId =
  | 'overview'
  | 'repositories'
  | 'security'
  | 'quality'
  | 'dependencies'
  | 'activity'
  | 'assistant'
  | 'reports'
  | 'integrations'
  | 'settings';

const NAV_ITEMS: { id: NavItemId; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'repositories', label: 'Repositories', icon: FolderGit2 },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'quality', label: 'Code Quality', icon: BarChart3 },
  { id: 'dependencies', label: 'Dependencies', icon: Boxes },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
];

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
  children: React.ReactNode;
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
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen w-full" style={{ background: 'var(--dv-bg)' }}>
      <aside className="dv-glass hidden w-64 shrink-0 flex-col border-r md:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold text-white"
            style={{
              background: 'linear-gradient(135deg, var(--dv-accent), var(--dv-accent-secondary))',
            }}
          >
            DV
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">DevVault</div>
            <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
              Repository Intelligence
            </div>
          </div>
        </div>

        {workspaces.length > 0 && (
          <div className="px-3 pb-3">
            <label htmlFor="ws-switcher" className="mb-1 block px-1 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
              Workspace activo
            </label>
            <select
              id="ws-switcher"
              value={activeWorkspace?.id ?? ''}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.role})
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Navegación principal">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectNav(id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  background: active ? 'var(--dv-surface-elevated)' : 'transparent',
                  color: active ? 'var(--dv-text)' : 'var(--dv-text-muted)',
                  outlineColor: 'var(--dv-accent)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t px-4 py-3" style={{ borderColor: 'var(--dv-border)' }}>
          <div className="truncate text-xs font-medium">{user.name}</div>
          <div className="truncate text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
            {user.email}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 inline-flex items-center gap-1.5 text-xs"
            style={{ color: 'var(--dv-text-muted)' }}
          >
            <LogOut size={13} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="dv-glass sticky top-0 z-10 flex h-16 items-center justify-between border-b px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-semibold tracking-tight">
              {NAV_ITEMS.find((item) => item.id === activeNav)?.label ?? 'Overview'}
            </h1>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs"
              style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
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
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors"
            style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text)' }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
