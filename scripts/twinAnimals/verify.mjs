// npm run verify:twin-animals
// Comprueba la baraja de "Animales gemelos" (31 cartas de 6 animales, dos cartas
// cualesquiera comparten exactamente uno, cada animal sale en 6 cartas) y juega
// muchas partidas solo con el ordenador en los cinco modos para ver que todas acaban
// con un ganador.
import { ANIMALS, CARDS, ORDER, shared } from '../../src/games/twinAnimals/deck.js';
import { MODES, MAX_PLAYERS, botAction, newGame, tap } from '../../src/games/twinAnimals/engine.js';

const errors = [];
const fail = (msg) => errors.push(msg);

const n = ORDER;
if (CARDS.length !== n * n + n + 1) fail(`Hay ${CARDS.length} cartas y deberían ser ${n * n + n + 1}.`);
if (ANIMALS.length !== CARDS.length) fail(`Hay ${ANIMALS.length} animales y ${CARDS.length} cartas: deben ser iguales.`);
if (new Set(ANIMALS.map((a) => a.id)).size !== ANIMALS.length) fail('Hay ids de animales repetidos.');
if (new Set(ANIMALS.map((a) => a.emoji)).size !== ANIMALS.length) fail('Hay dibujos de animales repetidos.');
const uses = new Array(ANIMALS.length).fill(0);
CARDS.forEach((card, i) => {
  if (card.length !== n + 1 || new Set(card).size !== n + 1) fail(`La carta ${i} no tiene ${n + 1} animales distintos.`);
  card.forEach((a) => { uses[a] += 1; });
  for (let j = i + 1; j < CARDS.length; j++) {
    const common = card.filter((a) => CARDS[j].includes(a)).length;
    if (common !== 1) fail(`Las cartas ${i} y ${j} comparten ${common} animales.`);
    if (shared(i, j) < 0) fail(`shared(${i}, ${j}) no encuentra el animal común.`);
  }
});
uses.forEach((u, a) => { if (u !== n + 1) fail(`${ANIMALS[a]?.id} sale en ${u} cartas.`); });

// Partidas simuladas: el ordenador juega en todos los asientos; de vez en cuando falla.
let rngSeed = 12345;
const rng = () => {
  rngSeed = (rngSeed * 1103515245 + 12345) % 2147483648;
  return rngSeed / 2147483648;
};
let games = 0;
for (const { id: mode } of MODES) {
  for (let players = 2; players <= MAX_PLAYERS; players++) {
    for (const handSize of [2, 4, 6]) {
      for (let k = 0; k < 40; k++) {
        let g = newGame({ mode, seats: Array(players).fill('bot'), handSize, rng });
        let now = 0;
        let steps = 0;
        while ((g.phase === 'play' || g.phase === 'duel') && steps < 2000) {
          steps += 1;
          now += 2000;
          const seats = g.phase === 'duel' ? g.duel.seats : g.players.map((_, s) => s);
          const seat = seats[Math.floor(rng() * seats.length)];
          if (rng() < 0.1) {
            g = tap(g, seat, Math.floor(rng() * ANIMALS.length), { kind: 'center' }, { now, rng });
            continue;
          }
          const a = botAction(g, seat);
          if (!a) { fail(`${mode}: el asiento ${seat} no tiene jugada.`); break; }
          const before = g.version;
          g = tap(g, seat, a.animal, a.source, { now, rng });
          if (g.version === before || !g.last?.ok) { fail(`${mode}: la jugada del ordenador no vale.`); break; }
        }
        if (g.phase !== 'over' || !g.winners?.length) fail(`${mode} con ${players} jugadores no ha terminado (${steps} pasos).`);
        games += 1;
      }
    }
  }
}

if (errors.length) {
  console.error([...new Set(errors)].slice(0, 30).join('\n'));
  console.error(`\n❌ ${errors.length} problemas.`);
  process.exit(1);
}
console.log(`✅ ${CARDS.length} cartas de ${n + 1} animales: cada pareja comparte exactamente uno. ${games} partidas simuladas en ${MODES.length} modos, todas con ganador.`);
