// Super sentidos: funciones puras (sin React ni audio) de las tres pruebas de juego.
// NO es una prueba médica: solo da pistas. Los resultados viven en memoria y nunca se guardan ni se envían.
//  - Vista («Ojos de águila»): figuras cada vez más pequeñas, un ojo cada vez.
//  - Colores («Colores escondidos»): láminas de puntos (estilo pseudoisocromático, generadas aquí) con una figura.
//  - Oído («Orejas de conejo»): pitidos en el oído izquierdo o derecho, cada vez más bajos.

export const SHAPES = ['circle', 'square', 'heart', 'house'];
export const PLATE_SHAPES = ['circle', 'square', 'heart', 'star', 'triangle'];

// Generador pseudoaleatorio con semilla (mulberry32): las láminas salen iguales en cada dibujo.
export const seeded = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const pick = (list, random) => list[Math.floor(random() * list.length)];

export const shuffle = (list, random = Math.random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ------------------------------------------------------------------ Vista */

// Agudeza decimal de cada nivel. La figura mide 5 minutos de arco / agudeza vista a VISION_DISTANCE_MM
// (como las letras de los optotipos). 0,5 es el corte habitual de los cribados escolares.
export const VISION_LEVELS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.63, 0.8, 1.0];
export const VISION_DISTANCE_MM = 400; // 40 cm: tableta o móvil con el brazo de un mayor medio estirado
export const VISION_TRIES = 3; // figuras por nivel
export const VISION_TO_PASS = 2; // aciertos para pasar de nivel
export const DEFAULT_MM_PER_PX = 25.4 / 96; // 1 px CSS de un monitor de 96 ppp; se afina con la tarjeta
export const CARD_SHORT_MM = 53.98; // lado corto de una tarjeta bancaria (ISO/IEC 7810 ID-1)

/** Alto de la figura en milímetros para una agudeza decimal a una distancia. */
export const optotypeMm = (acuity, distanceMm = VISION_DISTANCE_MM) =>
  distanceMm * Math.tan(((5 / 60) * Math.PI) / 180) / acuity;

/** Alto en píxeles CSS (nunca menos de 2 px, que ya no se puede dibujar). */
export const optotypePx = (acuity, mmPerPx = DEFAULT_MM_PER_PX, distanceMm = VISION_DISTANCE_MM) =>
  Math.max(2, optotypeMm(acuity, distanceMm) / mmPerPx);

/** Figuras de un nivel: VISION_TRIES distintas de la anterior, sin repetir dos seguidas. */
export const visionRound = (random = Math.random, last = null) => {
  const out = [];
  let prev = last;
  for (let i = 0; i < VISION_TRIES; i += 1) {
    const options = SHAPES.filter((s) => s !== prev);
    prev = pick(options, random);
    out.push(prev);
  }
  return out;
};

/**
 * Estado de la prueba de un ojo: { level, tries: [bool], passed } donde `passed` es el número de niveles superados.
 * answerVision devuelve el estado siguiente y `done` cuando el ojo ha terminado.
 */
export const startVision = () => ({ level: 0, tries: [], passed: 0, done: false });

export const answerVision = (state, correct) => {
  const tries = [...state.tries, correct];
  const right = tries.filter(Boolean).length;
  const wrong = tries.length - right;
  if (right >= VISION_TO_PASS) {
    const passed = state.level + 1;
    if (passed >= VISION_LEVELS.length) return { level: state.level, tries: [], passed, done: true };
    return { level: passed, tries: [], passed, done: false };
  }
  if (wrong > VISION_TRIES - VISION_TO_PASS) return { ...state, tries, done: true };
  return { ...state, tries };
};

/** Agudeza aproximada de un ojo (la del último nivel superado), o 0 si no pasó ninguno. */
export const acuityOf = (passed) => (passed > 0 ? VISION_LEVELS[passed - 1] : 0);

/**
 * Valoración de los dos ojos: 'good' | 'ok' | 'check'.
 *  - check: algún ojo por debajo de 0,5, o dos niveles o más de diferencia entre ojos (pista de ojo vago).
 *  - ok: los dos en 0,5 (normal en peques de 4-5 años, mejor repetirlo más adelante).
 */
export const visionVerdict = ({ left, right }) => {
  const low = Math.min(left, right);
  const okLevel = VISION_LEVELS.indexOf(0.5) + 1;
  if (low < okLevel || Math.abs(left - right) >= 2) return 'check';
  if (low === okLevel) return 'ok';
  return 'good';
};

/* --------------------------------------------------------------- Colores */

