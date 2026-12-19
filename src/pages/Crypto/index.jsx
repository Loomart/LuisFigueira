import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { fetchChart, fetchFearGreed, fetchGlobal, fetchMarkets, RateLimitError } from '../../lib/crypto/api';
import { analyze } from '../../lib/crypto/analysis';
import Analysis from './Analysis';
import Radar from './Radar';
import useRadar from './useRadar';
import PriceChart from './PriceChart';
import NewsPanel from './NewsPanel';
import CoinTable from './CoinTable';
import { fmtCompact, fmtCompactMoney, fmtDateTime, fmtPct, fmtPrice, timeAgo } from './format';
import './Crypto.css';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const MARKETS_REFRESH_MS = 60_000;
const CURRENCIES = ['usd', 'eur'];
const RANGES = ['1', '7', '30', '90', '365', 'max'];
const METRICS = ['price', 'cap', 'volume'];
const OVERLAY_RANGES = new Set(['30', '90', '365', 'max']);

function Change({ v, locale }) {
  if (v == null || !Number.isFinite(v)) return <span className="cx-muted">—</span>;
  const dir = v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
  return (
    <span className={`cx-pct cx-${dir}`}>
      {dir !== 'flat' && <span aria-hidden="true">{dir === 'up' ? '▲' : '▼'}</span>}
      {fmtPct(v, locale)}
    </span>
  );
}

/**
 * Crypto: live state of the top 20 coins by market cap.
 * Prices and history from CoinGecko's keyless API, news from cryptocurrency.cv.
 * Nothing is stored: the selected coin lives in the URL (?coin=…).
 */
