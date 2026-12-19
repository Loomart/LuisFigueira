// Reglas de «Mi granja» como funciones puras: reciben el estado y devuelven uno nuevo.
// El tiempo corre con marcas de reloj (Date.now), así que las plantas siguen creciendo
// con el juego cerrado: es la gracia de plantar, irse y volver.
import {
  CROPS, ANIMALS, DECOR, PLOT_COUNT, START_PLOTS, PEN_COUNT, DECOR_COUNT, START_COINS,
  plotPrice, levelFor, levelBonus, cropById, animalById, decorById,
} from './catalog.js';

export const VERSION = 1;

export const newFarm = () => ({
  v: VERSION,
  coins: START_COINS,
  xp: 0,
  unlocked: START_PLOTS,
  plots: Array(PLOT_COUNT).fill(null), // { crop, plantedAt, wateredAt|null }
  pens: Array(PEN_COUNT).fill(null), // { animal, fedAt|null }
  decor: Array(DECOR_COUNT).fill(null), // id de decoración
  harvests: 0,
});

/** Comprueba un estado guardado; si no sirve, empieza una granja nueva. */
export const sanitize = (raw) => {
  const base = newFarm();
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return base;
  const num = (n, d) => (Number.isFinite(n) && n >= 0 ? n : d);
  const list = (arr, len, ok) => Array.from({ length: len }, (_, i) => (Array.isArray(arr) && ok(arr[i]) ? arr[i] : null));
  return {
    v: VERSION,
    coins: Math.floor(num(raw.coins, base.coins)),
    xp: Math.floor(num(raw.xp, 0)),
    unlocked: Math.min(PLOT_COUNT, Math.max(START_PLOTS, Math.floor(num(raw.unlocked, START_PLOTS)))),
    plots: list(raw.plots, PLOT_COUNT, (p) => p && cropById(p.crop) && Number.isFinite(p.plantedAt)),
    pens: list(raw.pens, PEN_COUNT, (p) => p && animalById(p.animal)),
    decor: list(raw.decor, DECOR_COUNT, (d) => !!decorById(d)),
    harvests: Math.floor(num(raw.harvests, 0)),
  };
};

/**
 * Cuánto ha crecido un huerto (0…1). Regado crece el doble de rápido desde que se riega.
 * `speed` multiplica la velocidad (parámetro del panel).
 */
export const plotProgress = (plot, now, speed = 1) => {
  if (!plot) return 0;
  const crop = cropById(plot.crop);
  const total = (crop.time * 1000) / speed;
  const w = plot.wateredAt != null ? Math.min(plot.wateredAt, now) : null;
  const grown = w != null ? (w - plot.plantedAt) + 2 * (now - w) : now - plot.plantedAt;
  return Math.max(0, Math.min(1, grown / total));
};

/** Segundos que le faltan a un huerto (teniendo en cuenta si está regado). */
export const plotSecondsLeft = (plot, now, speed = 1) => {
  if (!plot) return 0;
  const crop = cropById(plot.crop);
  const left = (1 - plotProgress(plot, now, speed)) * crop.time / speed;
  return Math.ceil(plot.wateredAt != null ? left / 2 : left);
};

export const penProgress = (pen, now, speed = 1) => {
  if (!pen || pen.fedAt == null) return 0;
  const total = (animalById(pen.animal).time * 1000) / speed;
  return Math.max(0, Math.min(1, (now - pen.fedAt) / total));
};

export const levelOf = (state) => levelFor(state.xp);

/** Suma monedas y XP; si sube de nivel, añade el regalo. Devuelve { state, levelUp }. */
const reward = (state, coins, xp) => {
  const before = levelFor(state.xp);
  const after = levelFor(state.xp + xp);
  let bonus = 0;
  for (let l = before + 1; l <= after; l += 1) bonus += levelBonus(l);
  return {
    state: { ...state, coins: state.coins + coins + bonus, xp: state.xp + xp },
    levelUp: after > before ? { level: after, bonus } : null,
  };
};

const setAt = (arr, i, value) => arr.map((v, k) => (k === i ? value : v));

/**
 * Toque en un huerto: plantar la semilla elegida, regar o cosechar.
 * Devuelve { state, fx, msg, levelUp }: `fx` son efectos para el dibujo ({ kind, text }),
 * `msg` una clave de aviso para React (sin dinero, elige semilla…).
 */
