/**
 * Buy / sell analysis for one coin, computed in the browser from one year of
 * daily history (CoinGecko `market_chart?days=365`) plus market context.
 *
 * Everything here is plain statistics on past data. The page says so: it is a
 * reading aid, not a forecast or financial advice.
 *
 * Main pieces:
 * - toDaily(): one close (and volume) per UTC day.
 * - indicators(): SMA 20/50/200, EMA 12/26, MACD, RSI 14, Bollinger 20·2σ.
 * - factorsAt(): each signal as a score in [-1, 1] with its weight. Groups:
 *   trend, momentum, value and sentiment. The composite is their weighted mean.
 * - backtest(): runs the technical part of the score day by day over the past
 *   year and reports how its buy / sell calls did (no fees, in-sample).
 * - scenarios(): price ranges and touch odds from recent volatility.
 * - levels(): support / resistance from swing highs and lows.
 */

const DAY = 86400_000;

export const VERDICTS = [
  { key: 'strongBuy', min: 35 },
  { key: 'buy', min: 12 },
  { key: 'hold', min: -12 },
  { key: 'sell', min: -35 },
  { key: 'strongSell', min: -Infinity },
];

export function verdictOf(score) {
  return VERDICTS.find((v) => score >= v.min).key;
}

const clamp = (x, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, x));
const last = (a) => a[a.length - 1];

