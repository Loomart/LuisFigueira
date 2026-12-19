// "Cohete sabio": reglas puras (sin React) del concurso de preguntas por turnos.
// Cada jugador sube su propio cohete por una escalera de 12 peldaños; cada peldaño da más
// estrellas. Las estaciones (peldaños 4 y 8) guardan las estrellas: si se falla, el cohete
// vuelve a la última estación alcanzada y su viaje termina. Se puede aterrizar antes de
// responder y quedarse con lo ganado. Tres ayudas por jugador, una vez cada una.
// Guía en src/games/quizRocket/GAME.md.
import { QUESTIONS, TIERS } from './questions.js';

export const LADDER = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000];
export const SAFE_STEPS = [4, 8]; // peldaños (1..12) que son estación
export const STEPS = LADDER.length;
export const MAX_PLAYERS = 4;
export const COLORS = ['red', 'blue', 'green', 'yellow'];
export const HELPS = ['half', 'martians', 'swap'];
export const OPTIONS = 4;

// Peldaño que se juega (1..12) → nivel de dificultad 1..3.
export const tierOf = (step) => Math.min(TIERS, Math.ceil((step * TIERS) / STEPS));
export const starsAt = (step) => (step > 0 ? LADDER[step - 1] : 0);
export const safeStars = (step) => starsAt(Math.max(0, ...SAFE_STEPS.filter((s) => s <= step)));

// Generador con semilla (mulberry32), para poder repetir partidas en las pruebas.
export const makeRng = (seed = Date.now()) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (list, rng) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Pregunta nueva para el peldaño `step`, sacada del mazo de su nivel (sin repetir en la partida).
 * `order[i]` es el índice de respuesta (0 = la buena) que se pinta en la casilla i.
 */
const draw = (game, step) => {
  const tier = tierOf(step);
  const decks = { ...game.decks };
  let deck = decks[tier];
  if (!deck.length) deck = shuffle(QUESTIONS.filter((q) => q.tier === tier).map((q) => q.id), game.rng);
  const [id, ...rest] = deck;
  decks[tier] = rest;
  const order = shuffle([0, 1, 2, 3], game.rng);
  return { game: { ...game, decks }, question: { id, tier, order, hidden: [], poll: null } };
};

export const newGame = ({ players = 1, seed } = {}) => {
  const n = Math.max(1, Math.min(MAX_PLAYERS, players));
  const rng = makeRng(seed ?? Date.now());
  const decks = {};
  for (let t = 1; t <= TIERS; t++) {
    decks[t] = shuffle(QUESTIONS.filter((q) => q.tier === t).map((q) => q.id), rng);
  }
  let game = {
    rng,
    decks,
    players: COLORS.slice(0, n).map((color) => ({
      color,
      step: 0, // peldaños ya subidos
      stars: 0, // estrellas que se lleva si su viaje acaba ahora
      done: null, // null (sigue) | 'top' | 'landed' | 'fell'
      helps: { half: true, martians: true, swap: true },
    })),
    turn: 0,
    phase: 'ask', // ask (esperando respuesta) | reveal (se ve si acertó) | over
    question: null,
    last: null, // { seat, pick, ok, step, stars }
  };
  const d = draw(game, 1);
  game = { ...d.game, question: d.question };
  return game;
};

export const currentPlayer = (game) => game.players[game.turn];
export const correctSlot = (question) => question.order.indexOf(0);
const setPlayer = (game, seat, patch) => ({
  ...game,
  players: game.players.map((p, i) => (i === seat ? { ...p, ...patch } : p)),
});

