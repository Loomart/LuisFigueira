/**
 * Dificultad buscada para cada uno de los 40 niveles: movimientos mínimos y nº de vehículos (con el rojo).
 * Principiante 1-10, Intermedio 11-20, Avanzado 21-30, Experto 31-40.
 */
const tier = (moves, minCars, maxCars) => moves.map((m) => ({ moves: m, minCars, maxCars }));

export const TARGETS = [
  ...tier([2, 3], 2, 4),
  ...tier([4, 5, 6, 7, 8, 9, 10, 11], 4, 9),
  ...tier([12, 13, 14, 15, 16, 17, 18, 19, 20, 21], 7, 13),
  ...tier([22, 23, 24, 25, 26, 27, 28, 29, 30, 31], 9, 15),
  ...tier([32, 32, 33, 33, 34, 34, 35, 35, 36, 37], 8, 15),
];
