// Música de fondo (menú y partida), sintetizada con Web Audio (sin archivos de audio:
// nada que licenciar ni que cargar, y la CSP no se ve afectada).
// Estilo "cartoon": marimba, bajo, acordes cortos y una batería sencilla.
//  - menu: 132 bpm, C-Am-F-G, batería llena.
//  - game: 116 bpm, Am-F-C-G (más aventurera), batería más ligera para no cansar jugando.

const LEVEL = 0.5; // volumen maestro con el slider al 100 % (suave)
const LOOKAHEAD = 0.25; // s por delante que se programan
const TICK_MS = 80;

import { holdGameAudio, releaseGameAudio } from '../../lib/gameAudio';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Por compás: nota grave, acorde (stabs) y melodía [paso 0-7, midi, duración en pasos].
const TRACKS = {
  menu: {
    bpm: 132,
    swing: 0.1, // las corcheas pares duran más, las impares menos
    drums: { kick: [0, 3, 4], snare: [2, 6], snareVol: 0.16, hatVol: 0.07, kickVol: 0.55 },
    bars: [
      { bass: 48, chord: [60, 64, 67], mel: [[0, 76, 1], [1, 79, 1], [2, 76, 2], [4, 72, 2], [6, 74, 2]] },
      { bass: 45, chord: [57, 60, 64], mel: [[0, 76, 2], [2, 72, 2], [4, 69, 2], [6, 72, 2]] },
      { bass: 41, chord: [57, 60, 65], mel: [[0, 81, 2], [2, 79, 1], [3, 77, 1], [4, 76, 2], [6, 72, 2]] },
      { bass: 43, chord: [59, 62, 67], mel: [[0, 74, 2], [2, 71, 2], [4, 74, 2], [6, 67, 2]] },
      { bass: 48, chord: [60, 64, 67], mel: [[0, 79, 1], [1, 76, 1], [2, 72, 2], [4, 76, 2], [6, 79, 2]] },
      { bass: 45, chord: [57, 60, 64], mel: [[0, 81, 2], [2, 76, 2], [4, 72, 1], [5, 76, 1], [6, 69, 2]] },
      { bass: 41, chord: [57, 60, 65], mel: [[0, 77, 2], [2, 81, 2], [4, 79, 1], [5, 77, 1], [6, 76, 2]] },
      { bass: 43, chord: [59, 62, 67], mel: [[0, 74, 2], [2, 76, 1], [3, 74, 1], [4, 72, 4]] },
    ],
  },
  game: {
    bpm: 116,
    swing: 0.08,
    drums: { kick: [0, 4], snare: [2, 6], snareVol: 0.09, hatVol: 0.045, kickVol: 0.4 },
    bars: [
      { bass: 45, chord: [57, 60, 64], mel: [[0, 76, 1], [1, 79, 1], [2, 81, 2], [4, 79, 1], [5, 76, 1], [6, 72, 2]] },
      { bass: 41, chord: [57, 60, 65], mel: [[0, 77, 1], [1, 81, 1], [2, 84, 2], [4, 81, 1], [5, 77, 1], [6, 76, 2]] },
      { bass: 48, chord: [60, 64, 67], mel: [[0, 79, 1], [1, 76, 1], [2, 72, 2], [4, 74, 1], [5, 76, 1], [6, 79, 2]] },
      { bass: 43, chord: [59, 62, 67], mel: [[0, 74, 2], [2, 71, 1], [3, 74, 1], [4, 79, 2], [6, 74, 2]] },
      { bass: 45, chord: [57, 60, 64], mel: [[0, 81, 2], [2, 84, 1], [3, 81, 1], [4, 79, 2], [6, 76, 2]] },
      { bass: 41, chord: [57, 60, 65], mel: [[0, 77, 1], [1, 79, 1], [2, 81, 2], [4, 84, 2], [6, 81, 2]] },
      { bass: 48, chord: [60, 64, 67], mel: [[0, 79, 1], [1, 84, 1], [2, 83, 1], [3, 79, 1], [4, 76, 2], [6, 72, 2]] },
      { bass: 43, chord: [59, 62, 67], mel: [[0, 74, 1], [1, 76, 1], [2, 79, 2], [4, 71, 2], [6, 74, 2]] },
    ],
  },
};

