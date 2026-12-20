// Música de fondo de toda la web: una pista tranquila de jazz/lounge con toque lofi, sintetizada con Web Audio.
// No hay archivos de audio: la música es original y está escrita aquí (nada que licenciar ni que descargar,
// y la CSP no cambia).
//  - 74 bpm con swing, 16 compases (ii-V-I en Do con un puente en Fa): piano eléctrico (FM suave con trémolo),
//    contrabajo, batería con escobillas, vibráfono en vueltas alternas y un crujido de vinilo muy bajo.
//  - Pausar es suspender el AudioContext: el tiempo de audio se congela y al reanudar sigue en el mismo punto.
//  - Los efectos de los juegos suenan por encima sin cortarla. Mientras habla la voz baja de volumen
//    (VOICE_DUCK) y sube al acabar. Solo se pausa si un juego pide silencio (holdGameAudio: su propia música,
//    la prueba de oído, grabar la voz) y vuelve tras un pequeño margen (lib/gameAudio).
//  - Los navegadores solo dejan sonar tras un gesto: empieza con el primer toque o tecla en la página.
//  - Un juego puede poner su propia música con setGameTrack(pista): la lounge se calla (y guarda su compás),
//    suena la del juego con el mismo play/pausa/volumen, y al quitarla (null) vuelve la lounge. Los efectos
//    del juego no la pausan; mientras habla la voz solo baja de volumen.

import { isGameAudioBusy, isVoiceBusy, subscribeGameAudio } from './gameAudio';

const BPM = 74;
const SWING = 0.22; // corcheas largas-cortas
const EIGHTH = 60 / BPM / 2;
const STEPS = 16 * 8; // 16 compases de 8 corcheas
const LOOKAHEAD = 0.3; // s por delante que se programan
const TICK_MS = 90;
const LEVEL = 0.55; // ganancia con el volumen al 100 %
const RESUME_DELAY_MS = 1200; // silencio del juego necesario antes de volver
const POLL_MS = 200;
const VOICE_DUCK = 0.3; // volumen relativo de la música (la lounge o la de un juego) mientras habla la voz
const SWITCH_FADE = 0.35; // s de fundido al cambiar entre la lounge y la música de un juego
export const DEFAULT_VOLUME = 0.25;

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Por compás: bajo (raíz), acorde (voicing de piano) y melodía de vibráfono [corchea 0-7, midi, duración en corcheas].
const BARS = [
  { root: 38, chord: [53, 57, 60, 64], mel: [[2, 69, 1], [3, 72, 1], [4, 76, 3]] }, // Dm9
  { root: 43, chord: [53, 57, 59, 64], mel: [[0, 74, 2], [2, 71, 1], [3, 74, 1], [4, 76, 4]] }, // G13
  { root: 36, chord: [52, 55, 59, 62], mel: [[1, 79, 1], [2, 76, 2], [4, 74, 4]] }, // Cmaj9
  { root: 45, chord: [55, 59, 60, 64], mel: [[0, 72, 2], [2, 71, 2], [4, 67, 4]] }, // Am9
  { root: 38, chord: [53, 57, 60, 64], mel: [[2, 69, 1], [3, 72, 1], [4, 77, 2], [6, 76, 2]] }, // Dm9
  { root: 43, chord: [53, 57, 59, 64], mel: [[0, 74, 4], [5, 71, 1], [6, 74, 2]] }, // G13
  { root: 40, chord: [55, 59, 62, 64], mel: [[0, 71, 2], [2, 74, 2], [4, 79, 4]] }, // Em7
  { root: 45, chord: [55, 61, 64, 67], mel: [[0, 73, 4], [4, 76, 2], [6, 79, 2]] }, // A7
  { root: 41, chord: [57, 60, 64, 67], mel: [[0, 81, 3], [3, 79, 1], [4, 76, 4]] }, // Fmaj9
  { root: 41, chord: [56, 60, 63, 67], mel: [[0, 80, 2], [2, 79, 2], [4, 75, 4]] }, // Fm9
  { root: 40, chord: [55, 59, 62, 64], mel: [[0, 79, 2], [2, 76, 1], [3, 74, 1], [4, 71, 4]] }, // Em7
  { root: 45, chord: [55, 61, 64, 67], mel: [[0, 73, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2]] }, // A7
  { root: 38, chord: [53, 57, 60, 64], mel: [[0, 81, 2], [2, 77, 2], [4, 76, 2], [6, 72, 2]] }, // Dm9
  { root: 43, chord: [53, 57, 59, 64], mel: [[0, 74, 3], [3, 76, 1], [4, 71, 4]] }, // G13
  { root: 36, chord: [52, 55, 59, 62], mel: [[0, 72, 2], [2, 76, 2], [4, 79, 2], [6, 83, 2]] }, // Cmaj9
  { root: 43, chord: [53, 55, 60, 62], mel: [[0, 81, 4], [4, 79, 4]] }, // G7sus
];

