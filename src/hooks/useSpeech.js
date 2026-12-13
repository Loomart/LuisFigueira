import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const SPEECH_LANG = { es: 'es-ES', en: 'en-US', pt: 'pt-PT' };

/**
 * Text-to-speech (Web Speech API) para los juegos infantiles.
 * Si el navegador no tiene voz, no hace nada: los juegos deben seguir
 * funcionando de forma visual.
 */
export default function useSpeech() {
  const { i18n } = useTranslation();
  const lang = SPEECH_LANG[i18n.language?.slice(0, 2)] || 'en-US';

  const speak = useCallback((text) => {
    try {
      if (!text || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch {
      /* sin voz */
    }
  }, [lang]);

  // Corta la voz al cerrar el juego.
  useEffect(() => () => {
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  }, []);

  return speak;
}
