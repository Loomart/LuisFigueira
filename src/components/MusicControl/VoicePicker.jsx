import { useId, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { voicePreference, speakLine } from '../../lib/voice/player';

// Elección de la voz de los juegos (femenina / masculina) dentro del panel de música y voz.
// `onChange(gender)` guarda la preferencia (solo con consentimiento; lo decide MusicControl).
const VoicePicker = ({ onChange }) => {
  const { t, i18n } = useTranslation();
  const { gender } = useSyncExternalStore(voicePreference.subscribe, voicePreference.getSnapshot);
  const lang = (i18n.language || 'en').slice(0, 2);
  const titleId = useId();

  const listen = () => speakLine(t('voice.sample'), { lang, full: true });

  const pick = (g) => {
    voicePreference.set(g);
    onChange?.(g);
    listen();
  };

  return (
    <div className="voice-picker">
      <p className="music-panel__title" id={titleId}>{t('voice.title')}</p>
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
      <button type="button" className="voice-picker__listen" onClick={listen}>
        <span aria-hidden="true">🔊</span> {t('voice.listen')}
      </button>
      <p className="music-panel__note">{t('voice.note')}</p>
    </div>
  );
};

export default VoicePicker;
