// Reglas de "Animales gemelos", sin React. Las usan el juego y scripts/twinAnimals/verify.mjs.
// Todas las funciones son puras: devuelven un estado nuevo y nunca cambian el que reciben.
import { CARDS, hasAnimal, shared } from './deck.js';

/**
 * Los cinco modos. `end`:
 *  - 'first': gana quien se queda antes sin cartas (o les da la vuelta a todas).
 *  - 'most' / 'fewest': se acaba al vaciar el montón del centro y se cuentan las cartas.
 */
export const MODES = [
  { id: 'flip', emoji: '🙈', end: 'first', hand: true },
  { id: 'handOut', emoji: '🖐️', end: 'first', hand: true },
  { id: 'collect', emoji: '🧲', end: 'most', drawPile: true },
  { id: 'race', emoji: '🏃', end: 'first' },
  { id: 'gift', emoji: '🎁', end: 'fewest', drawPile: true },
];
export const modeOf = (id) => MODES.find((m) => m.id === id);

/** Colores de los asientos: primero los niños, luego el ordenador. */
export const COLORS = ['red', 'blue', 'green', 'yellow'];
export const MAX_PLAYERS = COLORS.length;

const shuffle = (arr, rng) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Partida nueva.
 * seats: ['human' | 'bot', ...] (2 a 4). handSize: cartas por jugador en 'flip' y 'handOut'.
 */
export function newGame({ mode, seats, handSize = 4, rng = Math.random }) {
  const info = modeOf(mode);
  const deck = shuffle(CARDS.map((_, i) => i), rng);
  const players = seats.map((kind, i) => ({ kind, color: COLORS[i], hand: [], pile: [], frozenUntil: 0 }));
  let center = [];
  let draw = [];
  if (info.hand) {
    const size = Math.max(1, Math.min(handSize, Math.floor((deck.length - 1) / players.length)));
    players.forEach((p) => { p.hand = deck.splice(0, size).map((card) => ({ card, down: false })); });
    center = [deck.pop()];
  } else if (info.drawPile) {
    players.forEach((p) => { p.pile = [deck.pop()]; });
    draw = deck;
  } else {
    // Carrera: se reparten todas las cartas a partes iguales (las que sobran no se usan).
    center = [deck.pop()];
    const each = Math.floor(deck.length / players.length);
    players.forEach((p) => { p.pile = deck.splice(0, each); });
  }
  return { mode, players, center, draw, phase: 'play', duel: null, winners: null, version: 0, last: null };
}

/** La carta del centro que hay que mirar. */
export const centerCard = (g) => {
  if (g.phase === 'duel') return g.duel.center;
  if (modeOf(g.mode).drawPile) return g.draw[g.draw.length - 1];
  return g.center[g.center.length - 1];
};

/** La carta de arriba del montón de un jugador (o la de su duelo). */
export const topCard = (g, seat) => {
  if (g.phase === 'duel') return g.duel.cards[seat];
  const pile = g.players[seat].pile;
  return pile[pile.length - 1];
};

/** Lo que cuenta en el marcador: cartas que le quedan, que tiene o a las que ha dado la vuelta. */
export const scoreOf = (g, seat) => {
  const p = g.players[seat];
  if (g.mode === 'flip') return p.hand.filter((h) => !h.down).length;
  if (g.mode === 'handOut') return p.hand.length;
  return p.pile.length;
};

const finish = (g, winners) => ({ ...g, phase: 'over', winners });

// Fin de partida por montón vacío: cuenta cartas y, si hay empate, duelo.
const countEnd = (g, rng) => {
  const scores = g.players.map((_, s) => scoreOf(g, s));
  const best = modeOf(g.mode).end === 'most' ? Math.max(...scores) : Math.min(...scores);
  const tied = scores.map((v, s) => (v === best ? s : -1)).filter((s) => s >= 0);
  if (tied.length === 1) return finish(g, tied);
  return startDuel(g, tied, rng);
};

/** Duelo de desempate: carta nueva para el centro y para cada uno; gana quien encuentre su animal. */
export function startDuel(g, seats, rng = Math.random) {
  const picks = shuffle(CARDS.map((_, i) => i), rng).slice(0, seats.length + 1);
  const cards = {};
  seats.forEach((s, i) => { cards[s] = picks[i + 1]; });
  return { ...g, phase: 'duel', duel: { seats, center: picks[0], cards } };
}

const clonePlayers = (g) => g.players.map((p) => ({ ...p, hand: p.hand.slice(), pile: p.pile.slice() }));

/**
 * Un toque en un animal.
 * source: { kind: 'center' } | { kind: 'own', index } (carta `index` de la mano o el montón propio)
 *       | { kind: 'opp', seat } (carta de otro jugador, en 'gift').
 * Si acierta, aplica la jugada; si falla, el jugador se queda quieto `penaltyMs`.
 * Siempre sube `version` y deja en `last` qué ha pasado ({ seat, ok, animal, target, n }).
 */
