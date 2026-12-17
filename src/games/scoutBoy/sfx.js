// Efectos de sonido sintetizados con Web Audio: no hay archivos de audio (ni licencias que revisar) y se ajustan en código.
// El contexto se crea en la primera reproducción (que siempre ocurre tras un gesto: el botón Jugar).
import { pingGameSound } from '../../lib/gameAudio';

let ctx = null;
let master = null;
let noise = null;
let muted = false; // silencio de efectos (menú de ajustes)
let volume = 1; // 0..1 (menú de ajustes)
const BASE = 0.5; // volumen maestro con el deslizador al 100 %
const effective = () => (muted ? 0 : BASE * volume);

const ensure = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = effective();
    master.connect(ctx.destination);
    // Un segundo de ruido blanco para los sonidos de «aire» (pasos, golpes, deslizarse).
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

/** Tono con barrido de frecuencia y envolvente corta. */
const tone = ({ type = 'sine', f0, f1 = f0, dur, vol = 0.3, at = 0 }) => {
  pingGameSound(at + dur); // pausa la música de la web mientras suena
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
};

/** Ruido filtrado (con barrido opcional del filtro). */
const puff = ({ dur, vol = 0.3, filter = 'bandpass', f0, f1 = f0, q = 1, at = 0 }) => {
  pingGameSound(at + dur);
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const fl = ctx.createBiquadFilter();
  fl.type = filter;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t);
  fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(g).connect(master);
  src.start(t, Math.random() * 0.5, dur + 0.05);
};