/* ------------------------------------------------------------------ motor de audio */

let ctx = null;
let out = null; // volumen y fundidos
let mix = null; // suma de instrumentos (antes del filtro)
let keysBus = null; // piano eléctrico (con trémolo)
let loungeBus = null; // toda la lounge (se apaga mientras suena la música de un juego)
let gameBus = null; // música del juego activo
let gameDuck = null; // baja la música del juego mientras habla la voz (o la silencia el juego)
let gameTrack = null; // pista del juego activo ({ steps, stepDur, setup, schedule }) o null
let gameStep = 0;
let gameLoop = 0;
let gameMuted = false;
let voiceDucked = false;
let noiseBuf = null;
let timer = null;
let step = 0;
let loop = 0;
let nextTime = 0;

const makeImpulse = (seconds, decay) => {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
  }
  return buf;
};

// Crujido de vinilo: unos segundos de chasquidos sueltos en bucle, muy bajo.
const startVinyl = () => {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    d[i] = (Math.random() * 2 - 1) * 0.012; // siseo
    if (Math.random() < 0.0004) d[i] += (Math.random() * 2 - 1) * 0.5; // chasquido
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 2400;
  f.Q.value = 0.6;
  const g = ctx.createGain();
  g.gain.value = 0.12;
  src.connect(f).connect(g).connect(loungeBus);
  src.start();
};

const ensureCtx = () => {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null;
  }
  ctx.onstatechange = () => {
    state.running = ctx.state === 'running';
    if (state.running) poll();
    emit();
  };
  out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  loungeBus = ctx.createGain();
  loungeBus.gain.value = gameTrack ? 0 : 1;
  loungeBus.connect(out);
  gameDuck = ctx.createGain();
  gameDuck.gain.value = gameTrack ? 1 : 0;
  gameDuck.connect(out);
  gameBus = ctx.createGain();
  gameBus.connect(gameDuck);
  // Filtro paso bajo: sonido cálido y algo apagado, como de cinta.
  const warm = ctx.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 3200;
  warm.Q.value = 0.5;
  warm.connect(loungeBus);
  mix = ctx.createGain();
  mix.connect(warm);
  // Reverberación suave de sala.
  const verb = ctx.createConvolver();
  verb.buffer = makeImpulse(2.4, 3);
  const wet = ctx.createGain();
  wet.gain.value = 0.32;
  mix.connect(verb).connect(wet).connect(warm);
  // Piano eléctrico con trémolo lento.
  keysBus = ctx.createGain();
  keysBus.gain.value = 0.85;
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 4.2;
  depth.gain.value = 0.12;
  lfo.connect(depth).connect(keysBus.gain);
  lfo.start();
  keysBus.connect(mix);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i += 1) nd[i] = Math.random() * 2 - 1;
  startVinyl();
  return ctx;
};

const env = (g, t, peak, attack, dur) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
};

// Piano eléctrico: FM suave (el modulador se apaga rápido: ataque brillante y cola redonda).
const epiano = (midi, t, dur, vel) => {
  const f = hz(midi);
  const car = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const g = ctx.createGain();
  car.frequency.value = f;
  mod.frequency.value = f;
  modGain.gain.setValueAtTime(f * 1.4, t);
  modGain.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
  mod.connect(modGain).connect(car.frequency);
  env(g, t, 0.07 * vel, 0.008, dur);
  car.connect(g).connect(keysBus);
  car.start(t); mod.start(t);
  car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
};

