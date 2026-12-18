import React from 'react';

/** Tiny 7-day line for the table. Decorative: the % columns carry the numbers. */
export default function Sparkline({ values, trend, width = 120, height = 36 }) {
  const pts = (values || []).filter(Number.isFinite);
  if (pts.length < 2) return null;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const step = pts.length > 84 ? Math.ceil(pts.length / 84) : 1;
  let d = '';
  for (let i = 0; i < pts.length; i += step) {
    const x = (i / (pts.length - 1)) * (width - 2) + 1;
    const y = height - 2 - ((pts[i] - min) / span) * (height - 4);
    d += `${d ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return (
    <svg className="cx-spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke={trend === 'down' ? 'var(--cx-down)' : 'var(--cx-up)'} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
