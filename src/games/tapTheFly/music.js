// "Persecución en el jardín": música de fondo de Atrapa la mosca, sintetizada con Web Audio.
// Pieza ORIGINAL escrita aquí para este juego (licencia: la del propio repositorio; no transcribe ni imita
// ninguna melodía existente). Solo comparte el espíritu de las persecuciones cómicas de la tele:
//  - 152 bpm en Sol mayor, 16 compases de semicorcheas: bajo "oom-pah" de tuba (raíz/quinta en cada negra),
//    acordes cortos a contratiempo, caja y platillo ligeros.
//  - Saxo sintetizado (sierra con filtro que se abre, pequeño "scoop" de afinación y vibrato) con escalas
//    cromáticas rápidas; en las vueltas impares lo dobla un clarinete una octava más abajo.
//  - Remate cómico: subida cromática + caja de madera al final de cada vuelta.
// No tiene AudioContext propio: lib/backgroundMusic la programa por pasos en el suyo (ver setGameTrack),
// así el control de música de la web (play/pausa/volumen) la gobierna igual que a la música lounge.

const BPM = 152;
const MAX_TEMPO = 1.2; // con la partida avanzada, hasta ~182 bpm

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Por compás: tuba (raíz; quinta opcional), acorde a contratiempo y melodía [semicorchea 0-15, midi, duración].
const BARS = [
  { root: 43, chord: [59, 62, 67], mel: [[0, 71, 2], [2, 74, 2], [4, 79, 1], [5, 78, 1], [6, 79, 2], [8, 74, 2], [10, 71, 2], [12, 67, 2], [14, 74, 2]] }, // G
  { root: 43, chord: [59, 62, 67], mel: [[0, 71, 1], [1, 72, 1], [2, 73, 1], [3, 74, 1], [4, 76, 2], [6, 74, 2], [8, 71, 4], [14, 73, 1], [15, 74, 1]] }, // G
  { root: 45, chord: [60, 64, 69], mel: [[0, 76, 2], [2, 72, 2], [4, 69, 2], [6, 72, 2], [8, 76, 1], [9, 77, 1], [10, 76, 1], [11, 75, 1], [12, 76, 4]] }, // Am
  { root: 38, chord: [57, 60, 66], mel: [[0, 78, 2], [2, 74, 2], [4, 72, 2], [6, 69, 2], [8, 66, 2], [10, 69, 2], [12, 72, 2], [14, 73, 2]] }, // D7
  { root: 43, chord: [59, 62, 67], mel: [[0, 74, 2], [2, 79, 2], [4, 83, 1], [5, 82, 1], [6, 83, 2], [8, 79, 2], [10, 74, 2], [12, 71, 4]] }, // G
  { root: 40, chord: [56, 62, 64], mel: [[0, 68, 2], [2, 71, 2], [4, 74, 2], [6, 76, 2], [8, 80, 3], [11, 79, 1], [12, 80, 4]] }, // E7
  { root: 45, chord: [57, 61, 67], mel: [[0, 81, 1], [1, 80, 1], [2, 79, 1], [3, 78, 1], [4, 77, 1], [5, 76, 1], [6, 75, 1], [7, 74, 1], [8, 73, 2], [10, 76, 2], [12, 79, 2], [14, 76, 2]] }, // A7
  { root: 38, chord: [57, 60, 66], mel: [[0, 78, 2], [2, 74, 2], [4, 78, 2], [6, 81, 2], [8, 84, 2], [10, 81, 2], [12, 78, 2], [14, 74, 2]] }, // D7
  { root: 36, chord: [55, 60, 64], mel: [[0, 76, 2], [2, 79, 2], [4, 84, 4], [8, 83, 1], [9, 84, 1], [10, 83, 1], [11, 81, 1], [12, 79, 4]] }, // C
  { root: 37, fifth: 43, chord: [55, 58, 64], mel: [[0, 76, 2], [2, 79, 2], [4, 82, 4], [8, 81, 1], [9, 82, 1], [10, 81, 1], [11, 79, 1], [12, 76, 4]] }, // C#dim7
  { root: 38, chord: [59, 62, 67], mel: [[0, 74, 2], [2, 71, 1], [3, 72, 1], [4, 74, 2], [6, 79, 2], [8, 78, 1], [9, 79, 1], [10, 78, 1], [11, 77, 1], [12, 76, 4]] }, // G/D
  { root: 40, chord: [56, 62, 64], mel: [[0, 80, 2], [2, 76, 2], [4, 71, 2], [6, 74, 2], [8, 80, 1], [9, 81, 1], [10, 83, 2], [12, 80, 4]] }, // E7
  { root: 45, chord: [57, 61, 67], mel: [[0, 81, 2], [2, 79, 2], [4, 76, 2], [6, 73, 2], [8, 69, 1], [9, 70, 1], [10, 71, 1], [11, 72, 1], [12, 73, 2], [14, 76, 2]] }, // A7
  { root: 38, chord: [57, 60, 66], mel: [[0, 78, 1], [1, 79, 1], [2, 78, 1], [3, 77, 1], [4, 78, 2], [6, 81, 2], [8, 84, 2], [10, 81, 2], [12, 78, 2], [14, 72, 2]] }, // D7
  { root: 43, chord: [59, 62, 67], mel: [[0, 71, 2], [2, 74, 2], [4, 79, 4], [8, 74, 1], [9, 71, 1], [10, 67, 2], [12, 79, 2]] }, // G
  { root: 38, chord: [57, 60, 66], mel: [[0, 62, 1], [1, 63, 1], [2, 64, 1], [3, 65, 1], [4, 66, 1], [5, 67, 1], [6, 68, 1], [7, 69, 1], [8, 70, 1], [9, 71, 1], [10, 72, 1], [11, 73, 1], [12, 74, 2]] }, // D7: subida final
];
const STEPS = BARS.length * 16;

