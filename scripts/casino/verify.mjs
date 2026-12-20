// npm run verify:casino
// Comprueba las reglas de los juegos de casino (monedas ficticias):
//  - Ruleta: cada apuesta cubre los números que debe y la ventaja de la casa es 1/37 en todas.
//  - Blackjack: valores de mano, y miles de manos con la estrategia básica (retorno cerca del 99,5 %).
//  - Texas Hold'em: el valor de manos conocidas y miles de manos entre jugadores del ordenador sin que
//    se creen ni se pierdan monedas y sin que una mano se quede atascada.
//  - Tragaperras: el retorno al jugador (RTP) de las tres máquinas, con tiradas gratis, entre 92 % y 98 %.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRng } from '../../src/games/casino/cards.js';
import { WHEEL, covers, payoutOf, settle } from '../../src/games/casino/roulette.js';
import * as bj from '../../src/games/casino/blackjack.js';
import * as he from '../../src/games/casino/holdem.js';
import { MACHINES, evaluateSpin, spinGrid, totalBetOf } from '../../src/games/casino/slots.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const errors = [];
const fail = (msg) => errors.push(msg);
const pct = (x) => `${(x * 100).toFixed(2)} %`;

// ---------------------------------------------------------------- Ruleta
if (WHEEL.length !== 37 || new Set(WHEEL).size !== 37) fail('Ruleta: el cilindro no tiene los 37 números una vez.');
const BETS = ['red', 'black', 'even', 'odd', 'low', 'high', 'dozen:1', 'dozen:2', 'dozen:3', 'column:1', 'column:2', 'column:3',
  ...Array.from({ length: 37 }, (_, n) => `n:${n}`)];
const expectedSize = { red: 18, black: 18, even: 18, odd: 18, low: 18, high: 18, dozen: 12, column: 12, n: 1 };
for (const id of BETS) {
  const c = covers(id);
  if (c.length !== expectedSize[id.split(':')[0]]) fail(`Ruleta: ${id} cubre ${c.length} números.`);
  if (c.includes(0) && id !== 'n:0') fail(`Ruleta: ${id} no debería cubrir el cero.`);
  // Retorno esperado apostando 1 moneda en todos los números del cilindro.
  const back = WHEEL.reduce((a, n) => a + settle({ [id]: 1 }, n).returned, 0) / 37;
  if (Math.abs(back - 36 / 37) > 1e-9) fail(`Ruleta: ${id} devuelve ${back}, debería ser 36/37.`);
}
if (payoutOf('n:7') !== 35 || payoutOf('dozen:2') !== 2 || payoutOf('red') !== 1) fail('Ruleta: los pagos no son 35, 2 y 1 a 1.');
console.log('Ruleta: 49 apuestas, ventaja de la casa 1/37 (2,70 %) en todas.');

// ---------------------------------------------------------------- Blackjack
const hv = (cards) => bj.handValue(cards);
if (hv(['As', 'Kd']).total !== 21 || !bj.isBlackjack(['As', 'Kd'])) fail('Blackjack: as + rey no es 21.');
if (hv(['As', 'As', '9c']).total !== 21) fail('Blackjack: dos ases y un 9 no suman 21.');
if (hv(['As', '6d']).soft !== true || hv(['As', '6d', 'Tc']).soft !== false) fail('Blackjack: mano blanda mal calculada.');
{
  const rng = makeRng(11);
  let table = bj.newTable(rng);
  let staked = 0;
  let returned = 0;
  const HANDS = 120000;
  for (let i = 0; i < HANDS; i++) {
    table = bj.deal(table, 10, rng);
    staked += 10;
    let guard = 0;
    while (table.phase === 'play') {
      if (++guard > 50) { fail('Blackjack: una mano no termina.'); break; }
      const h = table.hands[table.active];
      const move = bj.basicStrategy(h.cards, table.dealer[0], { canDbl: bj.canDouble(table), canSpl: bj.canSplit(table) });
      if (move === 'double') { staked += h.bet; table = bj.double(table, rng); }
      else if (move === 'split') { staked += h.bet; table = bj.split(table, rng); }
      else if (move === 'hit') table = bj.hit(table, rng);
      else table = bj.stand(table, rng);
    }
    returned += table.returned;
    if (table.hands.some((h) => !h.result)) fail('Blackjack: una mano terminó sin resultado.');
  }
  const rtp = returned / staked;
  console.log(`Blackjack: ${HANDS} manos con estrategia básica, retorno ${pct(rtp)}.`);
  if (rtp < 0.97 || rtp > 1.01) fail(`Blackjack: retorno ${pct(rtp)} fuera de 97-101 %.`);
}