export const tapPlot = (state, i, seedId, now, speed = 1) => {
  if (i >= state.unlocked) {
    if (i !== state.unlocked) return { state, msg: 'lockedFar' };
    return { state, msg: 'buyPlot' };
  }
  const plot = state.plots[i];
  if (!plot) {
    const crop = cropById(seedId);
    if (!crop) return { state, msg: 'pickSeed' };
    if (crop.level > levelOf(state)) return { state, msg: 'seedLocked' };
    if (state.coins < crop.cost) return { state, msg: 'noCoins' };
    return {
      state: { ...state, coins: state.coins - crop.cost, plots: setAt(state.plots, i, { crop: crop.id, plantedAt: now, wateredAt: null }) },
      fx: [{ kind: 'plant', text: `−${crop.cost} 🪙` }],
    };
  }
  if (plotProgress(plot, now, speed) >= 1) {
    const crop = cropById(plot.crop);
    const r = reward({ ...state, plots: setAt(state.plots, i, null), harvests: state.harvests + 1 }, crop.sell, crop.xp);
    return { ...r, fx: [{ kind: 'harvest', emoji: crop.emoji, text: `+${crop.sell} 🪙  +${crop.xp} ⭐` }] };
  }
  if (plot.wateredAt == null) {
    return { state: { ...state, plots: setAt(state.plots, i, { ...plot, wateredAt: now }) }, fx: [{ kind: 'water', text: '💧' }] };
  }
  return { state, msg: 'growing', seconds: plotSecondsLeft(plot, now, speed) };
};

/** Toque en el corral: dar de comer o recoger el producto. Un sitio vacío abre la tienda. */
export const tapPen = (state, i, now, speed = 1) => {
  const pen = state.pens[i];
  if (!pen) return { state, msg: 'openShop' };
  if (pen.fedAt == null) {
    return { state: { ...state, pens: setAt(state.pens, i, { ...pen, fedAt: now }) }, fx: [{ kind: 'feed', text: '🌾' }] };
  }
  if (penProgress(pen, now, speed) >= 1) {
    const animal = animalById(pen.animal);
    const r = reward({ ...state, pens: setAt(state.pens, i, { ...pen, fedAt: null }) }, animal.sell, animal.xp);
    return { ...r, fx: [{ kind: 'collect', emoji: animal.product, text: `+${animal.sell} 🪙  +${animal.xp} ⭐` }] };
  }
  return { state, msg: 'busy' };
};

/** Compra el siguiente huerto. */
export const buyPlot = (state) => {
  if (state.unlocked >= PLOT_COUNT) return { state, msg: 'full' };
  const price = plotPrice(state.unlocked);
  if (state.coins < price) return { state, msg: 'noCoins' };
  return { state: { ...state, coins: state.coins - price, unlocked: state.unlocked + 1 }, index: state.unlocked };
};

/** ¿Por qué no se puede comprar este artículo? null si se puede. */
export const whyNot = (state, kind, item) => {
  if (item.level > levelOf(state)) return 'seedLocked';
  const slots = kind === 'animal' ? state.pens : state.decor;
  if (!slots.includes(null)) return 'full';
  if (state.coins < item.cost) return 'noCoins';
  return null;
};

/** Compra un animal o un adorno y lo pone en el primer sitio libre. */
export const buyItem = (state, kind, id) => {
  const item = kind === 'animal' ? animalById(id) : decorById(id);
  if (!item) return { state, msg: 'pickSeed' };
  const why = whyNot(state, kind, item);
  if (why) return { state, msg: why };
  const key = kind === 'animal' ? 'pens' : 'decor';
  const slot = state[key].indexOf(null);
  const value = kind === 'animal' ? { animal: id, fedAt: null } : id;
  const paid = { ...state, coins: state.coins - item.cost, [key]: setAt(state[key], slot, value) };
  const r = kind === 'decor' ? reward(paid, 0, item.xp) : { state: paid, levelUp: null };
  return { ...r, index: slot };
};

/** Cosas que se desbloquean justo en `level` (para el cartel de subir de nivel). */
export const unlocksAt = (level) => [...CROPS, ...ANIMALS, ...DECOR].filter((x) => x.level === level);
