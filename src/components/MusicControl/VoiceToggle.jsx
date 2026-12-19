import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useConsent } from '../../context/useConsent';
import { voicePreference } from '../../lib/voice/player';
import { saveVoiceEnabled } from './saveVoiceEnabled';

// Botón para silenciar o volver a activar la voz de ayuda en cualquier momento (dentro del juego).
const VoiceToggle = () => {
  const { t } = useTranslation();
  const { consent } = useConsent() || { consent: { preferences: false } };
  const { enabled } = useSyncExternalStore(voicePreference.subscribe, voicePreference.getSnapshot);
  const label = t(enabled ? 'voice.turnOff' : 'voice.turnOn');

  const toggle = () => {
    voicePreference.setEnabled(!enabled);
    saveVoiceEnabled(!enabled, consent);
  };

  return (
    <button
      type="button"
      className="modal-fullscreen voice-toggle"
      onClick={toggle}
      aria-pressed={!enabled}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" />
        {enabled
          ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
          : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  );
};

export default VoiceToggle;
