import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { pingGameSound } from '../lib/gameAudio';

const SPEECH_LANG = { es: 'es-ES', en: 'en-US', pt: 'pt-PT', fr: 'fr-FR' };

// Elige la mejor voz instalada para el idioma (p. ej. pt-PT, si no pt-BR, si no cualquier pt;
// fr-FR, si no fr-CA/fr-BE/fr-CH).
function pickVoice(voices, lang) {
  const norm = (l) => (l || '').replace('_', '-').toLowerCase();
  const target = norm(lang);
  const base = target.slice(0, 2);
  const matches = voices.filter((v) => norm(v.lang).slice(0, 2) === base);
  if (!matches.length) return null;
  return (
    matches.find((v) => norm(v.lang) === target && v.localService) ||
    matches.find((v) => norm(v.lang) === target) ||
    matches.find((v) => v.localService) ||
    matches[0]
  );
}

/**
 * Text-to-speech (Web Speech API) para los juegos infantiles.
 * Usa una voz del idioma actual de la página (es / en / pt / fr).
 * Si el navegador no tiene voz, no hace nada: los juegos deben seguir
 * funcionando de forma visual.
 * speak(text, { onEnd, full }): onEnd se llama al terminar (o interrumpirse) la frase.
 * Una frase `full` (o con onEnd: explicaciones y finales de ronda) no se corta si el niño
 * toca otra cosa mientras suena: las demás frases se ignoran hasta que acabe. Solo otra
 * frase `full` (o cerrar el juego) la interrumpe.
 * Devuelve false si no se ha podido hablar; en ese caso onEnd no se llamará.
 */
export default function useSpeech() {
  const { i18n } = useTranslation();
  const lang = SPEECH_LANG[i18n.language?.slice(0, 2)] || 'en-US';
  const voicesRef = useRef([]);
  // Frase en curso (referencia fuerte: Chrome puede recoger el objeto y cortar la voz o perder onend).
  const currentRef = useRef(null);

  // Las voces se cargan de forma asíncrona en muchos navegadores.
  useEffect(() => {
    if (!('speechSynthesis' in window)) return undefined;
    const synth = window.speechSynthesis;
    const load = () => { voicesRef.current = synth.getVoices(); };
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => synth.removeEventListener?.('voiceschanged', load);
  }, []);

  const speak = useCallback((text, { onEnd, full = !!onEnd } = {}) => {
    try {
      if (!text || !('speechSynthesis' in window)) return false;
      const synth = window.speechSynthesis;
      const playing = currentRef.current;
      // No cortes una explicación a medias por un toque suelto.
      if (playing?.full && !full && synth.speaking) return false;
      if (playing) playing.replaced = true;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const entry = { u, full, replaced: false };
      currentRef.current = entry;
      u.lang = lang;
      const voices = voicesRef.current.length ? voicesRef.current : synth.getVoices();
      const voice = pickVoice(voices, lang);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      }
      u.rate = 0.85;
      u.onend = () => {
        if (currentRef.current === entry) currentRef.current = null;
        onEnd?.();
      };
      u.onerror = () => {
        if (currentRef.current === entry) currentRef.current = null;
        // Si la cortó otra frase, no cuentes el final: aún no ha terminado de hablar.
        if (!entry.replaced) onEnd?.();
      };
      pingGameSound(0.6); // pausa ya la música de la web; mientras hable, lib/gameAudio lo detecta solo
      synth.speak(u);
      return true;
    } catch {
      /* sin voz */
      return false;
    }
  }, [lang]);

  // Corta la voz al cerrar el juego.
  useEffect(() => () => {
    try {
      if (currentRef.current) currentRef.current.replaced = true;
      currentRef.current = null;
      window.speechSynthesis?.cancel();
    } catch { /* noop */ }
  }, []);

  return speak;
}
