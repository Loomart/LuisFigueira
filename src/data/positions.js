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
 * Una mesa o una cama tienen hueco debajo; una caja cerrada tapa lo que está detrás;
 * en una cesta abierta se puede meter algo dentro.
 */
export const PLACES = [
  { id: 'table', positions: ['on', 'under', 'next'] },
  { id: 'bed', positions: ['on', 'under', 'next'] },
  { id: 'box', positions: ['on', 'next', 'front', 'behind'] },
  { id: 'basket', positions: ['in', 'next', 'front'] },
];

export const MAX_OPTIONS = Math.max(...PLACES.map((p) => p.positions.length));
