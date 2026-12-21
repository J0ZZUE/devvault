import React, { useState } from 'react';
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
    <div
      className="flex min-h-screen items-center justify-center p-6"
      style={{ background: 'var(--dv-bg)', color: 'var(--dv-text)' }}
    >
      <div className="dv-card w-full max-w-md p-7">
        <div className="mb-6 flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-semibold text-white"
            style={{
              background: 'linear-gradient(135deg, var(--dv-accent), var(--dv-accent-secondary))',
            }}
          >
            DV
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">DevVault</h1>
            <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Repository Intelligence Platform
            </p>
          </div>
        </div>

        <div
          className="mb-5 grid grid-cols-2 rounded-lg p-1"
          style={{ background: 'var(--dv-surface-elevated)' }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="rounded-md py-1.5 text-sm font-medium transition-colors"
            style={{
              background: mode === 'login' ? 'var(--dv-surface-solid)' : 'transparent',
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
            className="rounded-md py-1.5 text-sm font-medium transition-colors"
            style={{
              background: mode === 'register' ? 'var(--dv-surface-solid)' : 'transparent',
              color: mode === 'register' ? 'var(--dv-text)' : 'var(--dv-text-muted)',
            }}
          >
            Crear cuenta
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="dv-name" className="mb-1 block text-xs font-medium">
                Nombre
              </label>
              <input
                id="dv-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  borderColor: 'var(--dv-border)',
                  background: 'var(--dv-surface-elevated)',
                  color: 'var(--dv-text)',
                }}
              />
            </div>
          )}

          <div>
            <label htmlFor="dv-email" className="mb-1 block text-xs font-medium">
              Correo electrónico
            </label>
            <input
              id="dv-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
          </div>

          <div>
            <label htmlFor="dv-password" className="mb-1 block text-xs font-medium">
              Contraseña
            </label>
            <input
              id="dv-password"
              type="password"
              required
              minLength={mode === 'register' ? 10 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: 'var(--dv-border)',
                background: 'var(--dv-surface-elevated)',
                color: 'var(--dv-text)',
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border px-3 py-2 text-xs"
              style={{
                borderColor: 'var(--dv-critical)',
                color: 'var(--dv-critical)',
                background: 'var(--dv-surface-elevated)',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ background: 'var(--dv-accent)' }}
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
