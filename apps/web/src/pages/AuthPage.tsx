import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Boxes,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ApiError, apiRequest, type AuthUser } from '../lib/api';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser) => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  connectionOk?: boolean | null;
  connectionLabel?: string;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score, label: 'Débil', color: 'var(--dv-critical)' };
  if (score === 2) return { score, label: 'Regular', color: 'var(--dv-warning)' };
  if (score === 3) return { score, label: 'Buena', color: 'var(--dv-info)' };
  return { score, label: 'Fuerte', color: 'var(--dv-success)' };
}

export function AuthPage({
  onAuthenticated,
  theme = 'dark',
  onToggleTheme,
  connectionOk = null,
  connectionLabel = 'Servicios operativos',
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email, password } : { name, email, password };
      const data = await apiRequest<{ user: AuthUser }>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No fue posible completar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Layered Atmospheric Backdrop + Hex-Vault Lattice */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="dv-aurora-orb absolute -left-24 -top-28 h-[460px] w-[460px] rounded-full blur-[110px]"
          style={{ background: 'rgba(59, 130, 246, 0.22)' }}
        />
        <div
          className="dv-aurora-orb absolute -bottom-32 -right-24 h-[500px] w-[500px] rounded-full blur-[120px]"
          style={{ background: 'rgba(124, 58, 237, 0.2)', animationDelay: '-6s' }}
        />
        <div
          className="dv-aurora-orb absolute bottom-1/4 left-1/3 h-[280px] w-[280px] rounded-full blur-[100px]"
          style={{ background: 'rgba(16, 185, 129, 0.1)', animationDelay: '-11s' }}
        />
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.08]"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            maskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)',
          }}
        >
          <defs>
            <pattern id="dvHexLattice" width="56" height="96" patternUnits="userSpaceOnUse">
              <path
                d="M28 0 L56 16 L56 48 L28 64 L0 48 L0 16 Z M28 64 L28 96 M0 48 L0 80 L28 96 L56 80 L56 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dvHexLattice)" />
        </svg>
      </div>

      {/* Top Bar */}
      <header
        className="dv-glass relative z-10 flex items-center justify-between border-b px-6 py-3.5"
        style={{ borderColor: 'var(--dv-border)' }}
      >
        <BrandMark />
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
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
            <span className="hidden sm:inline">{connectionLabel}</span>
          </span>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="dv-btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Split Editorial Layout */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 py-10 lg:grid-cols-12 lg:py-12">
        {/* Left Editorial Showcase */}
        <section className="rounded-3xl p-4 sm:p-6 lg:col-span-7">
          <div className="dv-stagger space-y-6">
            <div>
              <span
                className="dv-font-mono inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em]"
                style={{
                  borderColor: 'var(--dv-border-strong)',
                  background: 'var(--dv-surface-low)',
                  color: 'var(--dv-primary)',
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--dv-primary)' }} />
                Editorial Vault · Zero-Trust Analysis
              </span>
              <h1 className="dv-font-headline mt-5 text-[42px] leading-[1.06] sm:text-[54px]">
                Inteligencia verificable para cada repositorio.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed sm:text-[15px]" style={{ color: 'var(--dv-text-muted)' }}>
                Conecta repositorios autorizados de GitHub y ejecuta escaneos de seguridad, inventario SPDX SBOM y
                auditoría de secretos dentro de contenedores Docker aislados sin acceso a red.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="dv-card-interactive p-4">
                <ShieldCheck size={18} style={{ color: 'var(--dv-success)' }} />
                <div className="mt-2.5 text-xs font-semibold">Docker Air-Gapped</div>
                <div className="dv-font-mono mt-1 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                  --network=none · RO
                </div>
              </div>
              <div className="dv-card-interactive p-4">
                <Boxes size={18} style={{ color: 'var(--dv-primary)' }} />
                <div className="mt-2.5 text-xs font-semibold">4 Analizadores</div>
                <div className="dv-font-mono mt-1 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                  SHA-256 Digest
                </div>
              </div>
              <div className="dv-card-interactive p-4">
                <Lock size={18} style={{ color: 'var(--dv-secondary)' }} />
                <div className="mt-2.5 text-xs font-semibold">RBAC y Auditoría</div>
                <div className="dv-font-mono mt-1 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                  HttpOnly · scrypt
                </div>
              </div>
            </div>

            {/* Live Isolation Telemetry Card */}
            <div
              className="overflow-hidden rounded-2xl border shadow-lg"
              style={{
                background: 'var(--dv-surface-lowest)',
                borderColor: 'var(--dv-border-strong)',
              }}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-2.5"
                style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-low)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#ef4444' }} />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#f59e0b' }} />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#10b981' }} />
                  <span className="dv-font-mono ml-2 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                    scan-runner --network=none --read-only
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="dv-badge dv-badge-success whitespace-nowrap">AIR-GAP</span>
                  <span className="dv-badge dv-badge-info whitespace-nowrap">SYMLINK</span>
                  <span className="dv-badge dv-badge-warning whitespace-nowrap">MEM-CAP</span>
                </div>
              </div>
              <div className="dv-scan-beam h-[2px] w-full" style={{ background: 'var(--dv-border)' }} />
              <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
                {[
                  { name: 'Syft', ver: 'v1.18.1', role: 'SBOM SPDX' },
                  { name: 'Semgrep CE', ver: '1.100.0', role: 'SAST' },
                  { name: 'Betterleaks', ver: 'v2.0.3', role: 'Secretos' },
                  { name: 'OSV-Scanner', ver: 'v2.0.0', role: 'CVE Offline' },
                ].map((tool) => (
                  <div
                    key={tool.name}
                    className="rounded-xl border px-3 py-2"
                    style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface-low)' }}
                  >
                    <div className="text-xs font-semibold">{tool.name}</div>
                    <div className="dv-font-mono mt-0.5 text-[10px]" style={{ color: 'var(--dv-primary)' }}>
                      {tool.ver}
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--dv-text-muted)' }}>
                      {tool.role}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right Liquid-Glass Auth Vault Card */}
        <section className="lg:col-span-5">
          <div
            className="dv-glass dv-modal-enter relative overflow-hidden rounded-3xl border p-7 shadow-2xl sm:p-8"
            style={{ borderColor: 'var(--dv-border-strong)' }}
          >
            {/* Top specular accent bar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.75), rgba(124,58,237,0.65), transparent)',
              }}
            />

            <div className="mb-6">
              <h2 className="dv-font-headline text-[30px] leading-tight">
                {mode === 'login' ? 'Bienvenido de vuelta' : 'Crea tu bóveda'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--dv-text-muted)' }}>
                {mode === 'login'
                  ? 'Accede a tus repositorios, análisis y hallazgos verificados.'
                  : 'Inicia un workspace aislado con RBAC y auditoría desde el primer día.'}
              </p>
            </div>

            {/* Animated Segmented Control */}
            <div
              className="relative mb-6 grid grid-cols-2 rounded-full border p-1"
              style={{ background: 'var(--dv-surface)', borderColor: 'var(--dv-border)' }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full transition-transform duration-200 ease-out"
                style={{
                  background: 'var(--dv-surface-high)',
                  transform: mode === 'login' ? 'translateX(4px)' : 'translateX(calc(100% + 4px))',
                  boxShadow: 'var(--dv-specular)',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="relative z-10 rounded-full py-1.5 text-xs font-semibold transition-colors"
                style={{ color: mode === 'login' ? 'var(--dv-text)' : 'var(--dv-text-muted)' }}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className="relative z-10 rounded-full py-1.5 text-xs font-semibold transition-colors"
                style={{ color: mode === 'register' ? 'var(--dv-text)' : 'var(--dv-text-muted)' }}
              >
                Crear cuenta
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {mode === 'register' && (
                <div className="dv-page-enter">
                  <label htmlFor="dv-name" className="dv-label mb-1.5 block">
                    Nombre completo
                  </label>
                  <div className="group relative">
                    <User
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dv-text-muted)] transition-colors group-focus-within:text-[var(--dv-primary)]"
                    />
                    <input
                      id="dv-name"
                      type="text"
                      required
                      placeholder="Tu nombre"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="dv-input w-full py-2.5 pl-9 pr-3.5 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="dv-email" className="dv-label mb-1.5 block">
                  Correo electrónico
                </label>
                <div className="group relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dv-text-muted)] transition-colors group-focus-within:text-[var(--dv-primary)]"
                  />
                  <input
                    id="dv-email"
                    type="email"
                    required
                    placeholder="nombre@dominio.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="dv-input w-full py-2.5 pl-9 pr-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="dv-password" className="dv-label mb-1.5 block">
                  Contraseña
                </label>
                <div className="group relative">
                  <Lock
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dv-text-muted)] transition-colors group-focus-within:text-[var(--dv-primary)]"
                  />
                  <input
                    id="dv-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder={mode === 'register' ? 'Mínimo 10 caracteres' : '••••••••••'}
                    minLength={mode === 'register' ? 10 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="dv-input w-full py-2.5 pl-9 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
                    style={{ color: 'var(--dv-text-muted)' }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>

                {mode === 'register' && password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className="h-1 rounded-full transition-all duration-200"
                          style={{
                            background: step <= strength.score ? strength.color : 'var(--dv-surface-highest)',
                          }}
                        />
                      ))}
                    </div>
                    <p className="text-[11px]" style={{ color: strength.color }}>
                      Seguridad de contraseña: {strength.label}
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="dv-page-enter flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{
                    borderColor: 'var(--dv-critical)',
                    color: 'var(--dv-on-critical-container)',
                    background: 'var(--dv-critical-container)',
                  }}
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="dv-btn-primary inline-flex w-full items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting
                  ? 'Verificando...'
                  : mode === 'login'
                    ? 'Entrar a DevVault'
                    : 'Crear cuenta y workspace'}
              </button>
            </form>

            <div
              className="mt-6 border-t pt-4 text-center text-[11px]"
              style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}
            >
              Sesiones revocables HttpOnly · Hashing scrypt · Cero código ejecutado
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
