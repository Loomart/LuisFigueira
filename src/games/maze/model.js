/**
 * Laberintos: reglas sin React. Lo usan el juego (src/pages/Games/Maze.jsx) y los scripts de
 * scripts/maze/ (generar y verificar niveles).
 *
 * Un laberinto es un grafo de casillas con su dibujo:
 *   cells[i] = { x, y }      centro de la casilla (unidades del viewBox; una casilla mide ~1)
 *   nbrs[i]  = [j, …]        vecinas posibles (comparten pared)
 *   links[i] = [j, …]        vecinas con paso abierto (el laberinto es un árbol: perfecto, un solo camino)
 *   bounds   = [{ a, b, d }] cada trozo de pared una sola vez: entre a y b (b = -1 si es el borde), con su
 *                            trazo SVG `d`. Se dibuja si no hay paso entre a y b.
 * Tres formas: 'square' (cuadrícula), 'hex' (panal de abejas) y 'round' (círculos, la meta en el centro).
 */

const M = 0.2; // margen alrededor del tablero (para que el trazo del borde no se corte)
const f2 = (n) => Math.round(n * 1000) / 1000;
const line = (x1, y1, x2, y2) => `M${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}`;

/** Número aleatorio con semilla (mulberry32): mismo nivel en todos los navegadores y en los scripts. */
export const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const squareGrid = ({ rows, cols }) => {
  const cells = [];
  const nbrs = [];
  const bounds = [];
  const id = (r, c) => r * cols + c;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = id(r, c);
      const x0 = c + M;
      const y0 = r + M;
      cells.push({ x: x0 + 0.5, y: y0 + 0.5 });
      nbrs.push([
        r > 0 ? id(r - 1, c) : -1,
        c < cols - 1 ? id(r, c + 1) : -1,
        r < rows - 1 ? id(r + 1, c) : -1,
        c > 0 ? id(r, c - 1) : -1,
      ].filter((j) => j >= 0));
      bounds.push({ a: i, b: r > 0 ? id(r - 1, c) : -1, d: line(x0, y0, x0 + 1, y0) });
      bounds.push({ a: i, b: c > 0 ? id(r, c - 1) : -1, d: line(x0, y0, x0, y0 + 1) });
      if (r === rows - 1) bounds.push({ a: i, b: -1, d: line(x0, y0 + 1, x0 + 1, y0 + 1) });
      if (c === cols - 1) bounds.push({ a: i, b: -1, d: line(x0 + 1, y0, x0 + 1, y0 + 1) });
    }
  }
  return { cells, nbrs, bounds, width: cols + 2 * M, height: rows + 2 * M, start: 0, goal: rows * cols - 1 };
};

// Panal: hexágonos con punta arriba, filas impares desplazadas media casilla a la derecha.
const hexGrid = ({ rows, cols }) => {
  const s = 1 / Math.sqrt(3); // radio: el ancho de un hexágono es 1
  const cells = [];
  const nbrs = [];
  const bounds = [];
  const id = (r, c) => (r >= 0 && r < rows && c >= 0 && c < cols ? r * cols + c : -1);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = id(r, c);
      const odd = r & 1;
      const x = c + 0.5 + (odd ? 0.5 : 0) + M;
      const y = s + 1.5 * s * r + M;
      cells.push({ x, y });
      // Lado k va de la esquina k a la k+1 (esquina 0 arriba, en sentido horario): NE, E, SE, SO, O, NO.
      const dirs = odd
        ? [id(r - 1, c + 1), id(r, c + 1), id(r + 1, c + 1), id(r + 1, c), id(r, c - 1), id(r - 1, c)]
        : [id(r - 1, c), id(r, c + 1), id(r + 1, c), id(r + 1, c - 1), id(r, c - 1), id(r - 1, c - 1)];
      nbrs.push(dirs.filter((j) => j >= 0));
      const corner = (k) => {
        const a = ((-90 + 60 * k) * Math.PI) / 180;
        return [x + s * Math.cos(a), y + s * Math.sin(a)];
      };
      dirs.forEach((j, k) => {
        if (j >= 0 && j < i) return; // ya lo puso la otra casilla
        const [x1, y1] = corner(k);
        const [x2, y2] = corner(k + 1);
        bounds.push({ a: i, b: j, d: line(x1, y1, x2, y2) });
      });
    }
  }
  return {
    cells, nbrs, bounds,
    width: cols + 0.5 + 2 * M,
    height: 2 * s + 1.5 * s * (rows - 1) + 2 * M,
    start: 0,
    goal: rows * cols - 1,
  };
};

