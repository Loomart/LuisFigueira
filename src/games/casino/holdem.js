// Texas Hold'em sin límite contra jugadores del ordenador. Reglas puras, sin React.
// El estado se puede pasar por JSON (se guarda con useResumeState para seguir donde se dejó).
import { makeDeck, rankOf, shuffle, suitOf } from './cards.js';

export const SMALL_BLIND = 5;
export const BIG_BLIND = 10;
export const BOT_STACK = 1000;
export const MAX_BOTS = 5;
/** Nombres de los rivales (no son personas): claves de games.casino.holdem.bots.<id>. */
export const BOT_IDS = ['owl', 'fox', 'bear', 'cat', 'shark', 'robot', 'octopus', 'lion'];
export const BOT_EMOJI = { owl: '🦉', fox: '🦊', bear: '🐻', cat: '🐱', shark: '🦈', robot: '🤖', octopus: '🐙', lion: '🦁' };

// ---------------------------------------------------------------- Valor de una mano

/** Categorías, de peor a mejor: claves de games.casino.holdem.hands.<id>. */
export const CATEGORIES = ['high', 'pair', 'twoPair', 'trips', 'straight', 'flush', 'fullHouse', 'quads', 'straightFlush'];

const straightHigh = (ranksSet) => {
  for (let hi = 14; hi >= 5; hi--) {
    let ok = true;
    for (let r = hi; r > hi - 5; r--) {
      if (!ranksSet.has(r === 1 ? 14 : r)) { ok = false; break; }
    }
    if (ok) return hi;
  }
  return 0;
};

/**
 * Valor de la mejor mano de 5 cartas entre 5, 6 o 7. Devuelve { score, category, best } donde `score`
 * es un número comparable (más alto gana) y `best` las cinco cartas que forman la jugada.
 */
export const evaluate = (cards) => {
  const bySuit = {};
  const byRank = {};
  for (const c of cards) {
    (bySuit[suitOf(c)] ||= []).push(c);
    (byRank[rankOf(c)] ||= []).push(c);
  }
  const encode = (cat, values) => values.slice(0, 5).reduce((acc, v) => acc * 15 + v, cat) * 15 ** (5 - Math.min(5, values.length));
  const sortDesc = (arr) => arr.slice().sort((a, b) => rankOf(b) - rankOf(a));

  const flushCards = Object.values(bySuit).find((arr) => arr.length >= 5);
  if (flushCards) {
    const set = new Set(flushCards.map(rankOf));
    const hi = straightHigh(set);
    if (hi) {
      const need = [hi, hi - 1, hi - 2, hi - 3, hi - 4].map((r) => (r === 1 ? 14 : r));
      const best = need.map((r) => flushCards.find((c) => rankOf(c) === r));
      return { score: encode(8, [hi]), category: 'straightFlush', best };
    }
  }
  const groups = Object.entries(byRank)
    .map(([r, cs]) => ({ r: Number(r), cs }))
    .sort((a, b) => b.cs.length - a.cs.length || b.r - a.r);
  const kickers = (used, n) => sortDesc(cards.filter((c) => !used.includes(c))).slice(0, n);

  if (groups[0].cs.length === 4) {
    const k = kickers(groups[0].cs, 1);
    return { score: encode(7, [groups[0].r, ...k.map(rankOf)]), category: 'quads', best: [...groups[0].cs, ...k] };
  }
  if (groups[0].cs.length === 3 && groups[1]?.cs.length >= 2) {
    const pair = groups[1].cs.slice(0, 2);
    return { score: encode(6, [groups[0].r, groups[1].r]), category: 'fullHouse', best: [...groups[0].cs, ...pair] };
  }
  if (flushCards) {
    const best = sortDesc(flushCards).slice(0, 5);
    return { score: encode(5, best.map(rankOf)), category: 'flush', best };
  }
  const hi = straightHigh(new Set(cards.map(rankOf)));
  if (hi) {
    const need = [hi, hi - 1, hi - 2, hi - 3, hi - 4].map((r) => (r === 1 ? 14 : r));
    const best = need.map((r) => byRank[r][0]);
    return { score: encode(4, [hi]), category: 'straight', best };
  }
  if (groups[0].cs.length === 3) {
    const k = kickers(groups[0].cs, 2);
    return { score: encode(3, [groups[0].r, ...k.map(rankOf)]), category: 'trips', best: [...groups[0].cs, ...k] };
  }
  if (groups[0].cs.length === 2 && groups[1]?.cs.length === 2) {
    const used = [...groups[0].cs, ...groups[1].cs];
    const k = kickers(used, 1);
    return { score: encode(2, [groups[0].r, groups[1].r, ...k.map(rankOf)]), category: 'twoPair', best: [...used, ...k] };
  }
  if (groups[0].cs.length === 2) {
    const k = kickers(groups[0].cs, 3);
    return { score: encode(1, [groups[0].r, ...k.map(rankOf)]), category: 'pair', best: [...groups[0].cs, ...k] };
  }
  const best = sortDesc(cards).slice(0, 5);
  return { score: encode(0, best.map(rankOf)), category: 'high', best };
};

