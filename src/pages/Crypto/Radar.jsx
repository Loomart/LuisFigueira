import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import VerdictPill from './VerdictPill';

/**
 * All top-20 coins ranked by the buy/sell score, filling in as the radar loads them.
 * A row click selects the coin for the chart and the detailed analysis.
 */
export default function Radar({ coins, radar, selectedId, onSelect }) {
  const { t } = useTranslation();
  const rows = useMemo(
    () => coins.filter((c) => radar.scores.has(c.id)).map((c) => ({ coin: c, ...radar.scores.get(c.id) })).sort((a, b) => b.score - a.score),
    [coins, radar.scores],
  );
  const pct = radar.total ? (radar.done / radar.total) * 100 : 0;
  const loading = radar.done < radar.total;

  return (
    <div className="cx-card cx-radar" role="region" aria-labelledby="cx-radar-title">
      <div className="cx-table-head">
        <h2 id="cx-radar-title">{t('crypto.radar.title')}</h2>
        <span className="cx-small cx-muted" aria-live="polite">
          {loading
            ? t(radar.waiting ? 'crypto.radar.waiting' : 'crypto.radar.progress', { done: radar.done, total: radar.total })
            : t('crypto.radar.complete', { total: radar.total })}
        </span>
      </div>
      <p className="cx-small cx-muted">{t('crypto.radar.hint')}</p>
      {loading && (
        <span className="cx-progress" role="progressbar" aria-valuemin={0} aria-valuemax={radar.total} aria-valuenow={radar.done} aria-label={t('crypto.radar.title')}>
          <span style={{ width: `${pct}%` }} />
        </span>
      )}
      {rows.length > 0 ? (
        <ol className="cx-radar-list">
          {rows.map((r) => (
            <li key={r.coin.id}>
              <button type="button" className={`cx-radar-row ${r.coin.id === selectedId ? 'is-selected' : ''}`} onClick={() => onSelect(r.coin.id)} aria-pressed={r.coin.id === selectedId}>
                <span className="cx-radar-coin">
                  {r.coin.image && <img src={r.coin.image} alt="" width="20" height="20" loading="lazy" />}
                  <span className="cx-coin-name">{r.coin.name}</span>
                  <span className="cx-coin-sym">{r.coin.symbol.toUpperCase()}</span>
                </span>
                <span className="cx-div" aria-hidden="true">
                  <span className={`cx-div-bar ${r.score >= 0 ? 'is-up' : 'is-down'}`} style={{ left: r.score >= 0 ? '50%' : `${50 + r.score / 2}%`, width: `${Math.abs(r.score) / 2}%` }} />
                </span>
                <VerdictPill verdict={r.verdict} score={r.score} t={t} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <div className="cx-skeleton cx-radar-skel" aria-busy="true" />
      )}
      <p className="cx-small cx-muted">{t('crypto.radar.note')}</p>
    </div>
  );
}
