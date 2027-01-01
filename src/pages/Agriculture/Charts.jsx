import { useEffect, useRef, useState } from 'react';

const useWidth = (initial = 600) => {
  const ref = useRef(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
};

const niceStep = (raw) => {
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || raw;
};

/** Barra con el extremo de datos redondeado, apoyada en la base. */
const bar = (x, y, w, h, r = 4) => {
  const k = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + k}Q${x},${y} ${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${y + h}Z`;
};

const Tip = ({ x, width, children }) => (
  <div className="ag-tip" role="status" style={{ left: Math.min(Math.max(x, 90), width - 90) }}>{children}</div>
);

/** Reparto de los resultados simulados: pérdidas a la izquierda de cero, ganancias a la derecha. */
export function Histogram({ bins, marks, fmt, label, describe }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const H = 210; const top = 34; const bottom = 24;
  const from = bins[0].from; const to = bins[bins.length - 1].to;
  const x = (v) => ((Math.min(Math.max(v, from), to) - from) / (to - from)) * (width - 2) + 1;
  const max = Math.max(...bins.map((b) => b.share));
  const plotH = H - top - bottom;
  const step = niceStep((to - from) / Math.max(2, Math.floor(width / 95)));
  const ticks = [];
  for (let v = Math.ceil(from / step) * step; v <= to + 1e-9; v += step) ticks.push(Math.abs(v) < 1e-9 ? 0 : v);
  return (
    <div className="ag-chart" ref={ref}>
      <svg width={width} height={H} role="img" aria-label={label} onPointerLeave={() => setHover(null)}>
        {bins.map((b, i) => {
          const h = (b.share / max) * plotH;
          const bx = x(b.from) + 1; const bw = Math.max(1, x(b.to) - x(b.from) - 2);
          return (
            <g key={b.from} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <rect x={bx - 1} y={top} width={bw + 2} height={plotH} fill="transparent" />
              {h > 0 && <path d={bar(bx, top + plotH - h, bw, h)} className={`${b.to <= 1e-9 ? 'ag-neg' : 'ag-pos'} ${hover === i ? 'is-on' : ''}`} />}
            </g>
          );
        })}
        <line x1={0} x2={width} y1={top + plotH} y2={top + plotH} className="ag-axis" />
        {marks.map((m) => (
          <g key={m.label} pointerEvents="none">
            <line x1={x(m.v)} x2={x(m.v)} y1={18} y2={top + plotH} className="ag-mark" />
            <text x={Math.min(Math.max(x(m.v), 26), width - 26)} y={12} textAnchor="middle">{m.label}</text>
          </g>
        ))}
        {ticks.map((v) => (
          <text key={v} x={Math.min(Math.max(x(v), 22), width - 22)} y={H - 6} textAnchor="middle">{fmt(v)}</text>
        ))}
      </svg>
      {hover !== null && <Tip x={(x(bins[hover].from) + x(bins[hover].to)) / 2} width={width}>{describe(bins[hover])}</Tip>}
    </div>
  );
}

/** Doce barras, una por mes, con la cifra encima cuando cabe. */
export function MonthBars({ values, months, fmt, label, className = 'ag-blue' }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const H = 170; const top = 22; const bottom = 22;
  const max = Math.max(...values, 1e-9);
  const slot = width / 12;
  const bw = Math.min(34, slot - 4);
  const plotH = H - top - bottom;
  return (
    <div className="ag-chart" ref={ref}>
      <svg width={width} height={H} role="img" aria-label={label} onPointerLeave={() => setHover(null)}>
        {values.map((v, i) => {
          const h = (v / max) * plotH; const bx = i * slot + (slot - bw) / 2;
          return (
            <g key={months[i]} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
              {h > 0.5 && <path d={bar(bx, top + plotH - h, bw, h)} className={`${className} ${hover === i ? 'is-on' : ''}`} />}
              {h > 0.5 && slot > 44 && <text x={i * slot + slot / 2} y={top + plotH - h - 5} textAnchor="middle">{fmt(v)}</text>}
              <text x={i * slot + slot / 2} y={H - 6} textAnchor="middle">{slot < 30 ? months[i].slice(0, 1).toUpperCase() : months[i]}</text>
            </g>
          );
        })}
        <line x1={0} x2={width} y1={top + plotH} y2={top + plotH} className="ag-axis" />
      </svg>
      {hover !== null && <Tip x={hover * slot + slot / 2} width={width}>{months[hover]}: <strong>{fmt(values[hover])}</strong></Tip>}
    </div>
  );
}

/** Puntos acumulados de una plantación, año a año: mediana y franja del 80 % de los casos. */
export function PathChart({ path, invest, fmt, label, yearLabel, describe }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const H = 230; const top = 12; const bottom = 26; const left = 82;
  const rows = [{ year: 0, p10: -invest, p50: -invest, p90: -invest }, ...path];
  const lo = Math.min(0, ...rows.map((r) => r.p10)); const hi = Math.max(0, ...rows.map((r) => r.p90));
  const last = rows.length - 1;
  const x = (y) => left + (y / last) * (width - left - 8);
  const y = (v) => top + ((hi - v) / (hi - lo || 1)) * (H - top - bottom);
  const line = (k) => rows.map((r, i) => `${i ? 'L' : 'M'}${x(r.year).toFixed(1)},${y(r[k]).toFixed(1)}`).join('');
  const band = `${line('p90')}${[...rows].reverse().map((r) => `L${x(r.year).toFixed(1)},${y(r.p10).toFixed(1)}`).join('')}Z`;
  const step = niceStep((hi - lo) / 4);
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(Math.abs(v) < 1e-9 ? 0 : v);
  const move = (e) => {
    const px = e.clientX - ref.current.getBoundingClientRect().left;
    setHover(Math.min(last, Math.max(0, Math.round(((px - left) / (width - left - 8)) * last))));
  };
  return (
    <div className="ag-chart" ref={ref}>
      <svg width={width} height={H} role="img" aria-label={label} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={left} x2={width - 8} y1={y(v)} y2={y(v)} className={v === 0 ? 'ag-axis' : 'ag-grid'} />
            <text x={left - 8} y={y(v)} dy="0.32em" textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        <path d={band} className="ag-band" />
        <path d={line('p50')} className="ag-line" />
        {rows.filter((r) => r.year % 5 === 0).map((r) => <text key={r.year} x={Math.min(x(r.year), width - 24)} y={H - 6} textAnchor="middle">{`${yearLabel} ${r.year}`}</text>)}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={top} y2={H - bottom} className="ag-mark" />
            <circle cx={x(hover)} cy={y(rows[hover].p50)} r="5" className="ag-dot" />
          </g>
        )}
      </svg>
      {hover !== null && <Tip x={x(hover)} width={width}>{describe(rows[hover])}</Tip>}
    </div>
  );
}
