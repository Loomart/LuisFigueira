/**
 * Comprueba los niveles de "Laberintos": 36 por forma, ids únicos con la letra de su forma (el progreso se
 * guarda por id), se construyen igual que al generarlos (mismo `score`), cada laberinto es perfecto (todas
 * las casillas conectadas y un solo camino entre dos casillas), los pasos solo unen vecinas, las estrellas
 * son las pedidas, están fuera de la salida y la meta y no hay que cruzar la meta para llegar a ellas, el tamaño nunca encoge y la dificultad **siempre
 * sube** de un nivel al siguiente sin dar saltos de más del doble.
 * Uso: npm run verify:maze
 */
import { buildMaze, distances, pathBetween } from '../../src/games/maze/model.js';
import { LEVELS } from '../../src/games/maze/levels.js';
import { SHAPE_SPECS, LEVELS_PER_SHAPE, itemsAt } from '../../src/games/maze/shapes.js';

let ok = true;
const fail = (msg) => { ok = false; console.error(`✗ ${msg}`); };
if (LEVELS.length !== SHAPE_SPECS.length * LEVELS_PER_SHAPE) fail(`Expected ${SHAPE_SPECS.length * LEVELS_PER_SHAPE} levels, got ${LEVELS.length}`);
const ids = new Set();
const area = (l) => (l.rings ? l.rings : l.rows * l.cols);

SHAPE_SPECS.forEach((spec, si) => {
  const mine = LEVELS.slice(si * LEVELS_PER_SHAPE, (si + 1) * LEVELS_PER_SHAPE);
  let prev = null;
  mine.forEach((lv, t) => {
    const name = `${spec.id} ${t + 1} (${lv.id})`;
    if (lv.shape !== spec.id) fail(`${name}: shape ${lv.shape}`);
    if (lv.id !== `${spec.prefix}${t + 1}`) fail(`${name}: id should be ${spec.prefix}${t + 1}`);
    if (ids.has(lv.id)) fail(`${name}: id used twice`);
    ids.add(lv.id);
    if (lv.items !== itemsAt(t)) fail(`${name}: ${lv.items} stars, expected ${itemsAt(t)}`);
    const maze = buildMaze(lv);
    if (!maze) { fail(`${name}: does not build`); return; }
    const n = maze.cells.length;
    const edges = maze.links.reduce((a, l) => a + l.length, 0) / 2;
    if (edges !== n - 1) fail(`${name}: ${edges} passages for ${n} cells (not a perfect maze)`);
    if (distances(maze.links, maze.start).some((d) => d < 0)) fail(`${name}: some cells cannot be reached`);
    maze.links.forEach((l, i) => l.forEach((j) => {
      if (!maze.nbrs[i].includes(j)) fail(`${name}: passage between cells ${i} and ${j}, which do not touch`);
      if (!maze.links[j].includes(i)) fail(`${name}: one-way passage ${i}→${j}`);
    }));
    if (maze.items.length !== lv.items || new Set(maze.items).size !== lv.items) fail(`${name}: wrong stars`);
    if (maze.items.some((i) => i === maze.start || i === maze.goal)) fail(`${name}: a star is on the start or the goal`);
    if (maze.start === maze.goal) fail(`${name}: start = goal`);
    maze.items.forEach((s) => {
      if (pathBetween(maze.links, maze.start, s).includes(maze.goal)) fail(`${name}: a star can only be reached through the goal`);
    });
    if (maze.score !== lv.score) fail(`${name}: stored score ${lv.score}, real ${maze.score}`);
    if (prev) {
      if (area(lv) < area(prev)) fail(`${name}: smaller than the level before`);
      if (maze.score <= prev.score) fail(`${name}: score ${maze.score} is not harder than ${prev.score}`);
      if (maze.score > prev.score * 2 + 4) fail(`${name}: score jumps from ${prev.score} to ${maze.score}`);
    }
    prev = lv;
  });
  console.log(`${ok ? '✓' : '·'} ${spec.id}: scores ${mine[0].score} → ${mine[mine.length - 1].score}`);
});

if (!ok) process.exit(1);
console.log(`✓ ${LEVELS.length} maze levels OK`);
