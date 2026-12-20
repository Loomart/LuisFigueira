/**
 * Comprueba los niveles de "Tornillos": formato válido, con solución, sin repetidos, sin atasco ya al empezar
 * (hay tornillos que sacar y la solución encontrada se reproduce hasta el final), y la dificultad
 * guardada (`lose`) es la real y nunca baja de un nivel al siguiente.
 * Uso: npm run verify:screw-jam
 */
import { SCREW_COLORS } from '../../src/games/screwJam/draw.js';
import {
  parseLevel, initState, solve, applyMove, legalMoves, freeScrews, difficulty, cannotLose, autoMove,
} from '../../src/games/screwJam/model.js';
import { LEVELS, TIERS, tierOf } from '../../src/games/screwJam/levels.js';
import { TIER_SPECS } from '../../src/games/screwJam/tiers.js';

let ok = true;
const fail = (msg) => { ok = false; console.error(`✗ ${msg}`); };
const expected = TIER_SPECS.reduce((a, t) => a + t.count, 0);
if (LEVELS.length !== expected) fail(`Expected ${expected} levels, got ${LEVELS.length}`);
if (TIERS.length !== TIER_SPECS.length) fail('TIERS does not match tiers.js');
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
  const spec = TIER_SPECS.find((t) => t.id === tierOf(i).id);
  if (Object.keys(boxCount).some((c) => Number(c) >= SCREW_COLORS.length)) fail(`Level ${n}: unknown colour`);
  if (L.slots !== spec.slots) fail(`Level ${n}: ${L.slots} boxes at a time, tier says ${spec.slots}`);
  if (L.plates.some((p) => p.mask) && !spec.shapes) fail(`Level ${n}: shaped pieces are not allowed in ${spec.id}`);
  const st = initState(L);
  if (!freeScrews(L, st).length || !legalMoves(L, st).length) { fail(`Level ${n} is stuck from the start`); return; }
  const sol = solve(L, 2000000);
  if (!sol) { fail(`Level ${n} has no solution${sol === undefined ? ' (search limit)' : ''}`); return; }
  // «Terminar solo» (desde Experto): en algún momento de la solución ya no se puede perder, y desde ahí
  // las jugadas automáticas terminan el nivel.
  let finishAt = -1;
  sol.forEach((id, k) => {
    if (spec.id !== 'beginner' && finishAt < 0 && cannotLose(L, st)) {
      finishAt = k;
      const auto = { ...st, removed: st.removed.slice(), left: st.left.slice(), slots: st.slots.map((b) => (b ? { ...b } : null)) };
      for (let m = autoMove(L, auto); m >= 0; m = autoMove(L, auto)) applyMove(L, auto, m);
      if (!auto.removed.every(Boolean)) fail(`Level ${n}: "finish for me" does not finish it`);
    }
    applyMove(L, st, id);
  });
  if (!st.removed.every(Boolean)) fail(`Level ${n}: the solution does not remove every screw`);
  const lose = difficulty(L);
  if (lose !== raw.lose) fail(`Level ${n}: stored difficulty ${raw.lose} but it is ${lose}`);
  if (lose < prev) fail(`Level ${n} (${lose}) is easier than level ${n - 1} (${prev})`);
  prev = lose;
  const shaped = L.plates.filter((p) => p.mask).length;
  console.log(`✓ ${String(n).padStart(3)} ${tierOf(i).id.padEnd(12)} ${String(L.screws.length).padStart(2)} screws ${String(L.plates.length).padStart(2)} plates (${shaped} shaped) ${new Set(L.screws.map((q) => q.color)).size} colours  stuck in ${Math.round(lose * 100)}% of careless games`);
});
if (!ok) process.exit(1);
console.log('All levels are solvable and get harder.');
