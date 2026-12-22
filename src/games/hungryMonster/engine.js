// Reglas puras de «El monstruo comilón»: pide una cantidad y hay que darle justo esa.
import { between, pickOne } from '../shared/random.js';

export const LEVELS = [
  { id: 'five', emoji: '🖐️', kind: 'count', min: 1, max: 5 },
  { id: 'ten', emoji: '🔟', kind: 'count', min: 4, max: 10 },
  { id: 'plus', emoji: '➕', kind: 'plus' },
  { id: 'minus', emoji: '➖', kind: 'minus' },
  { id: 'big', emoji: '📦', kind: 'count', min: 11, max: 30, packs: true }, // cajas de diez y sueltos
];
export const LEVEL_IDS = LEVELS.map((lv) => lv.id);

export const FOODS = ['🍪', '🍓', '🍕', '🍩', '🥕', '🍎', '🧀', '🍉'];
export const SKINS = 5;
/** Lo que cabe de más antes de que diga «¡Uf!» sin comprobar. */
export const OVER = 5;

/** { a, b, answer, food, skin, eaten: [1 | 10, …] }; a y b solo en las cuentas. */
export const makeOrder = (level, last = null, rnd = Math.random) => {
  let order;
  for (let tries = 0; tries < 20; tries++) {
    if (level.kind === 'plus') {
      const a = between(1, 9, rnd);
      const b = between(1, 10 - a, rnd);
      order = { a, b, answer: a + b };
    } else if (level.kind === 'minus') {
      const a = between(3, 10, rnd);
      const b = between(1, a - 1, rnd);
      order = { a, b, answer: a - b };
    } else {
      order = { answer: between(level.min, level.max, rnd) };
    }
    if (order.answer !== last?.answer) break;
  }
  const food = pickOne(FOODS.filter((f) => f !== last?.food), rnd);
  return { ...order, food, skin: last ? (last.skin + 1) % SKINS : between(0, SKINS - 1, rnd), eaten: [] };
};

export const eatenTotal = (q) => q.eaten.reduce((sum, n) => sum + n, 0);

/** Le da `n` (1, o una caja de 10); null si ya no le cabe. */
export const feed = (q, n) => (eatenTotal(q) + n > q.answer + OVER + (n === 10 ? 9 : 0) ? null : { ...q, eaten: [...q.eaten, n] });

export const giveBack = (q) => ({ ...q, eaten: q.eaten.slice(0, -1) });

/** 'less' | 'more' | 'ok' */
export const check = (q) => {
  const total = eatenTotal(q);
  if (total === q.answer) return 'ok';
  return total < q.answer ? 'less' : 'more';
};
