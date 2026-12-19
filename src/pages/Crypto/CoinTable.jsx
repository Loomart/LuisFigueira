import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Sparkline from './Sparkline';
import { coinSignals } from './signals';
import { fmtCompact, fmtCompactMoney, fmtPct, fmtPrice } from './format';
import VerdictPill from './VerdictPill';

const TREND_ORDER = { down: 0, flat: 1, stable: 2, up: 3 };

const COLUMNS = [
  { key: 'rank', get: (c) => c.market_cap_rank, num: true },
  { key: 'name', get: (c) => c.name.toLowerCase() },
  { key: 'price', get: (c) => c.current_price, num: true },
  { key: 'trend', get: (c, s) => TREND_ORDER[s?.trend] },
  { key: 'prob', get: (c, s) => s?.upProbability, num: true },
  { key: 'signal', get: (c, s, r) => r?.score },
  { key: 'h1', get: (c) => c.price_change_percentage_1h_in_currency, num: true },
  { key: 'h24', get: (c) => c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h, num: true },
  { key: 'd7', get: (c) => c.price_change_percentage_7d_in_currency, num: true },
  { key: 'd30', get: (c) => c.price_change_percentage_30d_in_currency, num: true },
  { key: 'y1', get: (c) => c.price_change_percentage_1y_in_currency, num: true },
  { key: 'cap', get: (c) => c.market_cap, num: true },
  { key: 'volume', get: (c) => c.total_volume, num: true },
  { key: 'supply', get: (c) => c.circulating_supply, num: true },
  { key: 'ath', get: (c) => c.ath_change_percentage, num: true },
  { key: 'spark', sortable: false },
];

function Trend({ trend, t }) {
  if (!trend) return <span className="cx-muted">—</span>;
  const icon = { up: '↗', down: '↘', flat: '→', stable: '＝' }[trend];
  return (
    <span className={`cx-trend cx-trend-${trend}`}>
      <span aria-hidden="true">{icon}</span> {t(`crypto.trend.${trend}`)}
    </span>
  );
}

function Prob({ p, locale, t }) {
  if (p == null) return <span className="cx-muted">—</span>;
  const up = p >= 0.5;
  const shown = up ? p : 1 - p;
  const pct = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(shown);
  const strong = shown >= 0.55;
  return (
    <span
      className={`cx-prob ${strong ? (up ? 'cx-up' : 'cx-down') : 'cx-flat'}`}
      title={t('crypto.prob.title', { up: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(p) })}
    >
      <span className="cx-prob-bar" aria-hidden="true"><span style={{ width: `${p * 100}%` }} /></span>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span>
      {t(up ? 'crypto.prob.up' : 'crypto.prob.down', { pct })}
    </span>
  );
}

function Pct({ v, locale }) {
  if (v == null || !Number.isFinite(v)) return <span className="cx-muted">—</span>;
  const dir = v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
  return (
    <span className={`cx-pct cx-${dir}`}>
      {dir !== 'flat' && <span aria-hidden="true">{dir === 'up' ? '▲' : '▼'}</span>}
      {fmtPct(v, locale)}
    </span>
  );
}

