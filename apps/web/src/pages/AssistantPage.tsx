import { Bot, Lock, Plus, Send, ShieldCheck, Sparkles } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, type WorkspaceSummary } from '../lib/api';

interface AiSettings {
  aiEnabled: boolean;
  externalProviderConfigured: boolean;
}

interface AiConversation {
  id: string;
  title: string;
  updatedAt: string;
}

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  references: { type: string; id: string; label: string }[];
  createdAt: string;
}

const QUICK_PROMPTS = [
  '¿Cuáles son los principales riesgos del workspace?',
  'Resume el estado del inventario SBOM.',
  '¿Qué cambió en la última ejecución?',
];

export function AssistantPage({ workspace }: { workspace: WorkspaceSummary }) {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const canToggle = workspace.role === 'OWNER' || workspace.role === 'ADMIN';

  const loadSettings = useCallback(async () => {
    setError(null);
    try {
      const s = await apiRequest<AiSettings>(`/workspaces/${workspace.id}/ai/settings`);
      setSettings(s);
      if (s.aiEnabled) {
        const convs = await apiRequest<AiConversation[]>(`/workspaces/${workspace.id}/ai/conversations`);
        setConversations(convs);
        setActiveConvId((prev) => prev ?? convs[0]?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando configuración IA');
    }
  }, [workspace.id]);

  const loadMessages = useCallback(async () => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    try {
      const msgs = await apiRequest<AiMessage[]>(
        `/workspaces/${workspace.id}/ai/conversations/${activeConvId}/messages`
      );
      setMessages(msgs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando mensajes');
    }
  }, [workspace.id, activeConvId]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  async function toggleAi(enabled: boolean) {
    setError(null);
    try {
      const s = await apiRequest<AiSettings>(`/workspaces/${workspace.id}/ai/settings`, {
        method: 'PATCH',
        body: JSON.stringify({ aiEnabled: enabled }),
      });
      setSettings(s);
      if (enabled) await loadSettings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar la configuración IA');
    }
  }

  async function createConversation() {
    setError(null);
    try {
      const conv = await apiRequest<AiConversation>(`/workspaces/${workspace.id}/ai/conversations`, {
        method: 'POST',
        body: JSON.stringify({ title: 'Resumen de seguridad y SBOM' }),
      });
      setConversations((prev) => [conv, ...prev]);
      setActiveConvId(conv.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error creando conversación');
    }
  }

  async function sendText(text: string) {
    if (!text.trim()) return;
    setError(null);
    try {
      let targetId = activeConvId;
      if (!targetId) {
        const conv = await apiRequest<AiConversation>(`/workspaces/${workspace.id}/ai/conversations`, {
          method: 'POST',
          body: JSON.stringify({ title: text.trim().slice(0, 60) }),
        });
        setConversations((prev) => [conv, ...prev]);
        setActiveConvId(conv.id);
        targetId = conv.id;
      }
      await apiRequest(`/workspaces/${workspace.id}/ai/conversations/${targetId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text.trim() }),
      });
      setInput('');
      await loadMessages();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error enviando mensaje');
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    await sendText(input);
  }

  if (!settings?.aiEnabled) {
    return (
      <section className="dv-card p-8">
        <div className="flex items-start gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style={{
              background: 'color-mix(in srgb, var(--dv-primary-container) 22%, transparent)',
              color: 'var(--dv-primary)',
            }}
          >
            <Bot size={22} />
          </div>
          <div>
            <h2 className="dv-font-headline text-[28px] leading-tight">
              AI Assistant (desactivado por defecto)
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Por política de privacidad, el asistente inicia deshabilitado en cada workspace.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { icon: Lock, title: 'Sin envío externo', desc: 'El código privado nunca sale hacia proveedores externos de IA.' },
            { icon: ShieldCheck, title: 'Anti prompt-injection', desc: 'Sanitiza entradas no confiables y redacta patrones de secretos.' },
            { icon: Sparkles, title: 'Solo evidencia real', desc: 'Cada respuesta cita hallazgos, ejecuciones y SBOMs verificados.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-xl border p-4"
              style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
            >
              <Icon size={16} style={{ color: 'var(--dv-primary)' }} />
              <div className="mt-2 text-xs font-semibold">{title}</div>
              <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                {desc}
              </p>
            </div>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs"
            style={{
              borderColor: 'var(--dv-critical)',
              color: 'var(--dv-on-critical-container)',
              background: 'var(--dv-critical-container)',
            }}
          >
            {error}
          </div>
        )}

        {canToggle && (
          <button
            type="button"
            onClick={() => void toggleAi(true)}
            className="dv-btn-primary mt-6 px-5 py-2.5 text-sm"
          >
            Habilitar AI Assistant en este workspace
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="dv-card flex flex-col gap-3 p-4 lg:col-span-4">
        <div className="flex items-center justify-between">
          <h2 className="dv-font-headline text-[22px]">Conversaciones</h2>
          <button
            type="button"
            onClick={() => void createConversation()}
            className="dv-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
          >
            <Plus size={13} /> Nueva
          </button>
        </div>

        <div className="flex-1 space-y-1.5">
          {conversations.length === 0 ? (
            <p className="py-4 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              Inicia tu primera consulta sobre el workspace.
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveConvId(c.id)}
                className="w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-colors"
                style={{
                  borderColor: c.id === activeConvId ? 'var(--dv-primary)' : 'var(--dv-border)',
                  background: c.id === activeConvId ? 'var(--dv-surface-high)' : 'var(--dv-surface)',
                }}
              >
                <div className="truncate font-medium">{c.title}</div>
                <div className="dv-font-mono mt-0.5 text-[10px]" style={{ color: 'var(--dv-text-muted)' }}>
                  {new Date(c.updatedAt).toLocaleString()}
                </div>
              </button>
            ))
          )}
        </div>

        {canToggle && (
          <button
            type="button"
            onClick={() => void toggleAi(false)}
            className="dv-btn-danger w-full px-3 py-2 text-xs"
          >
            Desactivar IA
          </button>
        )}
      </aside>

      <section className="dv-card flex flex-col justify-between p-5 lg:col-span-8">
        <div className="space-y-3">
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

          {messages.length === 0 ? (
            <div className="space-y-3 py-6">
              <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
                Elige una pregunta rápida o escribe tu consulta:
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendText(q)}
                    className="dv-btn-secondary px-3 py-1.5 text-xs"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border p-4 text-sm whitespace-pre-wrap"
                style={{
                  borderColor: 'var(--dv-border)',
                  background: m.role === 'user' ? 'var(--dv-surface-high)' : 'var(--dv-surface)',
                }}
              >
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--dv-primary)' }}>
                  {m.role === 'user' ? 'Tú' : 'DevVault Assistant'}
                </div>
                <div className="leading-relaxed">{m.content}</div>
                {Array.isArray(m.references) && m.references.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.references.map((ref) => (
                      <span key={`${ref.type}-${ref.id}`} className="dv-badge dv-badge-neutral dv-font-mono">
                        {ref.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={(e) => void handleSend(e)} className="mt-4 flex gap-2 border-t pt-4" style={{ borderColor: 'var(--dv-border)' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregunta sobre hallazgos, análisis o SBOM..."
            className="dv-input flex-1 px-3.5 py-2 text-sm"
          />
          <button type="submit" className="dv-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm">
            <Send size={14} /> Consultar
          </button>
        </form>
      </section>
    </div>
  );
}