// ---------------------------------------------------------------- Mesa

const pickBots = (n, rng) => shuffle(BOT_IDS, rng).slice(0, n);

const newSeat = (id, bot, stack, style = 0.5) => ({
  id, bot, stack, style, cards: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, out: false,
});

/** Mesa nueva: el jugador (asiento 0) con `buyIn` monedas y `bots` rivales (1-5). */
export const newTable = (bots, buyIn, rng = Math.random) => {
  const n = Math.max(1, Math.min(MAX_BOTS, bots));
  const seats = [newSeat('you', false, buyIn)];
  pickBots(n, rng).forEach((id) => seats.push(newSeat(id, true, BOT_STACK, 0.25 + rng() * 0.6)));
  return {
    seats, dealer: Math.floor(rng() * seats.length), deck: [], board: [], street: 'idle',
    toAct: -1, currentBet: 0, minRaise: BIG_BLIND, hand: 0, log: [], results: null,
  };
};

const live = (s) => s.seats.filter((p) => !p.out && !p.folded);
const canAct = (p) => !p.out && !p.folded && !p.allIn;
export const pot = (s) => s.seats.reduce((a, p) => a + p.total, 0);

const nextIndex = (s, from, pred) => {
  for (let k = 1; k <= s.seats.length; k++) {
    const i = (from + k) % s.seats.length;
    if (pred(s.seats[i])) return i;
  }
  return -1;
};

const clone = (s) => ({
  ...s,
  seats: s.seats.map((p) => ({ ...p, cards: p.cards.slice() })),
  deck: s.deck.slice(),
  board: s.board.slice(),
  log: s.log.slice(-11),
});

const put = (p, amount) => {
  const a = Math.min(amount, p.stack);
  p.stack -= a;
  p.bet += a;
  p.total += a;
  if (p.stack === 0) p.allIn = true;
  return a;
};

const say = (s, seat, action, amount = 0) => {
  s.log.push({ seat, action, amount });
};

/** Empieza una mano: los rivales sin monedas se van y llega otro, se mueve el botón y se ponen las ciegas. */
export const startHand = (state, rng = Math.random) => {
  const s = clone(state);
  const used = new Set(s.seats.map((p) => p.id));
  s.seats.forEach((p, i) => {
    if (p.bot && p.stack <= 0) {
      const id = shuffle(BOT_IDS.filter((b) => !used.has(b)), rng)[0] || p.id;
      used.add(id);
      s.seats[i] = newSeat(id, true, BOT_STACK, 0.25 + rng() * 0.6);
      say(s, i, 'joins');
    }
  });
  s.seats.forEach((p) => {
    Object.assign(p, { cards: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, out: p.stack <= 0 });
  });
  s.hand += 1;
  s.board = [];
  s.results = null;
  s.deck = shuffle(makeDeck(1), rng);
  s.dealer = nextIndex(s, s.dealer, (p) => !p.out);
  const inHand = s.seats.filter((p) => !p.out).length;
  // Con dos jugadores el botón pone la ciega pequeña.
  const sb = inHand === 2 ? s.dealer : nextIndex(s, s.dealer, (p) => !p.out);
  const bb = nextIndex(s, sb, (p) => !p.out);
  say(s, sb, 'smallBlind', put(s.seats[sb], SMALL_BLIND));
  say(s, bb, 'bigBlind', put(s.seats[bb], BIG_BLIND));
  for (let r = 0; r < 2; r++) {
    for (let k = 1; k <= s.seats.length; k++) {
      const p = s.seats[(s.dealer + k) % s.seats.length];
      if (!p.out) p.cards.push(s.deck.pop());
    }
  }
  s.currentBet = BIG_BLIND;
  s.minRaise = BIG_BLIND;
  s.street = 'preflop';
  s.toAct = nextIndex(s, bb, canAct);
  return checkProgress(s);
};

/** Qué puede hacer quien tiene el turno. */
export const options = (s) => {
  const p = s.seats[s.toAct];
  if (!p || !canAct(p)) return null;
  const toCall = Math.min(s.currentBet - p.bet, p.stack);
  const maxTo = p.bet + p.stack;
  const minTo = Math.min(maxTo, s.currentBet + s.minRaise);
  const othersCanAct = s.seats.some((q, i) => i !== s.toAct && canAct(q));
  return {
    toCall,
    canCheck: toCall === 0,
    canRaise: maxTo > s.currentBet && othersCanAct,
    minTo,
    maxTo,
    pot: pot(s),
  };
};

