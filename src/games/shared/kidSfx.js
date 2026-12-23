// Efectos cortos compartidos por los juegos de letras y números (tren, monstruo, burbujas, puntos y rana) y los cuentos (src/stories).
// Web Audio, sin archivos. Suenan por encima de la música de la web, sin pararla ni bajarla.

let ctx = null;
let muted = false;

const audio = () => {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
};

const tone = (freq, { at = 0, dur = 0.12, type = 'sine', vol = 0.12, to = null } = {}) => {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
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

const PENTATONIC = [0, 2, 4, 7, 9];

// Soplido: ruido filtrado que sube y baja.
const whoosh = () => {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const dur = 0.45;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(400, ac.currentTime);
  filter.frequency.linearRampToValueAtTime(1300, ac.currentTime + dur * 0.4);
  filter.frequency.linearRampToValueAtTime(300, ac.currentTime + dur);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.001, ac.currentTime);
  gain.gain.linearRampToValueAtTime(0.22, ac.currentTime + dur * 0.35);
  gain.gain.linearRampToValueAtTime(0.001, ac.currentTime + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
};

export const kidSfx = {
  whoosh,
  setMuted: (m) => { muted = !!m; },
  click: () => tone(620, { dur: 0.08, type: 'triangle', to: 900 }),
  pop: () => tone(420, { dur: 0.09, to: 1100, vol: 0.16 }),
  oops: () => tone(300, { dur: 0.18, type: 'triangle', to: 190 }),
  munch: () => [0, 0.09].forEach((at) => tone(210, { at, dur: 0.07, type: 'square', vol: 0.05, to: 120 })),
  burp: () => tone(120, { dur: 0.35, type: 'sawtooth', vol: 0.07, to: 70 }),
  /** Pasar la página de un cuento. */
  page: () => tone(260, { dur: 0.16, type: 'triangle', vol: 0.09, to: 520 }),
  hop: () => tone(280, { dur: 0.2, to: 640 }),
  whistle: () => [0, 0.28].forEach((at, i) => [740, 932].forEach((f) => tone(f, { at, dur: i ? 0.55 : 0.2, type: 'triangle', vol: 0.07 }))),
  /** Nota que sube por la escala: el paso n de una cadena (unir puntos, contar). */
  step: (n) => tone(262 * 2 ** ((PENTATONIC[n % 5] + 12 * Math.floor((n % 15) / 5)) / 12), { dur: 0.22, type: 'triangle' }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.28, type: 'triangle' })),
};
