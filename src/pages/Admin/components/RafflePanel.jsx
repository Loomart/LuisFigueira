import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const RafflePanel = ({ data }) => {
  const { t, i18n } = useTranslation();
  const { report, loading, saving, error, reload, setWinning } = data;
  const [prize, setPrize] = useState('');
  const [search, setSearch] = useState('');

  const tickets = report?.tickets || [];
  const winning = report?.winning_number || null;
  const q = search.trim().toLowerCase();
  const shown = tickets.filter((x) => !q || x.ticket.includes(q) || x.email.toLowerCase().includes(q) || x.nickname.toLowerCase().includes(q));
  const winners = tickets.filter((x) => x.won);
  const validPrize = /^[0-9]{5}$/.test(prize);

  const save = async (e) => {
    e.preventDefault();
    if (!validPrize) return;
    if (await setWinning(prize)) setPrize('');
  };

  const clear = () => {
    if (window.confirm(t('admin.raffle.clearConfirm'))) setWinning(null);
  };

  const row = (x) => (
    <tr key={x.ticket + x.email}>
      <td><strong>{x.ticket}</strong></td>
      <td>{x.email}</td>
      <td>{x.nickname}</td>
      <td className="admin-muted">{new Date(x.created_at).toLocaleString(i18n.language)}</td>
    </tr>
  );

  const head = (
    <thead>
      <tr>
        <th>{t('admin.raffle.ticket')}</th>
        <th>{t('admin.users.email')}</th>
        <th>{t('admin.raffle.player')}</th>
        <th>{t('admin.raffle.date')}</th>
      </tr>
    </thead>
  );

  return (
    <section className="dashboard-section" aria-labelledby="admin-raffle-title">
      <div className="section-head">
        <div>
          <h2 id="admin-raffle-title">{t('admin.raffle.title')}</h2>
          <p className="admin-muted">{t('admin.raffle.subtitle')}</p>
        </div>
        <div className="predictor-actions">
          <button type="button" className="btn-secondary" onClick={reload} disabled={loading}>{t('admin.raffle.reload')}</button>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{t(error)}</p>}
      {loading && <p className="admin-muted">{t('admin.loading')}</p>}

      {report && !error && (
        <>
          <div className="predictor-stats">
            <div className="predictor-stat">
              <span className="predictor-stat-label">{t('admin.raffle.total')}</span>
              <span className="predictor-stat-value">{report.total}</span>
            </div>
            <div className="predictor-stat">
              <span className="predictor-stat-label">{t('admin.raffle.firstPrize')}</span>
              <span className="predictor-stat-value">{winning || '—'}</span>
              {winning && <span className="admin-muted">{t('admin.raffle.lastThree', { digits: winning.slice(-3) })}</span>}
            </div>
          </div>

          <h3>{t('admin.raffle.setTitle')}</h3>
          <p className="admin-muted">{t('admin.raffle.setHint')}</p>
          <form className="predictor-actions" onSubmit={save}>
            <input
              className="role-select"
              inputMode="numeric"
              maxLength={5}
              placeholder="12345"
              aria-label={t('admin.raffle.firstPrize')}
              value={prize}
              onChange={(e) => setPrize(e.target.value.replace(/\D/g, ''))}
            />
            <button type="submit" className="btn-secondary" disabled={!validPrize || saving}>{t('admin.raffle.save')}</button>
            {winning && <button type="button" className="btn-secondary" onClick={clear} disabled={saving}>{t('admin.raffle.clear')}</button>}
          </form>

          {winning && (
            <>
              <h3>{t('admin.raffle.winnersTitle', { count: winners.length })}</h3>
              <p className="admin-muted">{t('admin.raffle.winnersHint')}</p>
              {winners.length === 0
                ? <p className="admin-muted">{t('admin.raffle.noWinners')}</p>
                : <div className="users-table-container"><table className="users-table">{head}<tbody>{winners.map(row)}</tbody></table></div>}
            </>
          )}

          <h3>{t('admin.raffle.allTitle')}</h3>
          <p className="admin-muted">{t('admin.raffle.allHint')}</p>
          <input
            className="role-select"
            type="search"
            placeholder={t('admin.raffle.search')}
            aria-label={t('admin.raffle.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {tickets.length === 0
            ? <p className="admin-muted">{t('admin.raffle.empty')}</p>
            : <div className="users-table-container"><table className="users-table">{head}<tbody>{shown.map(row)}</tbody></table></div>}
        </>
      )}
    </section>
  );
};

export default RafflePanel;
