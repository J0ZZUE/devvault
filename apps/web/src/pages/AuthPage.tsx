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
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 py-10 lg:grid-cols-12 lg:py-14">
        {/* Left Editorial Showcase */}
        <section className="dv-grid-bg rounded-3xl p-6 sm:p-8 lg:col-span-7">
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

            <div
              className="rounded-2xl border p-4"
              style={{
                background: 'var(--dv-surface-lowest)',
                borderColor: 'var(--dv-border)',
              }}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="dv-font-mono uppercase tracking-wider" style={{ color: 'var(--dv-text-muted)' }}>
                  Postura de aislamiento
                </span>
                <span className="dv-badge dv-badge-success">ISO-04 / ISO-06 / ISO-09</span>
              </div>
              <p className="dv-font-mono mt-2 text-xs" style={{ color: 'var(--dv-text)' }}>
                syft v1.18.1 · semgrep-ce 1.100.0 · betterleaks v2.0.3 · osv-scanner v2.0.0
              </p>
            </div>
          </div>
        </section>

        {/* Right Liquid-Glass Auth Vault Card */}
        <section className="lg:col-span-5">
          <div className="dv-glass dv-modal-enter rounded-3xl border p-7 shadow-2xl sm:p-8" style={{ borderColor: 'var(--dv-border-strong)' }}>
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
                  <label htmlFor="dv-name" className="mb-1.5 block text-xs font-semibold">
                    Nombre completo
                  </label>
                  <div className="relative">
                    <User
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--dv-text-muted)' }}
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
                <label htmlFor="dv-email" className="mb-1.5 block text-xs font-semibold">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--dv-text-muted)' }}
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
                <label htmlFor="dv-password" className="mb-1.5 block text-xs font-semibold">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--dv-text-muted)' }}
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
                          className="h-1 rounded-full transition-colors duration-200"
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
