// Reglas puras de «La rana saltarina»: una charca con hojas numeradas (la recta numérica).
import { between, pickOne, shuffle } from '../shared/random.js';

export const LEVELS = [
  { id: 'find', emoji: '🪷', kind: 'find', max: 10 },
  { id: 'hidden', emoji: '🙈', kind: 'find', max: 10, hidden: 6 }, // hojas sin número
  { id: 'forward', emoji: '➡️', kind: 'jump', max: 10, dirs: [1] },
  { id: 'back', emoji: '⬅️', kind: 'jump', max: 10, dirs: [-1] },
  { id: 'skip', emoji: '🦘', kind: 'skip', max: 20 }, // de dos en dos y de cinco en cinco
  { id: 'far', emoji: '🌊', kind: 'jump', max: 20, dirs: [1, -1] },
];
export const LEVEL_IDS = LEVELS.map((lv) => lv.id);
export const SKIPS = [2, 5];
const MAX_JUMP = 5;

/** Rondas: en «de dos en dos», una por cada paso de SKIPS. */
export const roundsOf = (level, settings) => (level.kind === 'skip' ? SKIPS.length : settings.rounds);

/**
 * { from, answer, hidden: [hojas sin número], step?, dir? }. La rana empieza donde acabó la ronda anterior
 * si desde ahí caben los saltos. En 'skip', `answer` es la siguiente hoja y avanza con cada acierto.
 */
export const makeJump = (level, last = null, round = 1, rnd = Math.random) => {
  if (level.kind === 'skip') {
    const step = SKIPS[(round - 1) % SKIPS.length];
    return { from: 0, answer: step, step, dir: 1, hidden: [] };
  }
  const at = last ? last.answer : 0;
  if (level.kind === 'find') {
    let answer = between(1, level.max, rnd);
    while (answer === at) answer = between(1, level.max, rnd);
    const others = Array.from({ length: level.max - 1 }, (_, i) => i + 1).filter((n) => n !== answer && n !== at);
    const hidden = level.hidden ? [answer, ...shuffle(others, rnd).slice(0, level.hidden - 1)] : [];
    return { from: at, answer, hidden };
  }
  const dir = pickOne(level.dirs, rnd);
  const room = (from) => (dir > 0 ? level.max - from : from);
  let from = at;
  while (room(from) < 2) from = between(0, level.max, rnd);
  const step = between(2, Math.min(MAX_JUMP, room(from)), rnd);
  return { from, answer: from + dir * step, step, dir, hidden: [] };
};

/** Hojas por las que pasa la rana hasta la respuesta: en 'jump', una a una; si no, un solo salto. */
export const hopsOf = (level, q) => {
  if (level.kind !== 'jump') return [q.answer];
  return Array.from({ length: q.step }, (_, i) => q.from + q.dir * (i + 1));
};

const CELL = 100;
/** Hojas en filas, de izquierda a derecha: { width, height, pads: [{ x, y }] } en unidades del dibujo. */
export const layout = (max) => {
  const cols = max > 10 ? 7 : 6;
  const rows = Math.ceil((max + 1) / cols);
  const pads = Array.from({ length: max + 1 }, (_, n) => {
    const c = n % cols;
    return { x: (c + 0.5) * CELL, y: 128 + Math.floor(n / cols) * 135 + (c % 2 ? 14 : -6) };
  });
  return { width: cols * CELL, height: 88 + rows * 135, pads };
};