// Paletas de puntos. La figura y el fondo de cada lámina tienen luminosidades mezcladas, para que solo
// se distingan por el tono. Rojo-verde (protan/deutan) y azul-amarillo (tritan). Son pistas, no láminas clínicas.
const PALETTES = {
  control: {
    figure: ['#1d4ed8', '#1e40af', '#2563eb', '#1e3a8a'],
    ground: ['#fcd34d', '#fde68a', '#fbbf24', '#fef3c7'],
  },
  redGreen: {
    figure: ['#d9623b', '#e07b39', '#c9553f', '#e58e5a', '#cf6f4a', '#d4734f'],
    ground: ['#8bab4f', '#9db55a', '#7a9e4c', '#a8b863', '#94a85a', '#86a256'],
  },
  greenRed: {
    figure: ['#8bab4f', '#9db55a', '#7a9e4c', '#a8b863', '#94a85a', '#86a256'],
    ground: ['#d9623b', '#e07b39', '#c9553f', '#e58e5a', '#cf6f4a', '#d4734f'],
  },
  blueYellow: {
    figure: ['#8d84cc', '#9a8fd6', '#7f86c8', '#958bd0'],
    ground: ['#7fae94', '#8cb79a', '#76a68a', '#84b090'],
  },
};

// Láminas de cada partida: una de práctica (la ve todo el mundo), cuatro rojo-verde y dos azul-amarillo.
export const PLATE_KINDS = ['control', 'redGreen', 'greenRed', 'redGreen', 'greenRed', 'blueYellow', 'blueYellow'];

/** ¿Está el punto (x, y), en [-1, 1], dentro de la figura? */
export const insideShape = (shape, x, y) => {
  switch (shape) {
    case 'circle':
      return x * x + y * y <= 0.52 * 0.52;
    case 'square':
      return Math.max(Math.abs(x), Math.abs(y)) <= 0.44;
    case 'heart': {
      const hx = x / 0.6;
      const hy = -(y - 0.04) / 0.6;
      const a = hx * hx + hy * hy - 1;
      return a * a * a - hx * hx * hy * hy * hy <= 0;
    }
    case 'triangle':
      return inPolygon(x, y, [[0, -0.62], [0.66, 0.5], [-0.66, 0.5]]);
    case 'star': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 0.3 : 0.68;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        return [r * Math.cos(ang), r * Math.sin(ang) + 0.04];
      });
      return inPolygon(x, y, pts);
    }
    default:
      return false;
  }
};

function inPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Puntos de una lámina en un círculo de radio 1 (centro 0,0): [{ x, y, r, color }].
 * Se colocan al azar sin solaparse (de grandes a pequeños) y toman el color de la figura o del fondo.
 */
export const makePlate = (kind, shape, seed, { count = 1200 } = {}) => {
  const random = seeded(seed);
  const palette = PALETTES[kind];
  const dots = [];
  const sizes = [0.04, 0.033, 0.027, 0.022, 0.017, 0.013];
  sizes.forEach((size) => {
    for (let n = 0; n < count; n += 1) {
      const r = size * (0.85 + random() * 0.3);
      const ang = random() * Math.PI * 2;
      const dist = Math.sqrt(random()) * (0.97 - r);
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      const gap = 0.008;
      if (dots.some((d) => (d.x - x) ** 2 + (d.y - y) ** 2 < (d.r + r + gap) ** 2)) continue;
      const list = insideShape(shape, x, y) ? palette.figure : palette.ground;
      dots.push({ x, y, r, color: pick(list, random) });
    }
  });
  return dots;
};

/** Las láminas de una partida, con figuras al azar (sin repetir la misma dos veces seguidas). */
export const colorRound = (random = Math.random) => {
  let prev = null;
  return PLATE_KINDS.map((kind, i) => {
    const shape = pick(PLATE_SHAPES.filter((s) => s !== prev), random);
    prev = shape;
    return { kind, shape, seed: Math.floor(random() * 1e9) + i };
  });
};

/**
 * Valoración de las respuestas [{ kind, correct }]:
 *  - 'retry' si falló la de práctica (no ha entendido el juego o la pantalla no se ve bien),
 *  - 'check' si falló 2 o más rojo-verde o las 2 azul-amarillo,
 *  - 'good' en otro caso.
 * También devuelve qué grupo falló, para el texto del resultado.
 */
