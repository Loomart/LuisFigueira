// Blackjack: reglas puras, sin React. Cada función recibe el estado y devuelve uno nuevo.
// Reglas: 6 barajas (se rebaraja al quedar menos de 1/4 del zapato), la banca se planta con 17 (también
// el 17 blando), mira si tiene blackjack con un as o un 10 a la vista, blackjack paga 3 a 2, doblar con
// las dos primeras cartas (también tras separar), separar parejas del mismo valor hasta 4 manos; los ases
// separados reciben una sola carta y un 21 tras separar no es blackjack. Sin seguro ni rendición.
import { makeDeck, shuffle } from './cards.js';

export const DECKS = 6;
export const MAX_HANDS = 4;
const RESHUFFLE_AT = Math.floor((DECKS * 52) / 4);

export const cardValue = (card) => {
  const r = card[0];
  if (r === 'A') return 11;
  if ('TJQK'.includes(r)) return 10;
  return Number(r);
};

/** Total de una mano y si es «blanda» (con un as que vale 11). */
export const handValue = (cards) => {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += cardValue(c);
    if (c[0] === 'A') aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 };
};

export const isBlackjack = (cards) => cards.length === 2 && handValue(cards).total === 21;

export const newShoe = (rng) => shuffle(makeDeck(DECKS), rng);

const draw = (s, rng) => {
  if (s.shoe.length === 0) s.shoe = newShoe(rng);
  return s.shoe.pop();
};

/** Mesa vacía, esperando apuesta. */
export const newTable = (rng = Math.random) => ({ shoe: newShoe(rng), dealer: [], hands: [], active: 0, phase: 'bet', net: 0 });

/** Reparte una mano nueva con la apuesta `bet` (las monedas ya se han quitado del monedero). */
export const deal = (state, bet, rng = Math.random) => {
  const s = { ...state, shoe: state.shoe.length < RESHUFFLE_AT ? newShoe(rng) : state.shoe.slice() };
  const hand = { cards: [], bet, done: false, doubled: false, split: false, result: null };
  const dealer = [];
  hand.cards.push(draw(s, rng));
  dealer.push(draw(s, rng));
  hand.cards.push(draw(s, rng));
  dealer.push(draw(s, rng));
  s.dealer = dealer;
  s.hands = [hand];
  s.active = 0;
  s.net = 0;
  s.phase = 'play';
  const up = cardValue(dealer[0]);
  // La banca mira su carta tapada con un as o un 10: si tiene blackjack, la mano termina ya.
  if (isBlackjack(hand.cards) || ((up === 11 || up === 10) && isBlackjack(dealer))) {
    hand.done = true;
    return settle(s);
  }
  return s;
};

const current = (s) => s.hands[s.active];

export const canDouble = (s) => s.phase === 'play' && current(s)?.cards.length === 2 && !current(s).done;

export const canSplit = (s) => {
  const h = current(s);
  return s.phase === 'play' && !!h && !h.done && h.cards.length === 2 && s.hands.length < MAX_HANDS
    && cardValue(h.cards[0]) === cardValue(h.cards[1]);
};

/** Pasa a la siguiente mano sin terminar, o al turno de la banca. */
const advance = (s, rng) => {
  while (s.active < s.hands.length && s.hands[s.active].done) s.active++;
  if (s.active < s.hands.length) {
    const h = s.hands[s.active];
    // Una mano recién separada necesita su segunda carta.
    if (h.cards.length === 1) {
      h.cards = [...h.cards, draw(s, rng)];
      if (h.cards[0][0] === 'A' || handValue(h.cards).total === 21) h.done = true;
      if (h.done) return advance(s, rng);
    }
    return s;
  }
  return dealerPlay(s, rng);
};

const copy = (state) => ({
  ...state,
  shoe: state.shoe.slice(),
  dealer: state.dealer.slice(),
  hands: state.hands.map((h) => ({ ...h, cards: h.cards.slice() })),
});

export const hit = (state, rng = Math.random) => {
  if (state.phase !== 'play') return state;
  const s = copy(state);
  const h = current(s);
  h.cards.push(draw(s, rng));
  if (handValue(h.cards).total >= 21) h.done = true;
  return advance(s, rng);
};

export const stand = (state, rng = Math.random) => {
  if (state.phase !== 'play') return state;
  const s = copy(state);
  current(s).done = true;
  return advance(s, rng);
};

