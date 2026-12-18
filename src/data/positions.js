// Juego "¿Dónde está?" (posiciones): qué cosas se esconden y dónde.
// Nombres: games.positions.items.<id>; frases de sitio: games.positions.where.<sitio>.<posición>
// (cada idioma escribe la frase entera, con sus contracciones: "del", "da", "du"...).

/** Lo que el niño busca. */
export const ITEMS = [
  { id: 'ball', emoji: '⚽' },
  { id: 'cat', emoji: '🐱' },
  { id: 'teddy', emoji: '🧸' },
  { id: 'dog', emoji: '🐶' },
];

/**
 * Los sitios (dibujados en SVG por PositionScene) y las posiciones que se ven bien en cada uno.
 * Una mesa, una cama o una silla tienen hueco debajo; una caja cerrada tapa lo que está detrás;
 * en una cesta abierta se puede meter algo dentro; entre dos cajas cabe algo.
 * `clash`: parejas de posiciones que no salen juntas en una ronda porque los dibujos se
 * confundirían (fuera y delante de la cesta son las dos "fuera"; cerca y debajo del árbol, también).
 */
export const PLACES = [
  { id: 'table', positions: ['on', 'under', 'next'] },
  { id: 'bed', positions: ['on', 'under', 'next'] },
  { id: 'chair', positions: ['on', 'under', 'left', 'right'] },
  { id: 'box', positions: ['on', 'next', 'front', 'behind'] },
  { id: 'boxes', positions: ['between', 'on', 'front', 'behind'] },
  { id: 'basket', positions: ['in', 'out', 'front'], clash: [['out', 'front']] },
  {
    id: 'tree',
    positions: ['up', 'under', 'behind', 'near', 'far'],
    clash: [['near', 'under'], ['near', 'behind']],
  },
];

/** ¿Pueden salir juntas estas dos posiciones de un sitio? */
export const compatible = (place, a, b) =>
  !(place.clash || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
