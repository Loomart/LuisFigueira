/**
 * Crypto data clients (browser only, no keys).
 *
 * - Prices, market data and history: CoinGecko keyless public API
 *   (https://docs.coingecko.com/docs/keyless-public-api). It shares a small
 *   per-IP pool (~5 calls/min), so every call goes through a cache and callers
 *   refresh slowly.
 * - News: cryptocurrency.cv free news API (no key, CORS enabled).
 *
 * Any new origin here must also be added to `connect-src` in vercel.json.
 */

const COINGECKO = 'https://api.coingecko.com/api/v3';
const NEWS = 'https://cryptocurrency.cv/api';

export class RateLimitError extends Error {
  constructor() {
    super('rate-limited');
    this.name = 'RateLimitError';
  }
}

const cache = new Map(); // key -> { at, data }
const inflight = new Map(); // key -> Promise

async function getJson(url, { ttl = 0, signal, timeout = 15000 } = {}) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttl) return hit.data;
  if (inflight.has(url)) return inflight.get(url);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort);

  const p = (async () => {
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } });
      if (res.status === 429) throw new RateLimitError();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      cache.set(url, { at: Date.now(), data });
      return data;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      inflight.delete(url);
    }
  })();
  inflight.set(url, p);
  return p;
}

/** Last cached value for a URL, whatever its age (used to keep showing data after a 429). */
function stale(url) {
  return cache.get(url)?.data;
}

export function marketsUrl(currency) {
  const q = new URLSearchParams({
    vs_currency: currency,
    order: 'market_cap_desc',
    per_page: '20',
    page: '1',
    sparkline: 'true',
    price_change_percentage: '1h,24h,7d,30d,1y',
  });
  return `${COINGECKO}/coins/markets?${q}`;
}

/** Top 20 coins by market cap, with 7-day sparkline. */
export async function fetchMarkets(currency, { signal } = {}) {
  const url = marketsUrl(currency);
  try {
    return await getJson(url, { ttl: 55_000, signal });
  } catch (err) {
    const old = stale(url);
    if (old && err.name !== 'AbortError') return old;
    throw err;
  }
}

/** Chart TTL: short ranges change faster. */
function chartTtl(days) {
  if (days === '1') return 2 * 60_000;
  if (days === '7') return 5 * 60_000;
  return 15 * 60_000;
}

/**
 * Price / market cap / volume history.
 * Returns { prices, caps, volumes } as arrays of [timestampMs, value].
 * `days` = '1' | '7' | '30' | '90' | '365' | 'max'. If the keyless API refuses
 * the full history it falls back to one year and sets `limited`.
 */
export async function fetchChart(id, currency, days, { signal } = {}) {
  const url = `${COINGECKO}/coins/${encodeURIComponent(id)}/market_chart?vs_currency=${currency}&days=${days}`;
  try {
    const d = await getJson(url, { ttl: chartTtl(days), signal });
    return { prices: d.prices || [], caps: d.market_caps || [], volumes: d.total_volumes || [], limited: false };
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    const old = stale(url);
    if (old) return { prices: old.prices || [], caps: old.market_caps || [], volumes: old.total_volumes || [], limited: false };
    if (days === 'max' && !(err instanceof RateLimitError)) {
      const r = await fetchChart(id, currency, '365', { signal });
      return { ...r, limited: true };
    }
    throw err;
  }
}

/* ---------- News ---------- */

const NON_CRYPTO_CATEGORIES = new Set(['mainstream', 'geopolitical', 'politics', 'world', 'business', 'tech', 'technology', 'science', 'sports']);
const CRYPTO_WORDS = /\b(crypto\w*|bitcoin|btc|ether(eum)?|eth|blockchain|token\w*|stablecoin\w*|defi|nft\w*|web3|altcoin\w*|solana|xrp|ripple|binance|bnb|coinbase|dogecoin|doge|cardano|tron|usdt|usdc|tether|on-?chain)\b/i;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", nbsp: ' ' };
export function decodeEntities(s = '') {
  return String(s)
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
      if (e[0] === '#') {
        const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/<[^>]*>/g, '')
    .trim();
}

function safeHttpUrl(u) {
  try {
    const url = new URL(decodeEntities(u));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function normalizeArticles(list, { strict }) {
  const seen = new Set();
  const out = [];
  for (const a of list || []) {
    const link = safeHttpUrl(a.link);
    const title = decodeEntities(a.title);
    if (!link || !title) continue;
    if (a.contentType && a.contentType !== 'news') continue;
    if (!a.contentType && /gas/i.test(a.sourceKey || '')) continue; // live gas-price tickers, not news
    const description = decodeEntities(a.description || '');
    const text = `${title} ${description}`;
    if (strict && NON_CRYPTO_CATEGORIES.has(a.category) && !CRYPTO_WORDS.test(text)) continue;
    const key = title.toLowerCase();
    const image = safeHttpUrl(a.imageUrl || '');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: link,
      title,
      link,
      description: description === 'Comments' ? '' : description,
      source: a.source || '',
      date: a.pubDate ? new Date(a.pubDate) : null,
      image: image && image.startsWith('https:') ? image : null,
    });
  }
  out.sort((x, y) => (y.date?.getTime() || 0) - (x.date?.getTime() || 0));
  return out;
}

/**
 * Latest crypto headlines. With `query` (a coin name) it searches news about that coin.
 * Headlines come in English from the publishers.
 */
export async function fetchNews({ query, signal } = {}) {
  const url = query
    ? `${NEWS}/search?q=${encodeURIComponent(query)}&limit=30`
    : `${NEWS}/news?limit=60`;
  let data;
  try {
    data = await getJson(url, { ttl: 90_000, signal });
  } catch (err) {
    const old = stale(url);
    if (!old || err.name === 'AbortError') throw err;
    data = old;
  }
  return normalizeArticles(data?.articles, { strict: !query }).slice(0, 24);
}
