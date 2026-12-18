/**
 * Comprueba los niveles de "Atasco": tablero válido, con solución, el mínimo de movimientos
 * guardado es el real (BFS), sin repetidos ni casi repetidos (similar.mjs) y la dificultad nunca baja
 * de un nivel al siguiente ni sube de golpe (MAX_STEP en targets.mjs).
 * Uso: npm run verify:traffic-jam
 */
import { solve, parseBoard } from '../../src/games/trafficJam/solver.js';
import { similarity, tooSimilar } from './similar.mjs';
import { MAX_STEP } from './targets.mjs';
import { LEVELS, TIERS, LEVELS_PER_TIER } from '../../src/games/trafficJam/levels.js';

let ok = true;
const fail = (msg) => { ok = false; console.error(`✗ ${msg}`); };
if (LEVELS.length !== TIERS.length * LEVELS_PER_TIER) fail(`Expected ${TIERS.length * LEVELS_PER_TIER} levels, got ${LEVELS.length}`);
const seen = new Set();
let prev = 0;
let prevCars = 0;
LEVELS.forEach((lv, i) => {
  const n = i + 1;
  if (seen.has(lv.board)) fail(`Level ${n} repeats another level`);
  seen.add(lv.board);
  LEVELS.slice(0, i).forEach((other, j) => {
    if (tooSimilar(lv.board, other.board)) {
      fail(`Level ${n} is almost the same as level ${j + 1} (${Math.round(similarity(lv.board, other.board) * 100)}% of vehicles in the same place)`);
    }
  });
  let res;
  try { res = solve(lv.board); } catch (e) { fail(`Level ${n}: ${e.message}`); return; }
  if (!res) { fail(`Level ${n} has no solution`); return; }
  if (res.moves !== lv.min) fail(`Level ${n}: min is ${lv.min} but the shortest solution has ${res.moves} moves`);
  if (res.moves < prev) fail(`Level ${n} (${res.moves} moves) is easier than level ${n - 1} (${prev})`);
  if (i > 0 && res.moves - prev > MAX_STEP.moves) fail(`Level ${n} jumps from ${prev} to ${res.moves} moves`);
  const cars = parseBoard(lv.board).length;
  if (i > 0 && cars - prevCars > MAX_STEP.cars) fail(`Level ${n} jumps from ${prevCars} to ${cars} vehicles`);
  prev = res.moves;
  prevCars = cars;
  console.log(`✓ ${String(n).padStart(2)} ${TIERS[lv.tier].id.padEnd(12)} ${String(res.moves).padStart(2)} moves ${String(cars).padStart(2)} vehicles`);
});
if (!ok) process.exit(1);
console.log('All levels are solvable, different from each other and get harder step by step.');
