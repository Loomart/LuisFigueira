// Sonidos cortos de los juegos de casino, sintetizados con Web Audio (sin ficheros).
// Cada efecto avisa con pingGameSound para que la música de la web se pause mientras suena.
import { pingGameSound } from '../../lib/gameAudio';
import { isMuted } from './wallet';

let ctx = null;
const audio = () => {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
};

const tone = (freq, dur, { type = 'sine', gain = 0.12, delay = 0, slide = 0 } = {}) => {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
};

const play = (seconds, fn) => {
  if (isMuted()) return;
  try {
    fn();
    pingGameSound(seconds);
  } catch { /* sin audio */ }
};

export const sfx = {
  chip: () => play(0.12, () => { tone(2400, 0.05, { type: 'triangle', gain: 0.08 }); tone(3100, 0.06, { type: 'triangle', gain: 0.05, delay: 0.03 }); }),
  card: () => play(0.1, () => tone(900, 0.08, { type: 'square', gain: 0.03, slide: -500 })),
  tick: () => play(0.05, () => tone(1500, 0.03, { type: 'square', gain: 0.025 })),
  stop: () => play(0.12, () => tone(220, 0.1, { type: 'triangle', gain: 0.12, slide: -80 })),
  lose: () => play(0.5, () => { tone(330, 0.2, { type: 'triangle', gain: 0.07 }); tone(247, 0.3, { type: 'triangle', gain: 0.07, delay: 0.18 }); }),
  bell: () => play(0.9, () => { tone(1760, 0.8, { gain: 0.08 }); tone(2637, 0.6, { gain: 0.04 }); }),
  pour: () => play(0.6, () => { for (let i = 0; i < 6; i += 1) tone(500 + i * 90, 0.09, { type: 'sine', gain: 0.04, delay: i * 0.08, slide: 200 }); }),
  sip: () => play(0.25, () => tone(320, 0.18, { type: 'sine', gain: 0.06, slide: 260 })),
  win: (big = false) => play(big ? 1.4 : 0.6, () => {
    const notes = big ? [523, 659, 784, 1047, 784, 1047, 1319] : [659, 784, 1047];
    notes.forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.1, delay: i * 0.11 }));
  }),
};
