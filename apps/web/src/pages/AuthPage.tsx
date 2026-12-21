import React, { useState } from 'react';
import { BrandMark } from '../components/BrandMark';
import { ApiError, apiRequest, type AuthUser } from '../lib/api';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="dv-card w-full max-w-md p-8">
        <div className="mb-6">
          <BrandMark />
          <h1 className="dv-font-headline mt-5 text-[30px] leading-tight">
            {mode === 'login' ? 'Bienvenido de vuelta' : 'Crea tu bóveda'}
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            {mode === 'login'
              ? 'Accede a tus repositorios, análisis y hallazgos verificados.'
              : 'Inicia un workspace aislado con RBAC y auditoría desde el primer día.'}
          </p>
        </div>

        <div
          className="mb-6 grid grid-cols-2 rounded-full border p-1"
          style={{ background: 'var(--dv-surface)', borderColor: 'var(--dv-border)' }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="rounded-full py-1.5 text-xs font-semibold transition-colors"
            style={{
              background: mode === 'login' ? 'var(--dv-surface-high)' : 'transparent',
              color: mode === 'login' ? 'var(--dv-text)' : 'var(--dv-text-muted)',
            }}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className="rounded-full py-1.5 text-xs font-semibold transition-colors"
            style={{
              background: mode === 'register' ? 'var(--dv-surface-high)' : 'transparent',
              color: mode === 'register' ? 'var(--dv-text)' : 'var(--dv-text-muted)',
            }}
          >
            Crear cuenta
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="dv-name" className="mb-1.5 block text-xs font-semibold">
                Nombre
              </label>
              <input
                id="dv-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="dv-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="dv-email" className="mb-1.5 block text-xs font-semibold">
              Correo electrónico
            </label>
            <input
              id="dv-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="dv-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="dv-password" className="mb-1.5 block text-xs font-semibold">
              Contraseña
            </label>
            <input
              id="dv-password"
              type="password"
              required
              minLength={mode === 'register' ? 10 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="dv-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: 'var(--dv-critical)',
                color: 'var(--dv-on-critical-container)',
                background: 'var(--dv-critical-container)',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="dv-btn-primary w-full py-2.5 text-sm disabled:opacity-60"
          >
            {submitting
              ? 'Procesando...'
              : mode === 'login'
                ? 'Entrar a DevVault'
                : 'Crear cuenta y workspace'}
          </button>
        </form>
      </div>
    </div>
  );
}
