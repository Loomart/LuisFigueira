import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useConsent } from '../../context/useConsent';
import { isInstallHintSeen, isStandalone, markInstallHintSeen } from '../../lib/installApp';
import InstallGuide from './InstallGuide';
import './InstallApp.css';

const SHOW_AFTER_MS = 6000;

/**
 * Aviso de una sola vez «añade la web a tu pantalla de inicio». Aparece unos segundos después
 * de entrar, solo si aún no se ha visto, la web no está ya instalada, ya se decidió lo de las
 * cookies y no se está en /games (no molestar a los peques) ni en el panel. Cualquier botón
 * (Cómo se hace / No volver a mostrar / ×) lo da por visto: no vuelve a salir.
 * La guía también se abre a mano desde el menú «Más» (`InstallMenuItem`).
 */
export default function InstallApp() {
  const { t } = useTranslation();
  const { consent } = useConsent() || {};
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const [guide, setGuide] = useState(false);
  const allowed = !pathname.startsWith('/games') && !pathname.startsWith('/cuentos') && !pathname.startsWith('/panel-privado');
  const ready = Boolean(consent?.decided) && allowed;

  useEffect(() => {
    if (!ready || isStandalone() || isInstallHintSeen()) return undefined;
    const id = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(id);
  }, [ready]);

  const dismiss = () => {
    markInstallHintSeen({ persist: !!consent?.preferences });
    setVisible(false);
  };

  return (
    <>
      {visible && ready && !guide && (
        <aside className="install-banner" role="region" aria-label={t('installApp.title')}>
          <span className="install-banner-icon" aria-hidden="true">📲</span>
          <p>{t('installApp.banner.text')}</p>
          <div className="install-banner-actions">
            <button type="button" className="install-btn primary" onClick={() => { dismiss(); setGuide(true); }}>
              {t('installApp.banner.show')}
            </button>
            <button type="button" className="install-btn" onClick={dismiss}>
              {t('installApp.banner.never')}
            </button>
          </div>
          <button type="button" className="install-banner-close" onClick={dismiss} aria-label={t('installApp.banner.never')}>×</button>
        </aside>
      )}
      {guide && <InstallGuide onClose={() => setGuide(false)} />}
    </>
  );
}
