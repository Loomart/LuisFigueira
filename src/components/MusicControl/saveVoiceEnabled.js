import { STORAGE_KEYS } from '../../config/constants';

/** Guarda si la voz de ayuda está activa (solo con consentimiento de preferencias). */
export const saveVoiceEnabled = (on, consent) => {
  if (!consent?.preferences) return;
  try {
    if (on) localStorage.removeItem(STORAGE_KEYS.VOICE_OFF);
    else localStorage.setItem(STORAGE_KEYS.VOICE_OFF, '1');
  } catch { /* sin almacenamiento */ }
};