export const createChaseTrack = () => {
  let ctx = null;
  let bus = null;
  let noiseBuf = null;
  let tempo = 1;

  const env = (g, t, peak, attack, dur) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  };

  // Saxo: sierra + algo de cuadrada por un filtro que se abre y se cierra (soplido), "scoop" de afinación al
  // atacar y vibrato en las notas largas.
  const sax = (midi, t, dur, { vol = 1, octave = 0 } = {}) => {
    const f = hz(midi) * 2 ** octave;
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.Q.value = 3;
    filt.frequency.setValueAtTime(f * 1.5, t);
    filt.frequency.linearRampToValueAtTime(Math.min(5200, f * 5), t + 0.03);
    filt.frequency.exponentialRampToValueAtTime(f * 2.2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.085 * vol, t + 0.018);
    g.gain.setValueAtTime(0.07 * vol, t + Math.max(0.02, dur - 0.03));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const vib = dur > 0.25 ? ctx.createOscillator() : null;
    let vibAmt = null;
    if (vib) {
      vib.frequency.value = 5.5;
      vibAmt = ctx.createGain();
      vibAmt.gain.setValueAtTime(0, t);
      vibAmt.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.7);
      vib.connect(vibAmt);
    }
    [['sawtooth', 1], ['square', 0.35]].forEach(([type, amt]) => {
      const o = ctx.createOscillator();
      const a = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f * 0.97, t); // entra un pelín bajo y sube (scoop de saxo)
      o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
      if (vibAmt) vibAmt.connect(o.frequency);
      a.gain.value = amt;
      o.connect(a).connect(filt);
      o.start(t);
      o.stop(t + dur + 0.03);
    });
    if (vib) { vib.start(t); vib.stop(t + dur + 0.03); }
    filt.connect(g).connect(bus);
  };

  // Clarinete: cuadrada filtrada (armónicos impares), suave, para doblar la melodía.
  const clarinet = (midi, t, dur) => {
    const o = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = hz(midi);
    filt.type = 'lowpass';
    filt.frequency.value = 1700;
    filt.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.035, t + 0.02);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(filt).connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.03);
  };

  // Tuba: triángulo + seno, ataque blando y corta ("oom").
  const tuba = (midi, t, dur, vel = 1) => {
    const g = ctx.createGain();
    env(g, t, 0.2 * vel, 0.012, dur);
    [['triangle', 1, 0.8], ['sine', 1, 0.6], ['sine', 2, 0.15]].forEach(([type, mult, amt]) => {
      const o = ctx.createOscillator();
      const a = ctx.createGain();
      o.type = type;
      o.frequency.value = hz(midi) * mult;
      a.gain.value = amt;
      o.connect(a).connect(g);
      o.start(t);
      o.stop(t + dur + 0.03);
    });
    g.connect(bus);
  };

  // Acorde corto a contratiempo ("pah"), tipo piano de cantina.
  const stab = (midi, t) => {
    const o = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = hz(midi);
    filt.type = 'highpass';
    filt.frequency.value = 250;
    env(g, t, 0.03, 0.004, 0.12);
    o.connect(filt).connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.15);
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
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.1);
    env(g, t, 0.16, 0.004, 0.18);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.2);
  };

  // Caja de madera ("toc") para el remate.
  const woodblock = (t, pitch = 1) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 1050 * pitch;
    env(g, t, 0.09, 0.001, 0.06);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.08);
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
      // Un poco de "sala" corta (eco simple) para que el saxo no suene seco del todo.
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.11;
      const fb = ctx.createGain();
      fb.gain.value = 0.18;
      const wet = ctx.createGain();
      wet.gain.value = 0.16;
      bus.connect(dest);
      bus.connect(delay);
      delay.connect(fb).connect(delay);
      delay.connect(wet).connect(dest);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i += 1) nd[i] = Math.random() * 2 - 1;
    },
    /** 1 = 152 bpm; sube con la dificultad de la partida (se limita a MAX_TEMPO). */
    setTempo(mult) {
      tempo = Math.min(MAX_TEMPO, Math.max(1, Number(mult) || 1));
    },
    getTempo: () => tempo,
    schedule(s, t, loop) {
      const barIdx = Math.floor(s / 16) % BARS.length;
      const bar = BARS[barIdx];
      const i = s % 16;
      const sd = stepDur();
      const last = barIdx === BARS.length - 1;

      // Tuba: raíz en 1 y 3, quinta en 2 y 4 (oom-pah).
      if (i % 4 === 0) {
        const fifth = bar.fifth ?? bar.root + 7;
        tuba(i % 8 === 0 ? bar.root : fifth, t, sd * 2.2, i === 0 ? 1 : 0.85);
      }
      // "Pah": acorde a contratiempo de cada negra.
      if (i % 4 === 2) bar.chord.forEach((m, k) => stab(m, t + k * 0.004));

      // Batería: bombo en 1 y 3, caja en 2 y 4, platillo cerrado en las corcheas.
      if (i === 0 || i === 8) kick(t);
      if (i === 4 || i === 12) noise(t, 0.12, 'bandpass', 1900, 0.9, 0.07);
      if (i % 2 === 0) noise(t, 0.04, 'highpass', 7000, 0.7, i % 4 === 2 ? 0.03 : 0.018);

      // Remate al final de la vuelta: caja de madera en las últimas semicorcheas.
      if (last && i >= 13) woodblock(t, i === 15 ? 1.25 : 1);

      // Melodía: saxo siempre; clarinete una octava abajo en las vueltas impares.
      bar.mel.forEach(([at, m, len]) => {
        if (at !== i) return;
        const dur = len * sd * (len === 1 ? 0.85 : 0.78); // algo picado, saltarín
        sax(m, t, dur);
        if (loop % 2 === 1) clarinet(m - 12, t, dur);
      });
    },
  };
};
