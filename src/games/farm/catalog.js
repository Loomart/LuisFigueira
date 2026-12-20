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
  { id: 'chicken', emoji: '🐔', product: '🥚', productId: 'egg', cost: 100, time: 60, sell: 15, xp: 2, level: 2 },
  { id: 'cow', emoji: '🐄', product: '🥛', productId: 'milk', cost: 250, time: 180, sell: 45, xp: 5, level: 3 },
  { id: 'sheep', emoji: '🐑', product: '🧶', productId: 'wool', cost: 400, time: 300, sell: 70, xp: 7, level: 5 },
  { id: 'bee', emoji: '🐝', product: '🍯', productId: 'honey', cost: 600, time: 480, sell: 120, xp: 10, level: 6 },
];

/**
 * Árboles frutales: precio, tiempo de crecer (de arbolito a árbol), tiempo de dar fruto,
 * monedas y XP por cosecha. Cada fase necesita riego para avanzar; tras recoger la fruta
 * caen las hojas y hay que barrerlas antes de que vuelva a florecer.
 */
export const TREES = [
  { id: 'apple', emoji: '🍎', cost: 120, grow: 90, time: 120, sell: 40, xp: 4, level: 2 },
  { id: 'orange', emoji: '🍊', cost: 200, grow: 150, time: 180, sell: 60, xp: 6, level: 3 },
  { id: 'cherry', emoji: '🍒', cost: 300, grow: 200, time: 240, sell: 85, xp: 8, level: 4 },
  { id: 'lemon', emoji: '🍋', cost: 400, grow: 240, time: 300, sell: 110, xp: 10, level: 5 },
  // Pinito de Navidad: solo se vende en Navidad (`season`); da regalos y suelta agujas en vez de hojas.
  { id: 'pine', emoji: '🎁', cost: 80, grow: 60, time: 90, sell: 30, xp: 3, level: 1, season: 'christmas' },
];
export const CLEAN_XP = 1; // XP por limpiar una ventana o la puerta
export const SNOW_XP = 2; // XP por quitar la nieve de la puerta
export const DIRT_MEAN = 240; // segundos de media hasta que se ensucia cada parte de la casa
export const SNOW_MEAN = 120; // segundos de media hasta que nieva en la puerta (solo en Navidad)
export const HOUSE_PARTS = ['windowLeft', 'windowRight', 'door'];
export const SWEEP_XP = 2; // XP por barrer las hojas
export const WEED_XP = 1; // XP por arrancar una mala hierba
export const WEED_MEAN = 150; // segundos de media hasta que sale una mala hierba en un huerto vacío

/**
 * Lago: se lanza la caña, al rato pica un pez (unos segundos para tocar) y se pesca algo al azar.
 * `chance` suma 1.
 */
export const CATCHES = [
  { id: 'fish', emoji: '🐟', sell: 6, xp: 1, chance: 0.55 },
  { id: 'tropical', emoji: '🐠', sell: 12, xp: 1, chance: 0.25 },
  { id: 'blowfish', emoji: '🐡', sell: 25, xp: 2, chance: 0.1 },
  { id: 'boot', emoji: '👢', sell: 1, xp: 1, chance: 0.1 },
];
export const BITE_MIN = 2.5; // segundos mínimos hasta que pica
export const BITE_MAX = 7; // máximos
export const BITE_WINDOW = 3; // segundos para tocar cuando pica

/** Decoración: adorna, da un poco de XP al comprarla y junta `coins` moneditas cada `every` segundos (se tocan para apanhar). */
export const DECOR = [
  { id: 'tulips', emoji: '🌷', cost: 20, xp: 1, level: 1, coins: 1, every: 120 },
  { id: 'mushroom', emoji: '🍄', cost: 30, xp: 2, level: 2, coins: 2, every: 180 },
  { id: 'tree', emoji: '🌳', cost: 60, xp: 3, level: 3, coins: 3, every: 240 },
  { id: 'dog', emoji: '🐶', cost: 150, xp: 5, level: 4, coins: 5, every: 300 },
  { id: 'cat', emoji: '🐱', cost: 150, xp: 5, level: 4, coins: 5, every: 300 },
  { id: 'fountain', emoji: '⛲', cost: 250, xp: 8, level: 5, coins: 8, every: 360 },
];

