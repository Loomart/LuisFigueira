import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { fmtAxis, fmtDate, fmtDateTime, fmtPrice, fmtCompactMoney } from './format';

const PAD = { top: 16, right: 16, bottom: 28, left: 78 };

/** 1, 2, 2.5, 5 × 10^k step giving about `count` ticks. */
function niceStep(range, count) {
  const raw = range / Math.max(1, count);
  const k = Math.floor(Math.log10(raw));
  const base = 10 ** k;
  const m = raw / base;
  const nice = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
  return nice * base;
}

function linearScale(min, max, ticksWanted) {
  if (min === max) {
    const d = Math.abs(min) * 0.05 || 1;
    min -= d;
    max += d;
  }
  const pad = (max - min) * 0.06;
  let lo = min - pad;
  const hi = max + pad;
  if (min >= 0 && lo < 0) lo = 0;
  const step = niceStep(hi - lo, ticksWanted);
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) ticks.push(+v.toPrecision(12));
  return { lo, hi, ticks, step, map: (v) => (v - lo) / (hi - lo) };
}

function logScale(min, max) {
  min = Math.max(min, Number.MIN_VALUE);
  if (min === max) {
    min *= 0.95;
    max *= 1.05;
  }
  const lmin = Math.log10(min);
  const lmax = Math.log10(max);
  const pad = (lmax - lmin) * 0.06 || 0.02;
  const lo = lmin - pad;
  const hi = lmax + pad;
  const pick = (mults) => {
    const out = [];
    for (let k = Math.floor(lo); k <= Math.ceil(hi); k++) {
      for (const m of mults) {
        const v = m * 10 ** k;
        const lv = Math.log10(v);
        if (lv >= lo && lv <= hi) out.push(v);
      }
    }
    return out;
  };
  let ticks = pick([1]);
  if (ticks.length < 3) ticks = pick([1, 2, 5]);
  let step = null;
  if (ticks.length < 3) {
    // Narrow range: nice linear values still read well on a log axis.
    const vlo = 10 ** lo;
    const vhi = 10 ** hi;
    step = niceStep(vhi - vlo, 4);
    ticks = [];
    for (let v = Math.ceil(vlo / step) * step; v <= vhi; v += step) ticks.push(+v.toPrecision(12));
  }
  if (ticks.length > 8) ticks = ticks.filter((_, i) => i % Math.ceil(ticks.length / 7) === 0);
  return { lo, hi, ticks, step, map: (v) => (Math.log10(Math.max(v, Number.MIN_VALUE)) - lo) / (hi - lo) };
}

function nearestIndex(points, t) {
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] < t) lo = mid;
    else hi = mid;
  }
  return Math.abs(points[lo][0] - t) <= Math.abs(points[hi][0] - t) ? lo : hi;
}

/**
 * Line + area chart drawn in SVG with a crosshair tooltip.
 * One series, so no legend: the title above the chart names it.
 */
/**
 * `overlays` (optional): extra lines drawn over the price, [{ key, points, className }],
 * and `band`: { upper, lower } shaded area (Bollinger). Only the part inside the
 * chart's time window is drawn; they join the y scale so they never get cut.
 */
