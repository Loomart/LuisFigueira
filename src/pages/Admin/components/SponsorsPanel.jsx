import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchSiteFlag, saveSiteFlag } from '../../../lib/siteFlags';

/** Patrocinios: interruptor para mostrar u ocultar el bote de miel de Montimel. */
const SponsorsPanel = ({ onNotice }) => {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let off = false;
    fetchSiteFlag('montimel').then((v) => { if (!off) setEnabled(v); });
    return () => { off = true; };
  }, []);

  const toggle = useCallback(async () => {
    setBusy(true);
    const next = !enabled;
    const ok = await saveSiteFlag('montimel', next);
    if (ok) setEnabled(next);
    onNotice?.(ok
      ? { type: 'success', message: t('admin.sponsors.saved') }
      : { type: 'error', message: t('admin.sponsors.saveError') });
    setBusy(false);
  }, [enabled, onNotice, t]);

  return (
    <section className="dashboard-section" aria-labelledby="admin-sponsors-title">
      <h2 id="admin-sponsors-title">{t('admin.sponsors.title')}</h2>
      <p className="admin-muted">{t('admin.sponsors.subtitle')}</p>
      <p>
        <strong>🍯 {t('admin.sponsors.montimel')}</strong>:{' '}
        {enabled === null ? t('admin.loading') : enabled ? t('admin.sponsors.on') : t('admin.sponsors.off')}
      </p>
      <button type="button" className="btn-secondary" onClick={toggle} disabled={busy || enabled === null}>
        {enabled ? t('admin.sponsors.hide') : t('admin.sponsors.show')}
      </button>
      <p className="admin-muted">{t('admin.sponsors.note')}</p>
    </section>
  );
};

export default SponsorsPanel;
