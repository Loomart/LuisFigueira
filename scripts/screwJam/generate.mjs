/**
 * Genera los niveles de "Tornillos" y escribe src/games/screwJam/levels.js.
 * Uso: node scripts/screwJam/generate.mjs [semilla] [primera dificultad a generar]
 *   node scripts/screwJam/generate.mjs 7 master   → conserva tal cual los niveles de las dificultades anteriores
 *                                                   (el progreso guardado va por número de nivel) y genera el resto.
 * Cada nivel candidato se resuelve (búsqueda en profundidad); solo se guardan los que tienen solución,
 * y dentro de cada dificultad se eligen repartidos de más fácil a más difícil (partidas al azar atascadas).
 * Luego pasa `npm run verify:screw-jam`.
 */
import fs from 'node:fs';
import { parseLevel, solve, difficulty, rng, legalMoves, freeScrews, initState, COLS, ROWS } from '../../src/games/screwJam/model.js';
import { TIER_SPECS } from '../../src/games/screwJam/tiers.js';

const seed = Number(process.argv[2]) || 7;
const fromId = process.argv[3] || TIER_SPECS[0].id;
const fromTier = TIER_SPECS.findIndex((t) => t.id === fromId);
if (fromTier < 0) throw new Error(`Unknown tier ${fromId}`);

// Formas de pieza (por filas). Cada una se usa también girada y en espejo.
const SHAPES = ['10/11', '10/10/11', '100/111', '111/010', '010/111/010', '110/011', '101/111', '1000/1111', '0110/1111', '1100/0111', '010/111'];
const rotate = (rows) => rows[0].split('').map((_, c) => rows.map((r) => r[c]).reverse().join(''));
const mirror = (rows) => rows.map((r) => r.split('').reverse().join(''));
const VARIANTS = [...new Set(SHAPES.flatMap((s) => {
  const out = [];
  let rows = s.split('/');
  for (let i = 0; i < 4; i += 1) { out.push(rows.join('/'), mirror(rows).join('/')); rows = rotate(rows); }
  return out;
}))].filter((s) => { const rows = s.split('/'); return rows[0].length <= 4 && rows.length <= 3; });

function candidate(spec, rand) {
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const boxesN = int(...spec.boxes);
  const total = boxesN * 3;
  const colorsN = Math.min(int(...spec.colors), boxesN);
  const platesN = int(...spec.plates);
  if (total < 2 * platesN || total > 5 * platesN) return null;
  // Tornillos por pieza (2 a 5).
  const per = new Array(platesN).fill(2);
  for (let r = total - 2 * platesN; r > 0;) { const i = int(0, platesN - 1); if (per[i] < 5) { per[i] += 1; r -= 1; } }
  // Cajas por color (al menos una cada color) y cola de cajas.
  const boxColors = [];
  for (let c = 0; c < colorsN; c += 1) boxColors.push(c);
  while (boxColors.length < boxesN) boxColors.push(int(0, colorsN - 1));
  const screwColors = shuffle(boxColors.flatMap((c) => [c, c, c]));
  const boxes = shuffle(boxColors.slice());
  const stack = spec.stack || 1;
  const used = new Map(); // casilla → tornillos ya puestos ahí
  const plates = [];
  let k = 0;
  for (let i = 0; i < platesN; i += 1) {
    const need = per[i];
    let placed = null;
    for (let tries = 0; tries < 40 && !placed; tries += 1) {
      let w;
      let h;
      let shape = null;
      if (spec.shapes && rand() < spec.shapes) {
        shape = VARIANTS[int(0, VARIANTS.length - 1)];
        const rows = shape.split('/');
        h = rows.length;
        w = rows[0].length;
      } else {
        w = int(1, 4);
        h = int(1, 3);
        if (w * h > 8) continue;
      }
      const x = int(0, COLS - w);
      const y = int(0, ROWS - h);
      const rows = shape?.split('/');
      const cells = [];
      for (let cx = x; cx < x + w; cx += 1) {
        for (let cy = y; cy < y + h; cy += 1) {
          if (rows && rows[cy - y][cx - x] !== '1') continue;
          if ((used.get(`${cx},${cy}`) || 0) < stack) cells.push([cx, cy]);
        }
      }
      if (cells.length < Math.max(2, need)) continue;
      // Mejor en casillas libres y cerca de los extremos de la pieza.
      const corner = ([cx, cy]) => Math.min(cx - x, x + w - 1 - cx) + Math.min(cy - y, y + h - 1 - cy)
        + (used.get(`${cx},${cy}`) || 0) * 1.5 + rand() * 1.2;
      cells.sort((a, b) => corner(a) - corner(b));
      placed = { x, y, w, h, shape, cells: cells.slice(0, need) };
    }
    if (!placed) return null;
    placed.cells.forEach(([cx, cy]) => used.set(`${cx},${cy}`, (used.get(`${cx},${cy}`) || 0) + 1));
    const plate = [placed.x, placed.y, placed.w, placed.h, placed.cells.map(([cx, cy]) => [cx, cy, screwColors[k++]])];
    if (placed.shape) plate.push(placed.shape);
    plates.push(plate);
  }
  return { plates, boxes, slots: spec.slots };
}

