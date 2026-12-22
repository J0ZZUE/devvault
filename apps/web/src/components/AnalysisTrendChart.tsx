export interface TrendDatum {
  label: string;
  sbomCount: number;
  findingsCount: number;
  status?: string;
}

export function AnalysisTrendChart({
  data,
  title = 'Evolución por ejecución',
  subtitle = 'Componentes SBOM detectados frente a hallazgos abiertos',
}: {
  data: TrendDatum[];
  title?: string;
  subtitle?: string;
}) {
  const safeData = data.slice(0, 8);
  const maxVal = Math.max(10, ...safeData.flatMap((d) => [d.sbomCount, d.findingsCount]));
  const totalSbom = safeData.reduce((s, d) => s + d.sbomCount, 0);
  const totalFindings = safeData.reduce((s, d) => s + d.findingsCount, 0);

  const width = 680;
  const height = 216;
  const padLeft = 40;
  const padBottom = 36;
  const padTop = 28;
  const chartW = width - padLeft - 20;
  const chartH = height - padTop - padBottom;
  const slotW = safeData.length > 0 ? chartW / safeData.length : chartW;

  return (
    <section className="dv-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="dv-font-headline text-[24px] leading-tight">{title}</h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="dv-badge dv-badge-info">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: '#3b82f6' }} />
            SBOM
          </span>
          <span className="dv-badge dv-badge-critical">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: '#ef4444' }} />
            Hallazgos
          </span>
        </div>
      </div>

      {safeData.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed py-8 text-center text-xs" style={{ borderColor: 'var(--dv-border)', color: 'var(--dv-text-muted)' }}>
          Aún no hay ejecuciones suficientes para graficar.
        </div>
      ) : (
        <>
          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto w-full min-w-[420px]"
              role="img"
              aria-label={title}
            >
              <defs>
                <linearGradient id="dvSbomGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#60a5fa" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="dvFindGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fb923c" />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity="0.9" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padTop + chartH * (1 - t);
                const val = Math.round(maxVal * t);
                return (
                  <g key={t}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - 20}
                      y2={y}
                      stroke="var(--dv-border)"
                      strokeOpacity="0.55"
                      strokeDasharray={t === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--dv-text-muted)"
                      fontFamily="var(--dv-font-mono, monospace)"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {safeData.map((d, idx) => {
                const cx = padLeft + slotW * idx + slotW / 2;
                const barW = Math.min(24, slotW * 0.26);
                const sbomH = Math.max(3, (d.sbomCount / maxVal) * chartH);
                const findH = Math.max(3, (d.findingsCount / maxVal) * chartH);
                const sbomY = padTop + chartH - sbomH;
                const findY = padTop + chartH - findH;
                const shortLabel = d.label.includes('/') ? d.label.split('/')[1] : d.label;

                return (
                  <g key={`${d.label}-${idx}`} className="group">
                    <rect
                      x={cx - barW * 1.45}
                      y={padTop - 4}
                      width={barW * 2.9}
                      height={chartH + 4}
                      rx="8"
                      fill="var(--dv-surface-high)"
                      fillOpacity="0"
                      className="transition-all duration-150 group-hover:fill-opacity-40"
                    />
                    <rect
                      className="dv-bar-rise"
                      x={cx - barW - 3}
                      y={sbomY}
                      width={barW}
                      height={sbomH}
                      rx="5"
                      fill="url(#dvSbomGrad)"
                    >
                      <title>{`${d.label}: ${d.sbomCount} componentes SBOM`}</title>
                    </rect>
                    <text
                      x={cx - barW / 2 - 3}
                      y={sbomY - 6}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill="var(--dv-text-muted)"
                      fontFamily="var(--dv-font-mono, monospace)"
                    >
                      {d.sbomCount}
                    </text>

                    <rect
                      className="dv-bar-rise"
                      x={cx + 3}
                      y={findY}
                      width={barW}
                      height={findH}
                      rx="5"
                      fill="url(#dvFindGrad)"
                      fillOpacity={d.findingsCount > 0 ? 1 : 0.25}
                    >
                      <title>{`${d.label}: ${d.findingsCount} hallazgos`}</title>
                    </rect>
                    <text
                      x={cx + barW / 2 + 3}
                      y={findY - 6}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill={d.findingsCount > 0 ? 'var(--dv-critical)' : 'var(--dv-text-muted)'}
                      fontFamily="var(--dv-font-mono, monospace)"
                    >
                      {d.findingsCount}
                    </text>

                    <text
                      x={cx}
                      y={height - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="500"
                      fill="var(--dv-text-muted)"
                    >
                      {shortLabel.slice(0, 12)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div
            className="mt-4 grid grid-cols-3 gap-3 border-t pt-4 text-xs"
            style={{ borderColor: 'var(--dv-border)' }}
          >
            <div>
              <div className="dv-label">Artefactos SBOM</div>
              <div className="dv-font-mono dv-tabular mt-1 text-base font-semibold">{totalSbom}</div>
            </div>
            <div>
              <div className="dv-label">Hallazgos</div>
              <div
                className="dv-font-mono dv-tabular mt-1 text-base font-semibold"
                style={{ color: totalFindings > 0 ? 'var(--dv-critical)' : 'var(--dv-success)' }}
              >
                {totalFindings}
              </div>
            </div>
            <div>
              <div className="dv-label">Ejecuciones</div>
              <div className="dv-font-mono dv-tabular mt-1 text-base font-semibold">{safeData.length}</div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
