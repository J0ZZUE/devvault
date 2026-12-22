import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { NavItemId } from './AppShell';

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectNav,
  onToggleTheme,
  theme,
}: {
  open: boolean;
  onClose: () => void;
  onSelectNav: (nav: NavItemId) => void;
  onToggleTheme: () => void;
  theme: 'dark' | 'light';
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<PaletteAction[]>(
    () => [
      { id: 'overview', label: 'Panel de control (Overview)', hint: 'Ir a', run: () => onSelectNav('overview') },
      { id: 'repositories', label: 'Repositorios', hint: 'Ir a', run: () => onSelectNav('repositories') },
      { id: 'security', label: 'Security Center', hint: 'Ir a', run: () => onSelectNav('security') },
      { id: 'dependencies', label: 'Dependencias y SBOM', hint: 'Ir a', run: () => onSelectNav('dependencies') },
      { id: 'quality', label: 'Calidad de código', hint: 'Ir a', run: () => onSelectNav('quality') },
      { id: 'activity', label: 'Actividad', hint: 'Ir a', run: () => onSelectNav('activity') },
      { id: 'assistant', label: 'Asistente IA (opt-in)', hint: 'Ir a', run: () => onSelectNav('assistant') },
      { id: 'reports', label: 'Reportes y exportación PDF/JSON/CSV', hint: 'Ir a', run: () => onSelectNav('reports') },
      { id: 'integrations', label: 'Integraciones GitHub', hint: 'Ir a', run: () => onSelectNav('integrations') },
      { id: 'settings', label: 'Configuración y RBAC', hint: 'Ir a', run: () => onSelectNav('settings') },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Cambiar a modo claro (Alabaster)' : 'Cambiar a modo oscuro (Obsidian)',
        hint: 'Tema',
        run: onToggleTheme,
      },
    ],
    [onSelectNav, onToggleTheme, theme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && filtered[0]) {
        filtered[0].run();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-24 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos"
      onClick={onClose}
    >
      <div
        className="dv-card dv-modal-enter w-full max-w-lg overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--dv-border)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--dv-text-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ir a pestaña o cambiar tema..."
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--dv-text)' }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar paleta"
            className="rounded-md p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Sin resultados para "{query}".
            </li>
          ) : (
            filtered.map((action) => (
              <li key={action.id}>
                <button
                  type="button"
                  onClick={() => {
                    action.run();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-white/5"
                  style={{ color: 'var(--dv-text)' }}
                >
                  <span>{action.label}</span>
                  <span
                    className="rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide"
                    style={{
                      color: 'var(--dv-text-muted)',
                      border: '1px solid var(--dv-border)',
                    }}
                  >
                    {action.hint}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