/** Sortable table of the top 20 coins. A row click selects the coin for the chart. */
export default function CoinTable({ coins, currency, locale, selectedId, onSelect, radar }) {
  const { t } = useTranslation();
  const [sort, setSort] = useState({ key: 'rank', dir: 'asc' });
  const [filter, setFilter] = useState('');

  const signals = useMemo(() => {
    const m = new Map();
    for (const c of coins) m.set(c.id, coinSignals(c.sparkline_in_7d?.price));
    return m;
  }, [coins]);

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q ? coins.filter((c) => c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)) : [...coins];
    const col = COLUMNS.find((c) => c.key === sort.key);
    list.sort((a, b) => {
      const va = col.get(a, signals.get(a.id), radar?.get(a.id));
      const vb = col.get(b, signals.get(b.id), radar?.get(b.id));
      if (va == null) return 1;
      if (vb == null) return -1;
      const r = va < vb ? -1 : va > vb ? 1 : 0;
      return sort.dir === 'asc' ? r : -r;
    });
    return list;
  }, [coins, sort, filter, signals, radar]);

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'rank' || key === 'name' ? 'asc' : 'desc' }));
  };

  const header = (col) => {
    const label = t(`crypto.table.${col.key}`);
    if (col.sortable === false) return <th key={col.key} scope="col" className="cx-col-spark">{label}</th>;
    const active = sort.key === col.key;
    return (
      <th
        key={col.key}
        scope="col"
        className={`${col.num ? 'cx-num' : ''} cx-col-${col.key}`}
        aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        <button type="button" onClick={() => toggleSort(col.key)}>
          {label}
          <span className="cx-sort" aria-hidden="true">{active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</span>
        </button>
      </th>
    );
  };

  return (
    <div className="cx-card cx-table-card" role="region" aria-labelledby="cx-table-title">
      <div className="cx-table-head">
        <h2 id="cx-table-title">{t('crypto.table.title')}</h2>
        <input
          type="search"
          className="cx-search"
          placeholder={t('crypto.table.search')}
          aria-label={t('crypto.table.search')}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <p className="cx-muted cx-small">{t('crypto.table.hint')}</p>
      <div className="cx-table-scroll" tabIndex={0} role="region" aria-labelledby="cx-table-title">
        <table className="cx-table">
          <thead>
            <tr>{COLUMNS.map(header)}</tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const d7 = c.price_change_percentage_7d_in_currency;
              return (
                <tr
                  key={c.id}
                  className={c.id === selectedId ? 'is-selected' : ''}
                  onClick={() => onSelect(c.id)}
                >
                  <td className="cx-num cx-col-rank">{c.market_cap_rank}</td>
                  <td className="cx-col-name">
                    <button type="button" className="cx-coin-btn" onClick={(e) => { e.stopPropagation(); onSelect(c.id); }} aria-pressed={c.id === selectedId}>
                      {c.image && <img src={c.image} alt="" width="22" height="22" loading="lazy" />}
                      <span className="cx-coin-name">{c.name}</span>
                      <span className="cx-coin-sym">{c.symbol.toUpperCase()}</span>
                    </button>
                  </td>
                  <td className="cx-num">{fmtPrice(c.current_price, locale, currency)}</td>
                  <td><Trend trend={signals.get(c.id)?.trend} t={t} /></td>
                  <td className="cx-num"><Prob p={signals.get(c.id)?.upProbability} locale={locale} t={t} /></td>
                  <td>
                    {radar?.get(c.id)
                      ? <VerdictPill verdict={radar.get(c.id).verdict} score={radar.get(c.id).score} t={t} />
                      : <span className="cx-muted" title={t(signals.get(c.id)?.trend === 'stable' ? 'crypto.radar.stable' : 'crypto.radar.pending')}>{signals.get(c.id)?.trend === 'stable' ? '—' : '…'}</span>}
                  </td>
                  <td className="cx-num"><Pct v={c.price_change_percentage_1h_in_currency} locale={locale} /></td>
                  <td className="cx-num"><Pct v={c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h} locale={locale} /></td>
                  <td className="cx-num"><Pct v={d7} locale={locale} /></td>
                  <td className="cx-num"><Pct v={c.price_change_percentage_30d_in_currency} locale={locale} /></td>
                  <td className="cx-num"><Pct v={c.price_change_percentage_1y_in_currency} locale={locale} /></td>
                  <td className="cx-num">{fmtCompactMoney(c.market_cap, locale, currency)}</td>
                  <td className="cx-num">{fmtCompactMoney(c.total_volume, locale, currency)}</td>
                  <td className="cx-num">{fmtCompact(c.circulating_supply, locale)} <span className="cx-muted">{c.symbol.toUpperCase()}</span></td>
                  <td className="cx-num" title={fmtPrice(c.ath, locale, currency)}><Pct v={c.ath_change_percentage} locale={locale} /></td>
                  <td className="cx-col-spark"><Sparkline values={c.sparkline_in_7d?.price} trend={d7 < 0 ? 'down' : 'up'} /></td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={COLUMNS.length} className="cx-muted cx-empty-row">{t('crypto.table.noMatch')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="cx-small cx-muted cx-table-note">{t('crypto.prob.note')}</p>
    </div>
  );
}
