import { useEffect, useRef, useState } from 'react';
import { usePage } from './context';

const H = 320; const PAD = { top: 14, right: 16, bottom: 30, left: 44 };
const niceStep = (max) => { const raw = max / 4; const mag = 10 ** Math.floor(Math.log10(raw || 1)); return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw); };

/** Evolución de los puntos carrera a carrera. `series`: [{ id, name, slot, points: [{ round, race, points }] }] (máx. 5). */
const PointsChart = ({ series, label }) => {
  const { f, a } = usePage();
  const box = useRef(null);
  const [width, setWidth] = useState(700);
  const [at, setAt] = useState(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const races = series[0].points; const n = races.length;
  const top = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.points)));
  const step = niceStep(top); const max = Math.ceil(top / step) * step;
  const x = (i) => PAD.left + (n > 1 ? (i * (width - PAD.left - PAD.right)) / (n - 1) : 0);
  const y = (v) => H - PAD.bottom - (v * (H - PAD.top - PAD.bottom)) / max;
  const every = Math.ceil(n / Math.max(3, Math.floor((width - PAD.left) / 34)));
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left - PAD.left) / (width - PAD.left - PAD.right)) * (n - 1)); setAt(Math.max(0, Math.min(n - 1, i))); };
  const key = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); setAt((i) => Math.max(0, Math.min(n - 1, (i ?? (d > 0 ? -1 : n)) + d))); };
  const order = at === null ? [] : [...series].sort((p, q) => q.points[at].points - p.points[at].points);
  return (
    <div className="f1-chart">
      <ul className="f1-legend">{series.map((s) => <li key={s.id}><i className={`is-s${s.slot}`} aria-hidden="true" />{s.name}</li>)}</ul>
      <div ref={box} className="f1-plot">
        <svg width={width} height={H} role="img" aria-label={label} tabIndex={0} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
          {Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step).map((v) => <g key={v}><line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className="f1-gridline" /><text x={PAD.left - 8} y={y(v) + 4} textAnchor="end">{f.num(v)}</text></g>)}
          {races.map((r, i) => (i % every === 0 ? <text key={r.round} x={x(i)} y={H - 10} textAnchor="middle">{r.round}</text> : null))}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={H - PAD.bottom} className="f1-cross" />}
          {series.map((s) => <path key={s.id} className={`f1-line is-s${s.slot}`} d={s.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.points).toFixed(1)}`).join('')} />)}
          {series.map((s) => { const i = at ?? n - 1; return <circle key={s.id} className={`f1-dot is-s${s.slot}`} cx={x(i)} cy={y(s.points[i].points)} r="5" />; })}
        </svg>
        {at !== null && (
          <div className="f1-tip" role="status" style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}>
            <strong>{a('round', { n: races[at].round })} · {f.gp(races[at].race)}</strong>
            {order.map((s) => <span key={s.id}><i className={`is-s${s.slot}`} aria-hidden="true" />{s.name}<b>{f.num(s.points[at].points)}</b></span>)}
          </div>
        )}
      </div>
    </div>
  );
};
export default PointsChart;
