// "Paseo sobre el hielo": música de fondo de Polar Gangsters (juego rápido), sintetizada con Web Audio.
// Pieza ORIGINAL escrita aquí para este juego (licencia: la del propio repositorio; no transcribe ni imita
// ninguna melodía existente).
//  - 132 bpm en Fa mayor, 8 compases de semicorcheas: bajo punteado, acordes cortos a contratiempo
//    (como un ukelele), carillón (glockenspiel) en la melodía, bombo, caja y maraca ligera.
//  - En las vueltas impares la melodía la dobla una flauta suave una octava abajo.
//  - Se acelera un poco al acercarse a la meta (setTempo, hasta ×1,15).
// Mismo contrato que createChaseTrack (games/tapTheFly/music.js): no tiene AudioContext propio, lib/backgroundMusic
// la programa por pasos en el suyo (setGameTrack), así el control de música de la web la gobierna igual.

const BPM = 132;
const MAX_TEMPO = 1.15;

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Por compás: bajo (raíz y quinta), acorde y melodía [semicorchea 0-15, midi, duración en semicorcheas].
const BARS = [
  { root: 41, chord: [57, 60, 65], mel: [[0, 72, 2], [2, 77, 2], [4, 76, 1], [5, 77, 1], [6, 79, 2], [8, 81, 3], [12, 77, 2], [14, 72, 2]] }, // F
  { root: 38, chord: [57, 62, 65], mel: [[0, 74, 2], [2, 77, 2], [4, 81, 2], [6, 79, 2], [8, 77, 4], [12, 74, 2], [14, 76, 2]] }, // Dm
  { root: 46, chord: [58, 62, 65], mel: [[0, 77, 2], [2, 74, 2], [4, 70, 2], [6, 74, 2], [8, 77, 1], [9, 79, 1], [10, 81, 2], [12, 82, 4]] }, // Bb
  { root: 48, chord: [58, 60, 64], mel: [[0, 81, 2], [2, 79, 2], [4, 76, 2], [6, 72, 2], [8, 74, 2], [10, 76, 2], [12, 79, 4]] }, // C7
  { root: 41, chord: [57, 60, 65], mel: [[0, 84, 3], [4, 81, 1], [5, 82, 1], [6, 81, 2], [8, 77, 2], [10, 72, 2], [12, 77, 4]] }, // F
  { root: 45, chord: [57, 60, 64], mel: [[0, 76, 2], [2, 72, 2], [4, 69, 2], [6, 72, 2], [8, 76, 1], [9, 77, 1], [10, 79, 2], [12, 81, 4]] }, // Am
  { root: 46, chord: [58, 62, 65], fifthRoot: 36, mel: [[0, 82, 2], [2, 81, 2], [4, 79, 2], [6, 77, 2], [8, 76, 1], [9, 77, 1], [10, 79, 1], [11, 81, 1], [12, 79, 2], [14, 76, 2]] }, // Bb → C
  { root: 41, chord: [57, 60, 65], mel: [[0, 77, 2], [4, 72, 1], [5, 74, 1], [6, 76, 1], [7, 77, 1], [8, 81, 2], [12, 77, 2]] }, // F (remate)
];
const STEPS = BARS.length * 16;