// Contrabajo: seno con un poco de triángulo (se oye también en altavoces pequeños).
const bass = (midi, t, dur, vel) => {
  const g = ctx.createGain();
  env(g, t, 0.2 * vel, 0.015, dur);
  [['sine', 1, 1], ['triangle', 2, 0.25]].forEach(([type, mult, amt]) => {
    const o = ctx.createOscillator();
    const a = ctx.createGain();
    o.type = type;
    o.frequency.value = hz(midi) * mult;
    a.gain.value = amt;
    o.connect(a).connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
  g.connect(mix);
};

// Vibráfono: seno con armónico suave y entrada lenta.
const vibes = (midi, t, dur) => {
  const g = ctx.createGain();
  env(g, t, 0.045, 0.02, dur + 0.6);
  [[1, 1], [4, 0.12]].forEach(([mult, amt]) => {
    const o = ctx.createOscillator();
    const a = ctx.createGain();
    o.frequency.value = hz(midi) * mult;
    a.gain.value = amt;
    o.connect(a).connect(g);
    o.start(t);
    o.stop(t + dur + 0.7);
  });
  g.connect(mix);
};

const noise = (t, dur, type, freq, q, peak, attack = 0.004) => {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  env(g, t, peak, attack, dur);
  src.connect(f).connect(g).connect(mix);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
};

const kick = (t, vel) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  env(g, t, 0.17 * vel, 0.006, 0.3);
  o.connect(g).connect(mix);
  o.start(t);
  o.stop(t + 0.35);
};

const schedule = (s, t) => {
  const barIdx = Math.floor(s / 8);
  const bar = BARS[barIdx];
  const next = BARS[(barIdx + 1) % BARS.length];
  const i = s % 8;
  const human = () => (Math.random() - 0.5) * 0.012; // pequeño desajuste humano

  // Batería lofi: bombo en 1 y "y" del 3, caja suave (escobilla) en 2 y 4, escobillas en las corcheas.
  if (i === 0) kick(t, 1);
  if (i === 5) kick(t + human(), 0.6);
  if (i === 2 || i === 6) noise(t + human(), 0.22, 'bandpass', 1800, 0.8, 0.05, 0.012);
  noise(t + human(), i % 2 ? 0.06 : 0.12, 'highpass', 6500, 0.7, i % 2 ? 0.018 : 0.028, 0.01);

  // Bajo: raíz, quinta y nota de paso cromática hacia el siguiente compás.
  if (i === 0) bass(bar.root, t, EIGHTH * 3.2, 1);
  if (i === 4) bass(bar.root + 7, t, EIGHTH * 2.2, 0.8);
  if (i === 7) bass(next.root + (next.root > bar.root ? -1 : 1), t, EIGHTH * 0.9, 0.6);

  // Piano: acorde largo al empezar el compás y un toque corto a contratiempo en los compases pares.
  if (i === 0) bar.chord.forEach((m, k) => epiano(m, t + k * 0.012, EIGHTH * 7, 1));
  if (i === 3 && barIdx % 2 === 1) bar.chord.forEach((m) => epiano(m, t + human(), EIGHTH * 1.6, 0.55));

  // Vibráfono: melodía en las vueltas impares; en las pares, solo la primera nota de cada frase (más aire).
  bar.mel.forEach(([at, m, len], k) => {
    if (at !== i) return;
    if (loop % 2 === 1 && k > 0) return;
    vibes(m, t + human(), Math.min(2.4, len * EIGHTH));
  });
};

const tick = () => {
  if (!ctx || ctx.state !== 'running') return;
  // Si el contexto estuvo parado, no programes el tiempo perdido de golpe.
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    if (gameTrack) {
      gameTrack.setup(ctx, gameBus);
      gameTrack.schedule(gameStep, nextTime, gameLoop);
      nextTime += gameTrack.stepDur(gameStep);
      gameStep += 1;
      if (gameStep >= gameTrack.steps) { gameStep = 0; gameLoop += 1; }
      continue;
    }
    schedule(step, nextTime);
    nextTime += EIGHTH * (step % 2 === 0 ? 1 + SWING : 1 - SWING);
    step += 1;
    if (step >= STEPS) { step = 0; loop += 1; }
  }
};

/* ------------------------------------------------------------------ estado y control */

const state = {
  playing: true, // la persona quiere música (play / pausa)
  volume: DEFAULT_VOLUME, // 0..1
  started: false, // se ha intentado arrancar (existe el AudioContext)
  running: false, // el navegador deja sonar ahora (tras un gesto o si ya tenía permiso)
  ducked: false, // en pausa porque suena un juego
  game: false, // suena la música de un juego en vez de la lounge
  supported: typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext),
};
let snapshot = { ...state };
const listeners = new Set();
const emit = () => {
  snapshot = { ...state };
  listeners.forEach((fn) => fn());
};

let suspendTimer = null;
let pollTimer = null;
let lastBusy = 0;

// Curva suave (el volumen bajo es de verdad bajo); la lounge baja mientras habla la voz.
const target = () => LEVEL * state.volume * state.volume * 1.6 * (!gameTrack && voiceDucked ? VOICE_DUCK : 1);
const audible = () => state.playing && state.started && !state.ducked && !document.hidden;

const ramp = (value, seconds) => {
  const now = ctx.currentTime;
  out.gain.cancelScheduledValues(now);
  out.gain.setValueAtTime(out.gain.value, now);
  out.gain.linearRampToValueAtTime(value, now + seconds);
};

const apply = () => {
  if (!ctx) return;
  clearTimeout(suspendTimer);
  if (audible()) {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    ramp(target(), 0.9); // entrada suave
    if (!timer) {
      if (!nextTime) nextTime = ctx.currentTime + 0.15;
      timer = setInterval(tick, TICK_MS);
    }
  } else if (ctx.state === 'running') {
    const fade = state.ducked ? 0.12 : 0.4; // ante un juego, apaga rápido
    ramp(0, fade);
    // Congela el tiempo de audio al acabar el fundido: al volver sigue en el mismo compás.
    suspendTimer = setTimeout(() => {
      if (!audible() && ctx) ctx.suspend().catch(() => {});
    }, fade * 1000 + 40);
  }
};

