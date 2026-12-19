import { useTranslation } from 'react-i18next';

const DAY_OPTIONS = [7, 14, 30];
const HORIZON_OPTIONS = [60, 240, 1440]; // minutes
const MIN_SAMPLE = 30; // below this, a hit rate says nothing yet

// Prices are probabilities (0-1); a move of 0.01 is one cent per share.
const cents = (value, signed = false) => {
  if (value === null || value === undefined) return '—';
  const n = value * 100;
  const text = Math.abs(n).toFixed(1);
  if (!signed) return `${text}¢`;
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${text}¢`;
};
const percent = (value) => (value === null || value === undefined ? '—' : `${Math.round(value * 100)}%`);
const money = (value) => (value === null || value === undefined ? '—' : `${value < 0 ? '−' : ''}$${Math.abs(value).toFixed(2)}`);
const tone = (value) => (value > 0 ? 'good' : value < 0 ? 'bad' : '');

const Stat = ({ label, value, hint, className = '' }) => (
  <div className="predictor-stat">
    <span className="predictor-stat-label">{label}</span>
    <span className={`predictor-stat-value ${className}`}>{value}</span>
    {hint && <span className="admin-muted">{hint}</span>}
  </div>
);

const Tag = ({ children, kind = '' }) => <span className={`predictor-tag ${kind}`}>{children}</span>;

const STATUS_KIND = {
  CONFIRMED: 'good', FILLED: 'good', success: 'good',
  INVALIDATED: 'bad', REJECTED: 'bad', failed: 'bad', FAILED: 'bad',
  EXPIRED: 'muted', CANCELLED: 'muted',
};

const PredictorPanel = ({ data, onNotice }) => {
  const { t, i18n } = useTranslation();
  const {
    overview, performance, loading, waking, error, busy,
    days, setDays, horizon, setHorizon, reload, toggleTrading, runNow,
  } = data;

  const dateTime = (iso) => {
    if (!iso) return '—';
    // The API stores naive UTC timestamps.
    const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
    return date.toLocaleString(i18n.language, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };
  const age = (seconds) => {
    if (seconds === null || seconds === undefined) return t('admin.predictor.status.never');
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return t('admin.predictor.status.minutesAgo', { count: minutes });
    return t('admin.predictor.status.hoursAgo', { count: Math.round(minutes / 60) });
  };
  const horizonLabel = (minutes) => (minutes < 1440
    ? t('admin.predictor.performance.hours', { count: minutes / 60 })
    : t('admin.predictor.performance.days', { count: minutes / 1440 }));
  const market = (row) => row.market_title || `#${row.market_id}`;

  const handleToggle = async () => {
    const next = !overview.trading_enabled;
    const ok = await toggleTrading(next);
    onNotice(ok
      ? { type: 'success', message: t(next ? 'admin.predictor.trading.enabled' : 'admin.predictor.trading.disabled') }
      : { type: 'error', message: t('admin.predictor.actionError') });
  };
  const handleRun = async () => {
    const ok = await runNow();
    onNotice(ok
      ? { type: 'success', message: t('admin.predictor.run.done') }
      : { type: 'error', message: t('admin.predictor.actionError') });
  };

  const overall = performance?.overall;
  const verdict = !overall || overall.evaluated < MIN_SAMPLE
    ? { kind: '', text: t('admin.predictor.performance.verdictFew', { count: overall?.evaluated ?? 0, min: MIN_SAMPLE }) }
    : overall.avg_net_move > 0
      ? { kind: 'good', text: t('admin.predictor.performance.verdictGood') }
      : { kind: 'bad', text: t('admin.predictor.performance.verdictBad') };

  const performanceTable = (rows, keyName, title) => rows?.length > 0 && (
    <div className="users-table-container">
      <table className="users-table predictor-table">
        <thead>
          <tr>
            <th>{title}</th>
            <th>{t('admin.predictor.performance.signals')}</th>
            <th>{t('admin.predictor.performance.evaluated')}</th>
            <th>{t('admin.predictor.performance.hitRate')}</th>
            <th>{t('admin.predictor.performance.profitableRate')}</th>
            <th>{t('admin.predictor.performance.avgNet')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[keyName]}>
              <td><Tag kind={STATUS_KIND[row[keyName]]}>{row[keyName]}</Tag></td>
              <td>{row.signals}</td>
              <td>{row.evaluated}</td>
              <td>{percent(row.hit_rate)}</td>
              <td>{percent(row.profitable_rate)}</td>
              <td className={tone(row.avg_net_move)}>{cents(row.avg_net_move, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="dashboard-grid">
      <section className="dashboard-section" aria-labelledby="admin-predictor-title">
        <div className="section-head">
          <div>
            <h2 id="admin-predictor-title">
              {t('admin.predictor.title')} <span className="count-badge">{t('admin.predictor.paper')}</span>
            </h2>
            <p className="admin-muted">{t('admin.predictor.subtitle')}</p>
          </div>
          {error !== 'notConfigured' && (
            <div className="predictor-actions">
              <button type="button" className="action-btn reply" onClick={reload} disabled={loading || Boolean(busy)}>
                {t('admin.predictor.refresh')}
              </button>
              {overview && (
                <button type="button" className="action-btn reply" onClick={handleRun} disabled={loading || Boolean(busy)}>
                  {busy === 'pipeline' ? t('admin.predictor.run.running') : t('admin.predictor.run.button')}
                </button>
              )}
            </div>
          )}
        </div>

        {error && <p className="admin-error" role="alert">{t(`admin.predictor.errors.${error}`)}</p>}
        {loading && (
          <p className="admin-muted" role="status">
            {waking ? t('admin.predictor.waking') : t('admin.loading')}
          </p>
        )}

        {overview && (
          <div className="predictor-stats">
            <div className="predictor-stat">
              <span className="predictor-stat-label">{t('admin.predictor.trading.label')}</span>
              <span className={`predictor-stat-value ${overview.trading_enabled ? 'good' : 'bad'}`}>
                {t(overview.trading_enabled ? 'admin.predictor.trading.on' : 'admin.predictor.trading.off')}
              </span>
              <button
                type="button"
                className={`action-btn ${overview.trading_enabled ? 'delete' : 'reply'}`}
                onClick={handleToggle}
                disabled={Boolean(busy)}
              >
                {t(overview.trading_enabled ? 'admin.predictor.trading.turnOff' : 'admin.predictor.trading.turnOn')}
              </button>
            </div>
            <Stat
              label={t('admin.predictor.status.lastData')}
              value={age(overview.last_snapshot_age_seconds)}
              hint={dateTime(overview.last_snapshot_at)}
              className={overview.last_snapshot_age_seconds !== null && overview.last_snapshot_age_seconds < 45 * 60 ? 'good' : 'bad'}
            />
            <Stat label={t('admin.predictor.status.markets')} value={overview.counts.markets} />
            <Stat label={t('admin.predictor.status.signals')} value={overview.counts.signals} />
            <Stat
              label={t('admin.predictor.status.orders')}
              value={overview.counts.orders}
              hint={t('admin.predictor.status.openOrders', { count: overview.summary.orders.open })}
            />
            <Stat
              label={t('admin.predictor.status.realized')}
              value={money(overview.summary.positions.total_realized_pnl)}
              className={tone(overview.summary.positions.total_realized_pnl)}
            />
          </div>
        )}
      </section>

      {performance && (
        <section className="dashboard-section" aria-labelledby="admin-predictor-performance">
          <div className="section-head">
            <div>
              <h2 id="admin-predictor-performance">{t('admin.predictor.performance.title')}</h2>
              <p className="admin-muted">{t('admin.predictor.performance.subtitle')}</p>
            </div>
            <div className="predictor-actions">
              <label className="admin-muted">
                {t('admin.predictor.performance.period')}{' '}
                <select className="role-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                  {DAY_OPTIONS.map((d) => (
                    <option key={d} value={d}>{t('admin.predictor.performance.days', { count: d })}</option>
                  ))}
                </select>
              </label>
              <label className="admin-muted">
                {t('admin.predictor.performance.horizon')}{' '}
                <select className="role-select" value={horizon} onChange={(e) => setHorizon(Number(e.target.value))}>
                  {HORIZON_OPTIONS.map((h) => <option key={h} value={h}>{horizonLabel(h)}</option>)}
                </select>
              </label>
            </div>
          </div>

          <p className={`predictor-verdict ${verdict.kind}`}>{verdict.text}</p>

          <div className="predictor-stats">
            <Stat
              label={t('admin.predictor.performance.evaluated')}
              value={overall.evaluated}
              hint={t('admin.predictor.performance.pending', { count: overall.pending })}
            />
            <Stat label={t('admin.predictor.performance.hitRate')} value={percent(overall.hit_rate)} hint={t('admin.predictor.performance.hitRateHint')} />
            <Stat label={t('admin.predictor.performance.profitableRate')} value={percent(overall.profitable_rate)} hint={t('admin.predictor.performance.profitableHint')} />
            <Stat
              label={t('admin.predictor.performance.avgNet')}
              value={cents(overall.avg_net_move, true)}
              hint={t('admin.predictor.performance.avgNetHint')}
              className={tone(overall.avg_net_move)}
            />
          </div>

          {performanceTable(performance.by_signal_type, 'signal_type', t('admin.predictor.performance.byType'))}
          {performanceTable(performance.by_status, 'status', t('admin.predictor.performance.byStatus'))}
        </section>
      )}

      {overview && (
        <>
          <section className="dashboard-section" aria-labelledby="admin-predictor-positions">
            <div className="section-head"><h2 id="admin-predictor-positions">{t('admin.predictor.positions.title')}</h2></div>
            {overview.positions.length === 0 ? <p className="admin-muted">{t('admin.predictor.positions.empty')}</p> : (
              <div className="users-table-container">
                <table className="users-table predictor-table">
                  <thead>
                    <tr>
                      <th>{t('admin.predictor.columns.market')}</th>
                      <th>{t('admin.predictor.positions.quantity')}</th>
                      <th>{t('admin.predictor.positions.avgPrice')}</th>
                      <th>{t('admin.predictor.positions.markPrice')}</th>
                      <th>{t('admin.predictor.positions.unrealized')}</th>
                      <th>{t('admin.predictor.positions.realized')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.positions.map((p) => (
                      <tr key={p.market_id}>
                        <td className="predictor-market">{market(p)}</td>
                        <td>{p.quantity}</td>
                        <td>{cents(p.avg_price)}</td>
                        <td>{cents(p.mark_price)}</td>
                        <td className={tone(p.unrealized_pnl)}>{money(p.unrealized_pnl)}</td>
                        <td className={tone(p.realized_pnl)}>{money(p.realized_pnl)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="dashboard-section" aria-labelledby="admin-predictor-signals">
            <div className="section-head"><h2 id="admin-predictor-signals">{t('admin.predictor.signals.title')}</h2></div>
            {overview.signals.length === 0 ? <p className="admin-muted">{t('admin.predictor.signals.empty')}</p> : (
              <div className="users-table-container">
                <table className="users-table predictor-table">
                  <thead>
                    <tr>
                      <th>{t('admin.predictor.columns.when')}</th>
                      <th>{t('admin.predictor.columns.market')}</th>
                      <th>{t('admin.predictor.signals.type')}</th>
                      <th>{t('admin.predictor.signals.status')}</th>
                      <th>{t('admin.predictor.signals.direction')}</th>
                      <th>{t('admin.predictor.signals.price')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.signals.map((s) => (
                      <tr key={s.id}>
                        <td className="admin-muted">{dateTime(s.created_at)}</td>
                        <td className="predictor-market">{market(s)}</td>
                        <td><Tag>{s.signal_type}</Tag></td>
                        <td>{s.status ? <Tag kind={STATUS_KIND[s.status]}>{s.status}</Tag> : '—'}</td>
                        <td>{s.direction === 'UP' ? '▲' : s.direction === 'DOWN' ? '▼' : '—'}</td>
                        <td>{cents(s.reference_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="dashboard-section" aria-labelledby="admin-predictor-orders">
            <div className="section-head"><h2 id="admin-predictor-orders">{t('admin.predictor.orders.title')}</h2></div>
            {overview.orders.length === 0 ? <p className="admin-muted">{t('admin.predictor.orders.empty')}</p> : (
              <div className="users-table-container">
                <table className="users-table predictor-table">
                  <thead>
                    <tr>
                      <th>{t('admin.predictor.columns.when')}</th>
                      <th>{t('admin.predictor.columns.market')}</th>
                      <th>{t('admin.predictor.orders.side')}</th>
                      <th>{t('admin.predictor.positions.quantity')}</th>
                      <th>{t('admin.predictor.signals.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="admin-muted">{dateTime(o.created_at)}</td>
                        <td className="predictor-market">{market(o)}</td>
                        <td>{t(`admin.predictor.orders.${o.side === 'BUY' ? 'buy' : 'sell'}`)}</td>
                        <td>{o.quantity}</td>
                        <td><Tag kind={STATUS_KIND[o.status]}>{o.status}</Tag></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="dashboard-section" aria-labelledby="admin-predictor-runs">
            <div className="section-head">
              <div>
                <h2 id="admin-predictor-runs">{t('admin.predictor.runs.title')}</h2>
                <p className="admin-muted">{t('admin.predictor.runs.subtitle')}</p>
              </div>
            </div>
            {overview.runs.length === 0 ? <p className="admin-muted">{t('admin.predictor.runs.empty')}</p> : (
              <div className="users-table-container">
                <table className="users-table predictor-table">
                  <thead>
                    <tr>
                      <th>{t('admin.predictor.columns.when')}</th>
                      <th>{t('admin.predictor.runs.job')}</th>
                      <th>{t('admin.predictor.runs.result')}</th>
                      <th>{t('admin.predictor.runs.duration')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.runs.map((r) => (
                      <tr key={r.id}>
                        <td className="admin-muted">{dateTime(r.started_at)}</td>
                        <td>{r.job_type}</td>
                        <td>
                          <Tag kind={STATUS_KIND[r.status]}>
                            {t(`admin.predictor.runs.${r.status === 'success' ? 'ok' : 'failed'}`)}
                          </Tag>
                        </td>
                        <td>{r.duration_seconds.toFixed(1)} s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default PredictorPanel;
