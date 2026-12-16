export type LegendKey =
  | { kind: 'bar'; fill: string }
  | { kind: 'hollow-bar'; stroke: string }
  | { kind: 'line'; stroke: string; dashed?: boolean }
  | { kind: 'dot'; fill: string }
  | { kind: 'hollow-dot'; stroke: string }
  | { kind: 'band'; fill: string };

function KeySwatch({ k }: { k: LegendKey }) {
  return (
    <svg width="18" height="12" aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }}>
      {k.kind === 'bar' && <rect x="5" y="1" width="8" height="11" rx="2" fill={k.fill} />}
      {k.kind === 'hollow-bar' && <rect x="5.75" y="1.75" width="6.5" height="9.5" rx="2" fill="none" stroke={k.stroke} strokeWidth="1.5" />}
      {k.kind === 'line' && (
        <line x1="1" y1="6" x2="17" y2="6" stroke={k.stroke} strokeWidth="2" strokeDasharray={k.dashed ? '4 3' : undefined} />
      )}
      {k.kind === 'dot' && <circle cx="9" cy="6" r="4" fill={k.fill} />}
      {k.kind === 'hollow-dot' && <circle cx="9" cy="6" r="3.5" fill="var(--surface-1)" stroke={k.stroke} strokeWidth="2" />}
      {k.kind === 'band' && <rect x="1" y="2" width="16" height="8" rx="2" fill={k.fill} fillOpacity="0.2" />}
    </svg>
  );
}

/** HTML legend: keys mirror the marks, text wears text tokens (never the series colour). */
export function ChartLegend({ items }: { items: readonly { label: string; key: LegendKey }[] }) {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: '0.25rem 0', display: 'flex', flexWrap: 'wrap', gap: '0.25rem 1rem', fontSize: '0.9rem' }} className="muted">
      {items.map((i) => (
        <li key={i.label}>
          <KeySwatch k={i.key} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
