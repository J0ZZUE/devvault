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
  const maxVal = Math.max(
    10,
    ...safeData.flatMap((d) => [d.sbomCount, d.findingsCount])
  );

  const width = 680;
  const height = 200;
  const padLeft = 40;
  const padBottom = 34;
  const padTop = 20;
  const chartW = width - padLeft - 20;
  const chartH = height - padTop - padBottom;
  const slotW = safeData.length > 0 ? chartW / safeData.length : chartW;

  return (
    <section className="dv-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="dv-font-headline text-[22px]">{title}</h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--dv-text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px]" style={{ color: 'var(--dv-text-muted)' }}>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--dv-primary)' }} />
            SBOM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--dv-critical)' }} />
            Hallazgos
          </span>
        </div>
      </div>

      {safeData.length === 0 ? (
        <div className="mt-6 text-center text-xs" style={{ color: 'var(--dv-text-muted)' }}>
          Aún no hay ejecuciones suficientes para graficar.
        </div>
      ) : (
        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full min-w-[420px]"
            role="img"
            aria-label={title}
          >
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
                    strokeOpacity="0.45"
                    strokeDasharray={t === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--dv-text-muted)"
                    fontFamily="var(--font-mono, monospace)"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {safeData.map((d, idx) => {
              const cx = padLeft + slotW * idx + slotW / 2;
              const barW = Math.min(22, slotW * 0.26);
              const sbomH = Math.max(2, (d.sbomCount / maxVal) * chartH);
              const findH = Math.max(2, (d.findingsCount / maxVal) * chartH);
              const shortLabel = d.label.includes('/') ? d.label.split('/')[1] : d.label;

              return (
                <g key={`${d.label}-${idx}`}>
                  <rect
                    className="dv-bar-rise"
                    x={cx - barW - 2}
                    y={padTop + chartH - sbomH}
                    width={barW}
                    height={sbomH}
                    rx="4"
                    fill="var(--dv-primary)"
                    fillOpacity="0.9"
                  >
                    <title>{`${d.label}: ${d.sbomCount} componentes SBOM`}</title>
                  </rect>
                  <rect
                    className="dv-bar-rise"
                    x={cx + 2}
                    y={padTop + chartH - findH}
                    width={barW}
                    height={findH}
                    rx="4"
                    fill="var(--dv-critical)"
                    fillOpacity={d.findingsCount > 0 ? 0.9 : 0.25}
                  >
                    <title>{`${d.label}: ${d.findingsCount} hallazgos`}</title>
                  </rect>
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--dv-text-muted)"
                  >
                    {shortLabel.slice(0, 12)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
