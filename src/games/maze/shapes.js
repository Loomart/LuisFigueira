/**
 * Formas de laberinto (una pestaña cada una) y cómo crece la dificultad de sus niveles.
 * `t` = posición del nivel dentro de su forma (0 … LEVELS_PER_SHAPE - 1). Lo usan scripts/maze/.
 * Cambiar algo aquí obliga a regenerar los niveles (scripts/maze/generate.mjs) y cambia los laberintos.
 */
export const LEVELS_PER_SHAPE = 36;

const f = (t) => t / (LEVELS_PER_SHAPE - 1);

const ladder = (from, to, rowsFor) => {
  const out = [];
  for (let c = from; c <= to; c++) for (let r = c; r <= rowsFor(c); r++) out.push({ cols: c, rows: r });
  return out.sort((a, b) => a.cols * a.rows - b.cols * b.rows || a.cols - b.cols);
};

/**
 * `sizes`: tamaños posibles de menor a mayor; un nivel nunca usa uno más pequeño que el anterior.
 * `last`: dificultad (score) a la que llega el último nivel; la del primero es FIRST_SCORE.
 */
export const SHAPE_SPECS = [
  // Cuadrícula: de 3×3 a 12 columnas × 14 filas.
  { id: 'square', prefix: 's', color: '#f59e0b', icon: '⬛', last: 175, sizes: ladder(3, 12, (c) => (c < 12 ? c + 1 : 14)) },
  // Panal: de 3×3 a 9 columnas × 12 filas.
  { id: 'hex', prefix: 'h', color: '#eab308', icon: '⬢', last: 135, sizes: ladder(3, 9, (c) => Math.round((c * 4) / 3)) },
  // Redondo: de 2 a 8 anillos alrededor del centro.
  { id: 'round', prefix: 'r', color: '#8b5cf6', icon: '⭕', last: 185, sizes: [2, 3, 4, 5, 6, 7, 8].map((rings) => ({ rings })) },
];

export const FIRST_SCORE = 5;

/** Dificultad que se busca para el nivel t: crece un poco más cada nivel (curva exponencial). */
export const targetScore = (spec, t) => FIRST_SCORE * (spec.last / FIRST_SCORE) ** f(t);

/** Estrellas que hay que recoger antes de la meta: ninguna al principio, hasta 3 al final. */
export const itemsAt = (t) => (t < 10 ? 0 : t < 20 ? 1 : t < 28 ? 2 : 3);

/** Probabilidad de seguir pasillo al tallar: 1 = pasillos largos (fácil), 0.45 = muchos cruces. */
export const branchyAt = (t) => Math.round((1 - 0.55 * f(t)) * 100) / 100;
