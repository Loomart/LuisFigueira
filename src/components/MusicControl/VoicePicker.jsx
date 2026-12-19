import { useId, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { voicePreference, speakLine } from '../../lib/voice/player';

// Elección de la voz de los juegos (femenina / masculina) dentro del panel de música y voz.
// `onChange(gender)` guarda la preferencia (solo con consentimiento; lo decide MusicControl).
const VoicePicker = ({ onChange, onToggle }) => {
  const { t, i18n } = useTranslation();
  const { gender, enabled } = useSyncExternalStore(voicePreference.subscribe, voicePreference.getSnapshot);
  const lang = (i18n.language || 'en').slice(0, 2);
  const titleId = useId();

  const listen = () => speakLine(t('voice.sample'), { lang, full: true });

  const pick = (g) => {
    voicePreference.set(g);
    onChange?.(g);
    if (enabled) listen();
  };

  const toggle = () => {
    voicePreference.setEnabled(!enabled);
    onToggle?.(!enabled);
  };

  return (
    <div className="voice-picker">
      <p className="music-panel__title" id={titleId}>{t('voice.title')}</p>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        className={`voice-picker__option voice-picker__switch${enabled ? ' is-active' : ''}`}
        onClick={toggle}
      >
        <span aria-hidden="true">{enabled ? '🔊' : '🔇'}</span> {t(enabled ? 'voice.on' : 'voice.off')}
      </button>
      <div className="voice-picker__options" role="radiogroup" aria-labelledby={titleId}>
        {[['female', '👩'], ['male', '👨']].map(([g, icon]) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={gender === g}
            className={`voice-picker__option${gender === g ? ' is-active' : ''}`}
            onClick={() => pick(g)}
          >
            <span aria-hidden="true">{icon}</span> {t(`voice.${g}`)}
          </button>
        ))}
      </div>
      <button type="button" className="voice-picker__listen" onClick={listen} disabled={!enabled}>
        <span aria-hidden="true">🔊</span> {t('voice.listen')}
      </button>
    </div>
  );
};

export default VoicePicker;
