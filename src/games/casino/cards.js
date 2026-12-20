// Cartas francesas para Blackjack y Texas Hold'em. Una carta es un texto de dos letras:
// rango (2-9, T, J, Q, K, A) y palo (s picas, h corazones, d diamantes, c tréboles), p. ej. 'As', 'Td'.

export const RANKS = '23456789TJQKA';
export const SUITS = ['s', 'h', 'd', 'c'];
export const SUIT_SYMBOL = { s: '♠', h: '♥', d: '♦', c: '♣' };

/** Valor del rango: 2..14 (el as vale 14). */
export const rankOf = (card) => RANKS.indexOf(card[0]) + 2;
export const suitOf = (card) => card[1];
export const isRed = (card) => card[1] === 'h' || card[1] === 'd';
/** Rango tal y como se pinta en la carta. */
export const rankLabel = (card) => (card[0] === 'T' ? '10' : card[0]);

export const makeDeck = (decks = 1) => {
  const out = [];
  for (let d = 0; d < decks; d++) for (const s of SUITS) for (const r of RANKS) out.push(r + s);
  return out;
};

/** Generador pseudoaleatorio con semilla (mulberry32), para las simulaciones de los scripts. */
export const makeRng = (seed = 1) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Azar del navegador: crypto si existe (más uniforme), si no Math.random. */
export const randomRng = () => {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
  if (c?.getRandomValues) {
    const buf = new Uint32Array(1);
    return () => {
      c.getRandomValues(buf);
      return buf[0] / 4294967296;
    };
  }
  return Math.random;
};

/** Baraja (Fisher-Yates) y devuelve una copia. */
export const shuffle = (arr, rng = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
