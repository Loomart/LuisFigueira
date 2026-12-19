// Sonidos cortos del puzzle con Web Audio (sin archivos). Avisan a la música de fondo con pingGameSound.
import { pingGameSound } from '../../lib/gameAudio';

let ctx = null;
const audio = () => {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
};

const tone = (ac, freq, start, dur, type = 'sine', gain = 0.18) => {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(ac.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
};

/** "Clac" de dos piezas que encajan. */
export const playSnap = () => {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  tone(ac, 620, t, 0.07, 'triangle', 0.22);
  tone(ac, 930, t + 0.03, 0.08, 'sine', 0.12);
  pingGameSound(0.15);
};

/** Melodía de puzzle terminado. */
export const playDone = () => {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  [523, 659, 784, 1047].forEach((f, i) => tone(ac, f, t + i * 0.13, 0.35, 'triangle', 0.2));
  tone(ac, 1319, t + 0.55, 0.6, 'sine', 0.14);
  pingGameSound(1.3);
};
