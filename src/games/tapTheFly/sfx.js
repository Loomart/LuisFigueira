// Efectos de sonido sintetizados con Web Audio (sin archivos): "plof" al aplastar,
// "boing" con la mariquita, campanita con los segundos extra y fanfarria final.
// Si el navegador no tiene Web Audio, no suena nada y el juego sigue igual.

import { pingGameSound } from '../../lib/gameAudio';

export const createSfx = () => {
  let ctx = null;
  let muted = false;

  const audio = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };

  const tone = (freq, { at = 0, dur = 0.12, type = 'sine', vol = 0.2, to = null } = {}) => {
    const ac = audio();
    if (!ac || muted) return;
    pingGameSound(at + dur); // pausa la música de la web mientras suena
    const t0 = ac.currentTime + at;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };

  return {
    /** Llamar en un toque del usuario: los navegadores solo dejan sonar tras un gesto. */
    unlock: () => { audio(); },
    setMuted: (m) => { muted = m; },
    splat: (pitch = 1) => tone(320 * pitch, { dur: 0.12, type: 'triangle', vol: 0.25, to: 90 * pitch }),
    bump: () => tone(500, { dur: 0.1, type: 'square', vol: 0.08, to: 300 }),
    golden: () => [880, 1175, 1568].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.15, vol: 0.12 })),
    clock: () => [1320, 1760].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.18, vol: 0.14 })),
    ladybug: () => tone(180, { dur: 0.35, type: 'sine', vol: 0.25, to: 420 }),
    tick: () => tone(1000, { dur: 0.05, type: 'square', vol: 0.05 }),
    end: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.12, dur: 0.22, vol: 0.14 })),
    close: () => { try { ctx?.close(); } catch { /* noop */ } ctx = null; },
  };
};