export const PLOT_COUNT = 16; // 4 × 4 huertos
export const START_PLOTS = 6;
export const PEN_COUNT = 4; // sitios en el corral
export const TREE_COUNT = 3; // sitios en el huerto de frutales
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
export const treeById = (id) => TREES.find((t) => t.id === id);
export const decorById = (id) => DECOR.find((d) => d.id === id);

// ---------- Armazém del granero, cocina, pedidos y estaciones ----------

/** Lo que da cada árbol al recogerlo (el pinito da regalos). */
export const treeItem = (treeId) => (treeId === 'pine' ? 'gift' : treeId);

/**
 * Todo lo que se puede guardar en el granero: id → { emoji, value }. `value` es lo que vale
 * una unidad (para calcular premios de pedidos). Se rellena con el resto del catálogo.
 */
export const ITEMS = {};
CROPS.forEach((c) => { ITEMS[c.id] = { emoji: c.emoji, value: c.sell, level: c.level }; });
ANIMALS.forEach((a) => { ITEMS[a.productId] = { emoji: a.product, value: a.sell, level: a.level, from: a.id }; });
TREES.forEach((t) => { ITEMS[treeItem(t.id)] = { emoji: t.emoji, value: t.sell, level: t.level, from: t.id }; });
CATCHES.filter((c) => c.id !== 'boot').forEach((c) => { ITEMS[c.id] = { emoji: c.emoji, value: c.sell, level: 1, fish: true }; });

/** Recetas de la cocina: ingredientes del granero → monedas y XP al momento. */
export const RECIPES = [
  { id: 'salad', emoji: '🥗', needs: { carrot: 2, tomato: 1 }, sell: 45, xp: 4, level: 1 },
  { id: 'soup', emoji: '🍲', needs: { carrot: 2, tomato: 2, corn: 1 }, sell: 95, xp: 7, level: 2 },
  { id: 'omelette', emoji: '🍳', needs: { egg: 2, tomato: 1 }, sell: 70, xp: 5, level: 2 },
  { id: 'pancakes', emoji: '🥞', needs: { egg: 2, milk: 1 }, sell: 140, xp: 9, level: 3 },
  { id: 'applePie', emoji: '🥧', needs: { apple: 3, egg: 1 }, sell: 170, xp: 10, level: 3 },
  { id: 'juice', emoji: '🧃', needs: { orange: 3 }, sell: 210, xp: 11, level: 3 },
  { id: 'cake', emoji: '🎂', needs: { egg: 2, milk: 1, strawberry: 2 }, sell: 260, xp: 14, level: 4 },
  { id: 'fishDish', emoji: '🍱', needs: { fish: 2, tropical: 1, carrot: 1 }, sell: 90, xp: 6, level: 2 },
  { id: 'scarf', emoji: '🧣', needs: { wool: 2 }, sell: 190, xp: 10, level: 5 },
  { id: 'lemonade', emoji: '🥤', needs: { lemon: 2, honey: 1 }, sell: 420, xp: 20, level: 6 },
  { id: 'christmasCookies', emoji: '🍪', needs: { egg: 1, milk: 1, gift: 1 }, sell: 150, xp: 9, level: 2, season: 'christmas' },
];

/** Vecinos que hacen pedidos (animales del bosque, sin nombres de personas). */
export const NEIGHBOURS = ['🐻', '🦊', '🐰', '🦉', '🐸', '🦔', '🐿️', '🦡'];
export const ORDER_COUNT = 3;
export const ORDER_BONUS = 1.6; // un pedido paga esto × lo que valen sus cosas

/**
 * Estaciones del juego: se suceden cada SEASON_MINUTES (reloj real), cambian el paisaje y las
 * cosechas de temporada (`crops`) se venden por SEASON_BONUS × su precio.
 */
export const SEASON_MINUTES = 15;
export const SEASON_BONUS = 1.5;
export const SEASONS = [
  { id: 'spring', emoji: '🌸', crops: ['strawberry', 'tomato'] },
  { id: 'summer', emoji: '☀️', crops: ['watermelon', 'sunflower', 'corn'] },
  { id: 'autumn', emoji: '🍂', crops: ['pumpkin', 'carrot'] },
  { id: 'winter', emoji: '❄️', crops: ['carrot', 'tomato'] },
];
export const seasonAt = (now) => SEASONS[Math.floor(now / (SEASON_MINUTES * 60000)) % SEASONS.length];
/** Milisegundos que le quedan a la estación de `now`. */
export const seasonLeft = (now) => SEASON_MINUTES * 60000 - (now % (SEASON_MINUTES * 60000));