export const createIceTrack = () => {
  let ctx = null;
  let bus = null;
  let noiseBuf = null;
  let tempo = 1;

  const env = (g, t, peak, attack, dur) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  };

  const osc = (type, freq, t, dur, gain, dest) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = gain;
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.03);
  };

  // Carillón: seno con un parcial alto que se apaga enseguida (golpe metálico).
  const glock = (midi, t, dur) => {
    const g = ctx.createGain();
    env(g, t, 0.09, 0.003, Math.max(0.35, dur * 1.6));
    const f = hz(midi);
    osc('sine', f, t, Math.max(0.35, dur * 1.6), 1, g);
    const ping = ctx.createGain();
    env(ping, t, 0.5, 0.002, 0.08);
    osc('sine', f * 2.76, t, 0.1, 1, ping);
    ping.connect(g);
    g.connect(bus);
  };

  // Flauta suave: triángulo con un poco de soplo y vibrato tardío.
  const flute = (midi, t, dur) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.04, t + 0.04);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = hz(midi);
    if (dur > 0.25) {
      const vib = ctx.createOscillator();
      const amt = ctx.createGain();
      vib.frequency.value = 5;
      amt.gain.setValueAtTime(0, t);
      amt.gain.linearRampToValueAtTime(hz(midi) * 0.01, t + dur);
      vib.connect(amt).connect(o.frequency);
      vib.start(t);
      vib.stop(t + dur + 0.03);
    }
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.03);
  };

  // Bajo punteado (contrabajo pizzicato): triángulo + seno, corto.
  const bass = (midi, t) => {
    const g = ctx.createGain();
    env(g, t, 0.2, 0.006, 0.26);
    osc('triangle', hz(midi), t, 0.28, 0.8, g);
    osc('sine', hz(midi), t, 0.28, 0.7, g);
    g.connect(bus);
  };

  // Acorde corto a contratiempo (rasgueo de ukelele).
  const strum = (notes, t) => {
    notes.forEach((m, k) => {
      const at = t + k * 0.012;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 2400;
      const g = ctx.createGain();
      env(g, at, 0.028, 0.003, 0.16);
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = hz(m);
      o.connect(f).connect(g).connect(bus);
      o.start(at);
      o.stop(at + 0.2);
    });
  };

  const noise = (t, dur, type, freq, q, peak) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    env(g, t, peak, 0.002, dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
  };

  const kick = (t) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.1);
    env(g, t, 0.15, 0.004, 0.18);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.2);
  };

  const stepDur = () => 60 / (BPM * tempo) / 4;

  return {
    steps: STEPS,
    stepDur,
    /** Prepara los nodos en el AudioContext de la música de la web; `dest` es su bus de salida. */
    setup(audioCtx, dest) {
      if (ctx === audioCtx) return;
      ctx = audioCtx;
      bus = ctx.createGain();
      bus.gain.value = 1.3;
      // Eco corto, como de pista de hielo.
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.17;
      const fb = ctx.createGain();
      fb.gain.value = 0.22;
      const wet = ctx.createGain();
      wet.gain.value = 0.18;
      bus.connect(dest);
      bus.connect(delay);
      delay.connect(fb).connect(delay);
      delay.connect(wet).connect(dest);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i += 1) nd[i] = Math.random() * 2 - 1;
    },
    /** 1 = 132 bpm; sube al acercarse a la meta (se limita a MAX_TEMPO). */
    setTempo(mult) {
      tempo = Math.min(MAX_TEMPO, Math.max(1, Number(mult) || 1));
    },
    getTempo: () => tempo,
    schedule(s, t, loop) {
      const bar = BARS[Math.floor(s / 16) % BARS.length];
      const i = s % 16;
      const sd = stepDur();

      // Bajo: raíz en 1 y 3, quinta en 2 y 4 (en la segunda mitad, la raíz de `fifthRoot` si el acorde cambia).
      if (i % 4 === 0) {
        const root = i < 8 ? bar.root : (bar.fifthRoot ?? bar.root);
        bass(i % 8 === 0 ? root : root + 7, t);
      }
      // Rasgueo a contratiempo de cada negra.
      if (i % 4 === 2) strum(bar.chord, t);

      // Batería: bombo en 1 y 3, caja en 2 y 4, maraca en las semicorcheas pares.
      if (i === 0 || i === 8) kick(t);
      if (i === 4 || i === 12) noise(t, 0.1, 'bandpass', 2000, 0.8, 0.06);
      if (i % 2 === 0) noise(t, 0.035, 'highpass', 8000, 0.7, i % 4 === 2 ? 0.025 : 0.014);

      bar.mel.forEach(([at, m, len]) => {
        if (at !== i) return;
        const dur = len * sd;
        glock(m, t, dur);
        if (loop % 2 === 1) flute(m - 12, t, dur * 0.9);
      });
    },
  };
};
