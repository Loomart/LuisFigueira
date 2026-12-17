/**
 * Genera los niveles de "Sudoku" y escribe src/games/sudoku/levels.js.
 * Uso: node scripts/sudoku/generate.mjs [semilla]
 * Para cada dificultad: tablero lleno al azar, se quitan casillas mientras siga habiendo una sola solución
 * y se pueda resolver con las técnicas permitidas. Se eligen 6 repartidos de más fácil a más difícil
 * (puntuación del resolutor lógico), siempre por encima del nivel más difícil de la dificultad anterior.
 * Luego pasa `npm run verify:sudoku`.
 */
import fs from 'node:fs';
import { countSolutions, randomSolution, logicSolve, gridToText } from '../../src/games/sudoku/model.js';
import { TIER_SPECS, LEVELS_PER_TIER } from '../../src/games/sudoku/tiers.js';

const seed = Number(process.argv[2]) || 11;
// mulberry32
let s = seed >>> 0;
const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function candidate(spec, target) {
  const { size } = spec;
  const n = size * size;
  const solution = randomSolution(size, rand);
  const g = solution.slice();
  let givens = n;
  const order = shuffle([...Array(n).keys()]);
  for (const i of order) {
    if (givens <= target) break;
    const j = spec.symmetric ? n - 1 - i : i;
    if (!g[i] || !g[j]) continue;
    const keep = [g[i], g[j]];
    g[i] = 0;
    g[j] = 0;
    const removed = i === j ? 1 : 2;
    if (countSolutions(g, size, 2) === 1 && logicSolve(g, size, spec.maxTech).solved) { givens -= removed; continue; }
    g[i] = keep[0];
    g[j] = keep[1];
  }
  const r = logicSolve(g, size, spec.maxTech);
  if (!r.solved || r.hardest < spec.needTech) return null;
  return { puzzle: gridToText(g), solution: gridToText(solution), score: r.score, givens };
}

const out = [];
let prevMax = -1;
const TRIES = { 4: 400, 6: 400, 9: 1000 };
for (const spec of TIER_SPECS) {
  const pool = new Map();
  for (let k = 0; k < TRIES[spec.size]; k += 1) {
    const [hi, lo] = spec.givens;
    const target = lo + Math.floor(rand() * (hi - lo + 1));
    const c = candidate(spec, target);
    if (c && c.givens >= lo && c.score > prevMax && !pool.has(c.puzzle)) pool.set(c.puzzle, c);
  }
  // Una puntuación distinta por nivel, de menos a más.
  const byScore = new Map();
  [...pool.values()].forEach((c) => { if (!byScore.has(c.score)) byScore.set(c.score, c); });
  const sorted = [...byScore.values()].sort((a, b) => a.score - b.score);
  if (sorted.length < LEVELS_PER_TIER) throw new Error(`${spec.id}: only ${sorted.length} candidates`);
  const picked = [];
  for (let k = 0; k < LEVELS_PER_TIER; k += 1) picked.push(sorted[Math.round((k * (sorted.length - 1)) / (LEVELS_PER_TIER - 1))]);
  picked.forEach((c) => out.push(c));
  prevMax = picked[picked.length - 1].score;
  console.log(`${spec.id.padEnd(12)} ${pool.size} candidates, scores ${picked.map((c) => c.score).join(' ')}, givens ${picked.map((c) => c.givens).join(' ')}`);
}

const body = out.map((c) => `  { puzzle: '${c.puzzle}', solution: '${c.solution}', score: ${c.score} },`).join('\n');
fs.writeFileSync(new URL('../../src/games/sudoku/levels.js', import.meta.url), `/**
 * Los ${out.length} niveles de "Sudoku" (generado por scripts/sudoku/generate.mjs; no editar a mano sin
 * pasar después \`npm run verify:sudoku\`). puzzle/solution: fila a fila, '.' = casilla vacía.
 * score: dificultad según el resolutor lógico (suma del coste de cada paso, ver model.TECHNIQUES).
 */
import { TIER_SPECS, LEVELS_PER_TIER } from './tiers.js';

export { LEVELS_PER_TIER };
export const TIERS = TIER_SPECS.map(({ id, color, size, pictures, notes }) => ({ id, color, size, pictures, notes }));

export const LEVELS = [
${body}
];
`);
console.log(`Wrote ${out.length} levels.`);