// Volumen de la música del juego: baja mientras habla la voz y se calla si el juego está silenciado.
const applyGameDuck = (seconds = 0.25) => {
  if (!ctx || !gameTrack) return;
  const v = gameMuted ? 0 : voiceDucked ? VOICE_DUCK : 1;
  const now = ctx.currentTime;
  gameDuck.gain.cancelScheduledValues(now);
  gameDuck.gain.setValueAtTime(gameDuck.gain.value, now);
  gameDuck.gain.linearRampToValueAtTime(v, now + seconds);
};

const poll = () => {
  const now = performance.now();
  // Los efectos no la pausan: la voz solo la baja un poco (la del juego o la lounge).
  const voice = isVoiceBusy();
  if (voice !== voiceDucked) {
    voiceDucked = voice;
    if (gameTrack) applyGameDuck(voice ? 0.15 : 0.6);
    else if (ctx && audible()) ramp(target(), voice ? 0.15 : 0.6);
  }
  if (gameTrack) return;
  if (isGameAudioBusy()) {
    lastBusy = now;
    if (!state.ducked) { state.ducked = true; emit(); apply(); }
  } else if (state.ducked && now - lastBusy > RESUME_DELAY_MS) {
    state.ducked = false;
    emit();
    apply();
  }
};

let initialized = false;
const init = () => {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  subscribeGameAudio(poll); // reacción inmediata al empezar un sonido del juego
  pollTimer = setInterval(poll, POLL_MS); // detecta el final (y la voz)
  document.addEventListener('visibilitychange', apply);
  // Autoplay: al cargar lo intentamos sin más. Si el navegador lo bloquea, el contexto queda
  // en espera y el primer toque, clic o tecla lo arranca (start() es idempotente).
  start();
  const onGesture = () => { if (state.playing) start(); };
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, onGesture, { capture: true, passive: true }));
};

const start = () => {
  if (!ensureCtx()) return;
  state.started = true;
  poll();
  emit();
  apply();
  state.running = ctx.state === 'running';
};

export const backgroundMusic = {
  /** Llamar al montar la app. */
  init,
  getSnapshot: () => snapshot,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** Aplica preferencias guardadas (antes o después del primer gesto). */
  configure({ playing, volume } = {}) {
    if (typeof playing === 'boolean') state.playing = playing;
    if (typeof volume === 'number' && volume >= 0 && volume <= 1) state.volume = volume;
    emit();
    apply();
  },
  /** Botón Play: también vale como primer gesto. */
  play() {
    state.playing = true;
    start();
  },
  pause() {
    state.playing = false;
    emit();
    apply();
  },
  setVolume(v) {
    state.volume = Math.min(1, Math.max(0, v));
    emit();
    if (ctx && audible()) ramp(target(), 0.08);
  },
  /** Música propia de un juego (p. ej. createChaseTrack de Atrapa la mosca) o null para volver a la lounge. */
  setGameTrack(track) {
    if (track === gameTrack) return;
    gameTrack = track || null;
    gameStep = 0;
    gameLoop = 0;
    voiceDucked = false;
    gameMuted = false;
    state.game = !!gameTrack;
    if (gameTrack) state.ducked = false; // con su música, el juego ya no pausa nada
    lastBusy = performance.now(); // al volver a la lounge, espera a que el juego calle
    if (ctx) {
      const now = ctx.currentTime;
      [[loungeBus, gameTrack ? 0 : 1], [gameDuck, gameTrack ? 1 : 0]].forEach(([node, v]) => {
        node.gain.cancelScheduledValues(now);
        node.gain.setValueAtTime(node.gain.value, now);
        node.gain.linearRampToValueAtTime(v, now + SWITCH_FADE);
      });
      // Corta lo programado por delante para que entre ya la otra música.
      nextTime = Math.min(nextTime, now + 0.05);
    }
    poll();
    emit();
    apply();
  },
  /** El botón de silencio del juego también calla su música (sin tocar la preferencia de la web). */
  setGameTrackMuted(muted) {
    gameMuted = !!muted;
    applyGameDuck(0.15);
  },
  /** Solo para pruebas. */
  _debug: () => ({ game: !!gameTrack, gameStep, gameLoop, gameDuck: gameDuck?.gain.value, lounge: loungeBus?.gain.value, ctxState: ctx?.state, time: ctx?.currentTime, step, loop, gain: out?.gain.value, pollTimer: !!pollTimer }),
};

if (import.meta.env?.DEV && typeof window !== 'undefined') window.__bgMusic = backgroundMusic;