export const createMusic = () => {
  let ctx = null;
  let master = null;
  let timer = null;
  const audioKey = Symbol('music'); // mientras suena, la música de la web se pausa (lib/gameAudio)
  let wanted = false; // alguien quiere música
  let wantedTrack = 'menu'; // pista pedida
  let track = TRACKS.menu; // pista que suena
  let eighth = 0;
  let muted = false;
  let volume = 1; // 0..1, ajustable por el jugador
  let step = 0; // 0..63
  let nextTime = 0;

  const ensureCtx = () => {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); // quita brillo: sonido más suave
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    master.connect(lp);
    lp.connect(ctx.destination);
    return ctx;
  };

  const note = (type, midi, t, dur, peak) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = hz(midi);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  };

  let noiseBuf = null;
  const noise = (t, dur, type, freq, peak) => {
    if (!noiseBuf) { // 1 s de ruido blanco, reutilizado
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  };

  const kick = (t, vol) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + 0.25);
  };

  const schedule = (s, t) => {
    const bar = track.bars[Math.floor(s / 8)];
    const dr = track.drums;
    const i = s % 8;
    // Batería: bombo sincopado (1, 2-y, 3), caja en 2 y 4, hi-hat en todas las corcheas.
    if (dr.kick.includes(i)) kick(t, dr.kickVol);
    if (dr.snare.includes(i)) noise(t, 0.13, 'bandpass', 1900, dr.snareVol);
    noise(t, 0.04, 'highpass', 7000, i % 2 ? dr.hatVol : dr.hatVol * 0.55);
    if (s === 63) noise(t + eighth * 0.5, 0.1, 'bandpass', 1900, dr.snareVol * 0.75); // redoble antes del bucle
    // Bajo sincopado y saltarín.
    if (i === 0) note('triangle', bar.bass, t, 0.2, 0.3);
    if (i === 3) note('triangle', bar.bass + 12, t, 0.12, 0.14);
    if (i === 4) note('triangle', bar.bass + 7, t, 0.2, 0.26);
    if (i === 7) note('triangle', bar.bass + 12, t, 0.12, 0.12);
    // Acorde corto a contratiempo.
    if (i === 2 || i === 6) bar.chord.forEach((m) => note('sine', m, t, 0.12, 0.06));
    // Melodía tipo marimba (triángulo + armónico sinusoidal una octava arriba).
    bar.mel.forEach(([at, m, len]) => {
      if (at !== i) return;
      const d = Math.min(0.7, len * eighth * 0.9);
      note('triangle', m, t, d, 0.16);
      note('sine', m + 12, t, d * 0.5, 0.035);
    });
  };

  const tick = () => {
    if (!ctx) return;
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      schedule(step, nextTime);
      nextTime += eighth * (step % 2 === 0 ? 1 + track.swing : 1 - track.swing);
      step = (step + 1) % 64;
    }
  };

  const run = () => {
    if (timer || !wanted || muted || !ensureCtx()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    track = TRACKS[wantedTrack];
    eighth = 60 / track.bpm / 2;
    step = 0;
    nextTime = ctx.currentTime + 0.1;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime); // parte del volumen actual (cambio de pista suave)
    master.gain.linearRampToValueAtTime(LEVEL * volume, ctx.currentTime + 1.2); // entrada suave
    timer = setInterval(tick, TICK_MS);
    holdGameAudio(audioKey);
  };

  const halt = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
    releaseGameAudio(audioKey);
    if (ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); // salida suave
    }
  };

  const onVisibility = () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (wanted && !muted) ctx.resume().catch(() => {});
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    /** Pide música ('menu' o 'game'). Si ya suena esa pista no hace nada; si suena otra, cambia.
     *  Si el navegador aún bloquea el audio, reintenta al llamar de nuevo tras un gesto. */
    start(name = 'menu') {
      wanted = true;
      if (timer && wantedTrack === name) {
        if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
        return;
      }
      wantedTrack = name;
      halt();
      run();
    },
    stop() { wanted = false; halt(); },
    setMuted(m) {
      muted = m;
      if (m) halt(); else run();
    },
    /** Volumen 0..1 (efecto inmediato si está sonando). */
    setVolume(v) {
      volume = v;
      if (timer && ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(LEVEL * volume, ctx.currentTime + 0.08);
      }
    },
    isMuted: () => muted,
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility);
      wanted = false;
      halt();
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
};
