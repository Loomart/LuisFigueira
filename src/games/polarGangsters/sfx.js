// Efectos de sonido sintetizados con Web Audio (sin archivos: nada que licenciar ni que cargar, y la CSP
// no cambia). Mismo estilo "cartoon" que la música. Volumen y silencio propios (menú de ajustes, ver prefs.js).
// Uso: registry.get('sfx').play('jump'). Para añadir un sonido: nueva entrada en SOUNDS.

import { pingGameSound } from '../../lib/gameAudio';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const MIN_GAP = 0.03; // s mínimos entre dos reproducciones del mismo sonido (evita saturar al coger muchas monedas)

const BASE = 0.55; // volumen maestro con el slider al 100 %

export const createSfx = () => {
  let muted = false;
  let volume = 1;
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  const last = {};

  const ensure = () => {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = BASE * volume;
    master.connect(ctx.destination);
    return true;
  };

  // Tono que desliza de f0 a f1 Hz.
  const tone = (type, f0, f1, dur, vol, delay = 0) => {
    pingGameSound(delay + dur); // pausa la música de la web mientras suena
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  };

  // Ruido filtrado (golpes, explosiones); la frecuencia del filtro va de f0 a f1.
  const noise = (dur, vol, type, f0, f1 = f0, delay = 0) => {
    pingGameSound(delay + dur);
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.03);
  };

  // Notas MIDI seguidas cada `step` segundos.
  const seq = (type, notes, step, dur, vol, delay = 0) =>
    notes.forEach((m, i) => tone(type, hz(m), hz(m), dur, vol, delay + i * step));

  const SOUNDS = {
    select: () => tone('triangle', 660, 990, 0.1, 0.12),
    jump: () => tone('square', 300, 700, 0.12, 0.08),
    jump2: () => { tone('square', 500, 1000, 0.12, 0.08); tone('triangle', 1000, 1500, 0.08, 0.05, 0.05); },
    land: () => tone('sine', 140, 60, 0.09, 0.18),
    coin: () => { tone('triangle', 988, 988, 0.07, 0.12); tone('triangle', 1319, 1319, 0.16, 0.12, 0.06); },
    orb: () => seq('triangle', [72, 76, 79, 84], 0.06, 0.16, 0.12),
    life: () => seq('triangle', [76, 80, 83, 88, 95], 0.07, 0.2, 0.13),
    key: () => seq('square', [79, 84, 88], 0.08, 0.14, 0.07),
    checkpoint: () => seq('triangle', [72, 79, 84], 0.09, 0.2, 0.12),
    hurt: () => { tone('sawtooth', 420, 90, 0.28, 0.13); noise(0.15, 0.12, 'lowpass', 2000, 300); },
    shield: () => { tone('sine', 1500, 2500, 0.1, 0.1); noise(0.1, 0.07, 'highpass', 3000, 5000); },
    stomp: () => { tone('sine', 180, 620, 0.14, 0.2); tone('square', 620, 300, 0.08, 0.05, 0.1); },
    bossHit: () => { tone('sawtooth', 160, 50, 0.3, 0.18); noise(0.25, 0.16, 'lowpass', 900, 200); tone('sine', 260, 700, 0.14, 0.14); },
    bossDown: () => { noise(0.7, 0.2, 'lowpass', 2500, 150); seq('triangle', [60, 64, 67, 72, 76, 79], 0.09, 0.25, 0.14, 0.35); },
    bossIntro: () => { tone('sawtooth', 90, 55, 0.7, 0.15); noise(0.5, 0.07, 'lowpass', 300, 120); },
    bossShot: () => tone('square', 700, 180, 0.18, 0.09),
    cannon: () => { noise(0.25, 0.2, 'lowpass', 900, 150); tone('sine', 110, 45, 0.22, 0.25); },
    boom: () => { noise(0.45, 0.22, 'lowpass', 1800, 120); tone('sine', 140, 40, 0.35, 0.22); },
    pit: () => tone('sine', 900, 90, 0.7, 0.12),
    tick: () => tone('square', 1100, 1100, 0.03, 0.04),
    win: () => { seq('triangle', [67, 72, 76, 79, 84], 0.1, 0.22, 0.14); [72, 76, 79, 84].forEach((m) => tone('triangle', hz(m), hz(m), 0.5, 0.07, 0.5)); },
    lose: () => seq('triangle', [64, 60, 57, 52], 0.18, 0.3, 0.15),
  };

  return {
    play(name) {
      const fn = SOUNDS[name];
      if (!fn || muted || volume === 0 || !ensure()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      if (now - (last[name] ?? -1) < MIN_GAP) return;
      last[name] = now;
      fn();
    },
    setMuted(m) { muted = m; },
    setVolume(v) {
      volume = v;
      if (master) master.gain.value = BASE * volume;
    },
    isMuted: () => muted,
    destroy() { ctx?.close().catch(() => {}); ctx = null; },
  };
};
