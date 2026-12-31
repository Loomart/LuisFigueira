// Los 25 sonidos incluidos, calculados muestra a muestra (originales, sin archivos que descargar ni licenciar).
// Son funciones puras que devuelven un Float32Array mono: sirven igual en el navegador y en las comprobaciones.

export const RATE = 44100;
const TAU = Math.PI * 2;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Ruido repetible: el mismo sonido sale igual cada vez.
const noiseGen = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
};
const lowpass = (freq) => {
  const a = 1 - Math.exp((-TAU * freq) / RATE);
  let y = 0;
  return (x) => { y += a * (x - y); return y; };
};
const highpass = (freq) => {
  const lp = lowpass(freq);
  return (x) => x - lp(x);
};

// Rellena, iguala el pico y cierra con un fundido corto (sin chasquido al final).
const render = (secs, peak, fn) => {
  const n = Math.round(secs * RATE);
  const out = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i += 1) {
    out[i] = fn(i / RATE, i);
    max = Math.max(max, Math.abs(out[i]));
  }
  const tail = Math.min(n, Math.round(0.012 * RATE));
  for (let i = 0; i < n; i += 1) out[i] *= (peak / (max || 1)) * Math.min(1, (n - 1 - i) / tail);
  return out;
};

const drop = (secs, from, to, bend, decay, peak = 0.95) => {
  let ph = 0;
  return render(secs, peak, (t) => {
    ph += (TAU * (to + (from - to) * Math.exp(-t * bend))) / RATE;
    return Math.sin(ph) * Math.exp(-t * decay) * Math.min(1, t * 800);
  });
};

const hat = (secs, decay) => {
  const n = noiseGen(7);
  const f = highpass(7500);
  const partials = [2.1, 3.3, 4.7, 5.9, 7.1].map((m) => m * 1180);
  return render(secs, 0.6, (t) => f(n() * 0.7 + partials.reduce((s, p) => s + Math.sign(Math.sin(TAU * p * t)), 0) * 0.12) * Math.exp(-t * decay));
};

const bass = (midi) => {
  const f = hz(midi);
  const lp = lowpass(900);
  return render(0.6, 0.85, (t) => {
    const saw = 2 * ((f * t) % 1) - 1;
    return (lp(saw) * 0.6 + Math.sin(TAU * f * t)) * Math.min(1, t * 300) * Math.exp(-t * 3.2);
  });
};

// Tecla de piano eléctrico: el brillo se apaga antes que la nota.
const key = (f, t, decay) => Math.sin(TAU * f * t + 1.8 * Math.exp(-t * 6) * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * decay) * Math.min(1, t * 400);
const note = (midi) => render(0.9, 0.7, (t) => key(hz(midi), t, 4));
const chord = (midis) => render(2.4, 0.75, (t) => midis.reduce((s, m) => s + key(hz(m), t, 1.5), 0));

const RECIPES = {
  kick: () => drop(0.45, 170, 46, 32, 8),
  snare: () => {
    const n = noiseGen(3);
    const f = highpass(1400);
    return render(0.28, 0.85, (t) => f(n()) * Math.exp(-t * 17) + Math.sin(TAU * 190 * t) * Math.exp(-t * 26) * 0.7);
  },
  clap: () => {
    const n = noiseGen(11);
    const hp = highpass(900);
    const lp = lowpass(4200);
    return render(0.3, 0.8, (t) => {
      const burst = [0, 0.011, 0.023].reduce((s, d) => s + (t >= d && t < d + 0.01 ? Math.exp(-(t - d) * 260) : 0), 0);
      return lp(hp(n())) * (burst + (t >= 0.032 ? Math.exp(-(t - 0.032) * 18) : 0));
    });
  },
  hatClosed: () => hat(0.08, 60),
  hatOpen: () => hat(0.42, 9),
  tomLow: () => drop(0.5, 150, 82, 14, 7, 0.9),
  tomHigh: () => drop(0.4, 260, 150, 16, 8.5, 0.85),
  rim: () => render(0.09, 0.75, (t) => (Math.sin(TAU * 1720 * t) + Math.sin(TAU * 820 * t) * 0.6) * Math.exp(-t * 70)),
  cowbell: () => {
    const lp = lowpass(5200);
    return render(0.36, 0.6, (t) => lp(Math.sign(Math.sin(TAU * 562 * t)) + Math.sign(Math.sin(TAU * 845 * t))) * (Math.exp(-t * 40) * 0.6 + Math.exp(-t * 10) * 0.5));
  },
  shaker: () => {
    const n = noiseGen(23);
    const f = highpass(5200);
    return render(0.14, 0.5, (t) => f(n()) * Math.min(1, t * 30) * Math.exp(-Math.max(0, t - 0.03) * 32));
  },
  bassC: () => bass(36), bassEb: () => bass(39), bassF: () => bass(41), bassG: () => bass(43), bassBb: () => bass(46),
  keyC: () => note(72), keyEb: () => note(75), keyF: () => note(77), keyG: () => note(79), keyBb: () => note(82),
  chordCm: () => chord([60, 63, 67, 70]),
  chordAb: () => chord([56, 60, 63, 67]),
  chordBb: () => chord([58, 62, 65, 68]),
  crash: () => {
    const n = noiseGen(31);
    const f = highpass(3800);
    return render(1.8, 0.65, (t) => f(n()) * (Math.exp(-t * 14) * 0.6 + Math.exp(-t * 2.4) * 0.6));
  },
  riser: () => {
    const n = noiseGen(41);
    let y = 0;
    let ph = 0;
    return render(2.5, 0.6, (t) => {
      const k = t / 2.5;
      y += (0.02 + 0.6 * k * k) * (n() - y);
      ph += (TAU * (110 + 770 * k * k)) / RATE;
      return (y + Math.sin(ph) * 0.18) * k * k;
    });
  },
};

const cache = new Map();
/** Muestras de un sonido incluido (se calculan la primera vez que hacen falta). */
export const builtinSamples = (id) => {
  if (!cache.has(id)) cache.set(id, RECIPES[id]());
  return cache.get(id);
};

/** Picos (0..1) para dibujar la onda. */
export const peaksOf = (data, bins) => {
  const size = data.length / bins;
  let max = 0.001;
  const peaks = Array.from({ length: bins }, (_, b) => {
    let p = 0;
    const end = Math.min(data.length, Math.ceil((b + 1) * size));
    for (let i = Math.floor(b * size); i < end; i += 1) p = Math.max(p, Math.abs(data[i]));
    max = Math.max(max, p);
    return p;
  });
  return peaks.map((p) => p / max);
};