/** Standard normal CDF (Abramowitz–Stegun 7.1.26). */
export function phi(z) {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/* ---------- Series ---------- */

/** One point per UTC day (the last one of that day). Returns { t, close, vol }. */
export function toDaily(prices = [], volumes = []) {
  const byDay = new Map();
  for (const [t, v] of prices) {
    if (!Number.isFinite(v) || v <= 0) continue;
    const d = Math.floor(t / DAY);
    byDay.set(d, { t, close: v, vol: null });
  }
  for (const [t, v] of volumes) {
    const row = byDay.get(Math.floor(t / DAY));
    if (row && Number.isFinite(v)) row.vol = v;
  }
  const days = [...byDay.keys()].sort((a, b) => a - b);
  const rows = days.map((d) => byDay.get(d));
  return {
    t: rows.map((r) => r.t),
    close: rows.map((r) => r.close),
    vol: rows.map((r) => r.vol),
  };
}

export function sma(a, n) {
  const out = new Array(a.length).fill(null);
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i];
    if (i >= n) sum -= a[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}

export function ema(a, n) {
  const out = new Array(a.length).fill(null);
  if (a.length < n) return out;
  const k = 2 / (n + 1);
  let e = a.slice(0, n).reduce((s, v) => s + v, 0) / n;
  out[n - 1] = e;
  for (let i = n; i < a.length; i++) {
    e = a[i] * k + e * (1 - k);
    out[i] = e;
  }
  return out;
}

/** Wilder's RSI. */
export function rsi(a, n = 14) {
  const out = new Array(a.length).fill(null);
  if (a.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = a[i] - a[i - 1];
    if (d > 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  out[n] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = n + 1; i < a.length; i++) {
    const d = a[i] - a[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

function stdev(a) {
  if (a.length < 2) return 0;
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}

function logReturns(a) {
  const r = [];
  for (let i = 1; i < a.length; i++) r.push(Math.log(a[i] / a[i - 1]));
  return r;
}

export function indicators(close) {
  const n = close.length;
  const sma20 = sma(close, 20);
  const sma50 = sma(close, 50);
  const sma200 = sma(close, 200);
  const e12 = ema(close, 12);
  const e26 = ema(close, 26);
  const macd = close.map((_, i) => (e12[i] != null && e26[i] != null ? e12[i] - e26[i] : null));
  const firstMacd = macd.findIndex((v) => v != null);
  const signalPart = firstMacd >= 0 ? ema(macd.slice(firstMacd), 9) : [];
  const signal = close.map((_, i) => (i >= firstMacd && firstMacd >= 0 ? signalPart[i - firstMacd] : null));
  const hist = close.map((_, i) => (macd[i] != null && signal[i] != null ? macd[i] - signal[i] : null));
  const rsi14 = rsi(close, 14);
  const upper = new Array(n).fill(null);
  const lower = new Array(n).fill(null);
  for (let i = 19; i < n; i++) {
    const sd = stdev(close.slice(i - 19, i + 1));
    upper[i] = sma20[i] + 2 * sd;
    lower[i] = sma20[i] - 2 * sd;
  }
  const rets = logReturns(close);
  // Daily volatility over the 30 days before each point (rets[i-1] is the move into day i).
  const vol30 = new Array(n).fill(null);
  for (let i = 30; i < n; i++) vol30[i] = stdev(rets.slice(i - 30, i));
  return { sma20, sma50, sma200, macd, signal, hist, rsi14, upper, lower, vol30 };
}

/* ---------- Factors ---------- */

/** Score of RSI: oversold is a buy, overbought a sell, in between it follows momentum mildly. */
function rsiScore(r) {
  if (r < 30) return clamp(0.5 + (30 - r) / 30, 0, 1);
  if (r > 70) return -clamp(0.5 + (r - 70) / 30, 0, 1);
  return (r - 50) / 40;
}

/** Price / SMA200 (the "Mayer multiple"): far above is stretched, far below is cheap. */
function valueScore(m) {
  if (m > 1.4) return -clamp((m - 1.4) / 1.0, 0, 1);
  if (m < 0.9) return clamp((0.9 - m) / 0.3, 0, 1);
  return 0;
}

/**
 * All factors at day i. `extra` holds live-only inputs (relative strength vs
 * BTC in points, Fear & Greed 0–100); the backtest leaves it empty.
 * Each factor: { key, group, weight, score, value }.
 */
export function factorsAt(d, ind, i, extra = {}) {
  const p = d.close[i];
  const out = [];
  const add = (key, group, weight, score, value) => {
    if (score != null && Number.isFinite(score)) out.push({ key, group, weight, score: clamp(score), value });
  };
  const sd = ind.vol30[i];

  // Trend
  if (ind.sma200[i] != null) {
    const gap = p / ind.sma200[i] - 1;
    add('aboveSma200', 'trend', 1.5, gap / 0.15, gap * 100);
  }
  if (ind.sma50[i] != null && ind.sma200[i] != null) {
    const gap = ind.sma50[i] / ind.sma200[i] - 1;
    add('cross', 'trend', 1, Math.sign(gap) * Math.max(0.35, Math.min(1, Math.abs(gap) / 0.05)), gap * 100);
  }
  if (ind.sma50[i] != null && ind.sma200[i] == null) {
    const gap = p / ind.sma50[i] - 1;
    add('aboveSma50', 'trend', 1, gap / 0.1, gap * 100);
  }
  if (ind.hist[i] != null && sd) {
    add('macd', 'trend', 1, ind.hist[i] / (p * sd * 0.5), ind.hist[i]);
  }

  // Momentum
  if (i >= 30 && sd) {
    const r30 = Math.log(p / d.close[i - 30]);
    add('momentum30', 'momentum', 1, r30 / (sd * Math.sqrt(30)) / 1.5, (Math.exp(r30) - 1) * 100);
  }
  if (ind.rsi14[i] != null) add('rsi', 'momentum', 1, rsiScore(ind.rsi14[i]), ind.rsi14[i]);
  if (i >= 30 && d.vol[i] != null) {
    const v7 = d.vol.slice(i - 6, i + 1).filter(Number.isFinite);
    const v30 = d.vol.slice(i - 29, i + 1).filter(Number.isFinite);
    if (v7.length >= 5 && v30.length >= 20) {
      const ratio = v7.reduce((s, v) => s + v, 0) / v7.length / (v30.reduce((s, v) => s + v, 0) / v30.length);
      const dir = Math.sign(p - d.close[i - 7]);
      add('volume', 'momentum', 0.5, dir * clamp((ratio - 0.9) / 0.5, 0, 1), ratio);
    }
  }
  if (extra.relStrength != null) add('relStrength', 'momentum', 0.75, extra.relStrength / 20, extra.relStrength);

  // Value / mean reversion
  if (ind.sma200[i] != null) {
    const m = p / ind.sma200[i];
    add('mayer', 'value', 1, valueScore(m), m);
  }
  if (ind.upper[i] != null) {
    const pb = (p - ind.lower[i]) / (ind.upper[i] - ind.lower[i] || 1);
    const s = pb > 1 ? -clamp(0.4 + (pb - 1) * 2, 0, 1) : pb < 0 ? clamp(0.4 - pb * 2, 0, 1) : 0;
    add('bollinger', 'value', 0.5, s, pb * 100);
  }

  // Sentiment (contrarian: extreme fear has often been a better time to buy than extreme greed)
  if (extra.fearGreed != null) add('fearGreed', 'sentiment', 0.75, (50 - extra.fearGreed) / 40, extra.fearGreed);

  return out;
}

export function composite(factors) {
  const wsum = factors.reduce((s, f) => s + f.weight, 0);
  if (!wsum) return { score: 0, agreement: 0 };
  const raw = factors.reduce((s, f) => s + f.weight * f.score, 0);
  const abs = factors.reduce((s, f) => s + f.weight * Math.abs(f.score), 0);
  return { score: Math.round((raw / wsum) * 100), agreement: abs ? Math.abs(raw) / abs : 0 };
}

export function groupScores(factors) {
  const groups = {};
  for (const f of factors) {
    const g = (groups[f.group] ||= { w: 0, s: 0 });
    g.w += f.weight;
    g.s += f.weight * f.score;
  }
  return Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, Math.round((g.s / g.w) * 100)]));
}

/* ---------- Backtest ---------- */

const ENTER = 12;
const EXIT = -12;
const HORIZON = 14;

/**
 * Runs the technical score over the year: be in the coin after a buy call
 * (score ≥ 12), go to cash after a sell call (score ≤ −12), keep the last
 * position in between. Compares with simply holding.
 */
export function backtest(d, ind) {
  const start = 50;
  const n = d.close.length;
  if (n - start < 60) return null;
  const scores = [];
  for (let i = start; i < n; i++) scores.push({ t: d.t[i], score: composite(factorsAt(d, ind, i)).score });

  let inMarket = scores[0].score >= ENTER;
  let eq = 1;
  let peak = 1;
  let mdd = 0;
  let trades = inMarket ? 1 : 0;
  let daysIn = 0;
  const equity = [[d.t[start], 1]];
  const hold = [[d.t[start], 1]];
  let hPeak = 1;
  let hMdd = 0;
  for (let k = 1; k < scores.length; k++) {
    const i = start + k;
    const r = d.close[i] / d.close[i - 1];
    if (inMarket) {
      eq *= r;
      daysIn++;
    }
    peak = Math.max(peak, eq);
    mdd = Math.min(mdd, eq / peak - 1);
    const h = d.close[i] / d.close[start];
    hPeak = Math.max(hPeak, h);
    hMdd = Math.min(hMdd, h / hPeak - 1);
    equity.push([d.t[i], eq]);
    hold.push([d.t[i], h]);
    const s = scores[k].score;
    if (!inMarket && s >= ENTER) {
      inMarket = true;
      trades++;
    } else if (inMarket && s <= EXIT) inMarket = false;
  }

  // Hit rate: after a buy call, was the price higher HORIZON days later? After a sell call, lower?
  let buyN = 0;
  let buyHit = 0;
  let sellN = 0;
  let sellHit = 0;
  let upN = 0;
  let allN = 0;
  let buyRet = 0;
  let sellRet = 0;
  for (let k = 0; k < scores.length; k++) {
    const i = start + k;
    if (i + HORIZON >= n) break;
    const fwd = d.close[i + HORIZON] / d.close[i] - 1;
    allN++;
    if (fwd > 0) upN++;
    if (scores[k].score >= ENTER) {
      buyN++;
      buyRet += fwd;
      if (fwd > 0) buyHit++;
    } else if (scores[k].score <= EXIT) {
      sellN++;
      sellRet += fwd;
      if (fwd < 0) sellHit++;
    }
  }

  return {
    from: d.t[start],
    horizon: HORIZON,
    scores,
    equity,
    hold,
    strategyReturn: (eq - 1) * 100,
    holdReturn: (last(hold)[1] - 1) * 100,
    strategyDrawdown: mdd * 100,
    holdDrawdown: hMdd * 100,
    exposure: (daysIn / (scores.length - 1)) * 100,
    trades,
    buy: { n: buyN, hitRate: buyN ? (buyHit / buyN) * 100 : null, avg: buyN ? (buyRet / buyN) * 100 : null },
    sell: { n: sellN, hitRate: sellN ? (sellHit / sellN) * 100 : null, avg: sellN ? (sellRet / sellN) * 100 : null },
    baseUp: allN ? (upN / allN) * 100 : null,
  };
}

/* ---------- Risk, scenarios, levels ---------- */

export function riskStats(d) {
  const c = d.close;
  const rets = logReturns(c);
  const r30 = rets.slice(-30);
  const sdDaily = stdev(r30);
  const sdYear = stdev(rets);
  const meanYear = rets.reduce((s, v) => s + v, 0) / (rets.length || 1);
  const down = rets.filter((r) => r < 0);
  const downDev = Math.sqrt(down.reduce((s, r) => s + r * r, 0) / (rets.length || 1));
  let peak = c[0];
  let mdd = 0;
  for (const v of c) {
    peak = Math.max(peak, v);
    mdd = Math.min(mdd, v / peak - 1);
  }
  const hi = Math.max(...c);
  const lo = Math.min(...c);
  const sorted = [...rets].sort((a, b) => a - b);
  const var95 = sorted.length ? sorted[Math.floor(sorted.length * 0.05)] : null;
  return {
    volDaily: sdDaily,
    volAnnual: sdDaily * Math.sqrt(365) * 100,
    sharpe: sdYear ? (meanYear / sdYear) * Math.sqrt(365) : null,
    sortino: downDev ? (meanYear / downDev) * Math.sqrt(365) : null,
    maxDrawdown: mdd * 100,
    fromHigh: (last(c) / hi - 1) * 100,
    fromLow: (last(c) / lo - 1) * 100,
    high: hi,
    low: lo,
    var95: var95 != null ? (Math.exp(var95) - 1) * 100 : null,
    upDays: rets.length ? (rets.filter((r) => r > 0).length / rets.length) * 100 : null,
  };
}

/**
 * Price ranges in `days` days if the price kept moving like the last 30 days
 * with no drift (log-normal), and the odds of touching ±move on the way
 * (reflection principle: P ≈ 2·Φ(−a / σ√h)).
 */
export function scenarios(price, volDaily, days, move = 0.1) {
  if (!volDaily || !price) return null;
  const s = volDaily * Math.sqrt(days);
  return {
    days,
    p68: [price * Math.exp(-s), price * Math.exp(s)],
    p95: [price * Math.exp(-1.96 * s), price * Math.exp(1.96 * s)],
    touchUp: Math.min(1, 2 * phi(-Math.log(1 + move) / s)) * 100,
    touchDown: Math.min(1, 2 * phi(Math.log(1 - move) / s)) * 100,
  };
}

/** Swing highs / lows (5 days each side) grouped into levels; nearest below and above the price. */
export function levels(d, volDaily) {
  const c = d.close;
  const n = c.length;
  const W = 5;
  const pivots = [];
  for (let i = W; i < n - W; i++) {
    const win = c.slice(i - W, i + W + 1);
    if (c[i] === Math.max(...win)) pivots.push(c[i]);
    else if (c[i] === Math.min(...win)) pivots.push(c[i]);
  }
  const tol = Math.max(0.015, (volDaily || 0.02) * 1.5);
  const clusters = [];
  for (const v of pivots.sort((a, b) => a - b)) {
    const cl = last(clusters);
    if (cl && v / cl.avg - 1 < tol) {
      cl.sum += v;
      cl.n++;
      cl.avg = cl.sum / cl.n;
    } else clusters.push({ sum: v, n: 1, avg: v });
  }
  const p = last(c);
  const below = clusters.filter((cl) => cl.avg < p * (1 - tol / 3)).sort((a, b) => b.avg - a.avg);
  const above = clusters.filter((cl) => cl.avg > p * (1 + tol / 3)).sort((a, b) => a.avg - b.avg);
  const support = below[0] ? { price: below[0].avg, touches: below[0].n } : { price: Math.min(...c), touches: 1 };
  const resistance = above[0] ? { price: above[0].avg, touches: above[0].n } : null;
  const reward = resistance ? resistance.price - p : null;
  const risk = p - support.price;
  return { support, resistance, rewardRisk: reward != null && risk > 0 ? reward / risk : null };
}

/* ---------- Buying plans ---------- */

/**
 * Three ways of putting money in over the backtest window, with 1 unit per
 * period (the page scales it):
 * - lump: everything on the first day;
 * - dca: the same amount every `every` days;
 * - smart: like dca, but 1.5× when the score says buy and 0.5× when it says sell.
 * Returns { invested, value, ret } for each.
 */
export function buyingPlans(d, scores, every) {
  if (!scores?.length) return null;
  const start = d.t.indexOf(scores[0].t);
  if (start < 0) return null;
  const n = d.close.length;
  const last = d.close[n - 1];
  let periods = 0;
  const dca = { invested: 0, units: 0 };
  const smart = { invested: 0, units: 0 };
  for (let i = start, k = 0; i < n; i += every, k += every) {
    periods++;
    const p = d.close[i];
    dca.invested += 1;
    dca.units += 1 / p;
    const s = scores[k]?.score ?? 0;
    const amt = s >= ENTER ? 1.5 : s <= EXIT ? 0.5 : 1;
    smart.invested += amt;
    smart.units += amt / p;
  }
  const lump = { invested: periods, units: periods / d.close[start] };
  const out = (x) => ({ invested: x.invested, value: x.units * last, ret: (x.units * last / x.invested - 1) * 100 });
  return { every, periods, from: d.t[start], lump: out(lump), dca: out(dca), smart: out(smart) };
}

/** Light version for the radar: the score only, no backtest. */
export function quickScore({ history, livePrice, relStrength = null, fearGreed = null }) {
  const d = toDaily(history?.prices, history?.volumes);
  if (d.close.length < 60) return null;
  if (livePrice) d.close[d.close.length - 1] = livePrice;
  const ind = indicators(d.close);
  const i = d.close.length - 1;
  const factors = factorsAt(d, ind, i, { relStrength, fearGreed });
  const { score, agreement } = composite(factors);
  return { score, verdict: verdictOf(score), agreement, groups: groupScores(factors), rsi: ind.rsi14[i] };
}

/* ---------- Everything together ---------- */

/**
 * Full analysis. `history` = { prices, volumes } from fetchChart(…, '365');
 * `livePrice` replaces the last close so it matches the price on screen.
 */
export function analyze({ history, livePrice, relStrength = null, fearGreed = null }) {
  const d = toDaily(history?.prices, history?.volumes);
  if (d.close.length < 60) return null;
  if (livePrice) d.close[d.close.length - 1] = livePrice;
  const ind = indicators(d.close);
  const i = d.close.length - 1;
  const factors = factorsAt(d, ind, i, { relStrength, fearGreed });
  const { score, agreement } = composite(factors);
  const risk = riskStats(d);
  const bt = backtest(d, ind);
  return {
    days: d.close.length,
    price: d.close[i],
    score,
    verdict: verdictOf(score),
    agreement,
    groups: groupScores(factors),
    factors,
    rsi: d.t.map((t, k) => [t, ind.rsi14[k]]).filter((p) => p[1] != null).slice(-90),
    overlays: {
      sma50: d.t.map((t, k) => [t, ind.sma50[k]]).filter((p) => p[1] != null),
      sma200: d.t.map((t, k) => [t, ind.sma200[k]]).filter((p) => p[1] != null),
      upper: d.t.map((t, k) => [t, ind.upper[k]]).filter((p) => p[1] != null),
      lower: d.t.map((t, k) => [t, ind.lower[k]]).filter((p) => p[1] != null),
    },
    sma50: ind.sma50[i],
    sma200: ind.sma200[i],
    risk,
    levels: levels(d, risk.volDaily),
    scenarios: [scenarios(d.close[i], risk.volDaily, 7), scenarios(d.close[i], risk.volDaily, 30)],
    backtest: bt,
    plans: bt ? { weekly: buyingPlans(d, bt.scores, 7), monthly: buyingPlans(d, bt.scores, 30) } : null,
  };
}