export default function Crypto() {
  const { t, i18n } = useTranslation();
  useDocumentTitle(t('crypto.title'));
  const locale = i18n.resolvedLanguage || i18n.language || 'en';
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('coin') || 'bitcoin';

  const [currency, setCurrency] = useState('usd');
  const [range, setRange] = useState('7');
  const [metric, setMetric] = useState('price');
  const [log, setLog] = useState(false);
  const [showIndicators, setShowIndicators] = useState(true);

  const [coins, setCoins] = useState([]);
  const [marketsState, setMarketsState] = useState({ status: 'loading', updatedAt: null, limited: false });
  const [chart, setChart] = useState({ status: 'loading', data: null, limited: false });
  const [, setTick] = useState(0);
  const chartRef = useRef(null);

  /* ---- Markets (top 20) ---- */
  const loadMarkets = useCallback(async (signal) => {
    try {
      const list = await fetchMarkets(currency, { signal });
      if (!Array.isArray(list)) throw new Error('bad data');
      setCoins(list);
      setMarketsState({ status: 'ok', updatedAt: new Date(), limited: false });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setMarketsState((s) => ({ ...s, status: s.updatedAt ? 'ok' : 'error', limited: err instanceof RateLimitError }));
    }
  }, [currency]);

  useEffect(() => {
    const ctrl = new AbortController();
    loadMarkets(ctrl.signal);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') loadMarkets(ctrl.signal);
    }, MARKETS_REFRESH_MS);
    return () => {
      ctrl.abort();
      clearInterval(id);
    };
  }, [loadMarkets]);

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 15_000);
    return () => clearInterval(id);
  }, []);

  const coin = useMemo(() => coins.find((c) => c.id === selectedId) || coins[0] || null, [coins, selectedId]);
  const coinId = coin?.id || selectedId;

  /* ---- Chart history ---- */
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setChart((c) => ({ ...c, status: 'loading' }));
    fetchChart(coinId, currency, range, { signal: ctrl.signal })
      .then((data) => setChart({ status: 'ok', data, limited: data.limited }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setChart({ status: err instanceof RateLimitError ? 'rate' : 'error', data: null, limited: false });
      });
    return () => ctrl.abort();
  }, [coinId, currency, range, retry]);

  /* ---- One year of daily history for the analysis (same URL as the 1-year chart, so it shares the cache) ---- */
  const [history, setHistory] = useState({ status: 'loading', data: null, id: null });
  const [historyRetry, setHistoryRetry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setHistory((h) => ({ ...h, status: 'loading' }));
    // Let the chart ask first: the keyless API allows only a few calls a minute.
    const timer = setTimeout(() => {
      fetchChart(coinId, currency, '365', { signal: ctrl.signal })
        .then((data) => setHistory({ status: 'ok', data, id: coinId }))
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setHistory({ status: err instanceof RateLimitError ? 'rate' : 'error', data: null, id: null });
        });
    }, range === '365' ? 0 : 600);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the range only sets the delay
  }, [coinId, currency, historyRetry]);

  /* ---- Market context: global numbers and Fear & Greed ---- */
  const [market, setMarket] = useState(null);
  const [fearGreed, setFearGreed] = useState(null);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetchGlobal(currency, { signal: ctrl.signal }).then(setMarket).catch(() => {});
    }, 1500);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [currency]);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchFearGreed({ signal: ctrl.signal }).then((list) => setFearGreed(list.length ? list : null)).catch(() => {});
    return () => ctrl.abort();
  }, []);

  const radar = useRadar(coins, currency, { firstId: selectedId, fearGreed: fearGreed?.[0]?.value ?? null });

  const analysis = useMemo(() => {
    if (!history.data || history.id !== coinId) return null;
    const btc = coins.find((c) => c.id === 'bitcoin');
    const rel = coin && btc && coin.id !== 'bitcoin'
      && Number.isFinite(coin.price_change_percentage_30d_in_currency) && Number.isFinite(btc.price_change_percentage_30d_in_currency)
      ? coin.price_change_percentage_30d_in_currency - btc.price_change_percentage_30d_in_currency
      : null;
    return analyze({
      history: history.data,
      livePrice: coin?.id === coinId ? coin.current_price : null,
      relStrength: rel,
      fearGreed: fearGreed?.[0]?.value ?? null,
    });
  }, [history, coinId, coin, coins, fearGreed]);
  const analysisStatus = analysis ? 'ok' : history.status === 'ok' ? 'short' : history.status;

  const indicatorsOn = showIndicators && metric === 'price' && OVERLAY_RANGES.has(range) && !!analysis;
  const overlays = useMemo(() => (indicatorsOn ? [
    { key: 'sma50', points: analysis.overlays.sma50, className: 'cx-s1', label: t('crypto.analysis.sma50Short') },
    { key: 'sma200', points: analysis.overlays.sma200, className: 'cx-s2', label: t('crypto.analysis.sma200Short') },
  ] : null), [indicatorsOn, analysis, t]);
  const band = useMemo(() => (indicatorsOn ? { upper: analysis.overlays.upper, lower: analysis.overlays.lower } : null), [indicatorsOn, analysis]);

  // While the history is not available (rate limit), the 7-day view can use the table's sparkline.
  const fallback7d = useMemo(() => {
    if (range !== '7' || metric !== 'price' || !coin?.sparkline_in_7d?.price?.length) return null;
    const p = coin.sparkline_in_7d.price;
    const end = new Date(coin.last_updated || Date.now()).getTime();
    const stepMs = (7 * 86400_000) / (p.length - 1);
    return p.map((v, i) => [end - (p.length - 1 - i) * stepMs, v]);
  }, [coin, range, metric]);

  const series = useMemo(() => {
    const d = chart.data;
    if (!d) return chart.status !== 'loading' ? fallback7d : null;
    const raw = metric === 'cap' ? d.caps : metric === 'volume' ? d.volumes : d.prices;
    const out = raw ? [...raw] : [];
    // Keep the last point in step with the live price shown above.
    if (metric === 'price' && coin && out.length && chart.status === 'ok' && coin.current_price) {
      const lastT = new Date(coin.last_updated || Date.now()).getTime();
      if (lastT > out[out.length - 1][0]) out.push([lastT, coin.current_price]);
    }
    return out;
  }, [chart, metric, coin, fallback7d]);

  const stats = useMemo(() => {
    if (!series || series.length < 2) return null;
    let hi = series[0];
    let lo = series[0];
    for (const p of series) {
      if (p[1] > hi[1]) hi = p;
      if (p[1] < lo[1]) lo = p;
    }
    const first = series[0][1];
    const last = series[series.length - 1][1];
    return { first, last, hi, lo, change: first ? ((last - first) / first) * 100 : null };
  }, [series]);

  const selectCoin = (id) => {
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set('coin', id);
      return next;
    }, { replace: true });
    if (chartRef.current && chartRef.current.getBoundingClientRect().top < 0) {
      chartRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const metricLabel = t(`crypto.metric.${metric}`);
  const rangeLabel = t(`crypto.range.${range}`);
  const cur = currency.toUpperCase();
  const fmtMetric = (v) => (metric === 'price' ? fmtPrice(v, locale, cur) : fmtCompactMoney(v, locale, cur));

  return (
    <section className="page cx-page">
      <header className="cx-hero">
        <div>
          <h1>{t('crypto.title')}</h1>
          <p className="cx-muted">{t('crypto.subtitle')}</p>
        </div>
        <div className="cx-hero-actions">
          <div className="cx-seg" role="group" aria-label={t('crypto.currency')}>
            {CURRENCIES.map((c) => (
              <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)}>
                {c === 'usd' ? 'USD $' : 'EUR €'}
              </button>
            ))}
          </div>
          <p className="cx-small cx-muted cx-updated" aria-live="polite">
            {marketsState.updatedAt
              ? t('crypto.updated', { time: timeAgo(marketsState.updatedAt, locale) })
              : t('crypto.loading')}
            {marketsState.limited && <> · {t('crypto.rateLimited')}</>}
          </p>
        </div>
      </header>

      {marketsState.status === 'error' && coins.length === 0 && (
        <div className="cx-card cx-error-card" role="alert">
          <p>{t('crypto.error')}</p>
          <button type="button" className="cx-btn" onClick={() => loadMarkets()}>{t('crypto.retry')}</button>
        </div>
      )}

      <div className="cx-layout">
        <div className="cx-main" ref={chartRef}>
          <article className="cx-card cx-coin" aria-labelledby="cx-coin-title">
            {coin ? (
              <>
                <div className="cx-coin-head">
                  <div className="cx-coin-id">
                    {coin.image && <img src={coin.image} alt="" width="40" height="40" />}
                    <div>
                      <h2 id="cx-coin-title">
                        {coin.name} <span className="cx-coin-sym">{coin.symbol.toUpperCase()}</span>
                      </h2>
                      <span className="cx-badge">#{coin.market_cap_rank}</span>
                    </div>
                  </div>
                  <div className="cx-coin-price">
                    <strong>{fmtPrice(coin.current_price, locale, cur)}</strong>
                    <Change v={coin.price_change_percentage_24h_in_currency ?? coin.price_change_percentage_24h} locale={locale} />
                    <span className="cx-muted cx-small">{t('crypto.h24')}</span>
                  </div>
                </div>
                <dl className="cx-stats">
                  <div><dt>{t('crypto.table.cap')}</dt><dd>{fmtCompactMoney(coin.market_cap, locale, cur)}</dd></div>
                  <div><dt>{t('crypto.table.volume')}</dt><dd>{fmtCompactMoney(coin.total_volume, locale, cur)}</dd></div>
                  <div><dt>{t('crypto.low24')}</dt><dd>{fmtPrice(coin.low_24h, locale, cur)}</dd></div>
                  <div><dt>{t('crypto.high24')}</dt><dd>{fmtPrice(coin.high_24h, locale, cur)}</dd></div>
                  <div><dt>{t('crypto.athLabel')}</dt><dd>{fmtPrice(coin.ath, locale, cur)}</dd></div>
                  <div><dt>{t('crypto.table.supply')}</dt><dd>{fmtCompact(coin.circulating_supply, locale)}</dd></div>
                </dl>
              </>
            ) : (
              <div className="cx-skeleton cx-coin-skel" aria-busy="true" />
            )}
          </article>

          <article className="cx-card cx-chart-card" aria-labelledby="cx-chart-title">
            <div className="cx-chart-head">
              <h2 id="cx-chart-title">
                {metricLabel} · {rangeLabel}
              </h2>
              {stats && (
                <span className="cx-chart-change">
                  <Change v={stats.change} locale={locale} />
                </span>
              )}
            </div>
            <div className="cx-controls">
              <div className="cx-seg" role="group" aria-label={t('crypto.rangeLabel')}>
                {RANGES.map((r) => (
                  <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
                    {t(`crypto.rangeShort.${r}`)}
                  </button>
                ))}
              </div>
              <div className="cx-seg" role="group" aria-label={t('crypto.metricLabel')}>
                {METRICS.map((m) => (
                  <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
                    {t(`crypto.metric.${m}`)}
                  </button>
                ))}
              </div>
              <div className="cx-seg" role="group" aria-label={t('crypto.scaleLabel')}>
                <button type="button" aria-pressed={!log} onClick={() => setLog(false)}>{t('crypto.scale.linear')}</button>
                <button type="button" aria-pressed={log} onClick={() => setLog(true)}>{t('crypto.scale.log')}</button>
              </div>
              {metric === 'price' && OVERLAY_RANGES.has(range) && (
                <div className="cx-seg" role="group" aria-label={t('crypto.analysis.indicators')}>
                  <button type="button" aria-pressed={showIndicators} onClick={() => setShowIndicators((v) => !v)} disabled={!analysis}>
                    {t('crypto.analysis.indicators')}
                  </button>
                </div>
              )}
            </div>

            <div className={`cx-chart-box ${chart.status === 'loading' && series ? 'is-loading' : ''}`}>
              {series && series.length > 1 ? (
                <PriceChart
                  points={series}
                  days={range}
                  locale={locale}
                  currency={cur}
                  money={metric === 'price'}
                  log={log}
                  overlays={overlays}
                  band={band}
                  trend={stats && stats.change < 0 ? 'down' : 'up'}
                  label={t('crypto.chartLabel', { coin: coin?.name || '', metric: metricLabel, range: rangeLabel })}
                />
              ) : chart.status === 'loading' ? (
                <div className="cx-skeleton cx-chart-skel" aria-busy="true" />
              ) : (
                <div className="cx-chart-msg" role="alert">
                  <p>{chart.status === 'rate' ? t('crypto.chartRate') : t('crypto.chartError')}</p>
                  <button type="button" className="cx-btn" onClick={() => setRetry((n) => n + 1)}>{t('crypto.retry')}</button>
                </div>
              )}
            </div>
            {indicatorsOn && (
              <ul className="cx-legend">
                <li><i className={`cx-key ${stats && stats.change < 0 ? 'cx-key-down' : 'cx-key-up'}`} aria-hidden="true" />{metricLabel}</li>
                <li><i className="cx-key cx-s1" aria-hidden="true" />{t('crypto.analysis.sma50Short')}</li>
                <li><i className="cx-key cx-s2" aria-hidden="true" />{t('crypto.analysis.sma200Short')}</li>
                <li><i className="cx-key cx-key-band" aria-hidden="true" />{t('crypto.analysis.bands')}</li>
              </ul>
            )}
            {!chart.data && series && chart.status !== 'loading' && (
              <p className="cx-small cx-muted">{t('crypto.fallbackNote')}</p>
            )}
            {chart.limited && <p className="cx-small cx-muted">{t('crypto.maxLimited')}</p>}
            <p className="cx-small cx-muted">{t('crypto.chartHint')}</p>

            {stats && (
              <dl className="cx-stats cx-period">
                <div><dt>{t('crypto.period.open')}</dt><dd>{fmtMetric(stats.first)}</dd></div>
                <div><dt>{t('crypto.period.close')}</dt><dd>{fmtMetric(stats.last)}</dd></div>
                <div>
                  <dt>{t('crypto.period.high')}</dt>
                  <dd>{fmtMetric(stats.hi[1])}<small>{fmtDateTime(stats.hi[0], locale, range)}</small></dd>
                </div>
                <div>
                  <dt>{t('crypto.period.low')}</dt>
                  <dd>{fmtMetric(stats.lo[1])}<small>{fmtDateTime(stats.lo[0], locale, range)}</small></dd>
                </div>
              </dl>
            )}
          </article>
        </div>

        <NewsPanel coin={coin} locale={locale} />
      </div>

      <Analysis
        coin={coin}
        analysis={analysis}
        status={analysisStatus}
        onRetry={() => setHistoryRetry((n) => n + 1)}
        market={market}
        fearGreed={fearGreed}
        currency={cur}
        locale={locale}
      />

      {coins.length > 0 && <Radar coins={coins} radar={radar} selectedId={coin?.id} onSelect={selectCoin} />}

      {coins.length > 0 ? (
        <CoinTable coins={coins} currency={cur} locale={locale} selectedId={coin?.id} onSelect={selectCoin} radar={radar.scores} />
      ) : marketsState.status === 'loading' ? (
        <div className="cx-card cx-skeleton cx-table-skel" aria-busy="true" />
      ) : null}

      <p className="cx-source cx-disclaimer">
        {t('crypto.dataSource')}{' '}
        <a href="https://www.coingecko.com" target="_blank" rel="noopener noreferrer">CoinGecko</a>. {t('crypto.fgSource')}{' '}
        <a href="https://alternative.me/crypto/fear-and-greed-index/" target="_blank" rel="noopener noreferrer">alternative.me</a>. {t('crypto.disclaimer')}
      </p>
    </section>
  );
}
