// Baraja de "Animales gemelos": 31 cartas redondas con 6 animales cada una.
// Es el plano proyectivo de orden 5: 31 puntos (animales) y 31 rectas (cartas);
// cada recta tiene 6 puntos y dos rectas distintas se cortan en un único punto,
// así que dos cartas cualesquiera comparten exactamente un animal.
// Nombres: games.twinAnimals.animals.<id> (cuatro idiomas).

export const ORDER = 5;

export const ANIMALS = [
  { id: 'dog', emoji: '🐶' },
  { id: 'cat', emoji: '🐱' },
  { id: 'rabbit', emoji: '🐰' },
  { id: 'fox', emoji: '🦊' },
  { id: 'bear', emoji: '🐻' },
  { id: 'panda', emoji: '🐼' },
  { id: 'koala', emoji: '🐨' },
  { id: 'tiger', emoji: '🐯' },
  { id: 'lion', emoji: '🦁' },
  { id: 'cow', emoji: '🐮' },
  { id: 'pig', emoji: '🐷' },
  { id: 'frog', emoji: '🐸' },
  { id: 'monkey', emoji: '🐵' },
  { id: 'hen', emoji: '🐔' },
  { id: 'penguin', emoji: '🐧' },
  { id: 'duck', emoji: '🦆' },
  { id: 'owl', emoji: '🦉' },
  { id: 'horse', emoji: '🐴' },
  { id: 'bee', emoji: '🐝' },
  { id: 'ladybug', emoji: '🐞' },
  { id: 'butterfly', emoji: '🦋' },
  { id: 'turtle', emoji: '🐢' },
  { id: 'snake', emoji: '🐍' },
  { id: 'octopus', emoji: '🐙' },
  { id: 'crab', emoji: '🦀' },
  { id: 'fish', emoji: '🐠' },
  { id: 'dolphin', emoji: '🐬' },
  { id: 'whale', emoji: '🐳' },
  { id: 'elephant', emoji: '🐘' },
  { id: 'giraffe', emoji: '🦒' },
  { id: 'zebra', emoji: '🦓' },
];

/**
 * Cartas del plano proyectivo de orden n (n primo): n²+n+1 cartas de n+1 símbolos.
 * Puntos: (x, y) → x·n + y; pendiente m → n² + m; infinito → n² + n.
 */
export function buildCards(n = ORDER) {
  const cards = [];
  for (let m = 0; m < n; m++) {
    for (let b = 0; b < n; b++) {
      const card = [];
      for (let x = 0; x < n; x++) card.push(x * n + ((m * x + b) % n));
      card.push(n * n + m);
      cards.push(card);
    }
  }
  for (let c = 0; c < n; c++) {
    const card = [];
    for (let y = 0; y < n; y++) card.push(c * n + y);
    card.push(n * n + n);
    cards.push(card);
  }
  const last = [];
  for (let m = 0; m <= n; m++) last.push(n * n + m);
  cards.push(last);
  return cards;
}

/** Cada carta es una lista de índices de ANIMALS. */
export const CARDS = buildCards(ORDER);

/** El animal (índice) que comparten dos cartas, o -1 si son la misma. */
export function shared(a, b) {
  if (a === b) return -1;
  const set = new Set(CARDS[a]);
  return CARDS[b].find((x) => set.has(x)) ?? -1;
}

export const hasAnimal = (card, animal) => CARDS[card].includes(animal);

// Generador con semilla (mulberry32), para que cada carta tenga siempre el mismo dibujo.
const seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Dónde va cada animal de una carta: uno en el centro y cinco alrededor, con tamaños
 * y giros distintos (como en una baraja de verdad, cada carta se ve diferente).
 * Devuelve [{ animal, x, y, size, rot }] con x, y en % de la carta y size en % de su ancho.
 */
export function cardLayout(card) {
  const rnd = seeded(card * 7919 + 17);
  const animals = CARDS[card].slice();
  for (let i = animals.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [animals[i], animals[j]] = [animals[j], animals[i]];
  }
  const base = rnd() * Math.PI * 2;
  return animals.map((animal, i) => {
    const inner = i === 0;
    const angle = base + ((i - 1) * Math.PI * 2) / 5;
    const r = inner ? 0 : 30 + rnd() * 3;
    return {
      animal,
      x: 50 + r * Math.cos(angle),
      y: 50 + r * Math.sin(angle),
      size: inner ? 21 + rnd() * 4 : 15 + rnd() * 6,
      rot: Math.round(rnd() * 70 - 35),
    };
  });
}
