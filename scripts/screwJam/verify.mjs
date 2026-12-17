/**
 * Comprueba los niveles de "Tornillos": formato válido, con solución, sin repetidos, sin atasco ya al empezar
 * (hay tornillos que sacar y la solución encontrada se reproduce hasta el final), y la dificultad
 * guardada (`lose`) es la real y nunca baja de un nivel al siguiente.
 * Uso: npm run verify:screw-jam
 */
import { parseLevel, initState, solve, applyMove, legalMoves, freeScrews, difficulty } from '../../src/games/screwJam/model.js';
import { LEVELS, TIERS, LEVELS_PER_TIER } from '../../src/games/screwJam/levels.js';

let ok = true;
const fail = (msg) => { ok = false; console.error(`✗ ${msg}`); };
if (LEVELS.length !== TIERS.length * LEVELS_PER_TIER) fail(`Expected ${TIERS.length * LEVELS_PER_TIER} levels, got ${LEVELS.length}`);
const seen = new Set();
let prev = 0;
LEVELS.forEach((raw, i) => {
  const n = i + 1;
  const key = JSON.stringify([raw.plates, raw.boxes]);
  if (seen.has(key)) fail(`Level ${n} repeats another level`);
  seen.add(key);
  let L;
  try { L = parseLevel(raw); } catch (e) { fail(`Level ${n}: ${e.message}`); return; }
  // Cajas: cada color tiene tantas cajas como tornillos / 3.
  const perColor = {};
  L.screws.forEach((s) => { perColor[s.color] = (perColor[s.color] || 0) + 1; });
  const boxCount = {};
  L.boxes.forEach((c) => { boxCount[c] = (boxCount[c] || 0) + 1; });
  Object.keys(perColor).forEach((c) => { if (perColor[c] !== 3 * (boxCount[c] || 0)) fail(`Level ${n}: color ${c} has ${perColor[c]} screws and ${boxCount[c] || 0} boxes`); });
  if (Object.keys(boxCount).some((c) => !perColor[c])) fail(`Level ${n}: a box has no screws`);
  const st = initState(L);
  if (!freeScrews(L, st).length || !legalMoves(L, st).length) { fail(`Level ${n} is stuck from the start`); return; }
  const sol = solve(L, 2000000);
  if (!sol) { fail(`Level ${n} has no solution${sol === undefined ? ' (search limit)' : ''}`); return; }
  sol.forEach((id) => applyMove(L, st, id));
  if (!st.removed.every(Boolean)) fail(`Level ${n}: the solution does not remove every screw`);
  const lose = difficulty(L);
  if (lose !== raw.lose) fail(`Level ${n}: stored difficulty ${raw.lose} but it is ${lose}`);
  if (lose < prev) fail(`Level ${n} (${lose}) is easier than level ${n - 1} (${prev})`);
  prev = lose;
  console.log(`✓ ${String(n).padStart(2)} ${TIERS[Math.floor(i / LEVELS_PER_TIER)].id.padEnd(12)} ${String(L.screws.length).padStart(2)} screws ${String(L.plates.length).padStart(2)} plates  stuck in ${Math.round(lose * 100)}% of careless games`);
});
if (!ok) process.exit(1);
console.log('All levels are solvable and get harder.');
