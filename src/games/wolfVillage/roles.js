// Personajes de «La aldea de los lobos». Los nombres y las explicaciones están en
// `games.wolfVillage.roles.<id>` ({ name, text }) de los cuatro idiomas.
// - `side`: bando con el que empieza: 'wolves', 'village', 'unsure' (puede cambiar) o 'loner' (gana solo).
// - `copies`: cuántas cartas entran a la vez (las hermanas y los hermanos van siempre juntos).
// - `max`: cuántas se pueden poner (solo el lobo y el aldeano se repiten).
export const ROLES = {
  wolf: { emoji: '🐺', side: 'wolves', max: 4 },
  bigWolf: { emoji: '👹', side: 'wolves' },
  fatherWolf: { emoji: '🦠', side: 'wolves' },
  villager: { emoji: '🧑‍🌾', side: 'village', max: 18 },
  trustedVillager: { emoji: '🕊️', side: 'village' },
  seer: { emoji: '🔮', side: 'village' },
  witch: { emoji: '🧪', side: 'village' },
  hunter: { emoji: '🏹', side: 'village' },
  cupid: { emoji: '💘', side: 'village' },
  littleGirl: { emoji: '👧', side: 'village' },
  protector: { emoji: '🛡️', side: 'village' },
  elder: { emoji: '🧓', side: 'village' },
  scapegoat: { emoji: '🐐', side: 'village' },
  fool: { emoji: '🃏', side: 'village' },
  sisters: { emoji: '👭', side: 'village', copies: 2 },
  brothers: { emoji: '👬', side: 'village', copies: 3 },
  fox: { emoji: '🦊', side: 'village' },
  bearTamer: { emoji: '🐻', side: 'village' },
  judge: { emoji: '⚖️', side: 'village' },
  knight: { emoji: '🗡️', side: 'village' },
  raven: { emoji: '🐦‍⬛', side: 'village' },
  thief: { emoji: '🎭', side: 'unsure' },
  servant: { emoji: '🧹', side: 'unsure' },
  actor: { emoji: '🎬', side: 'unsure' },
  wildChild: { emoji: '🌿', side: 'unsure' },
  dogWolf: { emoji: '🐕', side: 'unsure' },
  whiteWolf: { emoji: '🤍', side: 'loner' },
  piper: { emoji: '🪈', side: 'loner' },
  angel: { emoji: '👼', side: 'loner' },
  sectarian: { emoji: '👁️', side: 'loner' },
};
export const ROLE_IDS = Object.keys(ROLES);
export const SIDES = ['wolves', 'village', 'unsure', 'loner'];
export const PACK = ['wolf', 'bigWolf', 'fatherWolf', 'whiteWolf'];
export const isPackRole = (role) => PACK.includes(role);

export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 18;
export const MAX_SOLO = 14;
/** Nombre inventado del jugador en solitario si no escribe otro. */
export const SOLO_NAME = 'Noa';

// Papeles que puede interpretar el Comediante (solo los que no estén ya en la baraja).
export const ACTOR_POOL = ['seer', 'fox', 'protector', 'raven', 'littleGirl', 'hunter', 'bearTamer'];

export const wolvesFor = (n) => (n < 8 ? 1 : n < 12 ? 2 : n < 16 ? 3 : 4);

// Barajas preparadas: personajes especiales por orden de entrada, según caben.
export const PRESETS = {
  classic: { pack: ['wolf', 'wolf', 'wolf', 'wolf'], cast: ['seer', 'witch', 'hunter', 'cupid', 'littleGirl', 'thief'], keep: 0.3 },
  neighbours: { pack: ['wolf', 'bigWolf', 'wolf', 'wolf'], cast: ['seer', 'protector', 'fool', 'raven', 'elder', 'bearTamer', 'scapegoat', 'fox', 'knight', 'judge', 'sisters'], keep: 0.15 },
  pact: { pack: ['fatherWolf', 'wolf', 'whiteWolf', 'bigWolf'], cast: ['seer', 'witch', 'hunter', 'trustedVillager', 'wildChild', 'servant', 'protector', 'cupid', 'piper', 'dogWolf', 'actor', 'sectarian', 'angel'], keep: 0.1 },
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
  if (!deck.some((r) => isPackRole(r) && r !== 'whiteWolf')) return 'wolves';
  if (pack * 2 >= n) return 'tooManyWolves';
  if (ROLE_IDS.some((r) => count(r) && (ROLES[r].copies ? count(r) !== ROLES[r].copies : count(r) > (ROLES[r].max || 1)))) return 'copies';
  return null;
};