/**
 * Aplica una acción de quien tiene el turno: { type: 'fold' | 'check' | 'call' | 'raise', to } (`to` es la
 * apuesta total de la ronda tras subir). Devuelve el estado nuevo, ya avanzado de calle si toca.
 */
export const act = (state, action) => {
  const opt = options(state);
  if (!opt || state.street === 'showdown' || state.street === 'idle') return state;
  const s = clone(state);
  const i = s.toAct;
  const p = s.seats[i];
  let type = action.type;
  if (type === 'check' && !opt.canCheck) type = 'call';
  if (type === 'call' && opt.toCall === 0) type = 'check';
  if (type === 'raise' && !opt.canRaise) type = opt.toCall ? 'call' : 'check';

  if (type === 'fold') {
    p.folded = true;
    say(s, i, 'fold');
  } else if (type === 'check') {
    say(s, i, 'check');
  } else if (type === 'call') {
    say(s, i, p.stack <= opt.toCall ? 'allIn' : 'call', put(p, opt.toCall));
  } else {
    const to = Math.max(opt.minTo, Math.min(opt.maxTo, Math.floor(action.to || 0)));
    const raiseBy = to - s.currentBet;
    put(p, to - p.bet);
    if (raiseBy >= s.minRaise) {
      s.minRaise = raiseBy;
      // Una subida completa vuelve a abrir la ronda para todos.
      s.seats.forEach((q, k) => { if (k !== i) q.acted = false; });
    }
    s.currentBet = Math.max(s.currentBet, p.bet);
    say(s, i, p.allIn ? 'allIn' : (opt.toCall === 0 && s.street !== 'preflop' ? 'bet' : 'raise'), p.bet);
  }
  p.acted = true;
  s.toAct = nextIndex(s, i, (q) => canAct(q) && (!q.acted || q.bet < s.currentBet));
  return checkProgress(s);
};

const roundDone = (s) => s.seats.every((p) => !canAct(p) || (p.acted && p.bet === s.currentBet));

const dealStreet = (s) => {
  s.seats.forEach((p) => { p.bet = 0; p.acted = false; });
  s.currentBet = 0;
  s.minRaise = BIG_BLIND;
  s.deck.pop(); // carta quemada
  if (s.street === 'preflop') { s.board.push(s.deck.pop(), s.deck.pop(), s.deck.pop()); s.street = 'flop'; }
  else if (s.street === 'flop') { s.board.push(s.deck.pop()); s.street = 'turn'; }
  else if (s.street === 'turn') { s.board.push(s.deck.pop()); s.street = 'river'; }
  s.toAct = nextIndex(s, s.dealer, canAct);
};

const checkProgress = (s) => {
  const alive = live(s);
  if (alive.length === 1) return finish(s, false);
  if (!roundDone(s)) {
    // Si solo queda uno que pueda hablar y ya ha igualado, no hay nada que decidir.
    const actors = s.seats.filter(canAct);
    if (!(actors.length === 1 && actors[0].bet >= s.currentBet)) return s;
  }
  // Ronda cerrada. Si nadie (o solo uno) puede seguir apostando, se reparten las cartas que faltan.
  while (s.street !== 'river') {
    dealStreet(s);
    if (s.seats.filter(canAct).length >= 2) return s;
  }
  return finish(s, true);
};

/**
 * Reparte el bote (con botes secundarios si alguien fue con todo). Deja en `results` los ganadores de
 * cada bote, la jugada de cada uno y lo que se lleva cada asiento.
 */