/** Casillas por anillo del laberinto redondo: el centro, 6 alrededor, y se duplican cuando se hacen anchas. */
export const ringCounts = (rings) => {
  const n = [1, 6];
  for (let r = 2; r <= rings; r++) n.push((2 * Math.PI * r) / n[r - 1] > 1.8 ? n[r - 1] * 2 : n[r - 1]);
  return n.slice(0, rings + 1);
};

// Redondo: el centro (anillo 0, radio 1) y `rings` anillos de grosor 1. Se entra por arriba, la meta es el centro.
const roundGrid = ({ rings }) => {
  const n = ringCounts(rings);
  const R = rings + 1;
  const c0 = R + M;
  const offset = [];
  n.reduce((acc, k, r) => { offset[r] = acc; return acc + k; }, 0);
  const id = (r, k) => offset[r] + (((k % n[r]) + n[r]) % n[r]);
  const ang = (k, r) => -Math.PI / 2 + (2 * Math.PI * k) / n[r];
  const pt = (rad, a) => [c0 + rad * Math.cos(a), c0 + rad * Math.sin(a)];
  const arc = (rad, a0, a1) => {
    const [x0, y0] = pt(rad, a0);
    const [x1, y1] = pt(rad, a1);
    return `M${f2(x0)} ${f2(y0)}A${rad} ${rad} 0 0 1 ${f2(x1)} ${f2(y1)}`;
  };
  const cells = [{ x: c0, y: c0 }];
  const nbrs = [Array.from({ length: n[1] }, (_, k) => id(1, k))];
  const bounds = [];
  for (let r = 1; r <= rings; r++) {
    for (let k = 0; k < n[r]; k++) {
      const i = id(r, k);
      const a0 = ang(k, r);
      const a1 = ang(k + 1, r);
      const [x, y] = pt(r + 0.5, (a0 + a1) / 2);
      cells.push({ x, y });
      const inward = r === 1 ? 0 : id(r - 1, Math.floor((k * n[r - 1]) / n[r]));
      const out = [];
      if (r < rings) {
        if (n[r + 1] === n[r]) out.push(id(r + 1, k));
        else out.push(id(r + 1, 2 * k), id(r + 1, 2 * k + 1));
      }
      nbrs.push([inward, id(r, k + 1), id(r, k - 1), ...out]);
      bounds.push({ a: i, b: inward, d: arc(r, a0, a1) });
      bounds.push({ a: i, b: id(r, k - 1), d: line(...pt(r, a0), ...pt(r + 1, a0)) });
    }
  }
  for (let q = 0; q < 4; q++) bounds.push({ a: -1, b: -1, d: arc(R, -Math.PI / 2 + (q * Math.PI) / 2, (q * Math.PI) / 2) });
  return { cells, nbrs, bounds, width: 2 * c0, height: 2 * c0, start: id(rings, 0), goal: 0 };
};

export const GRIDS = { square: squareGrid, hex: hexGrid, round: roundGrid };

/**
 * Talla el laberinto ("growing tree"): `branchy` = probabilidad de seguir por la última casilla abierta.
 * 1 = pasillos largos con pocos cruces (fácil); cuanto más bajo, más cruces y callejones (más difícil).
 */
const carve = (grid, rand, branchy) => {
  const links = grid.cells.map(() => []);
  const seen = new Uint8Array(grid.cells.length);
  const active = [grid.start];
  seen[grid.start] = 1;
  while (active.length) {
    const k = rand() < branchy ? active.length - 1 : Math.floor(rand() * active.length);
    const cell = active[k];
    const free = grid.nbrs[cell].filter((j) => !seen[j]);
    if (!free.length) { active.splice(k, 1); continue; }
    const next = free[Math.floor(rand() * free.length)];
    links[cell].push(next);
    links[next].push(cell);
    seen[next] = 1;
    active.push(next);
  }
  return links;
};

/** Distancias (en pasos) desde `from` por los pasos abiertos. */
export const distances = (links, from) => {
  const d = new Int32Array(links.length).fill(-1);
  d[from] = 0;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    for (const j of links[q[h]]) if (d[j] < 0) { d[j] = d[q[h]] + 1; q.push(j); }
  }
  return d;
};

/** Camino (único, es un árbol) de a a b, ambos incluidos. */
export const pathBetween = (links, a, b) => {
  const prev = new Int32Array(links.length).fill(-1);
  prev[a] = a;
  const q = [a];
  for (let h = 0; h < q.length && prev[b] < 0; h++) {
    for (const j of links[q[h]]) if (prev[j] < 0) { prev[j] = q[h]; q.push(j); }
  }
  if (prev[b] < 0) return null;
  const out = [b];
  while (out[out.length - 1] !== a) out.push(prev[out[out.length - 1]]);
  return out.reverse();
};

