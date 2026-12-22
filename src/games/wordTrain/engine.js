// Reglas puras de «El tren de las palabras». Las palabras están en games.wordTrain.words de cada idioma
// ({ word, emoji }): sin tildes ni diéresis, de 3 a 6 letras, y todas sus letras en games.alphabet.letters.
import { pickOne, rand, shuffle } from '../shared/random.js';

export const LEVELS = [
  { id: 'copy', emoji: '👻', min: 3, max: 4, ghost: true }, // las letras se ven en gris en los vagones
  { id: 'missing', emoji: '🕳️', min: 4, max: 5, gap: true }, // falta una sola letra
  { id: 'short', emoji: '🚃', min: 3, max: 4 },
  { id: 'long', emoji: '🚂', min: 5, max: 6 },
  { id: 'extra', emoji: '🙈', min: 4, max: 6, extras: true }, // sobran fichas
  { id: 'lower', emoji: '🐭', min: 4, max: 6, lower: true }, // en minúsculas
];
export const LEVEL_IDS = LEVELS.map((lv) => lv.id);

/**
 * Una palabra: { word, emoji, filled: [vagón lleno], tiles: [{ ch, used }], seen: [palabras ya salidas] }.
 * `last` es la anterior: no se repite ninguna mientras queden sin salir.
 */
export const makeWord = (level, words, alphabet, extraTiles, last = null, rnd = Math.random) => {
  const pool = words.filter(({ word }) => word.length >= level.min && word.length <= level.max);
  let seen = last?.seen || [];
  let fresh = pool.filter(({ word }) => !seen.includes(word));
  if (!fresh.length) {
    seen = [];
    fresh = pool.filter(({ word }) => word !== last?.word);
  }
  const { word, emoji } = pickOne(fresh, rnd);
  const chars = [...word.toLocaleUpperCase()];
  const gap = level.gap ? rand(chars.length, rnd) : -1;
  const filled = chars.map((_, i) => level.gap === true && i !== gap);
  const needed = level.gap ? [chars[gap]] : chars;
  const others = shuffle(alphabet.filter((ch) => !chars.includes(ch)), rnd);
  const surplus = level.gap ? 3 : level.extras ? extraTiles : 0;
  let tiles = shuffle([...needed, ...others.slice(0, surplus)], rnd);
  // Que las fichas no salgan ya en orden.
  if (tiles.length > 1 && tiles.join('') === chars.join('')) tiles = [...tiles.slice(1), tiles[0]];
  return { word, emoji, filled, tiles: tiles.map((ch) => ({ ch, used: false })), seen: [...seen, word] };
};

export const charsOf = (q) => [...q.word.toLocaleUpperCase()];

/** Tocar una ficha: la pregunta nueva si es la letra del siguiente vagón vacío, o null si no lo es. */
export const placeTile = (q, i) => {
  const at = q.filled.indexOf(false);
  if (at < 0 || !q.tiles[i] || q.tiles[i].used || q.tiles[i].ch !== charsOf(q)[at]) return null;
  return {
    ...q,
    filled: q.filled.map((f, k) => f || k === at),
    tiles: q.tiles.map((tile, k) => (k === i ? { ...tile, used: true } : tile)),
  };
};

export const isComplete = (q) => q.filled.every(Boolean);