const finish = (s, showdown) => {
  s.street = 'showdown';
  s.toAct = -1;
  const won = s.seats.map(() => 0);
  const pots = [];
  const alive = s.seats.map((p, i) => ({ p, i })).filter(({ p }) => !p.out && !p.folded);
  const hands = {};
  if (showdown) for (const { p, i } of alive) hands[i] = evaluate([...p.cards, ...s.board]);

  if (!showdown || alive.length === 1) {
    const total = pot(s);
    won[alive[0].i] = total;
    pots.push({ amount: total, winners: [alive[0].i] });
  } else {
    const levels = [...new Set(s.seats.map((p) => p.total).filter((t) => t > 0))].sort((a, b) => a - b);
    let prev = 0;
    let carry = 0;
    for (const level of levels) {
      let amount = carry;
      for (const p of s.seats) amount += Math.max(0, Math.min(p.total, level) - prev);
      const eligible = alive.filter(({ p }) => p.total >= level);
      prev = level;
      if (!eligible.length) { carry = amount; continue; }
      carry = 0;
      const best = Math.max(...eligible.map(({ i }) => hands[i].score));
      const winners = eligible.filter(({ i }) => hands[i].score === best).map(({ i }) => i);
      const share = Math.floor(amount / winners.length);
      winners.forEach((w) => { won[w] += share; });
      // La moneda que no se puede repartir va al primer ganador a la izquierda del botón.
      const odd = amount - share * winners.length;
      if (odd) won[winners.slice().sort((a, b) => ((a - s.dealer + s.seats.length) % s.seats.length) - ((b - s.dealer + s.seats.length) % s.seats.length))[0]] += odd;
      const last = pots[pots.length - 1];
      if (last && last.winners.join() === winners.join()) last.amount += amount;
      else pots.push({ amount, winners });
    }
    if (carry && pots.length) {
      pots[pots.length - 1].amount += carry;
      won[pots[pots.length - 1].winners[0]] += carry;
    }
  }
  s.seats.forEach((p, i) => { p.stack += won[i]; p.bet = 0; });
  s.results = {
    showdown: showdown && alive.length > 1,
    pots,
    won,
    hands: Object.fromEntries(Object.entries(hands).map(([i, h]) => [i, { category: h.category, best: h.best }])),
  };
  return s;
};

// ---------------------------------------------------------------- Rivales del ordenador

/** Probabilidad de ganar (con empates a medias) de `cards` contra `opponents` manos al azar. */
export const equity = (cards, board, opponents, iterations = 200, rng = Math.random) => {
  const known = new Set([...cards, ...board]);
  const rest = makeDeck(1).filter((c) => !known.has(c));
  let score = 0;
  for (let it = 0; it < iterations; it++) {
    // Mezcla parcial: solo las cartas que hacen falta.
    const need = opponents * 2 + (5 - board.length);
    const deck = rest.slice();
    for (let k = 0; k < need; k++) {
      const j = k + Math.floor(rng() * (deck.length - k));
      [deck[k], deck[j]] = [deck[j], deck[k]];
    }
    const full = [...board, ...deck.slice(opponents * 2, need)];
    const mine = evaluate([...cards, ...full]).score;
    let best = 0;
    let ties = 0;
    let lost = false;
    for (let o = 0; o < opponents; o++) {
      const v = evaluate([deck[o * 2], deck[o * 2 + 1], ...full]).score;
      if (v > mine) { lost = true; break; }
      if (v === mine) ties++;
      best = Math.max(best, v);
    }
    if (!lost) score += ties ? 1 / (ties + 1) : 1;
  }
  return score / iterations;
};

/**
 * Decisión de un rival del ordenador. Mira su probabilidad de ganar contra los que siguen en la mano y
 * lo que cuesta igualar (las «pot odds»); `style` (0-1) lo hace más o menos atrevido. A veces farolea.
 */
export const botDecision = (s, rng = Math.random, iterations = 160) => {
  const opt = options(s);
  const p = s.seats[s.toAct];
  if (!opt || !p) return { type: 'fold' };
  const opponents = Math.max(1, live(s).length - 1);
  const eq = equity(p.cards, s.board, opponents, iterations, rng);
  const potNow = opt.pot;
  const odds = opt.toCall / (potNow + opt.toCall || 1);
  const fair = 1 / (opponents + 1);
  const strength = eq / fair; // >1: mejor que la media de la mesa
  const bold = p.style;
  const raiseTo = (frac) => {
    const target = s.currentBet + Math.max(s.minRaise, Math.round((potNow * frac) / BIG_BLIND) * BIG_BLIND);
    return Math.max(opt.minTo, Math.min(opt.maxTo, target));
  };
  const r = rng();
  if (opt.canRaise && strength > 2.1 - bold * 0.4 && eq > 0.5) {
    if (eq > 0.8 && r < 0.35) return { type: 'raise', to: opt.maxTo };
    return { type: 'raise', to: raiseTo(0.5 + r * 0.6) };
  }
  if (opt.canRaise && strength > 1.4 && r < 0.25 + bold * 0.3) return { type: 'raise', to: raiseTo(0.5) };
  if (opt.canCheck) {
    if (opt.canRaise && r < 0.06 + bold * 0.08) return { type: 'raise', to: raiseTo(0.5) }; // farol
    return { type: 'check' };
  }
  const margin = 0.06 - bold * 0.06;
  if (eq >= odds + margin) return { type: 'call' };
  if (opt.toCall <= BIG_BLIND && eq > fair * 0.6) return { type: 'call' };
  return { type: 'fold' };
};
