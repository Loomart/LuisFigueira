// Reglas puras de «Burbujas del mar». Los valores son números o índices del abecedario del idioma.
import { between, pickOne, rand, shuffle } from '../shared/random.js';

export const LEVELS = [
  { id: 'letters', emoji: '🔤', group: 'letters' },
  { id: 'numbers', emoji: '🔢', group: 'numbers', max: 10 },
  { id: 'lower', emoji: '🐣', group: 'letters', lower: true }, // se pide la mayúscula y se busca la minúscula
  { id: 'alike', emoji: '👯', group: 'letters', lower: true, alike: true }, // b d p q…
  { id: 'listen', emoji: '👂', group: 'letters', byEar: true }, // solo se oye
  { id: 'abc', emoji: '🐍', group: 'letters', kind: 'order' },
  { id: 'up', emoji: '🪜', group: 'numbers', kind: 'order' },
  { id: 'down', emoji: '🚀', group: 'numbers', kind: 'order', down: true },
  { id: 'big', emoji: '🐋', group: 'numbers', max: 50 },
];
export const LEVEL_IDS = LEVELS.map((lv) => lv.id);

// Minúsculas que se confunden.
export const ALIKE = ['BDPQ', 'NMUH', 'AEOC', 'ILTJ', 'VWYX'];
const ABC_RUN = 8;
export const CREATURES = ['🐠', '🐙', '🦀', '🐢', '🐬', '⭐'];

/** Rondas del nivel: en los de orden, cada ronda es una fila entera de burbujas, así que son dos. */
export const roundsOf = (level, settings) => (level.kind === 'order' ? 2 : settings.rounds);

/**
 * Una ronda: { seq: [valores que hay que explotar, en orden], pos: cuántos van, pool: [distractores] }.
 * En los niveles de buscar, `seq` repite el mismo valor `pops` veces.
 */
export const makeRound = (level, { letters, pops }, last = null, round = 1, rnd = Math.random) => {
  const letterCount = letters.length;
  if (level.kind === 'order') {
    let seq;
    if (level.group === 'letters') {
      const start = round === 1 ? 0 : between(1, letterCount - ABC_RUN, rnd);
      seq = Array.from({ length: ABC_RUN }, (_, i) => start + i);
    } else {
      seq = Array.from({ length: 10 }, (_, i) => (round === 1 ? 1 : 11) + i);
      if (level.down) seq.reverse();
    }
    return { seq, pos: 0, pool: seq };
  }
  let pool;
  if (level.alike) {
    const groups = ALIKE.map((g) => [...g].map((ch) => letters.indexOf(ch)).filter((i) => i >= 0));
    pool = pickOne(groups.filter((g) => !last || !g.includes(last.seq[0])), rnd);
  } else {
    const all = level.group === 'letters'
      ? Array.from({ length: letterCount }, (_, i) => i)
      : Array.from({ length: level.max }, (_, i) => i + 1);
    pool = shuffle(all.filter((v) => v !== last?.seq[0]), rnd).slice(0, 7);
  }
  const target = pickOne(pool, rnd);
  return { seq: new Array(pops).fill(target), pos: 0, pool };
};

export const expected = (q) => q.seq[q.pos];

/**
 * Qué lleva una burbuja nueva, según las que se ven (`live`): siempre hay al menos una buena, y a veces
 * sale una sorpresa con un animal ({ creature }).
 */
export const nextLabel = (q, live, rnd = Math.random) => {
  const want = expected(q);
  if (want === undefined) return { v: q.seq[0] };
  const good = live.filter((l) => l.v === want).length;
  if (!good) return { v: want };
  const ordered = new Set(q.seq).size > 1;
  if (!ordered && good < 3 && rnd() < 0.35) return { v: want };
  if (rnd() < 0.08) return { creature: pickOne(CREATURES, rnd) };
  // En los de orden, las siguientes que harán falta; si no, cualquiera de la ronda.
  const ahead = ordered ? q.seq.slice(q.pos + 1, q.pos + 6) : [];
  const options = (ahead.length ? ahead : q.pool).filter((v) => v !== want);
  const unseen = options.filter((v) => !live.some((l) => l.v === v));
  const from = unseen.length ? unseen : options;
  return from.length ? { v: from[rand(from.length, rnd)] } : { v: want };
};
