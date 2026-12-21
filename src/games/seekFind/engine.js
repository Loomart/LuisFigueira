import { THINGS } from './things.js';

// Reglas de «Busca y encuentra» (funciones puras, sin React).
// Una lámina es una cuadrícula de cosas en blanco y negro, un poco torcidas y movidas para que no
// parezca una tabla. Hay que encontrar las de la lista (láminas temáticas) o todas las de un color
// (láminas de colores). Las posiciones van en unidades de casilla: x de 0 a cols, y de 0 a rows.

export const LEVELS = [
  { id: 'easy', emoji: '🟢', cols: 5, rows: 4, targets: 4 },
  { id: 'medium', emoji: '🟡', cols: 7, rows: 5, targets: 6 },
  { id: 'hard', emoji: '🔴', cols: 9, rows: 6, targets: 8 },
];
export const levelOf = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];

// Colores de las láminas de colores: letra de THINGS → muestra que se pinta en la lista.
export const PAGE_COLORS = { r: '#e11d48', y: '#facc15', o: '#f97316', g: '#16a34a', b: '#2563eb' };
const COLOR_IDS = { r: 'red', y: 'yellow', o: 'orange', g: 'green', b: 'blue' };

const THEME_COVERS = {
  farm: '🐮', zoo: '🦁', sea: '🐳', fruit: '🍎', garden: '🐞', toys: '🧸',
  transport: '🚗', sky: '🚀', food: '🍕', home: '🔑', christmas: '🎄',
};

// Láminas: primero las de temas, luego las de colores. `id` es también la clave de i18n
// (games.seekFind.pages.<id>) y la del progreso guardado: no cambiarlos.
export const PAGES = [
  ...Object.entries(THEME_COVERS).map(([id, cover]) => ({ id, kind: 'theme', cover })),
  ...Object.entries(COLOR_IDS).map(([code, id]) => ({ id, kind: 'color', color: code, cover: PAGE_COLORS[code] })),
];
export const pageOf = (id) => PAGES.find((p) => p.id === id) || null;

const byId = Object.fromEntries(THINGS.map((t) => [t.id, t]));
export const thingOf = (id) => byId[id];

const shuffle = (arr, rng) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const between = (rng, a, b) => a + rng() * (b - a);

// Qué cosas pueden ser buscadas y cuáles sirven de relleno en una lámina.
export const poolsOf = (page) => {
  if (page.kind === 'color') {
    // En una lámina de colores no salen las de varios colores: podrían tener ese color.
    return {
      targets: THINGS.filter((t) => t.color === page.color),
      fillers: THINGS.filter((t) => t.color !== page.color && t.color !== 'm'),
    };
  }
  return { targets: THINGS.filter((t) => t.theme === page.id), fillers: THINGS };
};

/**
 * Lámina nueva al azar: { cols, rows, items: [{ id, x, y, size, rot }], targets: [ids] }.
 * Cada cosa sale una sola vez. Los rellenos son primero del mismo tema (como en los libros) y luego
 * de cualquier otro.
 */
export const makeBoard = (pageId, levelId, rng = Math.random) => {
  const page = pageOf(pageId);
  const level = levelOf(levelId);
  const { cols, rows } = level;
  const cells = cols * rows;
  const pools = poolsOf(page);
  const targets = shuffle(pools.targets, rng).slice(0, Math.min(level.targets, pools.targets.length));
  const taken = new Set(targets.map((t) => t.id));
  const free = pools.fillers.filter((t) => !taken.has(t.id));
  const same = shuffle(free.filter((t) => t.theme === page.id), rng);
  const others = shuffle(free.filter((t) => t.theme !== page.id), rng);
  const fillers = [...same.slice(0, Math.floor(cells / 3)), ...others].slice(0, cells - targets.length);
  const things = shuffle([...targets, ...fillers], rng);
  const items = things.map((t, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      id: t.id,
      x: col + 0.5 + between(rng, -0.16, 0.16),
      y: row + 0.5 + between(rng, -0.14, 0.14),
      size: between(rng, 0.6, 0.72),
      rot: Math.round(between(rng, -24, 24)),
    };
  });
  return { cols, rows, items, targets: targets.map((t) => t.id) };
};

// Cosa tocada en (x, y) (unidades de casilla), o null. Radio generoso, para dedos pequeños.
export const hitTest = (board, x, y) => {
  let best = null;
  let bestD = 0.62;
  for (const it of board.items) {
    const d = Math.hypot(it.x - x, it.y - y);
    if (d < bestD) { best = it; bestD = d; }
  }
  return best;
};