export function tap(g, seat, animal, source, { now = Date.now(), penaltyMs = 1500, rng = Math.random } = {}) {
  if (g.phase !== 'play' && g.phase !== 'duel') return g;
  const me = g.players[seat];
  if (!me || now < me.frozenUntil) return g;
  const center = centerCard(g);
  const n = (g.last?.n || 0) + 1;
  const miss = () => {
    const players = clonePlayers(g);
    players[seat].frozenUntil = now + penaltyMs;
    return { ...g, players, version: g.version + 1, last: { seat, ok: false, animal, n } };
  };
  if (!hasAnimal(center, animal)) return miss();

  if (g.phase === 'duel') {
    if (!g.duel.seats.includes(seat) || !hasAnimal(g.duel.cards[seat], animal)) return miss();
    return { ...finish(g, [seat]), version: g.version + 1, last: { seat, ok: true, animal, n } };
  }

  const players = clonePlayers(g);
  const p = players[seat];
  const done = (next, target = seat) => ({ ...next, version: g.version + 1, last: { seat, ok: true, animal, target, n } });

  switch (g.mode) {
    case 'flip':
    case 'handOut': {
      // Vale tocar el animal en la carta propia o en la del centro (se busca la carta propia que lo tiene).
      const index = source.kind === 'own'
        ? source.index
        : p.hand.findIndex((h) => !h.down && hasAnimal(h.card, animal));
      const h = p.hand[index];
      if (!h || h.down || !hasAnimal(h.card, animal)) return miss();
      if (g.mode === 'flip') {
        p.hand[index] = { ...h, down: true };
        const next = { ...g, players };
        return done(p.hand.every((x) => x.down) ? finish(next, [seat]) : next);
      }
      p.hand.splice(index, 1);
      const next = { ...g, players, center: [...g.center, h.card] };
      return done(p.hand.length === 0 ? finish(next, [seat]) : next);
    }
    case 'race': {
      const top = p.pile[p.pile.length - 1];
      if (top === undefined || !hasAnimal(top, animal)) return miss();
      p.pile.pop();
      const next = { ...g, players, center: [...g.center, top] };
      return done(p.pile.length === 0 ? finish(next, [seat]) : next);
    }
    case 'collect': {
      if (!hasAnimal(topCard(g, seat), animal)) return miss();
      const draw = g.draw.slice(0, -1);
      p.pile.push(center);
      const next = { ...g, players, draw };
      return done(draw.length === 0 ? countEnd(next, rng) : next);
    }
    case 'gift': {
      // Hay que encontrar el animal que comparte el centro con la carta de OTRO jugador.
      let target = source.kind === 'opp' ? source.seat : -1;
      if (source.kind !== 'opp') {
        const options = players.map((_, s) => s).filter((s) => s !== seat && hasAnimal(topCard(g, s), animal));
        target = options.length ? options[Math.floor(rng() * options.length)] : -1;
      }
      if (target < 0 || target === seat || !hasAnimal(topCard(g, target), animal)) return miss();
      const draw = g.draw.slice(0, -1);
      players[target].pile.push(center);
      const next = { ...g, players, draw };
      return done(draw.length === 0 ? countEnd(next, rng) : next, target);
    }
    default:
      return g;
  }
}

/**
 * La jugada buena que haría el ordenador ahora mismo, o null si no le toca jugar.
 * Es determinista (siempre la misma para el mismo estado), para que el juego sepa
 * si el plan del ordenador ha cambiado y tiene que volver a "pensar".
 */
export function botAction(g, seat) {
  if (g.phase === 'duel') {
    if (!g.duel.seats.includes(seat)) return null;
    return { animal: shared(g.duel.center, g.duel.cards[seat]), source: { kind: 'own', index: 0 } };
  }
  if (g.phase !== 'play') return null;
  const center = centerCard(g);
  const p = g.players[seat];
  if (g.mode === 'flip' || g.mode === 'handOut') {
    const index = p.hand.findIndex((h) => !h.down);
    if (index < 0) return null;
    return { animal: shared(center, p.hand[index].card), source: { kind: 'own', index } };
  }
  if (g.mode === 'gift') {
    // Regala al que menos cartas tiene (el que va ganando).
    let target = -1;
    g.players.forEach((q, s) => {
      if (s !== seat && (target < 0 || q.pile.length < g.players[target].pile.length)) target = s;
    });
    return { animal: shared(center, topCard(g, target)), source: { kind: 'opp', seat: target } };
  }
  const top = topCard(g, seat);
  if (top === undefined) return null;
  return { animal: shared(center, top), source: { kind: 'own', index: 0 } };
}