/** El jugador del turno elige la casilla `slot` (0..3). */
export const answer = (game, slot) => {
  if (game.phase !== 'ask' || game.question.hidden.includes(slot)) return game;
  const seat = game.turn;
  const p = game.players[seat];
  const ok = game.question.order[slot] === 0;
  const step = p.step + 1;
  let patch;
  if (ok) patch = { step, stars: starsAt(step), done: step >= STEPS ? 'top' : null };
  else patch = { stars: safeStars(p.step), done: 'fell' };
  const next = setPlayer(game, seat, patch);
  return { ...next, phase: 'reveal', last: { seat, pick: slot, ok, step: patch.step ?? p.step, stars: patch.stars } };
};

/** Aterriza: se queda con las estrellas que lleva y su viaje termina. */
export const land = (game) => {
  if (game.phase !== 'ask') return game;
  const seat = game.turn;
  const p = game.players[seat];
  if (p.step === 0) return game;
  const next = setPlayer(game, seat, { done: 'landed' });
  return { ...next, phase: 'reveal', last: { seat, pick: null, ok: null, landed: true, step: p.step, stars: p.stars } };
};

/**
 * Usa una ayuda del jugador del turno:
 *  - half: quita dos respuestas malas.
 *  - martians: los marcianos votan (más aciertan en las fáciles).
 *  - swap: cambia la pregunta por otra del mismo nivel.
 */
export const applyHelp = (game, help) => {
  const seat = game.turn;
  const p = game.players[seat];
  if (game.phase !== 'ask' || !p.helps[help]) return game;
  let next = setPlayer(game, seat, { helps: { ...p.helps, [help]: false } });
  const q = next.question;
  if (help === 'half') {
    const wrong = q.order.map((a, slot) => (a !== 0 && !q.hidden.includes(slot) ? slot : -1)).filter((s) => s >= 0);
    const hide = shuffle(wrong, next.rng).slice(0, Math.max(0, wrong.length - 1));
    next = { ...next, question: { ...q, hidden: [...q.hidden, ...hide], poll: null } };
  } else if (help === 'martians') {
    next = { ...next, question: { ...q, poll: martianPoll(q, next.rng) } };
  } else if (help === 'swap') {
    const d = draw(next, p.step + 1);
    next = { ...d.game, question: d.question };
  }
  return next;
};

/** Votos (en %, suman 100) de cada casilla. La buena se lleva más cuanto más fácil es la pregunta. */
export const martianPoll = (question, rng) => {
  const open = [0, 1, 2, 3].filter((s) => !question.hidden.includes(s));
  const good = correctSlot(question);
  const base = { 1: 70, 2: 55, 3: 42 }[question.tier] ?? 50;
  const goodShare = Math.round(base + (rng() - 0.3) * 20);
  const weights = open.map((s) => (s === good ? 0 : 0.2 + rng()));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const poll = [0, 0, 0, 0];
  let left = 100 - goodShare;
  open.forEach((s, i) => {
    if (s === good) return;
    poll[s] = Math.floor(((100 - goodShare) * weights[i]) / sum);
    left -= poll[s];
  });
  poll[good] = goodShare + left;
  return poll;
};

export const isOver = (game) => game.players.every((p) => p.done);

/** Tras ver el resultado: pasa al siguiente jugador que sigue en juego (o acaba la partida). */
export const nextTurn = (game) => {
  if (game.phase !== 'reveal') return game;
  if (isOver(game)) return { ...game, phase: 'over', question: null };
  const n = game.players.length;
  let seat = game.turn;
  for (let i = 1; i <= n; i++) {
    const s = (game.turn + i) % n;
    if (!game.players[s].done) { seat = s; break; }
  }
  const d = draw({ ...game, turn: seat }, game.players[seat].step + 1);
  return { ...d.game, phase: 'ask', question: d.question, last: null };
};

/** Clasificación: más estrellas primero. `winners` son los empatados en cabeza. */
export const ranking = (game) => {
  const order = game.players.map((_, s) => s).sort((a, b) => game.players[b].stars - game.players[a].stars || a - b);
  const best = game.players[order[0]].stars;
  return { order, winners: order.filter((s) => game.players[s].stars === best) };
};
