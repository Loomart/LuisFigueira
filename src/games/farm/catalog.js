// Catálogo de «Mi granja»: semillas, animales, decoración, tierras y niveles.
// Todo es original y genérico (emojis del sistema y dibujos hechos con Phaser).
// Los tiempos son en segundos a velocidad normal (el panel puede acelerarlos con `speed`).

/** Semillas: coste al plantar, tiempo de crecer, monedas y estrellas (XP) al cosechar. */
export const CROPS = [
  { id: 'carrot', emoji: '🥕', cost: 5, time: 20, sell: 10, xp: 1, level: 1 },
  { id: 'tomato', emoji: '🍅', cost: 10, time: 45, sell: 22, xp: 2, level: 1 },
  { id: 'corn', emoji: '🌽', cost: 15, time: 90, sell: 36, xp: 3, level: 2 },
  { id: 'strawberry', emoji: '🍓', cost: 20, time: 120, sell: 50, xp: 4, level: 3 },
  { id: 'sunflower', emoji: '🌻', cost: 25, time: 180, sell: 66, xp: 5, level: 4 },
  { id: 'pumpkin', emoji: '🎃', cost: 40, time: 300, sell: 110, xp: 8, level: 5 },
  { id: 'watermelon', emoji: '🍉', cost: 60, time: 480, sell: 170, xp: 12, level: 6 },
];

/** Animales: precio, cada cuánto dan su producto tras comer, monedas y XP al recogerlo. */
export const ANIMALS = [
  { id: 'chicken', emoji: '🐔', product: '🥚', cost: 100, time: 60, sell: 15, xp: 2, level: 2 },
  { id: 'cow', emoji: '🐄', product: '🥛', cost: 250, time: 180, sell: 45, xp: 5, level: 3 },
  { id: 'sheep', emoji: '🐑', product: '🧶', cost: 400, time: 300, sell: 70, xp: 7, level: 5 },
  { id: 'bee', emoji: '🐝', product: '🍯', cost: 600, time: 480, sell: 120, xp: 10, level: 6 },
];

/** Decoración: solo adorna; da un poco de XP al comprarla. */
export const DECOR = [
  { id: 'tulips', emoji: '🌷', cost: 20, xp: 1, level: 1 },
  { id: 'mushroom', emoji: '🍄', cost: 30, xp: 2, level: 2 },
  { id: 'tree', emoji: '🌳', cost: 60, xp: 3, level: 3 },
  { id: 'dog', emoji: '🐶', cost: 150, xp: 5, level: 4 },
  { id: 'cat', emoji: '🐱', cost: 150, xp: 5, level: 4 },
  { id: 'fountain', emoji: '⛲', cost: 250, xp: 8, level: 5 },
];

export const PLOT_COUNT = 16; // 4 × 4 huertos
export const START_PLOTS = 6;
export const PEN_COUNT = 4; // sitios en el corral
export const DECOR_COUNT = 6; // sitios para adornos
export const START_COINS = 50;

/** Precio del siguiente huerto: 50, 100, 150… */
export const plotPrice = (unlocked) => 50 * (unlocked - START_PLOTS + 1);

/** XP total que hace falta para llegar al nivel `level` (1 → 0, 2 → 10, 3 → 30, 4 → 60…). */
export const xpForLevel = (level) => 5 * level * (level - 1);
export const levelFor = (xp) => {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level += 1;
  return level;
};
/** Monedas de regalo al subir al nivel `level`. */
export const levelBonus = (level) => 10 * level;

export const cropById = (id) => CROPS.find((c) => c.id === id);
export const animalById = (id) => ANIMALS.find((a) => a.id === id);
export const decorById = (id) => DECOR.find((d) => d.id === id);
