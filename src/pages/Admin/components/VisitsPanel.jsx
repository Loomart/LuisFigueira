import { useTranslation } from 'react-i18next';

const DAY_OPTIONS = [7, 30, 90];

const duration = (seconds) => {
  const s = Math.round(seconds || 0);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${String(s % 60).padStart(2, '0')} s`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};

const Stat = ({ label, value }) => (
  <div className="predictor-stat">
    <span className="predictor-stat-label">{label}</span>
    <span className="predictor-stat-value">{value}</span>
  </div>
);

const VisitsPanel = ({ data }) => {
  const { t, i18n } = useTranslation();
  const { days, setDays, report, loading, error, reload } = data;
  const name = (id) => t(`admin.visits.sections.${id}`, { defaultValue: id });
  const total = report?.seconds || 0;
  const pct = (seconds) => (total > 0 ? Math.round((seconds / total) * 100) : 0);

  return (
    <section className="dashboard-section" aria-labelledby="admin-visits-title">
      <div className="section-head">
        <div>
          <h2 id="admin-visits-title">{t('admin.visits.title')}</h2>
          <p className="admin-muted">{t('admin.visits.subtitle')}</p>
        </div>
        <div className="predictor-actions">
          <label className="admin-muted">
            {t('admin.visits.period')}{' '}
            <select className="role-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {DAY_OPTIONS.map((d) => <option key={d} value={d}>{t('admin.visits.days', { count: d })}</option>)}
            </select>
          </label>
          <button type="button" className="btn-secondary" onClick={reload} disabled={loading}>{t('admin.visits.reload')}</button>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{t(error)}</p>}
      {loading && <p className="admin-muted">{t('admin.loading')}</p>}
      {report && !error && report.sessions === 0 && <p className="admin-muted">{t('admin.visits.empty')}</p>}

      {report && !error && report.sessions > 0 && (
        <>
          <div className="predictor-stats">
            <Stat label={t('admin.visits.visits')} value={report.sessions} />
            <Stat label={t('admin.visits.signedVisits')} value={report.signed_sessions} />
            <Stat label={t('admin.visits.totalTime')} value={duration(total)} />
            <Stat label={t('admin.visits.avgTime')} value={duration(total / report.sessions)} />
          </div>

          <h3>{t('admin.visits.whereTitle')}</h3>
          <p className="admin-muted">{t('admin.visits.whereHint')}</p>
          <ul className="visits-bars">
            {report.sections.map((s) => (
              <li key={s.section}>
                <span className="visits-bar-label">{name(s.section)}</span>
                <span className="visits-bar-track"><span className="visits-bar-fill" style={{ width: `${pct(s.seconds)}%` }} /></span>
                <span className="visits-bar-value">{pct(s.seconds)}% · {duration(s.seconds)}</span>
              </li>
            ))}
          </ul>

          {report.games.length > 0 && (
            <>
              <h3>{t('admin.visits.gamesTitle')}</h3>
              <div className="users-table-container">
                <table className="users-table">
                  <thead><tr><th>{t('admin.visits.game')}</th><th>{t('admin.visits.visits')}</th><th>{t('admin.visits.time')}</th></tr></thead>
                  <tbody>
                    {report.games.map((g) => (
                      <tr key={g.game}>
                        <td>{t(`games.items.${g.game}.title`, { defaultValue: g.game })}</td>
                        <td>{g.sessions}</td>
                        <td>{duration(g.seconds)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h3>{t('admin.visits.entriesTitle')}</h3>
          <p className="admin-muted">{t('admin.visits.entriesHint')}</p>
          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>{t('admin.visits.section')}</th>
                  <th>{t('admin.visits.entries')}</th>
                  <th>{t('admin.visits.bounced')}</th>
                  <th>{t('admin.visits.exits')}</th>
                </tr>
              </thead>
              <tbody>
                {report.entries.map((e) => {
                  const exits = report.exits.find((x) => x.section === e.section)?.sessions || 0;
                  const rate = e.sessions > 0 ? Math.round((e.bounced / e.sessions) * 100) : 0;
                  return (
                    <tr key={e.section}>
                      <td>{name(e.section)}</td>
                      <td>{e.sessions}</td>
                      <td>{e.bounced} ({rate}%)</td>
                      <td>{exits}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h3>{t('admin.visits.usersTitle')}</h3>
          <p className="admin-muted">{t('admin.visits.usersHint')}</p>
          {report.users.length === 0 && <p className="admin-muted">{t('admin.visits.noUsers')}</p>}
          {report.users.length > 0 && (
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>{t('admin.users.email')}</th>
                    <th>{t('admin.visits.visits')}</th>
                    <th>{t('admin.visits.time')}</th>
                    <th>{t('admin.visits.whereTitle')}</th>
                    <th>{t('admin.visits.last')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.users.map((u) => {
                    const parts = Object.entries(u.sections || {}).sort((a, b) => b[1] - a[1]);
                    return (
                      <tr key={u.email}>
                        <td>{u.email}</td>
                        <td>{u.sessions}</td>
                        <td>{duration(u.seconds)}</td>
                        <td className="admin-muted">
                          {parts.map(([id, s]) => `${name(id)} ${u.seconds > 0 ? Math.round((s / u.seconds) * 100) : 0}%`).join(' · ')}
                        </td>
                        <td className="admin-muted">{u.last_at ? new Date(u.last_at).toLocaleString(i18n.language) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default VisitsPanel;
