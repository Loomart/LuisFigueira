/**
 * Elige los 40 niveles de "Atasco" a partir de uno o varios JSON de generate.mjs y escribe
 * src/games/trafficJam/levels.js. Cada nivel se vuelve a resolver aquí antes de guardarlo.
 *
 * Uso: node scripts/trafficJam/pick.mjs pool1.json [pool2.json ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { solve, parseBoard } from '../../src/games/trafficJam/solver.js';
import { TARGETS, MAX_STEP } from './targets.mjs';
import { tooSimilar } from './similar.mjs';

const pool = {};
for (const file of process.argv.slice(2)) {
  for (const [key, boards] of Object.entries(JSON.parse(readFileSync(file, 'utf8')))) {
    const [moves, count] = key.split(':').map(Number);
    for (const board of [].concat(boards)) (pool[moves] ||= []).push({ board, count, moves });
  }
}

const picked = [];
let prevCars = 0;
const levels = TARGETS.map(({ moves, cars }, i) => {
  // Lo más cerca posible de los vehículos buscados, sin subir más de MAX_STEP.cars respecto al anterior
  // y sin parecerse a ningún nivel ya elegido (ver similar.mjs).
  const options = (pool[moves] || [])
    .filter((o) => (i === 0 || o.count <= prevCars + MAX_STEP.cars) && !picked.some((b) => tooSimilar(o.board, b)))
    .sort((a, b) => Math.abs(a.count - cars) - Math.abs(b.count - cars) || a.count - b.count || a.board.localeCompare(b.board));
  if (!options.length) throw new Error(`No board with ${moves} moves for level ${i + 1} (generate more)`);
  const pick = options[0];
  const check = solve(pick.board);
  if (!check || check.moves !== moves) throw new Error(`Level ${i + 1} does not check out`);
  picked.push(pick.board);
  prevCars = pick.count;
  return { board: pick.board, min: moves, vehicles: parseBoard(pick.board).length };
});

const lines = levels.map((l, i) => `  { board: '${l.board}', min: ${l.min} }, // ${i + 1}: ${l.vehicles} vehículos`);
const src = `/**
 * Los 40 niveles de "Atasco" (generado por scripts/trafficJam/pick.mjs; no editar a mano sin
 * pasar después \`npm run verify:traffic-jam\`).
 * board: 36 casillas fila a fila ('.' vacía, 'A' coche rojo, otra letra = vehículo); ver solver.js.
 * min: movimientos de la solución más corta (un movimiento = deslizar un vehículo cualquier distancia).
 */
export const LEVELS_PER_TIER = 10;

// Niveles por dificultad, como los colores de las cartas del juego de mesa.
export const TIERS = [
  { id: 'beginner', color: '#16a34a' },
  { id: 'intermediate', color: '#ea580c' },
  { id: 'advanced', color: '#2563eb' },
  { id: 'expert', color: '#dc2626' },
];

const BOARDS = [
${lines.join('\n')}
];

export const LEVELS = BOARDS.map((l, i) => ({ ...l, tier: Math.floor(i / LEVELS_PER_TIER) }));

/** Estrellas: 3 con la solución más corta, 2 si sobran pocos movimientos, 1 al terminar. */
export const starsFor = (moves, min) => {
  if (moves <= min) return 3;
  if (moves <= Math.ceil(min * 1.5) + 1) return 2;
  return 1;
};
`;
writeFileSync(new URL('../../src/games/trafficJam/levels.js', import.meta.url), src);
console.log(levels.map((l, i) => `${i + 1}:${l.min}m/${l.vehicles}v`).join('  '));