const SOUNDS = {
  // Menú: confirmar una opción (al pulsar Jugar).
  select: () => { tone({ type: 'triangle', f0: 660, f1: 660, dur: 0.08, vol: 0.22 }); tone({ type: 'triangle', f0: 990, f1: 990, dur: 0.14, vol: 0.22, at: 0.07 }); },
  // Mundo: monedas, cajas, llave, puerta, pergamino, cerradura, cofre y fanfarria de nivel.
  coin: () => { tone({ type: 'square', f0: 988, f1: 988, dur: 0.09, vol: 0.12 }); tone({ type: 'square', f0: 1568, f1: 1568, dur: 0.14, vol: 0.12, at: 0.08 }); },
  life: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f, dur: 0.14, vol: 0.25, at: i * 0.09 })),
  bump: () => { tone({ type: 'sine', f0: 220, f1: 140, dur: 0.08, vol: 0.3 }); puff({ dur: 0.05, f0: 400, f1: 300, filter: 'lowpass', vol: 0.18 }); },
  brick: () => { puff({ dur: 0.18, f0: 1800, f1: 700, vol: 0.35, q: 0.7 }); puff({ dur: 0.12, f0: 600, f1: 300, filter: 'lowpass', vol: 0.2, at: 0.02 }); },
  key: () => { tone({ type: 'triangle', f0: 880, f1: 880, dur: 0.1, vol: 0.22 }); tone({ type: 'triangle', f0: 1320, f1: 1320, dur: 0.1, vol: 0.22, at: 0.08 }); tone({ type: 'triangle', f0: 1760, f1: 1760, dur: 0.16, vol: 0.22, at: 0.16 }); },
  chest: () => { puff({ dur: 0.3, f0: 300, f1: 1200, filter: 'lowpass', vol: 0.25 }); tone({ type: 'sine', f0: 330, f1: 660, dur: 0.3, vol: 0.15 }); tone({ type: 'sine', f0: 990, f1: 990, dur: 0.25, vol: 0.12, at: 0.3 }); },
  door: () => { tone({ type: 'sawtooth', f0: 120, f1: 180, dur: 0.5, vol: 0.1 }); puff({ dur: 0.5, f0: 300, f1: 300, vol: 0.12 }); tone({ type: 'sine', f0: 60, f1: 45, dur: 0.6, vol: 0.2, at: 0.4 }); },
  // Pergamino mágico: campanas en arpegio ascendente con un brillo que se apaga (solo tonos, sin ruido).
  magic: () => {
    [880, 1174, 1568, 2093].forEach((f, i) => {
      tone({ type: 'sine', f0: f, f1: f * 1.01, dur: 0.55, vol: 0.12, at: i * 0.07 });
      tone({ type: 'sine', f0: f * 1.006, f1: f * 1.016, dur: 0.55, vol: 0.05, at: i * 0.07 }); // batido suave: sensación de campana
    });
    tone({ type: 'triangle', f0: 2637, f1: 2637, dur: 0.9, vol: 0.05, at: 0.3 });
    tone({ type: 'sine', f0: 440, f1: 1320, dur: 0.4, vol: 0.06 });
  },
  lockClick: () => { puff({ dur: 0.02, f0: 2500, f1: 2500, vol: 0.15, q: 8 }); tone({ type: 'square', f0: 900, f1: 900, dur: 0.02, vol: 0.04 }); },
  lockOk: () => { tone({ type: 'triangle', f0: 523, f1: 523, dur: 0.12, vol: 0.25 }); tone({ type: 'triangle', f0: 784, f1: 784, dur: 0.2, vol: 0.25, at: 0.12 }); },
  lockBad: () => tone({ type: 'square', f0: 180, f1: 120, dur: 0.25, vol: 0.12 }),
  win: () => { [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f, dur: 0.2, vol: 0.25, at: i * 0.12 })); tone({ type: 'triangle', f0: 1047, f1: 1047, dur: 0.45, vol: 0.25, at: 0.36 }); },
  // Enemigos: pisotón (aplastar), golpe al enemigo, derrota (desvanecerse), y los avisos de la serpiente y el escorpión.
  stomp: () => { tone({ type: 'sine', f0: 260, f1: 90, dur: 0.14, vol: 0.3 }); puff({ dur: 0.08, f0: 900, f1: 300, filter: 'lowpass', vol: 0.22 }); tone({ type: 'square', f0: 1200, f1: 800, dur: 0.06, vol: 0.05, at: 0.03 }); },
  enemyHit: () => { tone({ type: 'triangle', f0: 300, f1: 150, dur: 0.12, vol: 0.25 }); puff({ dur: 0.05, f0: 1500, f1: 900, vol: 0.18 }); },
  defeat: () => { puff({ dur: 0.25, f0: 1200, f1: 3000, vol: 0.2 }); tone({ type: 'sine', f0: 500, f1: 1000, dur: 0.2, vol: 0.12 }); },
  hiss: () => puff({ dur: 0.5, f0: 4200, f1: 2600, filter: 'highpass', vol: 0.1, q: 0.7 }),
  click: () => { puff({ dur: 0.03, f0: 3000, f1: 2500, vol: 0.15, q: 6 }); tone({ type: 'square', f0: 1800, f1: 1600, dur: 0.02, vol: 0.05 }); },
  // Salto: un «hup» que sube.
  jump: () => tone({ type: 'triangle', f0: 320, f1: 720, dur: 0.16, vol: 0.28 }),
  // Aterrizar tras caer: golpe seco y grave.
  land: () => { tone({ type: 'sine', f0: 150, f1: 55, dur: 0.12, vol: 0.35 }); puff({ dur: 0.09, f0: 500, f1: 200, filter: 'lowpass', vol: 0.25 }); },
  // Pasos al correr (suaves al andar): un toque de polvo.
  step: () => puff({ dur: 0.07, f0: 1100, f1: 500, vol: 0.14, q: 2 }),
  stepSoft: () => puff({ dur: 0.06, f0: 800, f1: 400, vol: 0.07, q: 2 }),
  // Deslizarse: arena que se arrastra.
  slide: () => puff({ dur: 0.4, f0: 2000, f1: 500, vol: 0.28, q: 0.8 }),
  // Puñetazo: silbido corto del aire.
  swing: () => puff({ dur: 0.14, f0: 2600, f1: 700, vol: 0.2, q: 1.2 }),
  // Escalera: madera al agarrar.
  climb: () => { puff({ dur: 0.05, f0: 1400, f1: 900, vol: 0.12, q: 4 }); tone({ type: 'square', f0: 520, f1: 480, dur: 0.04, vol: 0.05 }); },
  // Daño: tono que cae y un golpe.
  hurt: () => { tone({ type: 'sawtooth', f0: 420, f1: 170, dur: 0.28, vol: 0.2 }); puff({ dur: 0.1, f0: 900, f1: 300, vol: 0.2 }); },
  // Muerte: caída triste.
  die: () => { tone({ type: 'triangle', f0: 520, f1: 130, dur: 0.75, vol: 0.3 }); tone({ type: 'sine', f0: 390, f1: 90, dur: 0.75, vol: 0.12, at: 0.05 }); },
};

/** Reproduce un efecto por su nombre. Silencioso si el navegador no tiene Web Audio o si los efectos están silenciados. */
export const play = (name) => {
  if (muted || !SOUNDS[name] || !ensure()) return;
  SOUNDS[name]();
};

/** Objeto de efectos para el registro del juego: volumen y silencio propios (los gestiona prefs.js). */
export const createSfx = () => ({
  play,
  setVolume(v) {
    volume = v;
    if (master) master.gain.value = effective();
  },
  setMuted(m) {
    muted = m;
    if (master) master.gain.value = effective();
  },
  isMuted: () => muted,
  destroy() {
    ctx?.close().catch(() => {});
    ctx = null;
    master = null;
    noise = null;
  },
});
