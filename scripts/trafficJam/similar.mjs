/**
 * ¿Dos niveles de "Atasco" son en el fondo el mismo puzle?
 * Pasaba con niveles sacados de la misma escalada de generate.mjs: el mismo tablero con un solo
 * vehículo cambiado de sitio. Se cuentan los vehículos (sin el rojo) que están exactamente en la misma
 * casilla y dirección en los dos tableros.
 * Lo usan pick.mjs (para no elegirlos) y verify.mjs (para que no vuelvan a colarse).
 */
import { parseBoard, HERO } from '../../src/games/trafficJam/solver.js';

const placements = (board) => parseBoard(board)
  .filter((v) => v.id !== HERO)
  .map((v) => `${v.row},${v.col},${v.len}${v.horiz ? 'h' : 'v'}`);

/** Parecido entre 0 y 1: vehículos en el mismo sitio / vehículos del tablero que tiene más. */
export function similarity(a, b) {
  const pa = placements(a);
  const pb = new Set(placements(b));
  const most = Math.max(pa.length, pb.size);
  return most ? pa.filter((p) => pb.has(p)).length / most : 1;
}

/** Más de la mitad de los vehículos en el mismo sitio = nivel repetido. */
export const MAX_SIMILARITY = 0.5;
export const tooSimilar = (a, b) => similarity(a, b) > MAX_SIMILARITY;
