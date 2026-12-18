/**
 * Genera los niveles de "Laberintos" y reescribe src/games/maze/levels.js.
 * Para cada nivel busca, entre los tamaños que le tocan (repartidos de menor a mayor por los niveles, nunca
 * más pequeño que el del nivel anterior) y muchas semillas, el laberinto cuya dificultad (score) se acerca más a la curva de targetScore(), siempre
 * más difícil que el nivel anterior. Estrellas y cruces crecen con el nivel (shapes.js).
 * Los ids (s1…, h1…, r1…) son fijos: el progreso se guarda por id.
 * Uso: node scripts/maze/generate.mjs   y después   npm run verify:maze
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMaze } from '../../src/games/maze/model.js';
import { SHAPE_SPECS, LEVELS_PER_SHAPE, itemsAt, branchyAt, targetScore } from '../../src/games/maze/shapes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'src/games/maze/levels.js');
const TRIES = 80; // semillas por tamaño

const levels = [];
SHAPE_SPECS.forEach((spec, si) => {
  let prev = 0;
  let sizeIdx = 0;
  for (let t = 0; t < LEVELS_PER_SHAPE; t++) {
    const target = targetScore(spec, t);
    // Tamaño según el nivel (repartido por igual entre el primero y el último), con un margen si hay
    // muchos tamaños (en el redondo cada anillo de más ya es un salto grande: sin margen).
    const planned = Math.round((t * (spec.sizes.length - 1)) / (LEVELS_PER_SHAPE - 1));
    const slack = spec.sizes.length > 10 ? 1 : 0;
    const from = Math.max(sizeIdx, planned - slack);
    const to = Math.min(spec.sizes.length - 1, planned + slack);
    let pick = null;
    for (let z = from; z <= to; z++) {
      for (let k = 1; k <= TRIES; k++) {
        const level = {
          shape: spec.id, ...spec.sizes[z], branchy: branchyAt(t), items: itemsAt(t),
          seed: (si + 1) * 1000000 + (t + 1) * 10000 + z * 100 + k,
        };
        const maze = buildMaze(level);
        if (!maze || maze.score <= prev) continue;
        const cost = Math.abs(maze.score - target) + z * 0.01; // a igualdad, el tamaño más pequeño
        if (!pick || cost < pick.cost) pick = { cost, z, level, score: maze.score };
      }
    }
    if (!pick) throw new Error(`${spec.id} ${t + 1}: no maze harder than level ${t}`);
    prev = pick.score;
    sizeIdx = pick.z;
    levels.push({ id: `${spec.prefix}${t + 1}`, ...pick.level, score: pick.score });
  }
  console.log(spec.id);
  console.log(levels.filter((l) => l.shape === spec.id)
    .map((l) => `${l.id}:${l.rings ? `${l.rings}r` : `${l.cols}x${l.rows}`}/${l.items}★=${l.score}`).join(' '));
});

const body = levels.map((l) => `  ${JSON.stringify(l)},`).join('\n');
fs.writeFileSync(OUT, `// Generado por scripts/maze/generate.mjs: no editar a mano. Comprobar con npm run verify:maze.
// Cada nivel se construye con buildMaze() de model.js a partir de su forma, tamaño y semilla.
export const LEVELS = [
${body}
];
`);
console.log(`${levels.length} levels → ${path.relative(ROOT, OUT)}`);
