/**
 * Genera los niveles de "Tornillos" y escribe src/games/screwJam/levels.js.
 * Uso: node scripts/screwJam/generate.mjs [semilla]
 * Cada nivel candidato se resuelve (búsqueda en profundidad); solo se guardan los que tienen solución,
 * y dentro de cada dificultad se eligen repartidos de más fácil a más difícil (partidas al azar atascadas).
 * Luego pasa `npm run verify:screw-jam`.
 */
import fs from 'node:fs';
import { parseLevel, solve, difficulty, rng, legalMoves, freeScrews, initState, COLS, ROWS } from '../../src/games/screwJam/model.js';
import { TIER_SPECS, LEVELS_PER_TIER } from '../../src/games/screwJam/tiers.js';

const seed = Number(process.argv[2]) || 7;
const rand = rng(seed);
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function candidate(spec) {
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
  const used = new Set();
  const plates = [];
  let k = 0;
  for (let i = 0; i < platesN; i += 1) {
    const need = per[i];
    let placed = null;
    for (let tries = 0; tries < 30 && !placed; tries += 1) {
      const w = int(1, 4);
      const h = int(1, 3);
      if (w * h < Math.max(2, need) || w * h > 8) continue;
      const x = int(0, COLS - w);
      const y = int(0, ROWS - h);
      const cells = [];
      for (let cx = x; cx < x + w; cx += 1) for (let cy = y; cy < y + h; cy += 1) if (!used.has(`${cx},${cy}`)) cells.push([cx, cy]);
      if (cells.length < need) continue;
      // Mejor cerca de las esquinas de la pieza.
      const corner = ([cx, cy]) => Math.min(cx - x, x + w - 1 - cx) + Math.min(cy - y, y + h - 1 - cy) + rand() * 1.2;
      cells.sort((a, b) => corner(a) - corner(b));
      placed = { x, y, w, h, cells: cells.slice(0, need) };
    }
    if (!placed) return null;
    placed.cells.forEach(([cx, cy]) => used.add(`${cx},${cy}`));
    plates.push([placed.x, placed.y, placed.w, placed.h, placed.cells.map(([cx, cy]) => [cx, cy, screwColors[k++]])]);
  }
  return { plates, boxes, slots: spec.slots };
}

const out = [];
let prevMax = 0;
for (const spec of TIER_SPECS) {
  const pool = [];
  let tried = 0;
  while (pool.length < LEVELS_PER_TIER * 8 && tried < 200000) {
    tried += 1;
    const raw = candidate(spec);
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
  if (pool.length < LEVELS_PER_TIER) throw new Error(`Not enough levels for ${spec.id}`);
  // Repartidos de más fácil a más difícil.
  const picked = [];
  for (let i = 0; i < LEVELS_PER_TIER; i += 1) picked.push(pool[Math.round((i * (pool.length - 1)) / (LEVELS_PER_TIER - 1))]);
  picked.forEach((p) => out.push({ ...p.raw, lose: p.d }));
  prevMax = picked[picked.length - 1].d;
}

const fmt = (lv) => {
  const plates = lv.plates.map(([x, y, w, h, s]) => `[${x},${y},${w},${h},[${s.map((q) => `[${q.join(',')}]`).join(',')}]]`).join(',');
  return `  { plates: [${plates}], boxes: [${lv.boxes.join(',')}], slots: ${lv.slots}, lose: ${lv.lose} },`;
};
const header = `/**
 * Los ${out.length} niveles de "Tornillos" (generado por scripts/screwJam/generate.mjs; no editar a mano sin
 * pasar después \`npm run verify:screw-jam\`). Formato: ver model.js.
 * lose: parte de partidas al azar que acaban atascadas (0 = no se puede atascar; sirve de dificultad).
 */
import { TIER_SPECS, LEVELS_PER_TIER } from './tiers.js';

export { LEVELS_PER_TIER };
export const TIERS = TIER_SPECS.map(({ id, color }) => ({ id, color }));

export const LEVELS = [
${out.map(fmt).join('\n')}
];
`;
fs.writeFileSync(new URL('../../src/games/screwJam/levels.js', import.meta.url), header);
console.error(`Wrote ${out.length} levels`);
