// Tablas de multiplicar: funciones puras (sin React) para preguntas, opciones y progreso.
// Una pregunta es { table, factor, answer }: "table × factor = answer" (tabla del 3: 3 × 1 … 3 × 10).

export const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const PRESETS = { small: [1, 2, 3, 4, 5], all: ALL_TABLES };
export const MODES = ['learn', 'choose', 'type'];

const shuffle = (list, random = Math.random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const facts = (table, maxFactor) =>
  Array.from({ length: maxFactor }, (_, i) => ({ table, factor: i + 1, answer: table * (i + 1) }));

/**
 * Las preguntas de una partida: se baraja el mazo de todas las de las tablas elegidas y se toman
 * `rounds`; si hay menos que rondas se vuelve a barajar, sin repetir la misma dos veces seguidas.
 */
export const makeRounds = (tables, maxFactor, rounds, random = Math.random) => {
  const deck = tables.flatMap((tb) => facts(tb, maxFactor));
  if (!deck.length) return [];
  const out = [];
  while (out.length < rounds) {
    let pile = shuffle(deck, random);
    const last = out[out.length - 1];
    if (last && pile.length > 1 && pile[0].table === last.table && pile[0].factor === last.factor) {
      pile = [...pile.slice(1), pile[0]];
    }
    out.push(...pile.slice(0, rounds - out.length));
  }
  return out;
};

/**
 * `count` opciones (incluida la buena) con fallos típicos: la tabla de al lado, un paso más o menos,
 * los dos números sumados… Todas distintas, mayores que 0, ordenadas de menor a mayor.
 */
export const makeOptions = ({ table, factor, answer }, count, random = Math.random) => {
  const near = shuffle([
    table * (factor + 1), table * (factor - 1), (table + 1) * factor, (table - 1) * factor,
    table + factor, answer + 1, answer - 1, answer + 10, answer - 10, answer + 2, answer - 2,
  ], random);
  const picked = new Set([answer]);
  for (const v of near) {
    if (picked.size >= count) break;
    if (v > 0 && v <= 110) picked.add(v);
  }
  for (let v = 1; picked.size < count; v += 1) picked.add(answer + v);
  return [...picked].sort((a, b) => a - b);
};

/**
 * Progreso: { [tabla]: [factores acertados a la primera alguna vez] }. Una tabla tiene medalla
 * cuando ya se acertó a la primera cada una de sus multiplicaciones (del 1 al maxFactor).
 * `results`: [{ table, factor, first: true|false }] de una partida.
 */
export const mergeKnown = (progress, results) => {
  const next = { ...progress };
  results.forEach(({ table, factor, first }) => {
    if (!first) return;
    const known = next[table] || [];
    if (!known.includes(factor)) next[table] = [...known, factor].sort((a, b) => a - b);
  });
  return next;
};

export const knownCount = (progress, table, maxFactor) =>
  (progress[table] || []).filter((f) => f <= maxFactor).length;

export const hasMedal = (progress, table, maxFactor) => knownCount(progress, table, maxFactor) >= maxFactor;

/** Valida un progreso guardado (claves 1-10, factores 1-10). */
export const cleanProgress = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  ALL_TABLES.forEach((tb) => {
    const list = Array.isArray(raw[tb]) ? raw[tb].map(Number).filter((f) => ALL_TABLES.includes(f)) : [];
    if (list.length) out[tb] = [...new Set(list)].sort((a, b) => a - b);
  });
  return out;
};

/** Valida una selección guardada: números del 1 al 10, sin repetir, ordenados; vacía → del 1 al 5. */
export const cleanTables = (raw) => {
  const list = Array.isArray(raw) ? [...new Set(raw.map(Number).filter((n) => ALL_TABLES.includes(n)))] : [];
  return list.length ? list.sort((a, b) => a - b) : [...PRESETS.small];
};
