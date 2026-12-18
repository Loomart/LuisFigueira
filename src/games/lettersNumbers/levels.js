// Niveles de "Letras y números": el abecedario entero y los números hasta el 50.
// Es el paso siguiente al juego del abecedario (4 años): aquí hay orden, antes/después,
// decenas y unidades. Las preguntas se generan al azar; no hay niveles guardados en datos.
//
// Las letras son índices del abecedario del idioma (games.alphabet.letters): el español tiene Ñ
// (27 letras) y los demás 26, así que "la que va después de la N" depende del idioma.
// Los números van de 1 a maxNumber (ajuste del panel admin, 50 por defecto).

export const LEVELS = [
  { id: 'findLetter', group: 'letters', emoji: '🔤', kind: 'find' },
  { id: 'missingLetter', group: 'letters', emoji: '🧩', kind: 'missing' },
  { id: 'nextLetter', group: 'letters', emoji: '↔️', kind: 'beforeAfter' },
  { id: 'orderLetters', group: 'letters', emoji: '🪜', kind: 'order' },
  { id: 'findNumber', group: 'numbers', emoji: '🔢', kind: 'find' },
  { id: 'countTens', group: 'numbers', emoji: '🧮', kind: 'count' },
  { id: 'nextNumber', group: 'numbers', emoji: '↔️', kind: 'beforeAfter' },
  { id: 'orderNumbers', group: 'numbers', emoji: '🪜', kind: 'order' },
];

export const GROUPS = ['letters', 'numbers'];

// Dibujos para contar en "Decenas y unidades".
export const COUNT_ITEMS = ['🍎', '⭐', '🐟', '🎈', '🍓', '🌼', '🐞', '🍪'];

const rand = (n) => Math.floor(Math.random() * n);

export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Entero entre a y b, ambos incluidos.
const between = (a, b) => a + rand(b - a + 1);

/**
 * Opciones: la respuesta y `count - 1` distractores: primero `must`, luego los "parecidos"
 * (que obligan a pensar) y, si faltan, cualquiera del rango. Nunca los de `exclude`. Todos dentro de [min, max] y sin repetir.
 */
const withDistractors = (answer, count, near, min, max, { must = [], exclude = [] } = {}) => {
  const valid = (v) => Number.isInteger(v) && v >= min && v <= max && v !== answer && !exclude.includes(v);
  const picked = [];
  [...must, ...shuffle([...new Set(near)])].forEach((v) => {
    if (picked.length < count - 1 && valid(v) && !picked.includes(v)) picked.push(v);
  });
  const rest = shuffle(Array.from({ length: max - min + 1 }, (_, i) => min + i).filter((v) => valid(v) && !picked.includes(v)));
  while (picked.length < count - 1 && rest.length) picked.push(rest.pop());
  return shuffle([answer, ...picked]);
};

// Números que se confunden con n: vecinos, la misma cifra en otra decena y las cifras al revés (13 / 31).
const nearNumbers = (n) => {
  const near = [n - 1, n + 1, n - 2, n + 2, n - 10, n + 10];
  if (n >= 10 && n % 10) near.push(Number(String(n).split('').reverse().join('')));
  if (n < 10) near.push(n * 10, n + 10);
  return near;
};

const nearLetters = (i) => [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3];

/**
 * Una pregunta del nivel. `last` es la respuesta anterior, para no repetirla seguida.
 * - find: { answer, options }                         "¿Dónde está la jota?" / "¿Dónde está el número 23?"
 * - missing: { answer, options, row, gap }            una fila de 5 seguidas con un hueco
 * - beforeAfter: { answer, options, base, dir }       dir 'before' | 'after': "¿Qué va antes del 27?"
 * - count: { answer, options, tens, units, item }     tiras de 10 y sueltos
 * - order: { items }                                  hay que tocarlos de menor a mayor
 */
export const makeQuestion = (level, { letterCount, maxNumber, options, orderCount }, last = null) => {
  const isLetters = level.group === 'letters';
  // Letras: índices 0..letterCount-1. Números: 1..maxNumber.
  const min = isLetters ? 0 : 1;
  const max = isLetters ? letterCount - 1 : maxNumber;
  const near = isLetters ? nearLetters : nearNumbers;
  const pick = (lo = min, hi = max) => {
    let v = between(lo, hi);
    for (let tries = 0; v === last && tries < 10; tries++) v = between(lo, hi);
    return v;
  };

  switch (level.kind) {
    case 'find': {
      const answer = pick();
      return { answer, options: withDistractors(answer, options, near(answer), min, max) };
    }
    case 'missing': {
      // Fila de 5 seguidas; el hueco nunca en los extremos para que haya pistas a los dos lados.
      const len = Math.min(5, max - min + 1);
      const start = between(min, max - len + 1);
      const row = Array.from({ length: len }, (_, i) => start + i);
      const gap = between(1, len - 2);
      const answer = row[gap];
      // Las de la fila ya se ven: no salen como opción.
      const shown = row.filter((v) => v !== answer);
      return { answer, options: withDistractors(answer, options, near(answer), min, max, { exclude: shown }), row, gap };
    }
    case 'beforeAfter': {
      const dir = Math.random() < 0.5 ? 'before' : 'after';
      const base = dir === 'before' ? pick(min + 1, max) : pick(min, max - 1);
      const answer = dir === 'before' ? base - 1 : base + 1;
      // El "otro lado" (después en vez de antes) es el error más típico: siempre sale.
      const other = dir === 'before' ? base + 1 : base - 1;
      // La propia pista (base) no sale como opción.
      return { answer, options: withDistractors(answer, options, near(answer), min, max, { must: [other], exclude: [base] }), base, dir };
    }
    case 'count': {
      // Al menos una decena: de 11 al máximo (o al máximo si es menor).
      const answer = pick(Math.min(11, max), max);
      const item = COUNT_ITEMS[rand(COUNT_ITEMS.length)];
      return {
        answer,
        options: withDistractors(answer, options, nearNumbers(answer), min, max),
        tens: Math.floor(answer / 10),
        units: answer % 10,
        item,
      };
    }
    case 'order': {
      const n = Math.min(orderCount, max - min + 1);
      const all = shuffle(Array.from({ length: max - min + 1 }, (_, i) => min + i));
      let items = shuffle(all.slice(0, n));
      // Que no salgan ya ordenados.
      const sorted = items.slice().sort((a, b) => a - b);
      if (items.every((v, i) => v === sorted[i])) items = items.slice().reverse();
      return { items };
    }
    default:
      throw new Error(`Nivel desconocido: ${level.id}`);
  }
};

// Clave de la respuesta, para no repetirla en la ronda siguiente.
export const answerOf = (q) => (q.items ? null : q.answer);