export const colorVerdict = (answers) => {
  const control = answers.find((a) => a.kind === 'control');
  const rg = answers.filter((a) => a.kind === 'redGreen' || a.kind === 'greenRed');
  const by = answers.filter((a) => a.kind === 'blueYellow');
  const rgMiss = rg.filter((a) => !a.correct).length;
  const byMiss = by.filter((a) => !a.correct).length;
  if (control && !control.correct) return { verdict: 'retry', redGreen: false, blueYellow: false };
  const redGreen = rgMiss >= 2;
  const blueYellow = by.length > 0 && byMiss >= by.length;
  return { verdict: redGreen || blueYellow ? 'check' : 'good', redGreen, blueYellow };
};

/* ------------------------------------------------------------------ Oído */

export const HEARING_FREQS = [1000, 2000, 4000, 500]; // Hz, en el orden de los cribados
// Volumen de cada nivel, en dB respecto al sonido de prueba que el mayor ajusta para que «se oiga bien».
export const HEARING_LEVELS = [-20, -35, -50];
export const HEARING_CATCH = 3; // pruebas sin sonido, para ver si contesta al azar
export const EARS = ['left', 'right'];

/**
 * Estado de la prueba de oído: una escalera por (oído, frecuencia). Cada una empieza en el nivel 0;
 * si oye por el lado bueno, baja el volumen; si no, tiene otra oportunidad en el mismo nivel;
 * tras dos fallos seguidos (o al pasar el último nivel) esa escalera termina.
 */
export const startHearing = (random = Math.random) => ({
  stairs: EARS.flatMap((ear) => HEARING_FREQS.map((freq) => ({ ear, freq, level: 0, misses: 0, passed: 0, done: false }))),
  catchLeft: HEARING_CATCH,
  falseAlarms: 0,
  last: null,
  random,
});

/** Siguiente prueba: { stair (índice), ear, freq, db } o { silent: true }, o null si ha terminado. */
export const nextHearingTrial = (state) => {
  const open = state.stairs.map((s, i) => ({ s, i })).filter(({ s }) => !s.done);
  if (!open.length) return null;
  // Las pruebas sin sonido se reparten entre las demás.
  if (state.catchLeft > 0 && state.random() < state.catchLeft / (open.length * 2 + state.catchLeft)) {
    return { silent: true };
  }
  // No repite la misma escalera dos veces seguidas si hay otra (así no se adivina el lado).
  const choices = open.length > 1 ? open.filter(({ i }) => i !== state.last) : open;
  const { s, i } = pick(choices, state.random);
  return { stair: i, ear: s.ear, freq: s.freq, db: HEARING_LEVELS[s.level] };
};

/** answer: 'left' | 'right' | 'none'. */
export const answerHearing = (state, trial, answer) => {
  if (trial.silent) {
    return { ...state, catchLeft: state.catchLeft - 1, falseAlarms: state.falseAlarms + (answer === 'none' ? 0 : 1) };
  }
  const stairs = state.stairs.map((s, i) => {
    if (i !== trial.stair) return s;
    if (answer === s.ear) {
      const passed = s.level + 1;
      if (passed >= HEARING_LEVELS.length) return { ...s, passed, done: true };
      return { ...s, level: passed, misses: 0, passed };
    }
    const misses = s.misses + 1;
    return { ...s, misses, done: misses >= 2 };
  });
  return { ...state, stairs, last: trial.stair };
};

/** Pruebas que faltan como mucho (para la barra de progreso). */
export const hearingTrialsLeft = (state) =>
  state.catchLeft + state.stairs.reduce((n, s) => (s.done ? n : n + (HEARING_LEVELS.length - s.level)), 0);

/**
 * Valoración: { verdict: 'good' | 'check' | 'retry', ears: { left: {freq: passed}, right: … }, weakEar }.
 *  - retry: contestó «izquierda/derecha» en 2 o más pruebas sin sonido (respuestas al azar).
 *  - check: algún oído no oyó el nivel medio en alguna frecuencia, o un oído oye 2 niveles menos que el otro.
 */
export const hearingVerdict = (state) => {
  const ears = { left: {}, right: {} };
  state.stairs.forEach((s) => { ears[s.ear][s.freq] = s.passed; });
  if (state.falseAlarms >= 2) return { verdict: 'retry', ears, weakEar: null };
  let weakEar = null;
  let check = false;
  HEARING_FREQS.forEach((f) => {
    const l = ears.left[f];
    const r = ears.right[f];
    if (l <= 1 || r <= 1 || Math.abs(l - r) >= 2) check = true;
  });
  if (check) {
    const sum = (ear) => HEARING_FREQS.reduce((n, f) => n + ears[ear][f], 0);
    const diff = sum('left') - sum('right');
    if (diff <= -2) weakEar = 'left';
    else if (diff >= 2) weakEar = 'right';
  }
  return { verdict: check ? 'check' : 'good', ears, weakEar };
};
