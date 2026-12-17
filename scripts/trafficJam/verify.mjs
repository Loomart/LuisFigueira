/**
 * Comprueba los niveles de "Atasco": tablero válido, con solución, el mínimo de movimientos
 * guardado es el real (BFS), sin repetidos y la dificultad nunca baja de un nivel al siguiente.
 * Uso: npm run verify:traffic-jam
 */
import { solve } from '../../src/games/trafficJam/solver.js';
import { LEVELS, TIERS, LEVELS_PER_TIER } from '../../src/games/trafficJam/levels.js';

let ok = true;
const fail = (msg) => { ok = false; console.error(`✗ ${msg}`); };
if (LEVELS.length !== TIERS.length * LEVELS_PER_TIER) fail(`Expected ${TIERS.length * LEVELS_PER_TIER} levels, got ${LEVELS.length}`);
const seen = new Set();
let prev = 0;
LEVELS.forEach((lv, i) => {
  const n = i + 1;
  if (seen.has(lv.board)) fail(`Level ${n} repeats another level`);
  seen.add(lv.board);
  let res;
  try { res = solve(lv.board); } catch (e) { fail(`Level ${n}: ${e.message}`); return; }
  if (!res) { fail(`Level ${n} has no solution`); return; }
  if (res.moves !== lv.min) fail(`Level ${n}: min is ${lv.min} but the shortest solution has ${res.moves} moves`);
  if (res.moves < prev) fail(`Level ${n} (${res.moves} moves) is easier than level ${n - 1} (${prev})`);
  prev = res.moves;
  console.log(`✓ ${String(n).padStart(2)} ${TIERS[lv.tier].id.padEnd(12)} ${String(res.moves).padStart(2)} moves`);
});
if (!ok) process.exit(1);
console.log('All levels are solvable and get harder.');
