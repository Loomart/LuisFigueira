import { useTranslation } from 'react-i18next';

const IncidentsPanel = ({ data }) => {
  const { t, i18n } = useTranslation();
  const { onlyOpen, setOnlyOpen, items, loading, error, reload, setResolved } = data;
  const fmt = (iso) => new Date(iso).toLocaleString(i18n.language);

  return (
    <section className="dashboard-section" aria-labelledby="admin-incidents-title">
      <div className="section-head">
        <div>
          <h2 id="admin-incidents-title">{t('admin.incidents.title')}</h2>
          <p className="admin-muted">{t('admin.incidents.subtitle')}</p>
        </div>
        <div className="predictor-actions">
          <label className="admin-muted">
            <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />{' '}
            {t('admin.incidents.onlyOpen')}
          </label>
          <button type="button" className="btn-secondary" onClick={reload} disabled={loading}>{t('admin.incidents.reload')}</button>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{t(error)}</p>}
      {loading && <p className="admin-muted">{t('admin.loading')}</p>}
      {!loading && !error && items.length === 0 && <p className="admin-muted">{t('admin.incidents.empty')}</p>}

      <ul className="messages-list">
        {items.map((r) => (
          <li key={r.id} className="message-card">
            <p><strong>{t(`reportBug.kinds.${r.kind}`, { defaultValue: r.kind })}</strong>{r.resolved ? ` · ✅ ${t('admin.incidents.resolved')}` : ''}</p>
            <p style={{ whiteSpace: 'pre-wrap' }}>{r.message}</p>
            <p className="admin-muted">
              {fmt(r.created_at)} · {t('admin.incidents.where')}: {r.page}{r.game ? ` (${t(`games.items.${r.game}.title`, { defaultValue: r.game })})` : ''}
              {' · '}{r.profile ? t(`admin.incidents.profile.${r.profile}`) : '—'} · {r.lang} · {r.viewport} · {r.signed_in ? t('admin.incidents.signedIn') : t('admin.incidents.anonymous')}
            </p>
            <p className="admin-muted" title={r.agent}>{r.agent.slice(0, 90)}</p>
            <button type="button" className="btn-secondary" onClick={() => setResolved(r.id, !r.resolved)}>
              {r.resolved ? t('admin.incidents.reopen') : t('admin.incidents.resolve')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default IncidentsPanel;
