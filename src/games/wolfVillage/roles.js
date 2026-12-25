// Personajes de «La aldea de los lobos». Los nombres y las explicaciones están en
// `games.wolfVillage.roles.<id>` ({ name, text }) de los cuatro idiomas.
// - `side`: bando con el que empieza: 'wolves', 'village', 'unsure' (puede cambiar) o 'loner' (gana solo).
// - `copies`: cuántas cartas entran a la vez (las hermanas y los hermanos van siempre juntos).
// - `max`: cuántas se pueden poner (solo el lobo y el aldeano se repiten).
export const ROLES = {
  wolf: { emoji: '🐺', side: 'wolves', max: 4 },
  greedyWolf: { emoji: '🍖', side: 'wolves' },
  alphaWolf: { emoji: '🌑', side: 'wolves' },
  villager: { emoji: '🧑‍🌾', side: 'village', max: 18 },
  trusted: { emoji: '🕊️', side: 'village' },
  seer: { emoji: '🔮', side: 'village' },
  apothecary: { emoji: '🧪', side: 'village' },
  hunter: { emoji: '🏹', side: 'village' },
  matchmaker: { emoji: '💘', side: 'village' },
  watchman: { emoji: '🏮', side: 'village' },
  guardian: { emoji: '🚪', side: 'village' },
  elder: { emoji: '👵', side: 'village' },
  unlucky: { emoji: '🌧️', side: 'village' },
  jester: { emoji: '🃏', side: 'village' },
  twins: { emoji: '👭', side: 'village', copies: 2 },
  triplets: { emoji: '👬', side: 'village', copies: 3 },
  tracker: { emoji: '👣', side: 'village' },
  shepherd: { emoji: '🐑', side: 'village' },
  crier: { emoji: '📣', side: 'village' },
  blacksmith: { emoji: '⚒️', side: 'village' },
  gossip: { emoji: '💬', side: 'village' },
  gambler: { emoji: '🎴', side: 'unsure' },
  heiress: { emoji: '🗝️', side: 'unsure' },
  puppeteer: { emoji: '🪆', side: 'unsure' },
  orphan: { emoji: '🎒', side: 'unsure' },
  halfWolf: { emoji: '🐾', side: 'unsure' },
  loneWolf: { emoji: '🌫️', side: 'loner' },
  fiddler: { emoji: '🎻', side: 'loner' },
  martyr: { emoji: '🕯️', side: 'loner' },
  grudge: { emoji: '😠', side: 'loner' },
};
export const ROLE_IDS = Object.keys(ROLES);
export const SIDES = ['wolves', 'village', 'unsure', 'loner'];
export const PACK = ['wolf', 'greedyWolf', 'alphaWolf', 'loneWolf'];
export const isPackRole = (role) => PACK.includes(role);

export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 18;
export const MAX_SOLO = 14;
/** Nombre inventado del jugador en solitario si no escribe otro. */
export const SOLO_NAME = 'Noa';

// Papeles que puede interpretar el Titiritero (solo los que no estén ya en la baraja).
export const PUPPET_POOL = ['seer', 'tracker', 'guardian', 'gossip', 'watchman', 'hunter', 'shepherd'];

export const wolvesFor = (n) => (n < 8 ? 1 : n < 12 ? 2 : n < 16 ? 3 : 4);

// Barajas preparadas: personajes especiales por orden de entrada, según caben.
export const PRESETS = {
  classic: { pack: ['wolf', 'wolf', 'wolf', 'wolf'], cast: ['seer', 'apothecary', 'hunter', 'matchmaker', 'watchman', 'gambler'], keep: 0.3 },
  neighbours: { pack: ['wolf', 'greedyWolf', 'wolf', 'wolf'], cast: ['seer', 'guardian', 'jester', 'gossip', 'elder', 'shepherd', 'unlucky', 'tracker', 'blacksmith', 'crier', 'twins'], keep: 0.15 },
  redMoon: { pack: ['alphaWolf', 'wolf', 'loneWolf', 'greedyWolf'], cast: ['seer', 'apothecary', 'hunter', 'trusted', 'orphan', 'heiress', 'guardian', 'matchmaker', 'fiddler', 'halfWolf', 'puppeteer', 'grudge', 'martyr'], keep: 0.1 },
};
export const PRESET_IDS = Object.keys(PRESETS);

/** Baraja de `n` cartas de una mezcla preparada: lobos según cuántos sois, especiales y el resto aldeanos. */
export const presetDeck = (id, n) => {
  const { pack, cast, keep } = PRESETS[id];
  const deck = pack.slice(0, wolvesFor(n));
  const plain = Math.max(1, Math.round(n * keep));
  for (const role of cast) {
    const k = ROLES[role].copies || 1;
    if (deck.length + k <= n - plain) deck.push(...Array(k).fill(role));
  }
  while (deck.length < n) deck.push('villager');
  return deck;
};

/** Baraja a gusto: los especiales elegidos y el resto, aldeanos. */
export const customDeck = (custom, n) => {
  const deck = ROLE_IDS.filter((r) => r !== 'villager').flatMap((r) => Array(custom[r] || 0).fill(r));
  while (deck.length < n) deck.push('villager');
  return deck;
};
/** La baraja de lo elegido en el menú. */
export const deckOf = (setup) => {
  const n = setup.count[setup.mode];
  return setup.deck === 'custom' ? customDeck(setup.custom, n) : presetDeck(setup.deck, n);
};

/** Qué le pasa a una baraja: null si vale, o 'size' | 'wolves' | 'tooManyWolves' | 'copies'. */
export const deckProblem = (deck, n) => {
  if (deck.length !== n) return 'size';
  const count = (r) => deck.filter((x) => x === r).length;
  const pack = deck.filter(isPackRole).length;
  if (!deck.some((r) => isPackRole(r) && r !== 'loneWolf')) return 'wolves';
  if (pack * 2 >= n) return 'tooManyWolves';
  if (ROLE_IDS.some((r) => count(r) && (ROLES[r].copies ? count(r) !== ROLES[r].copies : count(r) > (ROLES[r].max || 1)))) return 'copies';
  return null;
};
