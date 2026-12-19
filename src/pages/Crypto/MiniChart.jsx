import React, { useEffect, useMemo, useRef, useState } from 'react';

const PAD = { top: 10, right: 10, bottom: 22, left: 40 };

function nearest(points, t) {
  let best = 0;
  for (let i = 1; i < points.length; i++) if (Math.abs(points[i][0] - t) < Math.abs(points[best][0] - t)) best = i;
  return best;
}

/**
 * Small multi-line SVG chart with a crosshair tooltip.
 * series: [{ key, label, points: [[t, v]], className }]; refs: [{ v, label }] dashed lines.
 * Two or more series get a legend (rendered by the caller next to the chart).
 */
export default function MiniChart({ series, refs = [], domain, height = 150, fmtY, fmtX, label, area = false }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(360);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(220, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const model = useMemo(() => {
    const all = series.flatMap((s) => s.points).filter((p) => Number.isFinite(p[1]));
    if (all.length < 2) return null;
    let [lo, hi] = domain || [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
    for (const r of refs) {
      lo = Math.min(lo, r.v);
      hi = Math.max(hi, r.v);
    }
    if (!domain) {
      const pad = (hi - lo) * 0.08 || 1;
      lo -= pad;
      hi += pad;
    }
    const t0 = Math.min(...all.map((p) => p[0]));
    const t1 = Math.max(...all.map((p) => p[0]));
    const ticksRaw = domain ? [] : [lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1];
    // Drop value ticks that would sit on top of a reference line's label.
    const ticks = ticksRaw.filter((v) => refs.every((r) => Math.abs(r.v - v) > (hi - lo) * 0.12));
    const labels = [...ticks.map(fmtY), ...refs.map((r) => r.label ?? fmtY(r.v))];
    const left = Math.max(PAD.left, Math.max(...labels.map((l) => String(l).length)) * 6.2 + 12);
    const plotW = width - left - PAD.right;
    const plotH = height - PAD.top - PAD.bottom;
    const x = (t) => ((t - t0) / (t1 - t0 || 1)) * plotW;
    const y = (v) => plotH - ((v - lo) / (hi - lo || 1)) * plotH;
    const paths = series.map((s) => {
      const d = s.points.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('');
      return { ...s, d, area: area ? `${d}L${x(s.points[s.points.length - 1][0]).toFixed(1)},${plotH}L${x(s.points[0][0]).toFixed(1)},${plotH}Z` : null };
    });
    return { t0, t1, plotW, plotH, x, y, paths, ticks, left };
  }, [series, refs, domain, width, height, area, fmtY]);

  if (!model) return <div ref={wrapRef} style={{ height }} />;
  const { plotW, plotH, x, y, left } = model;

  const move = (clientX) => {
    const rect = wrapRef.current.getBoundingClientRect();
    const px = Math.min(Math.max(clientX - rect.left - left, 0), plotW);
    setHover(model.t0 + (px / plotW) * (model.t1 - model.t0));
  };
  const hoverRows = hover != null ? series.map((s) => ({ s, p: s.points[nearest(s.points, hover)] })) : null;
  const hx = hoverRows ? x(hoverRows[0].p[0]) : 0;

  return (
    <div ref={wrapRef} className="cx-chart cx-mini" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        onPointerMove={(e) => move(e.clientX)}
        onPointerDown={(e) => move(e.clientX)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
      >
        <g transform={`translate(${left},${PAD.top})`}>
          {model.ticks.map((v) => (
            <g key={v}>
              <line className="cx-grid" x1={0} x2={plotW} y1={y(v)} y2={y(v)} />
              <text className="cx-axis" x={-6} y={y(v)} dy="0.32em" textAnchor="end">{fmtY(v)}</text>
            </g>
          ))}
          {refs.map((r) => (
            <g key={r.v}>
              <line className="cx-ref" x1={0} x2={plotW} y1={y(r.v)} y2={y(r.v)} />
              <text className="cx-axis" x={-6} y={y(r.v)} dy="0.32em" textAnchor="end">{r.label ?? fmtY(r.v)}</text>
            </g>
          ))}
          {model.paths.map((p) => (
            <g key={p.key}>
              {p.area && <path d={p.area} className={`cx-mini-area ${p.className || ''}`} />}
              <path d={p.d} className={`cx-overlay ${p.className || ''}`} fill="none" />
            </g>
          ))}
          {hoverRows && (
            <g className="cx-cursor" pointerEvents="none">
              <line x1={hx} x2={hx} y1={0} y2={plotH} />
              {hoverRows.map(({ s, p }) => (
                <circle key={s.key} cx={x(p[0])} cy={y(p[1])} r="4" className={`cx-dot ${s.className || ''}`} />
              ))}
            </g>
          )}
        </g>
      </svg>
      {hoverRows && (
        <div className="cx-tooltip" role="status" style={{ left: Math.min(Math.max(left + hx, 80), width - 80), top: 0, transform: 'translate(-50%, -100%)' }}>
          <span>{fmtX(hoverRows[0].p[0])}</span>
          {hoverRows.map(({ s, p }) => (
            <span key={s.key} className="cx-tip-row">
              {series.length > 1 && <i className={`cx-key ${s.className || ''}`} aria-hidden="true" />}
              {s.label ? `${s.label}: ` : ''}<strong>{fmtY(p[1])}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
