export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md ring-1"
        style={{
          background:
            'linear-gradient(145deg, var(--dv-primary-container), var(--dv-accent-secondary) 60%, var(--dv-primary))',
          borderColor: 'rgba(255,255,255,0.2)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'linear-gradient(to top, transparent 35%, rgba(255,255,255,0.22))',
          }}
        />
        <svg
          className="relative z-10 h-6 w-6"
          style={{ color: '#ffffff' }}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 2.5L23.5 7.25V20.75L14 25.5L4.5 20.75V7.25L14 2.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M14 6.2L20.2 9.4V18.6L14 21.8L7.8 18.6V9.4L14 6.2Z"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.48"
            strokeLinejoin="round"
          />
          <path
            d="M10.2 10.6L14 17.6L17.8 10.6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="10.2" r="1.25" fill="currentColor" />
        </svg>
      </div>

      {!compact && (
        <div className="min-w-0 leading-none">
          <div className="flex items-center gap-1.5">
            <span className="dv-font-headline truncate text-[24px]" style={{ color: 'var(--dv-text)' }}>
              Dev<span className="italic" style={{ color: 'var(--dv-primary)' }}>Vault</span>
            </span>
            <span
              className="dv-font-mono rounded px-1.5 py-0.5 text-[10px] font-medium"
              style={{
                background: 'color-mix(in srgb, var(--dv-primary-container) 22%, transparent)',
                color: 'var(--dv-primary)',
              }}
            >
              v1.0
            </span>
          </div>
          <div className="mt-0.5 text-[11px] tracking-wide" style={{ color: 'var(--dv-text-muted)' }}>
            Repository Intelligence
          </div>
        </div>
      )}
    </div>
  );
}
