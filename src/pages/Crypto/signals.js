/**
 * Simple statistics from a coin's 7-day hourly sparkline (CoinGecko, ~168 points).
 * They describe recent behaviour; they are NOT forecasts and the page says so.
 *
 * - upProbability: chance that the price is higher in 24 h if the last 7 days'
 *   hourly drift and volatility continued (random walk with drift:
 *   P = Φ(μ·√24 / σ)). The drift is a noisy estimate, so z is halved to pull
 *   the result towards 50 %, and it is clamped to 5–95 %.
 * - trend: direction of the last 24 h (least-squares slope of log price)
 *   compared with the normal 24 h noise (σ·√24): 'up', 'down' or 'flat'.
 * - Stablecoins (7-day range under 1 %) get 'stable' and no probability.
 */

const HORIZON_H = 24;
const SHRINK = 0.5;

// Standard normal CDF (Abramowitz–Stegun 7.1.26, error < 1.5e-7).
function phi(z) {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

function slope(ys) {
  const n = ys.length;
  const mx = (n - 1) / 2;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, i) => {
    num += (i - mx) * (y - my);
    den += (i - mx) ** 2;
  });
  return den ? num / den : 0;
}

export function coinSignals(prices) {
  const p = (prices || []).filter((v) => Number.isFinite(v) && v > 0);
  if (p.length < 48) return { upProbability: null, trend: null };

  const min = Math.min(...p);
  const max = Math.max(...p);
  if ((max - min) / ((max + min) / 2) < 0.01) return { upProbability: null, trend: 'stable' };

  const logs = p.map(Math.log);
  const returns = [];
  for (let i = 1; i < logs.length; i++) returns.push(logs[i] - logs[i - 1]);
  const mu = returns.reduce((a, b) => a + b, 0) / returns.length;
  const sigma = Math.sqrt(returns.reduce((a, r) => a + (r - mu) ** 2, 0) / (returns.length - 1));
  if (!sigma) return { upProbability: null, trend: 'stable' };

  const z = ((mu * Math.sqrt(HORIZON_H)) / sigma) * SHRINK;
  const upProbability = Math.min(0.95, Math.max(0.05, phi(z)));

  const move24 = slope(logs.slice(-HORIZON_H - 1)) * HORIZON_H;
  const noise24 = sigma * Math.sqrt(HORIZON_H);
  const ratio = move24 / noise24;
  const trend = ratio > 0.5 ? 'up' : ratio < -0.5 ? 'down' : 'flat';

  return { upProbability, trend };
}
