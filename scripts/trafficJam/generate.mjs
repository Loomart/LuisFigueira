/**
 * Genera puzles de "Atasco" por escalada (hill climbing) y los guarda en un JSON:
 * parte de un tablero aleatorio y lo muta (añadir, quitar o mover un vehículo), quedándose con
 * el cambio si el mínimo de movimientos (BFS) no baja. Guarda el mejor tablero de cada
 * combinación (movimientos, nº de vehículos) por cada escalada, hasta PER_KEY tableros distintos por
 * combinación (de escaladas distintas, para que pick.mjs pueda elegir niveles que no se parezcan).
 *
 * Uso: node scripts/trafficJam/generate.mjs <salida.json> [segundos=60] [semilla=1]
 * Después: node scripts/trafficJam/pick.mjs <salida.json> para elegir los 40 niveles.
 */
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { SIZE, EXIT_ROW, solve } from '../../src/games/trafficJam/solver.js';

const [out = 'traffic-jam-pool.json', secs = '60', seedArg = '1'] = process.argv.slice(2);
let seed = Number(seedArg) >>> 0 || 1;
const rand = () => {
  // mulberry32
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ri = (n) => Math.floor(rand() * n);
const LETTERS = 'BCDEFGHIJKLMNOPQRSTUVWXYZ';

// Tablero como lista de vehículos { row, col, len, horiz }; el 0 es el coche rojo.
const cellsOf = (v) => Array.from({ length: v.len }, (_, k) => (v.horiz ? v.row * SIZE + v.col + k : (v.row + k) * SIZE + v.col));
const toString = (vs) => {
  const cells = Array(SIZE * SIZE).fill('.');
  vs.forEach((v, i) => cellsOf(v).forEach((c) => { cells[c] = i === 0 ? 'A' : LETTERS[i - 1]; }));
  return cells.join('');
};
const fits = (vs, v, skip = -1) => {
  if (v.horiz ? v.col + v.len > SIZE : v.row + v.len > SIZE) return false;
  // Ningún vehículo horizontal más en la fila de salida a la derecha del rojo: sería imposible.
  if (v.horiz && v.row === EXIT_ROW && skip !== 0) return false;
  const used = new Set();
  vs.forEach((o, i) => { if (i !== skip) cellsOf(o).forEach((c) => used.add(c)); });
  return cellsOf(v).every((c) => !used.has(c));
};
const randomVehicle = () => {
  const horiz = rand() < 0.5;
  const len = rand() < 0.25 ? 3 : 2;
  return horiz ? { row: ri(SIZE), col: ri(SIZE - len + 1), len, horiz } : { row: ri(SIZE - len + 1), col: ri(SIZE), len, horiz };
};

function mutate(vs, maxVehicles) {
  const next = vs.map((v) => ({ ...v }));
  const r = rand();
  if ((r < 0.4 && next.length < maxVehicles) || next.length < 3) {
    for (let tries = 0; tries < 30; tries += 1) {
      const v = randomVehicle();
      if (fits(next, v)) { next.push(v); return next; }
    }
    return null;
  }
  if (r < 0.6 && next.length > 2) {
    next.splice(1 + ri(next.length - 1), 1);
    return next;
  }
  const i = ri(next.length);
  for (let tries = 0; tries < 30; tries += 1) {
    const v = i === 0 ? { row: EXIT_ROW, col: ri(SIZE - 2), len: 2, horiz: true } : randomVehicle();
    if (fits(next, v, i)) { next[i] = v; return next; }
  }
  return null;
}

const score = (vs) => {
  const s = solve(toString(vs), { maxStates: 400_000 });
  return s ? s.moves : -1;
};

const PER_KEY = 8;
const pool = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
let runs = 0;
const seenInRun = new Set();
const record = (vs, moves) => {
  const key = `${moves}:${vs.length}`;
  if (seenInRun.has(key)) return; // uno por escalada: los de la misma escalada se parecen demasiado
  const list = (pool[key] = [].concat(pool[key] || []));
  if (list.length >= PER_KEY) return;
  seenInRun.add(key);
  list.push(toString(vs));
};

const end = Date.now() + Number(secs) * 1000;
while (Date.now() < end) {
  runs += 1;
  seenInRun.clear();
  const maxVehicles = 4 + ri(12); // de 4 a 15 vehículos
  let cur = [{ row: EXIT_ROW, col: ri(3), len: 2, horiz: true }];
  let curScore = score(cur);
  let stale = 0;
  while (stale < 300 && Date.now() < end) {
    const cand = mutate(cur, maxVehicles);
    if (!cand) { stale += 1; continue; }
    const s = score(cand);
    if (s < 0) { stale += 1; continue; }
    record(cand, s);
    if (s > curScore) { cur = cand; curScore = s; stale = 0; } else if (s === curScore) { cur = cand; stale += 1; } else stale += 1;
  }
}
writeFileSync(out, JSON.stringify(pool));
const best = Math.max(...Object.keys(pool).map((k) => Number(k.split(':')[0])));
console.log(`${runs} runs, ${Object.keys(pool).length} entries, hardest ${best} moves`);