function generateTier(spec, ti, prevMax) {
  const rand = rng(seed * 1000 + ti);
  const pool = [];
  let tried = 0;
  const want = spec.count * (spec.count > 10 ? 3 : 8);
  while (pool.length < want && tried < 400000) {
    tried += 1;
    const raw = candidate(spec, rand);
    if (!raw) continue;
    const L = parseLevel(raw);
    const st = initState(L);
    const free = freeScrews(L, st).length;
    if (free < spec.minFree || free > L.screws.length * spec.maxFreeShare) continue;
    if (!legalMoves(L, st).length) continue;
    const quick = difficulty(L, 150);
    if (quick < spec.minLose - 0.1 || quick > spec.maxLose + 0.1) continue;
    const d = difficulty(L);
    if (d < spec.minLose || d > spec.maxLose || d < prevMax) continue;
    const sol = solve(L, 60000);
    if (!sol) continue;
    pool.push({ raw, d, n: L.screws.length });
  }
  pool.sort((a, b) => a.d - b.d || a.n - b.n);
  console.error(`${spec.id}: ${pool.length} candidates (${tried} tried)`);
  if (pool.length < spec.count) throw new Error(`Not enough levels for ${spec.id}`);
  // Repartidos de más fácil a más difícil.
  const picked = [];
  for (let i = 0; i < spec.count; i += 1) picked.push(pool[Math.round((i * (pool.length - 1)) / (spec.count - 1))]);
  return picked.map((p) => ({ ...p.raw, lose: p.d }));
}

// Niveles que se conservan (dificultades anteriores a la pedida).
let out = [];
if (fromTier > 0) {
  const { LEVELS } = await import('../../src/games/screwJam/levels.js');
  const keep = TIER_SPECS.slice(0, fromTier).reduce((a, t) => a + t.count, 0);
  if (LEVELS.length < keep) throw new Error(`levels.js has only ${LEVELS.length} levels`);
  out = LEVELS.slice(0, keep);
}
let prevMax = out.length ? out[out.length - 1].lose : 0;
TIER_SPECS.slice(fromTier).forEach((spec, k) => {
  const levels = generateTier(spec, fromTier + k, prevMax);
  out.push(...levels);
  prevMax = levels[levels.length - 1].lose;
});

const fmt = (lv) => {
  const plates = lv.plates.map(([x, y, w, h, s, shape]) => `[${x},${y},${w},${h},[${s.map((q) => `[${q.join(',')}]`).join(',')}]${shape ? `,'${shape}'` : ''}]`).join(',');
  return `  { plates: [${plates}], boxes: [${lv.boxes.join(',')}], slots: ${lv.slots}, lose: ${lv.lose} },`;
};
const header = `/**
 * Los ${out.length} niveles de "Tornillos" (generado por scripts/screwJam/generate.mjs; no editar a mano sin
 * pasar después \`npm run verify:screw-jam\`). Formato: ver model.js.
 * lose: parte de partidas al azar que acaban atascadas (0 = no se puede atascar; sirve de dificultad).
 */
import { TIER_SPECS } from './tiers.js';

/** Dificultades: { id, color, start (índice del primer nivel), count }. */
export const TIERS = TIER_SPECS.reduce((acc, { id, color, count }) => {
  const start = acc.length ? acc[acc.length - 1].start + acc[acc.length - 1].count : 0;
  return [...acc, { id, color, start, count }];
}, []);

/** Dificultad del nivel con índice \`i\` (desde 0). */
export const tierOf = (i) => TIERS.find((t) => i >= t.start && i < t.start + t.count);

export const LEVELS = [
${out.map(fmt).join('\n')}
];
`;
fs.writeFileSync(new URL('../../src/games/screwJam/levels.js', import.meta.url), header);
console.error(`Wrote ${out.length} levels`);