// ---------------------------------------------------------------- Texas Hold'em
const cat = (cards) => he.evaluate(cards).category;
const known = [
  [['As', 'Ks', 'Qs', 'Js', 'Ts', '2d', '3c'], 'straightFlush'],
  [['5h', '4h', '3h', '2h', 'Ah', 'Kd', 'Kc'], 'straightFlush'],
  [['9s', '9h', '9d', '9c', 'Ad', '2c', '3d'], 'quads'],
  [['Ks', 'Kh', 'Kd', '2c', '2d', '2s', '7h'], 'fullHouse'],
  [['As', '9s', '7s', '4s', '2s', 'Kd', 'Qd'], 'flush'],
  [['Ad', '2c', '3h', '4s', '5d', 'Kc', 'Qh'], 'straight'],
  [['7d', '7c', '7h', 'Ks', '2d', '9c', '4h'], 'trips'],
  [['7d', '7c', '4h', '4s', 'Kd', 'Kc', '2h'], 'twoPair'],
  [['Jd', 'Jc', '4h', '8s', 'Ad', '3c', '2h'], 'pair'],
  [['Jd', '9c', '4h', '8s', 'Ad', '3c', '2h'], 'high'],
];
for (const [cards, want] of known) if (cat(cards) !== want) fail(`Hold'em: ${cards.join(' ')} es ${cat(cards)}, no ${want}.`);
const beats = (a, b) => he.evaluate(a).score > he.evaluate(b).score;
if (!beats(['Ah', 'Kd', 'Qs', 'Jc', '9h'], ['Ah', 'Kd', 'Qs', 'Jc', '8h'])) fail("Hold'em: el desempate por cartas altas falla.");
if (!beats(['6h', '5d', '4s', '3c', '2h'], ['5h', '4d', '3s', '2c', 'Ah'])) fail("Hold'em: la escalera al 6 debe ganar a la del 5.");
if (he.evaluate(['Ah', 'Ad', 'Kc', 'Kd', 'Qh', 'Qd', '2s']).best.length !== 5) fail("Hold'em: la mejor jugada no tiene 5 cartas.");
{
  const rng = makeRng(23);
  let hands = 0;
  for (let table = 0; table < 40; table++) {
    const bots = 1 + (table % he.MAX_BOTS);
    let s = he.newTable(bots, 1000, rng);
    for (let h = 0; h < 25; h++) {
      if (s.seats[0].stack <= 0) s.seats[0].stack = 1000;
      s = he.startHand(s, rng);
      const after = s.seats.reduce((a, p) => a + p.stack + p.total, 0);
      let guard = 0;
      while (s.street !== 'showdown') {
        if (++guard > 200) { fail("Hold'em: una mano no termina."); break; }
        s = he.act(s, he.botDecision(s, rng, 30));
      }
      const end = s.seats.reduce((a, p) => a + p.stack, 0);
      // Los rivales que llegan nuevos traen sus monedas: se cuentan al empezar la mano.
      if (end !== after) fail(`Hold'em: la mano ${s.hand} acaba con ${end} monedas y empezó con ${after}.`);
      if (s.board.length !== 5 && s.results.showdown) fail("Hold'em: enseñar cartas sin las 5 comunitarias.");
      if (s.seats.some((p) => p.stack < 0)) fail("Hold'em: pila negativa.");
      hands++;
    }
  }
  console.log(`Texas Hold'em: 10 manos de ejemplo bien valoradas y ${hands} manos simuladas sin perder monedas.`);
}

// ---------------------------------------------------------------- Tragaperras
const SPINS = Number(process.env.CASINO_SPINS || 400000);
for (const m of Object.values(MACHINES)) {
  const rng = makeRng(101);
  let bet = 0;
  let won = 0;
  let hits = 0;
  let features = 0;
  for (let i = 0; i < SPINS; i++) {
    bet += totalBetOf(m, 1);
    let r = evaluateSpin(m, spinGrid(m, rng), 1);
    won += r.total;
    if (r.total) hits++;
    let free = r.scatter.spins;
    if (free) features++;
    while (free > 0) {
      free--;
      r = evaluateSpin(m, spinGrid(m, rng), 1, m.scatter.multiplier);
      won += r.total;
      free += r.scatter.spins;
    }
  }
  const rtp = won / bet;
  const feat = features ? `, tiradas gratis 1 de cada ${Math.round(SPINS / features)}` : '';
  console.log(`${m.id}: ${SPINS} tiradas, RTP ${pct(rtp)}, premio en el ${pct(hits / SPINS)} de las tiradas${feat}.`);
  if (rtp < 0.92 || rtp > 0.98) fail(`${m.id}: RTP ${pct(rtp)} fuera de 92-98 %.`);
}

// ---------------------------------------------------------------- Textos
const LANGS = ['es', 'en', 'pt', 'fr'];
for (const lang of LANGS) {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, `src/i18n/locales/${lang}/translation.json`), 'utf8'));
  for (const id of ['roulette', 'blackjack', 'holdem', ...Object.keys(MACHINES)]) {
    if (!all.games?.items?.[id]?.title) fail(`${lang}: falta games.items.${id}.title`);
  }
  const c = all.games?.casino;
  if (!c) { fail(`${lang}: falta games.casino`); continue; }
  for (const k of he.CATEGORIES) if (!c.holdem?.hands?.[k]) fail(`${lang}: falta games.casino.holdem.hands.${k}`);
  for (const k of he.BOT_IDS) if (!c.holdem?.bots?.[k]) fail(`${lang}: falta games.casino.holdem.bots.${k}`);
  for (const id of Object.keys(MACHINES)) if (!c.slots?.machines?.[id]?.paytable) fail(`${lang}: falta games.casino.slots.machines.${id}.paytable`);
}

if (errors.length) {
  console.error(`\n${errors.length} error(es):`);
  errors.slice(0, 40).forEach((e) => console.error(` - ${e}`));
  process.exit(1);
}
console.log('\nCasino: todo correcto.');
