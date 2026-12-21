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
      if (enabled) {
        await loadSettings();
      }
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

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setError(null);
    try {
      let targetId = activeConvId;
      if (!targetId) {
        const conv = await apiRequest<AiConversation>(`/workspaces/${workspace.id}/ai/conversations`, {
          method: 'POST',
          body: JSON.stringify({ title: input.trim().slice(0, 60) }),
        });
        setConversations((prev) => [conv, ...prev]);
        setActiveConvId(conv.id);
        targetId = conv.id;
      }
      await apiRequest(`/workspaces/${workspace.id}/ai/conversations/${targetId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: input.trim() }),
      });
      setInput('');
      await loadMessages();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error enviando mensaje');
    }
  }

  if (!settings?.aiEnabled) {
    return (
      <div className="dv-card p-6">
        <h2 className="text-base font-semibold">AI Assistant (desactivado por defecto)</h2>
        <p className="mt-2 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
          Por privacidad, el Asistente IA inicia desactivado en cada workspace. Al habilitarlo, opera únicamente sobre hallazgos, ejecuciones y SBOMs verificables de DevVault sin enviar código privado a proveedores externos.
        </p>
        {error && (
          <div role="alert" className="mt-3 text-xs" style={{ color: 'var(--dv-critical)' }}>
            {error}
          </div>
        )}
        {canToggle && (
          <button
            type="button"
            onClick={() => void toggleAi(true)}
            className="mt-4 rounded-lg px-4 py-2 text-sm font-medium text-white"
            style={{ background: 'var(--dv-accent)' }}
          >
            Habilitar AI Assistant en este workspace
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: 'var(--dv-critical)',
            color: 'var(--dv-critical)',
            background: 'var(--dv-surface-solid)',
          }}
        >
          {error}
        </div>
      )}

      <div className="dv-card flex items-center justify-between p-4">
        <div>
          <h2 className="text-base font-semibold">AI Assistant (basado en evidencia)</h2>
          <p className="text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            Sin envío a proveedores externos · {conversations.length} conversaciones
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void createConversation()}
            className="rounded-lg border px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text)' }}
          >
            Nueva conversación
          </button>
          {canToggle && (
            <button
              type="button"
              onClick={() => void toggleAi(false)}
              className="rounded-lg border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--dv-critical)', color: 'var(--dv-critical)' }}
            >
              Desactivar
            </button>
          )}
        </div>
      </div>

      <div className="dv-card space-y-3 p-5">
        {messages.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--dv-text-muted)' }}>
            Pregunta sobre los hallazgos, el último análisis o los componentes SBOM del workspace.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border p-3 text-sm whitespace-pre-wrap"
              style={{
                borderColor: 'var(--dv-border)',
                background: m.role === 'user' ? 'var(--dv-surface-elevated)' : 'var(--dv-surface-solid)',
              }}
            >
              <div className="mb-1 text-[11px] font-semibold uppercase" style={{ color: 'var(--dv-text-muted)' }}>
                {m.role}
              </div>
              <div>{m.content}</div>
              {Array.isArray(m.references) && m.references.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.references.map((ref) => (
                    <span
                      key={`${ref.type}-${ref.id}`}
                      className="rounded-md border px-2 py-0.5 text-[11px]"
                      style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}
                    >
                      {ref.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        <form onSubmit={(e) => void handleSend(e)} className="flex gap-2 pt-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ej: ¿Cuáles son los principales riesgos del workspace?"
            className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
            style={{
              borderColor: 'var(--dv-border)',
              background: 'var(--dv-surface-elevated)',
              color: 'var(--dv-text)',
            }}
          />
          <button
            type="submit"
            className="rounded-lg px-4 py-2 text-sm font-medium text-white"
            style={{ background: 'var(--dv-accent)' }}
          >
            Consultar
          </button>
        </form>
      </div>
    </div>
  );
}
