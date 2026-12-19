import React, { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import MiniChart from './MiniChart';
import { fmtCompactMoney, fmtPct, fmtPrice } from './format';

const GROUPS = ['trend', 'momentum', 'value', 'sentiment'];
const VERDICT_ARCS = [
  { key: 'strongSell', from: -100, to: -35 },
  { key: 'sell', from: -35, to: -12 },
  { key: 'hold', from: -12, to: 12 },
  { key: 'buy', from: 12, to: 35 },
  { key: 'strongBuy', from: 35, to: 100 },
];

const num = (v, locale, digits = 1) => (v == null || !Number.isFinite(v) ? '—' : new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v));
const pct0 = (v, locale) => (v == null || !Number.isFinite(v) ? '—' : new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(v / 100));

function fgZone(v) {
  if (v < 25) return 'extremeFear';
  if (v < 45) return 'fear';
  if (v <= 55) return 'neutral';
  if (v <= 75) return 'greed';
  return 'extremeGreed';
}

function lean(score) {
  if (score >= 0.5) return 'strongUp';
  if (score >= 0.15) return 'up';
  if (score <= -0.5) return 'strongDown';
  if (score <= -0.15) return 'down';
  return 'neutral';
}

/** Semicircle gauge from -100 (strong sell) to +100 (strong buy). */
function Gauge({ score, verdictLabel, label }) {
  const R = 80;
  const cx = 100;
  const cy = 96;
  const pt = (s, r = R) => {
    const a = Math.PI * (1 - (s + 100) / 200);
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const arc = (from, to) => {
    const [x1, y1] = pt(from);
    const [x2, y2] = pt(to);
    return `M${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`;
  };
  const [nx, ny] = pt(Math.max(-100, Math.min(100, score)), R - 18);
  return (
    <svg viewBox="0 0 200 112" className="cx-gauge" role="img" aria-label={label}>
      {VERDICT_ARCS.map((a) => (
        <path key={a.key} d={arc(a.from + 0.8, a.to - 0.8)} className={`cx-gauge-arc cx-v-${a.key}`} />
      ))}
      <line x1={cx} y1={cy} x2={nx} y2={ny} className="cx-gauge-needle" />
      <circle cx={cx} cy={cy} r="6" className="cx-gauge-hub" />
      <title>{verdictLabel}</title>
    </svg>
  );
}

/** Horizontal bar from -1 to +1 around a centre line. Text next to it carries the meaning. */
function Diverging({ value }) {
  const v = Math.max(-1, Math.min(1, value));
  const w = Math.abs(v) * 50;
  return (
    <span className="cx-div" aria-hidden="true">
      <span className={`cx-div-bar ${v >= 0 ? 'is-up' : 'is-down'}`} style={{ left: v >= 0 ? '50%' : `${50 - w}%`, width: `${w}%` }} />
    </span>
  );
}

function factorValue(f, t, locale) {
  switch (f.key) {
    case 'aboveSma200':
      return t('crypto.analysis.val.aboveSma200', { v: fmtPct(f.value, locale) });
    case 'aboveSma50':
      return t('crypto.analysis.val.aboveSma50', { v: fmtPct(f.value, locale) });
    case 'cross':
      return t(f.value >= 0 ? 'crypto.analysis.val.golden' : 'crypto.analysis.val.death', { v: fmtPct(f.value, locale) });
    case 'macd':
      return t(f.value >= 0 ? 'crypto.analysis.val.macdUp' : 'crypto.analysis.val.macdDown');
    case 'momentum30':
      return t('crypto.analysis.val.momentum30', { v: fmtPct(f.value, locale) });
    case 'rsi': {
      const zone = f.value >= 70 ? 'overbought' : f.value <= 30 ? 'oversold' : f.value >= 50 ? 'strong' : 'weak';
      return t('crypto.analysis.val.rsi', { v: num(f.value, locale, 0), zone: t(`crypto.analysis.rsiZone.${zone}`) });
    }
    case 'volume':
      return t('crypto.analysis.val.volume', { v: num(f.value, locale, 2) });
    case 'relStrength':
      return t('crypto.analysis.val.relStrength', { v: num(f.value, locale, 1) });
    case 'mayer':
      return t('crypto.analysis.val.mayer', { v: num(f.value, locale, 2) });
    case 'bollinger':
      return t('crypto.analysis.val.bollinger', { v: num(f.value, locale, 0) });
    case 'fearGreed':
      return t('crypto.analysis.val.fearGreed', { v: f.value, zone: t(`crypto.analysis.fg.${fgZone(f.value)}`) });
    default:
      return '';
  }
}

function Stat({ label, children, hint }) {
  return (
    <div title={hint}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Buy / sell analysis panel for the selected coin.
 * `analysis` comes from analyze() in src/lib/crypto/analysis.js.
 */
export default function Analysis({ coin, analysis, status, onRetry, market, fearGreed, currency, locale }) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState(1000);
  const [open, setOpen] = useState(null);
  const [planEvery, setPlanEvery] = useState('weekly');
  const [planAmount, setPlanAmount] = useState(100);
  const planId = useId();
  const amountId = useId();
  const cur = currency;

  const summary = useMemo(() => {
    if (!analysis) return null;
    const ranked = [...analysis.factors].map((f) => ({ ...f, impact: f.weight * f.score })).sort((a, b) => b.impact - a.impact);
    const pros = ranked.filter((f) => f.impact > 0.15).slice(0, 3).map((f) => t(`crypto.analysis.factor.${f.key}.name`));
    const cons = ranked.filter((f) => f.impact < -0.15).reverse().slice(0, 3).map((f) => t(`crypto.analysis.factor.${f.key}.name`));
    return { pros, cons };
  }, [analysis, t]);

  if (!analysis) {
    return (
      <div className="cx-card cx-analysis-empty" role="region" aria-labelledby="cx-an-title">
        <h2 id="cx-an-title">{t('crypto.analysis.title', { coin: coin?.name || '' })}</h2>
        {status === 'loading' ? (
          <div className="cx-skeleton cx-an-skel" aria-busy="true" />
        ) : (
          <div className="cx-chart-msg" role="alert">
            <p>{status === 'rate' ? t('crypto.chartRate') : status === 'short' ? t('crypto.analysis.short') : t('crypto.analysis.error')}</p>
            {status !== 'short' && <button type="button" className="cx-btn" onClick={onRetry}>{t('crypto.retry')}</button>}
          </div>
        )}
      </div>
    );
  }

  const a = analysis;
  const verdictLabel = t(`crypto.analysis.verdict.${a.verdict}`);
  const agreement = a.agreement >= 0.6 ? 'high' : a.agreement >= 0.35 ? 'medium' : 'low';
  const bt = a.backtest;
  const fg = fearGreed?.[0];
  const fgWeek = fearGreed?.[7];
  const fgMonth = fearGreed?.[30];
  const s30 = a.scenarios[1];
  const money = (v) => fmtPrice(v, locale, cur);
  const invest = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const dateFmt = (ts) => new Date(ts).toLocaleDateString(locale, { day: 'numeric', month: 'short' });

  return (
    <div className="cx-analysis" role="region" aria-labelledby="cx-an-title">
      <div className="cx-an-head">
        <h2 id="cx-an-title">{t('crypto.analysis.title', { coin: coin?.name || '' })}</h2>
        <p className="cx-muted cx-small">{t('crypto.analysis.subtitle', { days: a.days })}</p>
      </div>

      <div className="cx-an-grid">
        {/* Verdict */}
        <article className={`cx-card cx-verdict cx-v-${a.verdict}-card`}>
          <h3>{t('crypto.analysis.verdictTitle')}</h3>
          <Gauge score={a.score} verdictLabel={verdictLabel} label={t('crypto.analysis.gaugeLabel', { score: a.score, verdict: verdictLabel })} />
          <p className={`cx-verdict-label cx-v-${a.verdict}`}>
            {verdictLabel} <span className="cx-verdict-score">{a.score > 0 ? `+${a.score}` : a.score}</span>
          </p>
          <p className="cx-small cx-muted cx-center">
            {t('crypto.analysis.scoreScale')} · {t(`crypto.analysis.agreement.${agreement}`)}
          </p>
          <ul className="cx-groups">
            {GROUPS.filter((g) => a.groups[g] != null).map((g) => (
              <li key={g}>
                <span>{t(`crypto.analysis.group.${g}`)}</span>
                <Diverging value={a.groups[g] / 100} />
                <strong className={a.groups[g] > 10 ? 'cx-up' : a.groups[g] < -10 ? 'cx-down' : 'cx-flat'}>
                  {a.groups[g] > 0 ? `+${a.groups[g]}` : a.groups[g]}
                </strong>
              </li>
            ))}
          </ul>
          {summary && (
            <div className="cx-proscons">
              {summary.pros.length > 0 && <p><span className="cx-up" aria-hidden="true">▲ </span><strong>{t('crypto.analysis.pros')}</strong> {summary.pros.join(', ')}</p>}
              {summary.cons.length > 0 && <p><span className="cx-down" aria-hidden="true">▼ </span><strong>{t('crypto.analysis.cons')}</strong> {summary.cons.join(', ')}</p>}
            </div>
          )}
        </article>

        {/* Factors */}
        <article className="cx-card cx-factors">
          <h3>{t('crypto.analysis.factorsTitle')}</h3>
          <p className="cx-small cx-muted">{t('crypto.analysis.factorsHint')}</p>
          <ul>
            {a.factors.map((f) => {
              const l = lean(f.score);
              const isOpen = open === f.key;
              return (
                <li key={f.key} className="cx-factor">
                  <button type="button" className="cx-factor-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f.key)}>
                    <span className="cx-factor-name">
                      {t(`crypto.analysis.factor.${f.key}.name`)}
                      <small>{factorValue(f, t, locale)}</small>
                    </span>
                    <Diverging value={f.score} />
                    <span className={`cx-lean cx-lean-${l}`}>{t(`crypto.analysis.lean.${l}`)}</span>
                  </button>
                  {isOpen && <p className="cx-small cx-muted cx-factor-help">{t(`crypto.analysis.factor.${f.key}.help`)}</p>}
                </li>
              );
            })}
          </ul>
        </article>

        {/* Levels and scenarios */}
        <article className="cx-card cx-levels">
          <h3>{t('crypto.analysis.levelsTitle')}</h3>
          <dl className="cx-stats cx-stats-tight">
            <Stat label={t('crypto.analysis.support')} hint={t('crypto.analysis.supportHint')}>
              {money(a.levels.support.price)}
              <small>{fmtPct((a.levels.support.price / a.price - 1) * 100, locale)} · {t('crypto.analysis.touches', { count: a.levels.support.touches })}</small>
            </Stat>
            <Stat label={t('crypto.analysis.resistance')} hint={t('crypto.analysis.supportHint')}>
              {a.levels.resistance ? money(a.levels.resistance.price) : t('crypto.analysis.noResistance')}
              {a.levels.resistance && <small>{fmtPct((a.levels.resistance.price / a.price - 1) * 100, locale)} · {t('crypto.analysis.touches', { count: a.levels.resistance.touches })}</small>}
            </Stat>
            <Stat label={t('crypto.analysis.rewardRisk')} hint={t('crypto.analysis.rewardRiskHint')}>
              {a.levels.rewardRisk != null ? `${num(a.levels.rewardRisk, locale, 1)} : 1` : '—'}
              <small>{a.levels.rewardRisk == null ? '' : a.levels.rewardRisk >= 2 ? t('crypto.analysis.rrGood') : a.levels.rewardRisk >= 1 ? t('crypto.analysis.rrOk') : t('crypto.analysis.rrBad')}</small>
            </Stat>
            <Stat label={t('crypto.analysis.sma50')}>{money(a.sma50)}</Stat>
            <Stat label={t('crypto.analysis.sma200')}>{a.sma200 != null ? money(a.sma200) : '—'}</Stat>
            <Stat label={t('crypto.analysis.range1y')}>
              {money(a.risk.low)} – {money(a.risk.high)}
              <small>{t('crypto.analysis.fromHigh', { v: fmtPct(a.risk.fromHigh, locale) })}</small>
            </Stat>
          </dl>

          <h4>{t('crypto.analysis.scenariosTitle')}</h4>
          <div className="cx-table-scroll cx-scen-scroll">
            <table className="cx-table cx-scen">
              <thead>
                <tr>
                  <th scope="col">{t('crypto.analysis.horizon')}</th>
                  <th scope="col" className="cx-num">{t('crypto.analysis.likely')}</th>
                  <th scope="col" className="cx-num">{t('crypto.analysis.wide')}</th>
                  <th scope="col" className="cx-num">{t('crypto.analysis.touchUp')}</th>
                  <th scope="col" className="cx-num">{t('crypto.analysis.touchDown')}</th>
                </tr>
              </thead>
              <tbody>
                {a.scenarios.filter(Boolean).map((s) => (
                  <tr key={s.days}>
                    <th scope="row">{t('crypto.analysis.inDays', { count: s.days })}</th>
                    <td className="cx-num">{money(s.p68[0])} – {money(s.p68[1])}</td>
                    <td className="cx-num">{money(s.p95[0])} – {money(s.p95[1])}</td>
                    <td className="cx-num">{pct0(s.touchUp, locale)}</td>
                    <td className="cx-num">{pct0(s.touchDown, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="cx-small cx-muted">{t('crypto.analysis.scenariosNote', { vol: num(a.risk.volAnnual, locale, 0) })}</p>
        </article>

        {/* Risk and "if you invest" */}
        <article className="cx-card cx-risk">
          <h3>{t('crypto.analysis.riskTitle')}</h3>
          <dl className="cx-stats cx-stats-tight">
            <Stat label={t('crypto.analysis.volAnnual')} hint={t('crypto.analysis.volHint')}>{pct0(a.risk.volAnnual, locale)}</Stat>
            <Stat label={t('crypto.analysis.maxDrawdown')} hint={t('crypto.analysis.maxDrawdownHint')}>{fmtPct(a.risk.maxDrawdown, locale)}</Stat>
            <Stat label={t('crypto.analysis.var95')} hint={t('crypto.analysis.var95Hint')}>{fmtPct(a.risk.var95, locale)}</Stat>
            <Stat label={t('crypto.analysis.sharpe')} hint={t('crypto.analysis.sharpeHint')}>{num(a.risk.sharpe, locale, 2)}</Stat>
            <Stat label={t('crypto.analysis.sortino')} hint={t('crypto.analysis.sortinoHint')}>{num(a.risk.sortino, locale, 2)}</Stat>
            <Stat label={t('crypto.analysis.upDays')}>{pct0(a.risk.upDays, locale)}</Stat>
          </dl>

          <h4><label htmlFor={amountId}>{t('crypto.analysis.investTitle')}</label></h4>
          <div className="cx-invest">
            <input
              id={amountId}
              type="number"
              min="0"
              step="100"
              inputMode="decimal"
              className="cx-search cx-invest-input"
              value={Number.isFinite(amount) ? amount : ''}
              onChange={(e) => setAmount(e.target.valueAsNumber)}
            />
            <span className="cx-muted">{cur}</span>
          </div>
          {invest > 0 && s30 && (
            <ul className="cx-invest-list">
              <li>{t('crypto.analysis.investRange', { lo: fmtPrice(invest * (s30.p68[0] / a.price), locale, cur), hi: fmtPrice(invest * (s30.p68[1] / a.price), locale, cur) })}</li>
              <li>{t('crypto.analysis.investBadDay', { v: fmtPrice(invest * Math.abs(a.risk.var95 || 0) / 100, locale, cur) })}</li>
              <li>{t('crypto.analysis.investDrawdown', { v: fmtPrice(invest * Math.abs(a.risk.maxDrawdown) / 100, locale, cur) })}</li>
            </ul>
          )}
        </article>

        {/* Track record */}
        {bt && (
          <article className="cx-card cx-backtest">
            <h3>{t('crypto.analysis.btTitle')}</h3>
            <p className="cx-small cx-muted">{t('crypto.analysis.btIntro', { from: dateFmt(bt.from), horizon: bt.horizon })}</p>
            <ul className="cx-legend">
              <li><i className="cx-key cx-s1" aria-hidden="true" />{t('crypto.analysis.btStrategy')}</li>
              <li><i className="cx-key cx-s2" aria-hidden="true" />{t('crypto.analysis.btHold')}</li>
            </ul>
            <MiniChart
              series={[
                { key: 'strategy', label: t('crypto.analysis.btStrategy'), points: bt.equity.map(([ts, v]) => [ts, (v - 1) * 100]), className: 'cx-s1' },
                { key: 'hold', label: t('crypto.analysis.btHold'), points: bt.hold.map(([ts, v]) => [ts, (v - 1) * 100]), className: 'cx-s2' },
              ]}
              refs={[{ v: 0, label: '0 %' }]}
              fmtY={(v) => fmtPct(v, locale)}
              fmtX={dateFmt}
              height={170}
              label={t('crypto.analysis.btChartLabel')}
            />
            <dl className="cx-stats cx-stats-tight">
              <Stat label={t('crypto.analysis.btStrategy')}>
                {fmtPct(bt.strategyReturn, locale)}
                <small>{t('crypto.analysis.btDd', { v: fmtPct(bt.strategyDrawdown, locale) })}</small>
              </Stat>
              <Stat label={t('crypto.analysis.btHold')}>
                {fmtPct(bt.holdReturn, locale)}
                <small>{t('crypto.analysis.btDd', { v: fmtPct(bt.holdDrawdown, locale) })}</small>
              </Stat>
              <Stat label={t('crypto.analysis.btExposure')}>
                {pct0(bt.exposure, locale)}
                <small>{t('crypto.analysis.btTrades', { count: bt.trades })}</small>
              </Stat>
              <Stat label={t('crypto.analysis.btBuyHits', { horizon: bt.horizon })}>
                {bt.buy.n ? pct0(bt.buy.hitRate, locale) : '—'}
                <small>{bt.buy.n ? t('crypto.analysis.btVsBase', { base: pct0(bt.baseUp, locale), n: bt.buy.n }) : t('crypto.analysis.btNone')}</small>
              </Stat>
              <Stat label={t('crypto.analysis.btSellHits', { horizon: bt.horizon })}>
                {bt.sell.n ? pct0(bt.sell.hitRate, locale) : '—'}
                <small>{bt.sell.n ? t('crypto.analysis.btVsBase', { base: pct0(100 - bt.baseUp, locale), n: bt.sell.n }) : t('crypto.analysis.btNone')}</small>
              </Stat>
            </dl>
            <p className="cx-small cx-bt-verdict">
              {bt.strategyReturn > bt.holdReturn
                ? t('crypto.analysis.btBetter')
                : bt.strategyDrawdown > bt.holdDrawdown + 5
                  ? t('crypto.analysis.btSafer')
                  : t('crypto.analysis.btWorse')}
            </p>
            <p className="cx-small cx-muted">{t('crypto.analysis.btNote')}</p>
          </article>
        )}

        {/* Buying plans */}
        {a.plans?.[planEvery] && (() => {
          const pl = a.plans[planEvery];
          const unit = Number.isFinite(planAmount) && planAmount > 0 ? planAmount : 0;
          const rows = ['lump', 'dca', 'smart'];
          const best = rows.reduce((b, k) => (pl[k].ret > pl[b].ret ? k : b), rows[0]);
          return (
            <article className="cx-card cx-plans">
              <h3>{t('crypto.analysis.planTitle')}</h3>
              <p className="cx-small cx-muted">{t('crypto.analysis.planIntro', { from: dateFmt(pl.from) })}</p>
              <div className="cx-controls">
                <div className="cx-seg cx-seg-small" role="group" aria-label={t('crypto.analysis.planEvery')}>
                  {['weekly', 'monthly'].map((k) => (
                    <button key={k} type="button" aria-pressed={planEvery === k} onClick={() => setPlanEvery(k)}>{t(`crypto.analysis.plan.${k}`)}</button>
                  ))}
                </div>
                <label className="cx-invest" htmlFor={planId}>
                  <input id={planId} type="number" min="0" step="10" inputMode="decimal" className="cx-search cx-invest-input" value={Number.isFinite(planAmount) ? planAmount : ''} onChange={(e) => setPlanAmount(e.target.valueAsNumber)} />
                  <span className="cx-muted">{t('crypto.analysis.planPer', { cur, every: t(`crypto.analysis.plan.${planEvery}Short`) })}</span>
                </label>
              </div>
              <div className="cx-table-scroll cx-scen-scroll">
                <table className="cx-table cx-scen">
                  <thead>
                    <tr>
                      <th scope="col">{t('crypto.analysis.planHow')}</th>
                      <th scope="col" className="cx-num">{t('crypto.analysis.planInvested')}</th>
                      <th scope="col" className="cx-num">{t('crypto.analysis.planValue')}</th>
                      <th scope="col" className="cx-num">{t('crypto.analysis.planReturn')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((k) => (
                      <tr key={k}>
                        <th scope="row">
                          {t(`crypto.analysis.plan.${k}`)}
                          {k === best && <span className="cx-best"> ★ {t('crypto.analysis.planBest')}</span>}
                          <small className="cx-plan-desc">{t(`crypto.analysis.plan.${k}Desc`, { n: pl.periods })}</small>
                        </th>
                        <td className="cx-num">{fmtPrice(pl[k].invested * unit, locale, cur)}</td>
                        <td className="cx-num">{fmtPrice(pl[k].value * unit, locale, cur)}</td>
                        <td className="cx-num"><span className={`cx-pct ${pl[k].ret >= 0 ? 'cx-up' : 'cx-down'}`}>{fmtPct(pl[k].ret, locale)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="cx-small cx-muted">{t('crypto.analysis.planNote')}</p>
            </article>
          );
        })()}

        {/* Market mood */}
        <article className="cx-card cx-mood">
          <h3>{t('crypto.analysis.moodTitle')}</h3>
          {fg ? (
            <>
              <div className="cx-fg">
                <span className={`cx-fg-value cx-fg-${fgZone(fg.value)}`}>{fg.value}</span>
                <div>
                  <strong>{t(`crypto.analysis.fg.${fgZone(fg.value)}`)}</strong>
                  <p className="cx-small cx-muted">
                    {fgWeek && t('crypto.analysis.fgWeek', { v: fgWeek.value })}
                    {fgMonth && <> · {t('crypto.analysis.fgMonth', { v: fgMonth.value })}</>}
                  </p>
                </div>
              </div>
              <span className="cx-fg-scale" aria-hidden="true"><span style={{ left: `${fg.value}%` }} /></span>
              <MiniChart
                series={[{ key: 'fg', label: t('crypto.analysis.fgShort'), points: [...fearGreed].reverse().map((x) => [x.time, x.value]), className: 'cx-s1' }]}
                refs={[{ v: 25, label: '25' }, { v: 75, label: '75' }]}
                domain={[0, 100]}
                fmtY={(v) => num(v, locale, 0)}
                fmtX={dateFmt}
                height={110}
                label={t('crypto.analysis.fgChartLabel')}
              />
              <p className="cx-small cx-muted">{t('crypto.analysis.fgNote')}</p>
            </>
          ) : (
            <p className="cx-small cx-muted">{t('crypto.analysis.fgMissing')}</p>
          )}
          {market && (
            <dl className="cx-stats cx-stats-tight">
              <Stat label={t('crypto.analysis.totalCap')}>
                {fmtCompactMoney(market.totalCap, locale, cur)}
                <small>{fmtPct(market.capChange24h, locale)} · 24 h</small>
              </Stat>
              <Stat label={t('crypto.analysis.btcDom')} hint={t('crypto.analysis.btcDomHint')}>{pct0(market.btcDominance, locale)}</Stat>
              <Stat label={t('crypto.analysis.ethDom')}>{pct0(market.ethDominance, locale)}</Stat>
            </dl>
          )}
        </article>

        {/* RSI */}
        <article className="cx-card cx-rsi">
          <h3>{t('crypto.analysis.rsiTitle')}</h3>
          <MiniChart
            series={[{ key: 'rsi', label: 'RSI', points: a.rsi, className: 'cx-s1' }]}
            refs={[{ v: 30, label: '30' }, { v: 70, label: '70' }]}
            domain={[0, 100]}
            fmtY={(v) => num(v, locale, 0)}
            fmtX={dateFmt}
            height={130}
            label={t('crypto.analysis.rsiChartLabel')}
          />
          <p className="cx-small cx-muted">{t('crypto.analysis.rsiNote')}</p>
        </article>
      </div>

      <p className="cx-small cx-muted cx-an-disclaimer">{t('crypto.analysis.disclaimer')}</p>
    </div>
  );
}