/** Dobla: la apuesta extra ya se ha quitado del monedero. Recibe una sola carta más. */
export const double = (state, rng = Math.random) => {
  if (!canDouble(state)) return state;
  const s = copy(state);
  const h = current(s);
  h.bet *= 2;
  h.doubled = true;
  h.cards.push(draw(s, rng));
  h.done = true;
  return advance(s, rng);
};

/** Separa una pareja en dos manos con la misma apuesta (la segunda ya se ha quitado del monedero). */
export const split = (state, rng = Math.random) => {
  if (!canSplit(state)) return state;
  const s = copy(state);
  const h = current(s);
  const second = { cards: [h.cards[1]], bet: h.bet, done: false, doubled: false, split: true, result: null };
  h.cards = [h.cards[0]];
  h.split = true;
  s.hands.splice(s.active + 1, 0, second);
  return advance(s, rng);
};

const dealerPlay = (s, rng) => {
  // Si todas las manos se han pasado, la banca no saca más cartas.
  const alive = s.hands.some((h) => handValue(h.cards).total <= 21);
  if (alive) {
    while (handValue(s.dealer).total < 17) s.dealer.push(draw(s, rng));
  }
  return settle(s);
};

/** Resultado de cada mano y lo que se devuelve al jugador (apuesta incluida). */
const settle = (s) => {
  const d = handValue(s.dealer).total;
  const dealerBJ = isBlackjack(s.dealer);
  let returned = 0;
  let staked = 0;
  for (const h of s.hands) {
    const v = handValue(h.cards).total;
    const bj = isBlackjack(h.cards) && !h.split && s.hands.length === 1;
    staked += h.bet;
    let win;
    if (v > 21) { h.result = 'bust'; win = 0; }
    else if (bj && !dealerBJ) { h.result = 'blackjack'; win = h.bet * 2.5; }
    else if (dealerBJ && !bj) { h.result = 'lose'; win = 0; }
    else if (bj && dealerBJ) { h.result = 'push'; win = h.bet; }
    else if (d > 21 || v > d) { h.result = 'win'; win = h.bet * 2; }
    else if (v === d) { h.result = 'push'; win = h.bet; }
    else { h.result = 'lose'; win = 0; }
    h.returned = Math.floor(win);
    h.done = true;
    returned += h.returned;
  }
  s.phase = 'done';
  s.returned = returned;
  s.net = returned - staked;
  return s;
};

/**
 * Estrategia básica para 6 barajas, banca se planta con 17 blando y doblar tras separar.
 * Devuelve 'hit' (pedir), 'stand' (plantarse), 'double' o 'split'. Sirve para el botón de consejo.
 */
export const basicStrategy = (cards, dealerUp, { canDbl = cards.length === 2, canSpl = false } = {}) => {
  const up = cardValue(dealerUp);
  const { total, soft } = handValue(cards);
  const dbl = (fallback) => (canDbl ? 'double' : fallback);
  const between = (a, b) => up >= a && up <= b;
  if (canSpl && cards.length === 2) {
    const v = cardValue(cards[0]);
    if (v === 11 || v === 8) return 'split';
    if (v === 9 && (between(2, 6) || up === 8 || up === 9)) return 'split';
    if (v === 7 && between(2, 7)) return 'split';
    if (v === 6 && between(2, 6)) return 'split';
    if (v === 4 && between(5, 6)) return 'split';
    if ((v === 2 || v === 3) && between(2, 7)) return 'split';
  }
  if (soft) {
    if (total >= 19) return 'stand';
    if (total === 18) {
      if (between(3, 6)) return dbl('stand');
      if (up === 2 || up === 7 || up === 8) return 'stand';
      return 'hit';
    }
    if (total === 17) return between(3, 6) ? dbl('hit') : 'hit';
    if (total === 15 || total === 16) return between(4, 6) ? dbl('hit') : 'hit';
    if (total === 13 || total === 14) return between(5, 6) ? dbl('hit') : 'hit';
    return 'hit';
  }
  if (total >= 17) return 'stand';
  if (total >= 13) return between(2, 6) ? 'stand' : 'hit';
  if (total === 12) return between(4, 6) ? 'stand' : 'hit';
  if (total === 11) return up <= 10 ? dbl('hit') : 'hit';
  if (total === 10) return up <= 9 ? dbl('hit') : 'hit';
  if (total === 9) return between(3, 6) ? dbl('hit') : 'hit';
  return 'hit';
};