const permutations = (arr) => (arr.length <= 1 ? [arr] : arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p])));

/** Mejor recorrido: salida → todas las estrellas (en el mejor orden) → meta. */
export const bestTour = (links, start, goal, items) => {
  let best = null;
  permutations(items).forEach((order) => {
    const stops = [start, ...order, goal];
    let len = 0;
    for (let i = 1; i < stops.length; i++) len += distances(links, stops[i - 1])[stops[i]];
    if (!best || len < best.len) best = { len, order };
  });
  return best;
};

// Estrellas: en callejones sin salida fuera del camino bueno (a 2 pasos o más de él), nunca detrás de la
// meta, y separadas entre sí.
// La semilla decide cuáles; el generador elige luego el laberinto cuya dificultad encaja con el nivel.
const placeItems = (grid, links, rand, count) => {
  if (!count) return [];
  const main = new Set(pathBetween(links, grid.start, grid.goal));
  const off = new Int32Array(links.length).fill(-1);
  const q = [...main];
  q.forEach((i) => { off[i] = 0; });
  for (let h = 0; h < q.length; h++) {
    for (const j of links[q[h]]) if (off[j] < 0) { off[j] = off[q[h]] + 1; q.push(j); }
  }
  // Nunca detrás de la meta: para llegar a una estrella no se puede tener que cruzar la meta.
  const beyond = new Set();
  const fromStart = distances(links, grid.start);
  const stack = [grid.goal];
  while (stack.length) {
    const c = stack.pop();
    for (const j of links[c]) if (fromStart[j] > fromStart[c] && !beyond.has(j)) { beyond.add(j); stack.push(j); }
  }
  const leaves = links.map((l, i) => i).filter((i) => links[i].length === 1 && off[i] >= 2 && !beyond.has(i));
  const ranked = leaves.map((i) => ({ i, w: rand() })).sort((a, b) => a.w - b.w).map((o) => o.i);
  const picked = [];
  for (const i of ranked) {
    if (picked.length === count) break;
    const d = distances(links, i);
    if (picked.every((j) => d[j] >= 4)) picked.push(i);
  }
  return picked.length === count ? picked : null;
};

/**
 * Dificultad: pasos del mejor recorrido + 2 por cada cruce (casilla con 3 o más salidas) que hay que pasar,
 * porque en cada cruce hay que decidir.
 */
export const scoreOf = (links, start, goal, items) => {
  const { len, order } = bestTour(links, start, goal, items);
  const stops = [start, ...order, goal];
  let junctions = 0;
  for (let i = 1; i < stops.length; i++) {
    const p = pathBetween(links, stops[i - 1], stops[i]);
    p.slice(0, -1).forEach((c) => { if (links[c].length >= 3) junctions += 1; });
  }
  return len + 2 * junctions;
};

/**
 * Construye un nivel `{ shape, rows, cols | rings, branchy, items, seed }`.
 * Devuelve null si no caben las estrellas pedidas (el generador prueba otra semilla).
 */
export const buildMaze = (level) => {
  const grid = GRIDS[level.shape](level);
  const rand = rng(level.seed);
  const links = carve(grid, rand, level.branchy);
  const items = placeItems(grid, links, rand, level.items || 0);
  if (!items) return null;
  const linked = (a, b) => a >= 0 && b >= 0 && links[a].includes(b);
  const walls = grid.bounds.filter(({ a, b }) => !linked(a, b)).map((w) => w.d).join('');
  return {
    ...grid,
    links,
    items,
    walls,
    score: scoreOf(links, grid.start, grid.goal, items),
  };
};

/** Casilla más cercana a un punto (o -1 si está fuera del tablero). */
export const cellAt = (maze, x, y) => {
  let best = -1;
  let bd = 0.75 * 0.75;
  maze.cells.forEach((c, i) => {
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
};

/**
 * Vecina con paso abierto en la dirección de una flecha (dx, dy), o -1 si por ahí no se puede.
 * Sirve para las tres formas: entre los pasos abiertos se elige el que va más en esa dirección (en el
 * panal, la flecha de arriba lleva arriba a la derecha o a la izquierda, según cuál esté abierta).
 */
export const stepToward = (maze, from, dx, dy) => {
  const c = maze.cells[from];
  let best = -1;
  let bestDot = 0.3;
  maze.links[from].forEach((j) => {
    const vx = maze.cells[j].x - c.x;
    const vy = maze.cells[j].y - c.y;
    const len = Math.hypot(vx, vy) || 1;
    const dot = (vx * dx + vy * dy) / len;
    if (dot > bestDot) { bestDot = dot; best = j; }
  });
  return best;
};