export default function PriceChart({ points, days, locale, currency, money = true, log = false, trend = 'up', label, height: heightProp, overlays = null, band = null }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState(null);
  const gradId = useId().replace(/:/g, '');

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Drop the cursor when the data changes (another coin, range or metric).
  useEffect(() => setHover(null), [points]);

  const compact = width < 520;
  const height = heightProp || (compact ? 260 : 320);
  const plotH = height - PAD.top - PAD.bottom;

  const model = useMemo(() => {
    const valid = (points || []).filter((p) => Number.isFinite(p[1]) && (!log || p[1] > 0));
    if (valid.length < 2) return null;
    let min = Infinity;
    let max = -Infinity;
    for (const [, v] of valid) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const tStart = valid[0][0];
    const tEnd = valid[valid.length - 1][0];
    const inWindow = (list) => (list || []).filter(([t, v]) => t >= tStart && t <= tEnd && Number.isFinite(v) && (!log || v > 0));
    const lines = (overlays || []).map((o) => ({ ...o, points: inWindow(o.points) })).filter((o) => o.points.length > 1);
    const bandUp = band ? inWindow(band.upper) : [];
    const bandLo = band ? inWindow(band.lower) : [];
    for (const list of [...lines.map((o) => o.points), bandUp, bandLo]) {
      for (const [, v] of list) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    const y = log ? logScale(min, max) : linearScale(min, max, compact ? 4 : 5);
    const yLabels = y.ticks.map((v) => fmtAxis(v, locale, currency, { step: y.step }));
    // Room for the longest y label (11px tabular digits ≈ 6.5px each).
    const left = Math.min(120, Math.max(44, Math.max(...yLabels.map((l) => l.length)) * 6.5 + 14));
    const pad = { ...PAD, right: compact ? 10 : PAD.right, left };
    const plotW = width - pad.left - pad.right;
    const t0 = valid[0][0];
    const t1 = valid[valid.length - 1][0];
    const xOf = (t) => ((t - t0) / (t1 - t0 || 1)) * plotW;
    const yOf = (v) => plotH - y.map(v) * plotH;
    let line = '';
    valid.forEach(([t, v], i) => {
      line += `${i ? 'L' : 'M'}${xOf(t).toFixed(1)},${yOf(v).toFixed(1)}`;
    });
    const area = `${line}L${plotW.toFixed(1)},${plotH}L0,${plotH}Z`;
    const pathOf = (list) => list.map(([t, v], i) => `${i ? 'L' : 'M'}${xOf(t).toFixed(1)},${yOf(v).toFixed(1)}`).join('');
    const overlayPaths = lines.map((o) => ({ key: o.key, className: o.className, d: pathOf(o.points) }));
    const bandPath = bandUp.length > 1 && bandLo.length > 1 ? `${pathOf(bandUp)}${pathOf([...bandLo].reverse()).replace(/^M/, 'L')}Z` : null;
    const xTickCount = compact ? 3 : 6;
    const xTicks = Array.from({ length: xTickCount }, (_, i) => t0 + ((t1 - t0) * (i + 0.5)) / xTickCount);
    return { valid, y, yLabels, pad, plotW, xOf, yOf, line, area, xTicks, t0, t1, overlayPaths, bandPath, lines };
  }, [points, log, width, plotH, compact, locale, currency, overlays, band]);

  if (!model) return <div ref={wrapRef} className="cx-chart cx-chart-empty" />;

  const { pad, plotW } = model;
  const color = trend === 'down' ? 'var(--cx-down)' : 'var(--cx-up)';
  const fmtValue = (v) => (money ? fmtPrice(v, locale, currency) : fmtCompactMoney(v, locale, currency));

  const moveTo = (clientX) => {
    const rect = wrapRef.current.getBoundingClientRect();
    const x = Math.min(Math.max(clientX - rect.left - pad.left, 0), plotW);
    const t = model.t0 + (x / plotW) * (model.t1 - model.t0);
    setHover(nearestIndex(model.valid, t));
  };

  const onKey = (e) => {
    const n = model.valid.length;
    const stepSize = Math.max(1, Math.round(n / 60));
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setHover((h) => {
        const cur = h ?? (e.key === 'ArrowLeft' ? n : -1);
        return Math.min(n - 1, Math.max(0, cur + (e.key === 'ArrowRight' ? stepSize : -stepSize)));
      });
    } else if (e.key === 'Home') setHover(0);
    else if (e.key === 'End') setHover(n - 1);
    else if (e.key === 'Escape') setHover(null);
  };

  const hp = hover != null ? model.valid[hover] : null;
  const hx = hp ? model.xOf(hp[0]) : 0;
  const hy = hp ? model.yOf(hp[1]) : 0;
  const tipLeft = hp ? Math.min(Math.max(pad.left + hx, 70), width - 70) : 0;
  const tipBelow = hp && hy < 70;

  return (
    <div ref={wrapRef} className="cx-chart" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerMove={(e) => moveTo(e.clientX)}
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
        onBlur={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform={`translate(${pad.left},${pad.top})`}>
          {model.y.ticks.map((v, i) => {
            const y = model.yOf(v);
            return (
              <g key={v}>
                <line className="cx-grid" x1={0} x2={plotW} y1={y} y2={y} />
                <text className="cx-axis" x={-8} y={y} dy="0.32em" textAnchor="end">
                  {model.yLabels[i]}
                </text>
              </g>
            );
          })}
          {model.xTicks.map((t) => (
            <text key={t} className="cx-axis" x={model.xOf(t)} y={plotH + 20} textAnchor="middle">
              {fmtDate(t, locale, days)}
            </text>
          ))}
          {model.bandPath ? <path d={model.bandPath} className="cx-band" /> : <path d={model.area} fill={`url(#${gradId})`} />}
          {model.overlayPaths.map((o) => (
            <path key={o.key} d={o.d} className={`cx-overlay ${o.className || ''}`} fill="none" />
          ))}
          <path d={model.line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {hp && (
            <g className="cx-cursor" pointerEvents="none">
              <line x1={hx} x2={hx} y1={0} y2={plotH} />
              <circle cx={hx} cy={hy} r="5" fill={color} />
            </g>
          )}
        </g>
      </svg>
      {hp && (
        <div
          className="cx-tooltip"
          role="status"
          style={{ left: tipLeft, top: tipBelow ? pad.top + hy + 14 : pad.top + hy - 14, transform: `translate(-50%, ${tipBelow ? '0' : '-100%'})` }}
        >
          <strong>{fmtValue(hp[1])}</strong>
          <span>{fmtDateTime(hp[0], locale, days)}</span>
          {model.lines.map((o) => {
            const k = nearestIndex(o.points, hp[0]);
            const p = o.points[k];
            if (!o.label || Math.abs(p[0] - hp[0]) > 1.5 * 86400_000) return null;
            return (
              <span key={o.key} className="cx-tip-row">
                <i className={`cx-key ${o.className || ''}`} aria-hidden="true" />
                {o.label}: {fmtValue(p[1])}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
