import { CheckCircle2, Clock, Layers, Shield } from 'lucide-react';
import type { WorkspaceSummary } from '../lib/api';

const ANALYZERS = [
  {
    name: 'Syft v1.18.1',
    license: 'Apache-2.0',
    mode: 'Offline (--network=none)',
    role: 'Inventario de componentes SBOM (SPDX JSON)',
    ready: true,
  },
  {
    name: 'Semgrep CE 1.100.0',
    license: 'Motor LGPL-2.1 · Reglas MIT',
    mode: 'Offline (--network=none)',
    role: 'Análisis estático SAST con reglas propias',
    ready: true,
  },
  {
    name: 'Betterleaks v2.0.3',
    license: 'MIT',
    mode: 'Offline (--redact --jsonl)',
    role: 'Detección de secretos con redacción obligatoria',
    ready: true,
  },
  {
    name: 'OSV-Scanner v2.0.0',
    license: 'Apache-2.0',
    mode: 'Offline con DB sincronizada',
    role: 'Vulnerabilidades conocidas en dependencias',
    ready: true,
  },
];

export function QualityPage({ workspace }: { workspace: WorkspaceSummary }) {
  return (
    <div className="space-y-6">
      <section className="dv-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="dv-font-headline text-[26px]">Motor de análisis y calidad</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--dv-text-muted)' }}>
              Estado transparente de analizadores disponibles para <strong>{workspace.name}</strong>.
            </p>
          </div>
          <span className="dv-badge dv-badge-info">
            <Shield size={12} /> Aislamiento activo
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {ANALYZERS.map((a) => (
            <article
              key={a.name}
              className="rounded-xl border p-4"
              style={{ borderColor: 'var(--dv-border)', background: 'var(--dv-surface)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{
                      background: 'color-mix(in srgb, var(--dv-primary-container) 18%, transparent)',
                      color: 'var(--dv-primary)',
                    }}
                  >
                    <Layers size={16} />
                  </div>
                  <div>
                    <div className="dv-font-mono text-xs font-semibold">{a.name}</div>
                    <div className="text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
                      {a.license}
                    </div>
                  </div>
                </div>
                <span className="dv-badge dv-badge-success">
                  <CheckCircle2 size={11} /> Validado
                </span>
              </div>
              <p className="mt-3 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
                {a.role}
              </p>
              <div className="dv-font-mono mt-2 text-[11px]" style={{ color: 'var(--dv-primary)' }}>
                {a.mode}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="dv-card p-6">
        <div className="flex items-start gap-3">
          <Clock size={18} style={{ color: 'var(--dv-warning)' }} className="mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold">Cobertura de pruebas (LCOV / JaCoCo / Cobertura)</h3>
            <p className="mt-1 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
              DevVault no inventa porcentajes de cobertura ni asume que las pruebas pasan solo por detectar archivos de test. La importación verificable de reportes desde CI se conectará al activar los workflows de GitHub Actions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
