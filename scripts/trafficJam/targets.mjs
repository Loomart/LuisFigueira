/**
 * Dificultad buscada para cada uno de los 40 niveles: movimientos mínimos y nº de vehículos (con el rojo).
 * Principiante 1-10, Intermedio 11-20, Avanzado 21-30, Experto 31-40.
 * La curva sube poco a poco, también al cambiar de dificultad: antes el nivel 11 pasaba de 5 a 13
 * vehículos de golpe. verify.mjs comprueba que ningún nivel salte más de MAX_STEP respecto al anterior.
 */
const MOVES = [
  2, 3, 4, 5, 6, 6, 7, 8, 8, 9, // principiante
  10, 10, 11, 12, 12, 13, 14, 14, 15, 16, // intermedio
  17, 18, 19, 20, 21, 22, 23, 24, 25, 26, // avanzado
  27, 28, 29, 30, 31, 32, 33, 34, 35, 36, // experto
];

// Vehículos: de 3 en el nivel 1 a unos 13 en el 40, subiendo despacio.
export const TARGETS = MOVES.map((moves, i) => ({ moves, cars: Math.round(3 + (i * 10) / 39) }));

/** Lo más que pueden subir de un nivel al siguiente los movimientos mínimos y los vehículos. */
export const MAX_STEP = { moves: 2, cars: 2 };
