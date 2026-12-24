// «Monta el belén»: figuras, zonas y adivinanzas (datos puros). Ver GAME.md.
// El tablero mide 1600×1000. Cada figura: dónde van sus pies (x, y), escala, dibujo (src/stories/art) y zona.
// Los `id` son las claves de los textos y del progreso guardado: no cambiarlos.
export const BOARD = { w: 1600, h: 1000 };

const P = (id, zone, k, x, y, s, opts = {}) => ({ id, zone, k, x, y, s, ...opts });

export const PIECES = [
  P('comet', 'portal', 'comet', 330, 222, 0.95, { props: { mood: 'happy' } }),
  P('angel', 'portal', 'angel', 590, 420, 0.8),
  P('mary', 'portal', 'mary', 218, 588, 0.95),
  P('joseph', 'portal', 'joseph', 384, 588, 0.95),
  P('manger', 'portal', 'manger', 302, 606, 1, { props: { baby: 1 } }),
  P('ox', 'portal', 'cow', 98, 612, 0.85),
  P('donkey', 'portal', 'donkey', 506, 612, 0.85),

  P('hen', 'farm', 'hen', 700, 476, 0.62),
  P('rooster', 'farm', 'rooster', 800, 482, 0.68),
  P('pig', 'farm', 'pig', 790, 604, 0.62),
  P('orange', 'farm', 'tree', 950, 530, 0.85, { props: { fruit: '#ff9a2e' } }),
  P('farmwoman', 'farm', 'henwoman', 668, 606, 0.8),

  P('bridge', 'river', 'stonebridge', 966, 690, 0.95),
  P('washer', 'river', 'washtub', 700, 742, 0.8),
  P('fisher', 'river', 'fisherman', 930, 838, 0.8, { flip: true }),
  P('duck', 'river', 'duck', 716, 864, 0.58),
  P('well', 'river', 'well', 1150, 640, 0.66),

  P('shepherd', 'flock', 'shepherdcrook', 128, 836, 0.85),
  P('campfire', 'flock', 'campfire', 244, 868, 0.8),
  P('sheep', 'flock', 'sheep', 388, 800, 0.66),
  P('lamb', 'flock', 'sheep', 330, 940, 0.44),
  P('dog', 'flock', 'dog', 130, 962, 0.62),

  P('oven', 'market', 'stoneoven', 770, 966, 0.95),
  P('baker', 'market', 'bakerpeel', 890, 976, 0.78),
  P('chestnut', 'market', 'chestnutpan', 1050, 880, 0.78),
  P('potter', 'market', 'potterwheel', 1040, 984, 0.7),
  P('goose', 'market', 'goose', 1250, 916, 0.68),

  P('fort', 'castle', 'fort', 1340, 430, 1.1),
  P('soldier', 'castle', 'soldier', 1254, 268, 0.55, { z: 200 }),
  P('mill', 'castle', 'mill', 1520, 500, 1),
  P('miller', 'castle', 'millersack', 1420, 556, 0.72),
  P('palm', 'castle', 'palm', 1160, 468, 0.85),

  P('melchior', 'kings', 'melchiorcamel', 1240, 760, 0.8, { flip: true }),
  P('gaspar', 'kings', 'gasparcamel', 1392, 790, 0.8, { flip: true }),
  P('balthazar', 'kings', 'balthazarcamel', 1518, 846, 0.8, { flip: true }),
  P('page', 'kings', 'pagelamp', 1130, 772, 0.72),
];
export const PIECE = Object.fromEntries(PIECES.map((p) => [p.id, p]));

/** Zonas en orden: `view` es el trozo del tablero que se ve de cerca [x, y, ancho, alto]. */
export const ZONES = [
  { id: 'portal', emoji: '⭐', view: [0, 140, 690, 490] },
  { id: 'farm', emoji: '🐔', view: [560, 340, 500, 290] },
  { id: 'flock', emoji: '🐑', view: [30, 690, 480, 300] },
  { id: 'river', emoji: '🌉', view: [590, 510, 640, 385] },
  { id: 'market', emoji: '🍞', view: [680, 720, 700, 275] },
  { id: 'castle', emoji: '🏰', view: [1070, 160, 530, 420] },
  { id: 'kings', emoji: '👑', view: [1060, 590, 540, 290] },
];

/** Adivinanzas: tres rondas de siete, de más fácil a más difícil. */
export const RIDDLES = [
  { id: 'riddles1', emoji: '🐣', pieces: ['rooster', 'washer', 'pig', 'baker', 'hen', 'fisher', 'dog'] },
  { id: 'riddles2', emoji: '🔎', pieces: ['mill', 'comet', 'well', 'donkey', 'chestnut', 'bridge', 'soldier'] },
  { id: 'riddles3', emoji: '🧠', pieces: ['melchior', 'palm', 'joseph', 'oven', 'balthazar', 'angel', 'potter'] },
];
export const LEVEL_IDS = [...ZONES, ...RIDDLES].map((l) => l.id);

/** Lo que se puede añadir en «Mi belén» (repetido, hasta MAX_EXTRAS). */
export const EXTRAS = [
  { k: 'sheep', s: 0.55 }, { k: 'hen', s: 0.55 }, { k: 'rabbit', s: 0.5 }, { k: 'palm', s: 0.8 },
  { k: 'tree', s: 0.7, props: { v: 'pine' } }, { k: 'house', s: 0.8 }, { k: 'rock', s: 0.6 }, { k: 'campfire', s: 0.7 },
];
export const EXTRA = Object.fromEntries(EXTRAS.map((e) => [e.k, e]));
export const MAX_EXTRAS = 24;

/** De atrás hacia delante: lo que está más abajo tapa a lo de detrás. */
export const byDepth = (a, b) => (a.y + (a.z || 0)) - (b.y + (b.z || 0));

/** Figuras de una zona, barajadas siempre igual (de 3 en 3: ninguna zona tiene un múltiplo de 3). */
export const trayOf = (zoneId) => {
  const list = PIECES.filter((p) => p.zone === zoneId);
  return list.map((_, i) => list[(i * 3 + 1) % list.length]);
};

/** ¿Suelta en su sitio? Más margen cuanto más grande es el trozo que se ve. */
export const isAtHome = (piece, x, y, view) => Math.hypot(piece.x - x, piece.y - y) < view[2] * 0.11;

/** Mantiene una figura dentro del tablero en «Mi belén». */
export const clampToBoard = (x, y) => [Math.round(Math.min(BOARD.w - 20, Math.max(20, x))), Math.round(Math.min(BOARD.h - 4, Math.max(110, y)))];
