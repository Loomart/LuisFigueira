/**
 * Comprueba los niveles de "Sudoku": formato válido, la solución guardada es correcta y coincide con las
 * pistas, hay **una sola solución**, se resuelve **solo con lógica** usando las técnicas de su dificultad
 * (en experto hace falta al menos una técnica avanzada), sin repetidos, y la dificultad guardada (`score`)
 * es la real y nunca baja de un nivel al siguiente.
 * Uso: npm run verify:sudoku
 */
import { parseLevel, countSolutions, logicSolve, conflicts, TECHNIQUES } from '../../src/games/sudoku/model.js';
import { LEVELS, LEVELS_PER_TIER } from '../../src/games/sudoku/levels.js';
import { TIER_SPECS } from '../../src/games/sudoku/tiers.js';

let ok = true;
const fail = (msg) => { ok = false; console.error(`✗ ${msg}`); };
if (LEVELS.length !== TIER_SPECS.length * LEVELS_PER_TIER) fail(`Expected ${TIER_SPECS.length * LEVELS_PER_TIER} levels, got ${LEVELS.length}`);
const seen = new Set();
let prev = -1;
LEVELS.forEach((raw, i) => {
  const n = i + 1;
  const spec = TIER_SPECS[Math.floor(i / LEVELS_PER_TIER)];
  if (seen.has(raw.puzzle)) fail(`Level ${n} repeats another level`);
  seen.add(raw.puzzle);
  let L;
  try { L = parseLevel(raw); } catch (e) { fail(`Level ${n}: ${e.message}`); return; }
  const { size, puzzle, solution } = L;
  if (size !== spec.size) fail(`Level ${n}: size ${size}, tier ${spec.id} expects ${spec.size}`);
  if (solution.some((v) => !(v >= 1 && v <= size)) || conflicts(solution, size).size) fail(`Level ${n}: the stored solution is not a valid grid`);
  if (puzzle.some((v, k) => v && v !== solution[k])) fail(`Level ${n}: a clue does not match the solution`);
  if (countSolutions(puzzle, size, 2) !== 1) { fail(`Level ${n} does not have exactly one solution`); return; }
  const r = logicSolve(puzzle, size, spec.maxTech);
  if (!r.solved) { fail(`Level ${n} cannot be solved by logic with its tier's techniques`); return; }
  if (r.grid.some((v, k) => v !== solution[k])) fail(`Level ${n}: logic reaches a different grid`);
  if (r.hardest < spec.needTech) fail(`Level ${n}: tier ${spec.id} needs at least ${TECHNIQUES[spec.needTech].id}`);
  if (r.score !== raw.score) fail(`Level ${n}: stored score ${raw.score} but it is ${r.score}`);
  if (r.score <= prev) fail(`Level ${n} (${r.score}) is not harder than level ${n - 1} (${prev})`);
  prev = r.score;
  const givens = puzzle.filter(Boolean).length;
  console.log(`✓ ${String(n).padStart(2)} ${spec.id.padEnd(12)} ${size}×${size} ${String(givens).padStart(2)} clues  score ${String(r.score).padStart(3)}  hardest step: ${TECHNIQUES[r.hardest].id}`);
});
if (!ok) process.exit(1);
console.log('All levels have one solution, are solvable by logic and get harder.');
