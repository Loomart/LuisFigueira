import { useCallback, useEffect, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { speakLine, cancelVoice, prepareVoice } from '../lib/voice/player';

/**
 * Voz de los juegos infantiles, en el idioma actual de la página (es / en / pt / fr).
 * Usa los audios pregrabados con la voz elegida (femenina o masculina, en el menú de
 * música y voz de la cabecera) y, si una frase no tiene audio, la voz del navegador.
 * Si no hay ninguna de las dos, no hace nada: los juegos deben seguir funcionando de forma visual.
 *
 * speak(line, { onEnd, full }): `line` es un texto o { text, parts } (ver src/lib/voice/text.js).
 * onEnd se llama al terminar (o fallar) la frase.
 * Una frase `full` (o con onEnd: explicaciones y finales de ronda) no se corta si el niño
 * toca otra cosa mientras suena: las demás frases se ignoran hasta que acabe. Solo otra
 * frase `full` (o cerrar el juego) la interrumpe.
 * Devuelve false si no se ha podido hablar; en ese caso onEnd no se llamará.
 *
 * Cada frase nueva debe estar en el inventario de voces (scripts/voice/inventory.mjs).
 */
export default function useSpeech() {
  const { i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);
  const owner = useId();

  // Descarga ya la lista de audios del idioma, para que la primera frase no espere.
  useEffect(() => { prepareVoice(lang); }, [lang]);

  const speak = useCallback(
    (line, { onEnd, full = !!onEnd } = {}) => {
      // La voz nunca debe tumbar un juego: speak se llama dentro de efectos de React, y un error ahí
      // desmonta toda la página (pantalla en blanco o negra).
      try {
        return speakLine(line, { lang, onEnd, full, owner });
      } catch (err) {
        if (import.meta.env?.DEV) console.error('[voz]', err);
        return false;
      }
    },
    [lang, owner],
  );

  // Corta la voz al cerrar el juego.
  useEffect(() => () => cancelVoice(owner), [owner]);

  return speak;
}
