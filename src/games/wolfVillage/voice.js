// Frases que dice el narrador en el modo de grupo (y las generales en solitario). No llevan nombres de
// jugadores, para poder grabarlas todas. El inventario de voces (scripts/voice/inventory.mjs) usa esta lista.
/** Personajes a los que se llama de noche. */
export const CALLED = [
  'gambler', 'puppeteer', 'matchmaker', 'seer', 'tracker', 'crier', 'twins', 'triplets', 'orphan', 'halfWolf', 'gossip', 'guardian',
  'wolves', 'watchman', 'loneWolf', 'alphaWolf', 'greedyWolf', 'apothecary', 'fiddler',
];
/** Avisos del día. */
export const SAID = ['nightfall', 'dawnNobody', 'dawnOne', 'dawnMany', 'bark', 'look', 'election', 'debate', 'vote', 'secondVote'];
export const WINS = ['village', 'wolves', 'lovers', 'fiddler', 'grudge', 'loneWolf', 'martyr', 'nobody'];
export const VOICE_KEYS = [
  ...CALLED.flatMap((id) => [`call.${id}`, `sleep.${id}`]),
  ...SAID.map((id) => `say.${id}`),
  ...WINS.map((id) => `win.${id}`),
];
