// Pitidos de la prueba de oído (Web Audio, sin ficheros). Cada pitido va solo al oído izquierdo o derecho
// con un ChannelMerger (más fiable que el panorama estéreo). El volumen es relativo: REF_GAIN es el
// «sonido de prueba» que el mayor ajusta con el volumen del aparato; los niveles bajan desde ahí en dB.
import { holdGameAudio, releaseGameAudio } from '../../lib/gameAudio';

const REF_GAIN = 0.18; // nunca más alto que esto: el sonido de prueba es el más fuerte de todo el juego
const HOLD_KEY = 'senseCheck';
export const PIP_ON = 0.22; // s
export const PIP_OFF = 0.16; // s

let ctx = null;

const context = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
};

/** ¿Puede este navegador hacer los pitidos? */
export const canPlayTones = () => typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);

/** Para la música de fondo de la web mientras dura la prueba de oído (y la deja volver al salir). */
export const holdQuiet = () => holdGameAudio(HOLD_KEY);
export const releaseQuiet = () => releaseGameAudio(HOLD_KEY);

/**
 * Toca `pips` pitidos de `freq` Hz en `ear` ('left', 'right' o 'both'), `db` decibelios por debajo
 * del sonido de prueba, empezando dentro de `delay` segundos. Devuelve cuánto dura todo, en segundos.
 */
export const playTone = ({ freq, ear = 'both', db = 0, pips = 3, delay = 0 }) => {
  const ac = context();
  const total = delay + pips * (PIP_ON + PIP_OFF);
  if (!ac) return total;
  const amp = REF_GAIN * 10 ** (Math.min(0, db) / 20);
  const merger = ac.createChannelMerger(2);
  merger.connect(ac.destination);
  const gain = ac.createGain();
  gain.gain.value = 0;
  if (ear !== 'right') gain.connect(merger, 0, 0);
  if (ear !== 'left') gain.connect(merger, 0, 1);
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  osc.connect(gain);
  const t0 = ac.currentTime + 0.05 + delay;
  const ramp = 0.02; // sin chasquidos
  for (let i = 0; i < pips; i += 1) {
    const s = t0 + i * (PIP_ON + PIP_OFF);
    gain.gain.setValueAtTime(0, s);
    gain.gain.linearRampToValueAtTime(amp, s + ramp);
    gain.gain.setValueAtTime(amp, s + PIP_ON - ramp);
    gain.gain.linearRampToValueAtTime(0, s + PIP_ON);
  }
  osc.start(t0);
  const end = t0 + pips * (PIP_ON + PIP_OFF);
  osc.stop(end);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); merger.disconnect(); };
  return total + 0.05;
};

/** Cierra el audio al salir del juego. */
export const closeTones = () => {
  releaseQuiet();
  if (ctx) {
    ctx.close().catch(() => {});
    ctx = null;
  }
};
