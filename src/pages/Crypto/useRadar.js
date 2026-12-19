import { useEffect, useMemo, useRef, useState } from 'react';
import { chartIsCached, fetchChart, RateLimitError } from '../../lib/crypto/api';
import { quickScore } from '../../lib/crypto/analysis';
import { coinSignals } from './signals';

// CoinGecko's keyless API allows ~5 calls a minute per IP and the page already
// spends one a minute on prices, so the radar asks for one coin every 20 s
// and waits a minute after a 429. Cached coins cost nothing and go at once.
const GAP_MS = 20_000;
const RATE_WAIT_MS = 60_000;

/** Stablecoins barely move: a buy/sell score means nothing for them. */
export function isStable(coin) {
  return coinSignals(coin.sparkline_in_7d?.price).trend === 'stable';
}

/**
 * Loads one year of history for each top-20 coin, slowly, and scores it with
 * the same signals as the detailed analysis. Histories stay in memory only.
 * Returns { scores: Map(id → { score, verdict, … }), done, total, waiting }.
 */
export default function useRadar(coins, currency, { firstId, fearGreed } = {}) {
  const [histories, setHistories] = useState(() => new Map());
  const [waiting, setWaiting] = useState(false);
  const coinsRef = useRef(coins);
  coinsRef.current = coins;

  // Sorted, so a change of order in the ranking does not restart the queue.
  const queueKey = useMemo(() => coins.filter((c) => !isStable(c)).map((c) => c.id).sort().join(','), [coins]);

  // A new currency starts over.
  useEffect(() => setHistories(new Map()), [currency]);

  useEffect(() => {
    if (!queueKey) return undefined;
    let cancelled = false;
    let timer = null;
    const ctrl = new AbortController();
    const wanted = new Set(queueKey.split(','));
    // The coin on screen first (its history is being loaded anyway), then by rank.
    const ids = coinsRef.current.map((c) => c.id).filter((id) => wanted.has(id));
    if (firstId && wanted.has(firstId)) ids.sort((a, b) => (a === firstId ? -1 : b === firstId ? 1 : 0));

    const sleep = (ms) => new Promise((resolve) => { timer = setTimeout(resolve, ms); });

    (async () => {
      for (const id of ids) {
        if (cancelled) return;
        while (!cancelled && document.visibilityState !== 'visible') await sleep(2000);
        const cached = chartIsCached(id, currency, '365');
        for (let attempt = 0; attempt < 3 && !cancelled; attempt++) {
          try {
            const data = await fetchChart(id, currency, '365', { signal: ctrl.signal });
            if (cancelled) return;
            setWaiting(false);
            setHistories((m) => new Map(m).set(id, data));
            break;
          } catch (err) {
            if (cancelled || err.name === 'AbortError') return;
            if (err instanceof RateLimitError) {
              setWaiting(true);
              await sleep(RATE_WAIT_MS);
            } else break;
          }
        }
        if (!cached) await sleep(GAP_MS);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      ctrl.abort();
    };
    // firstId only orders the first pass; changing coin must not restart the queue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueKey, currency]);

  const scores = useMemo(() => {
    const m = new Map();
    const btc = coins.find((c) => c.id === 'bitcoin');
    for (const c of coins) {
      const h = histories.get(c.id);
      if (!h) continue;
      const rel = btc && c.id !== 'bitcoin'
        && Number.isFinite(c.price_change_percentage_30d_in_currency) && Number.isFinite(btc.price_change_percentage_30d_in_currency)
        ? c.price_change_percentage_30d_in_currency - btc.price_change_percentage_30d_in_currency
        : null;
      const s = quickScore({ history: h, livePrice: c.current_price, relStrength: rel, fearGreed });
      if (s) m.set(c.id, s);
    }
    return m;
  }, [coins, histories, fearGreed]);

  const total = queueKey ? queueKey.split(',').length : 0;
  return { scores, done: Math.min(scores.size, total), total, waiting };
}
