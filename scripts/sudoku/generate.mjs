/**
 * Genera los niveles de "Sudoku" y escribe src/games/sudoku/levels.js.
 * Uso: node scripts/sudoku/generate.mjs [semilla]
 * Conserva los niveles que ya hay en levels.js (por su `id`, para no romper el progreso guardado) y
 * completa cada dificultad hasta LEVELS_PER_TIER con niveles nuevos: tablero lleno al azar, se quitan
 * casillas mientras siga habiendo una sola solución y se pueda resolver con las técnicas permitidas.
 * Los nuevos se eligen repartidos por puntuación (resolutor lógico) entre el nivel más difícil de la
 * dificultad anterior y el más fácil que ya haya en la siguiente, así la dificultad nunca baja.
 * Luego pasa `npm run verify:sudoku`.
 */
import fs from 'node:fs';
import { countSolutions, randomSolution, logicSolve, gridToText } from '../../src/games/sudoku/model.js';
import { TIER_SPECS, LEVELS_PER_TIER } from '../../src/games/sudoku/tiers.js';
import { LEVELS as CURRENT, LEGACY_IDS } from '../../src/games/sudoku/levels.js';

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

// Niveles que ya existen, por dificultad. Los primeros 24 (sin id) reciben su id de LEGACY_IDS.
const kept = TIER_SPECS.map(() => []);
CURRENT.forEach((lv, i) => {
  const id = lv.id || LEGACY_IDS[i];
  const t = TIER_SPECS.findIndex((spec) => spec.prefix === id[0]);
  kept[t].push({ ...lv, id });
});

const givensOf = (p) => [...p].filter((ch) => ch !== '.').length;
const seen = new Set(CURRENT.map((lv) => lv.puzzle));
const out = [];
let prevMax = -1;
const TRIES = { 4: 1500, 6: 1500, 9: 2500 };
TIER_SPECS.forEach((spec, t) => {
  const have = kept[t];
  const need = LEVELS_PER_TIER - have.length;
  const nextMin = t + 1 < TIER_SPECS.length && kept[t + 1].length ? Math.min(...kept[t + 1].map((c) => c.score)) : Infinity;
  const picked = [];
  if (need > 0) {
    const pool = new Map();
    for (let k = 0; k < TRIES[spec.size]; k += 1) {
      const [hi, lo] = spec.givens;
      const target = lo + Math.floor(rand() * (hi - lo + 1));
      const c = candidate(spec, target);
      if (c && c.givens >= lo && c.givens <= hi && c.score >= prevMax && c.score <= nextMin && !seen.has(c.puzzle) && !pool.has(c.puzzle)) pool.set(c.puzzle, c);
    }
    // Repartidos por puntuación: primero una por cada puntuación distinta (de forma uniforme), y si no
    // llegan, se repiten puntuaciones empezando por las menos usadas.
    const byScore = new Map();
    [...pool.values()].sort((a, b) => a.score - b.score).forEach((c) => {
      if (!byScore.has(c.score)) byScore.set(c.score, []);
      byScore.get(c.score).push(c);
    });
    const scores = [...byScore.keys()];
    if (pool.size < need) throw new Error(`${spec.id}: only ${pool.size} candidates for ${need} levels`);
    const take = Math.min(need, scores.length);
    const chosen = new Set();
    for (let k = 0; k < take; k += 1) chosen.add(scores[take === 1 ? 0 : Math.round((k * (scores.length - 1)) / (take - 1))]);
    chosen.forEach((sc) => picked.push(byScore.get(sc).shift()));
    let round = 1;
    while (picked.length < need) {
      const left = scores.filter((sc) => byScore.get(sc).length);
      // Recorre las puntuaciones repartidas uniformemente.
      for (let k = 0; k < left.length && picked.length < need; k += Math.max(1, Math.floor(left.length / (need - picked.length + 1)))) {
        picked.push(byScore.get(left[k]).shift());
      }
      round += 1;
      if (round > 100) throw new Error(`${spec.id}: could not fill`);
    }
  }
  let serial = Math.max(0, ...have.map((c) => Number(c.id.slice(1))));
  picked.sort((a, b) => a.score - b.score).forEach((c) => { serial += 1; c.id = `${spec.prefix}${serial}`; });
  const tier = [...have, ...picked].sort((a, b) => a.score - b.score || Number(a.id.slice(1)) - Number(b.id.slice(1)));
  tier.forEach((c) => { out.push(c); seen.add(c.puzzle); });
  prevMax = tier[tier.length - 1].score;
  console.log(`${spec.id.padEnd(12)} +${picked.length}  scores ${tier.map((c) => c.score).join(' ')}\n${''.padEnd(16)}givens ${tier.map((c) => givensOf(c.puzzle)).join(' ')}`);
});

const body = out.map((c) => `  { id: '${c.id}', puzzle: '${c.puzzle}', solution: '${c.solution}', score: ${c.score} },`).join('\n');
fs.writeFileSync(new URL('../../src/games/sudoku/levels.js', import.meta.url), `/**
 * Los ${out.length} niveles de "Sudoku" (generado por scripts/sudoku/generate.mjs; no editar a mano sin
 * pasar después \`npm run verify:sudoku\`). id: fijo (el progreso se guarda por id, no por posición);
 * puzzle/solution: fila a fila, '.' = casilla vacía. score: dificultad según el resolutor lógico (suma del
 * coste de cada paso, ver model.TECHNIQUES). Dentro de cada dificultad, de más fácil a más difícil.
 */
import { TIER_SPECS, LEVELS_PER_TIER } from './tiers.js';

export { LEVELS_PER_TIER };
export const TIERS = TIER_SPECS.map(({ id, color, size, pictures, notes }) => ({ id, color, size, pictures, notes }));

// Ids de los 24 primeros niveles, en el orden en que estaban cuando el progreso se guardaba por número
// (1..24). Sudoku.jsx los usa para pasar el progreso antiguo al formato por id.
export const LEGACY_IDS = ${JSON.stringify(LEGACY_IDS)};

export const LEVELS = [
${body}
];
`);
console.log(`Wrote ${out.length} levels.`);
