import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../Modal';
import { canPromptInstall, detectPlatform, promptInstall, subscribeInstall } from '../../lib/installApp';
import './InstallApp.css';

const PLATFORMS = ['ios', 'android', 'desktop'];
const ICONS = { ios: '📱', android: '🤖', desktop: '💻' };

/** Tutorial: cómo poner un icono de la web en la pantalla de inicio, según el dispositivo y el navegador. */
export default function InstallGuide({ onClose }) {
  const { t } = useTranslation();
  const [platform, setPlatform] = useState(detectPlatform);
  const nativeReady = useSyncExternalStore(subscribeInstall, canPromptInstall, canPromptInstall);
  const sections = t(`installApp.${platform}.sections`, { returnObjects: true });

  return (
    <Modal title={t('installApp.title')} onClose={onClose} className="install-modal">
      <div className="install-guide">
        <p className="install-intro">{t('installApp.intro')}</p>

        {nativeReady && (
          <button type="button" className="install-native" onClick={() => promptInstall().then((ok) => ok && onClose())}>
            {t('installApp.installNow')}
          </button>
        )}

        <div className="install-tabs" role="tablist" aria-label={t('installApp.device')}>
          {PLATFORMS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={platform === p}
              className={`install-tab${platform === p ? ' is-active' : ''}`}
              onClick={() => setPlatform(p)}
            >
              <span aria-hidden="true">{ICONS[p]}</span> {t(`installApp.tabs.${p}`)}
            </button>
          ))}
        </div>

        <div role="tabpanel">
          {Array.isArray(sections) && sections.map((s) => (
            <div className="install-section" key={s.name}>
              <h3>{s.name}</h3>
              <ol>{s.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            </div>
          ))}
        </div>

        <p className="install-tip">💡 {t('installApp.tip')}</p>
        <p className="install-later">{t('installApp.later')}</p>
      </div>
    </Modal>
  );
}
