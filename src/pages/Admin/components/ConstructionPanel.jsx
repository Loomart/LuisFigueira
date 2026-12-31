import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchSiteFlags, saveSiteFlag } from '../../../lib/siteFlags';
import { CONSTRUCTION_PAGES } from '../../../components/UnderConstruction/pages';
import { HIDEABLE_GAMES } from '../../../data/games';

/** Construcción: interruptor por página para enseñar «en construcción» al público (el admin la sigue viendo). */
const ConstructionPanel = ({ onNotice }) => {
  const { t } = useTranslation();
  const [flags, setFlags] = useState(null);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    let off = false;
    fetchSiteFlags().then((v) => { if (!off) setFlags(v); });
    return () => { off = true; };
  }, []);

  const toggle = useCallback(async (id) => {
    const key = `build_${id}`;
    setBusy(id);
    const next = !flags[key];
    const ok = await saveSiteFlag(key, next);
    if (ok) setFlags((f) => ({ ...f, [key]: next }));
    onNotice?.(ok
      ? { type: 'success', message: t('admin.construction.saved') }
      : { type: 'error', message: t('admin.construction.saveError') });
    setBusy('');
  }, [flags, onNotice, t]);

  return (
    <section className="dashboard-section" aria-labelledby="admin-construction-title">
      <h2 id="admin-construction-title">{t('admin.construction.title')}</h2>
      <p className="admin-muted">{t('admin.construction.subtitle')}</p>
      {flags === null ? <p>{t('admin.loading')}</p> : (
        <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '0.6rem' }}>
          {CONSTRUCTION_PAGES.map((p) => {
            const on = Boolean(flags[`build_${p.id}`]);
            return (
              <li key={p.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                <strong style={{ minWidth: '12rem' }}>{p.icon} {t(`admin.construction.pages.${p.id}`)}</strong>
                <span className="admin-muted">{on ? t('admin.construction.on') : t('admin.construction.off')}</span>
                <button type="button" className="btn-secondary" onClick={() => toggle(p.id)} disabled={busy === p.id}>
                  {on ? t('admin.construction.open') : t('admin.construction.put')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <h3>{t('admin.construction.gamesTitle')}</h3>
      <p className="admin-muted">{t('admin.construction.gamesSubtitle')}</p>
      {flags !== null && (
        <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '0.6rem' }}>
          {HIDEABLE_GAMES.map((g) => {
            const hidden = Boolean(flags[`build_${g.id}`]);
            return (
              <li key={g.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                <strong style={{ minWidth: '12rem' }}>{g.icon} {t(`admin.construction.hideable.${g.id}`)}</strong>
                <span className="admin-muted">{hidden ? t('admin.construction.hidden') : t('admin.construction.shown')}</span>
                <button type="button" className="btn-secondary" onClick={() => toggle(g.id)} disabled={busy === g.id}>
                  {hidden ? t('admin.construction.showGames') : t('admin.construction.hideGames')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ConstructionPanel;
