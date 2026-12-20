// Reglas de «Mi granja» como funciones puras: reciben el estado y devuelven uno nuevo.
// El tiempo corre con marcas de reloj (Date.now), así que las plantas siguen creciendo
// con el juego cerrado: es la gracia de plantar, irse y volver.
import {
  CROPS, ANIMALS, DECOR, TREES, CATCHES, PLOT_COUNT, START_PLOTS, PEN_COUNT, TREE_COUNT, DECOR_COUNT, START_COINS,
  SWEEP_XP, WEED_XP, WEED_MEAN, CLEAN_XP, SNOW_XP, DIRT_MEAN, SNOW_MEAN, HOUSE_PARTS, BITE_MIN, BITE_MAX, BITE_WINDOW,
  plotPrice, levelFor, levelBonus, cropById, animalById, decorById, treeById,
} from './catalog.js';

export const VERSION = 1;

export const newFarm = () => ({
  v: VERSION,
  coins: START_COINS,
  xp: 0,
  unlocked: START_PLOTS,
  plots: Array(PLOT_COUNT).fill(null), // { crop, plantedAt, wateredAt|null } o { weed: true }
  pens: Array(PEN_COUNT).fill(null), // { animal, fedAt|null }
  trees: Array(TREE_COUNT).fill(null), // { tree, phase: 'young'|'bloom'|'fallen', start|null }
  pond: null, // { castAt, biteAt } con la caña en el agua
  weedAt: null, // última vez que se miró si salen malas hierbas o se ensucia la casa
  house: { dirt: HOUSE_PARTS.map(() => false), snow: false }, // ventanas y puerta sucias, nieve en la puerta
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
    plots: list(raw.plots, PLOT_COUNT, (p) => p && (p.weed === true || (cropById(p.crop) && Number.isFinite(p.plantedAt)))),
    pens: list(raw.pens, PEN_COUNT, (p) => p && animalById(p.animal)),
    trees: list(raw.trees, TREE_COUNT, (t) => t && treeById(t.tree) && ['young', 'bloom', 'fallen'].includes(t.phase)),
    pond: raw.pond && Number.isFinite(raw.pond.biteAt) ? raw.pond : null,
    weedAt: Number.isFinite(raw.weedAt) ? raw.weedAt : null,
    house: {
      dirt: HOUSE_PARTS.map((_, k) => raw.house?.dirt?.[k] === true),
      snow: raw.house?.snow === true,
    },
    decor: list(raw.decor, DECOR_COUNT, (d) => !!decorById(d)),
    harvests: Math.floor(num(raw.harvests, 0)),
  };
};

/**
 * Cuánto ha crecido un huerto (0…1). Regado crece el doble de rápido desde que se riega.
 * `speed` multiplica la velocidad (parámetro del panel).
 */
export const plotProgress = (plot, now, speed = 1) => {
  if (!plot || plot.weed) return 0;
  const crop = cropById(plot.crop);
  const total = (crop.time * 1000) / speed;
  const w = plot.wateredAt != null ? Math.min(plot.wateredAt, now) : null;
  const grown = w != null ? (w - plot.plantedAt) + 2 * (now - w) : now - plot.plantedAt;
  return Math.max(0, Math.min(1, grown / total));
};

/** Segundos que le faltan a un huerto (teniendo en cuenta si está regado). */
export const plotSecondsLeft = (plot, now, speed = 1) => {
  if (!plot || plot.weed) return 0;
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
  if (plot?.weed) {
    const r = reward({ ...state, plots: setAt(state.plots, i, null) }, 0, WEED_XP);
    return { ...r, fx: [{ kind: 'weed', emoji: '🌿', text: `+${WEED_XP} ⭐` }] };
  }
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
  if (!pen) return { state, msg: 'openShop', tab: 'animals' };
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

// ---------- Árboles ----------

/**
 * Cómo está un árbol ahora: { stage: 'young'|'bloom'|'fruit'|'fallen', thirsty, progress }.
 * young/bloom solo avanzan regados (start ≠ null). Al terminar de crecer, el arbolito pasa a
 * «florecer» y vuelve a tener sed; al terminar de florecer, tiene fruta.
 */
export const treeView = (t, now, speed = 1) => {
  if (!t) return null;
  const tree = treeById(t.tree);
  if (t.phase === 'fallen') return { stage: 'fallen', thirsty: false, progress: 0 };
  if (t.start == null) return { stage: t.phase, thirsty: true, progress: 0 };
  const total = ((t.phase === 'young' ? tree.grow : tree.time) * 1000) / speed;
  const progress = Math.max(0, Math.min(1, (now - t.start) / total));
  if (progress < 1) return { stage: t.phase, thirsty: false, progress, secondsLeft: Math.ceil((1 - progress) * total / 1000) };
  if (t.phase === 'young') return { stage: 'bloom', thirsty: true, progress: 0 };
  return { stage: 'fruit', thirsty: false, progress: 1 };
};

/** Toque en un árbol: regar, recoger la fruta, barrer las hojas. Un sitio vacío abre la tienda. */
export const tapTree = (state, i, now, speed = 1) => {
  const t = state.trees[i];
  if (!t) return { state, msg: 'openShop', tab: 'trees' };
  const view = treeView(t, now, speed);
  const tree = treeById(t.tree);
  if (view.stage === 'fruit') {
    const r = reward({ ...state, trees: setAt(state.trees, i, { ...t, phase: 'fallen', start: null }) }, tree.sell, tree.xp);
    return { ...r, fx: [{ kind: 'fruit', emoji: tree.emoji, text: `+${tree.sell} 🪙  +${tree.xp} ⭐` }, { kind: 'leaves' }] };
  }
  if (view.stage === 'fallen') {
    const r = reward({ ...state, trees: setAt(state.trees, i, { ...t, phase: 'bloom', start: null }) }, 0, SWEEP_XP);
    return { ...r, fx: [{ kind: 'sweep', emoji: '🍂', text: `+${SWEEP_XP} ⭐` }] };
  }
  if (view.thirsty) {
    return { state: { ...state, trees: setAt(state.trees, i, { ...t, phase: view.stage, start: now }) }, fx: [{ kind: 'water', text: '💧' }] };
  }
  return { state, msg: 'growing', seconds: view.secondsLeft };
};

// ---------- Paso del tiempo: malas hierbas, suciedad y nieve ----------

/**
 * Hace salir malas hierbas en los huertos vacíos, ensucia las ventanas y la puerta de la casa y,
 * si `snowy` (Navidad), deja nieve en la puerta, según el tiempo pasado desde la última vez
 * (también con el juego cerrado, hasta una hora). `rand` devuelve un número en [0, 1).
 */
export const passTime = (state, now, { speed = 1, snowy = false, rand = Math.random } = {}) => {
  if (state.weedAt == null) return { ...state, weedAt: now };
  const dt = Math.min(now - state.weedAt, 3600 * 1000);
  if (dt < 1000) return state;
  const chance = (mean) => 1 - Math.exp((-dt * speed) / (mean * 1000));
  const pw = chance(WEED_MEAN);
  const plots = state.plots.map((pl, i) => (i < state.unlocked && !pl && rand() < pw ? { weed: true } : pl));
  const pd = chance(DIRT_MEAN);
  const dirt = state.house.dirt.map((d) => d || rand() < pd);
  const snow = state.house.snow || (snowy && rand() < chance(SNOW_MEAN));
  return { ...state, plots, house: { dirt, snow }, weedAt: now };
};

/** Toque en una parte de la casa (índice de HOUSE_PARTS): quitar la nieve o limpiar. */
export const tapHouse = (state, part) => {
  const { dirt, snow } = state.house;
  if (HOUSE_PARTS[part] === 'door' && snow) {
    const r = reward({ ...state, house: { dirt, snow: false } }, 0, SNOW_XP);
    return { ...r, fx: [{ kind: 'snow', emoji: '❄️', text: `+${SNOW_XP} ⭐` }] };
  }
  if (dirt[part]) {
    const r = reward({ ...state, house: { snow, dirt: dirt.map((d, k) => (k === part ? false : d)) } }, 0, CLEAN_XP);
    return { ...r, fx: [{ kind: 'clean', emoji: '🧽', text: `+${CLEAN_XP} ⭐` }] };
  }
  return { state, msg: 'clean' };
};

// ---------- Lago ----------

/** Cómo está el lago: 'idle' (caña fuera), 'waiting' (esperando), 'bite' (¡pica!). */
export const pondView = (pond, now) => {
  if (!pond) return 'idle';
  if (now < pond.biteAt) return 'waiting';
  if (now < pond.biteAt + BITE_WINDOW * 1000) return 'bite';
  return 'idle'; // el pez se ha escapado
};

const pickCatch = (rand) => {
  let x = rand();
  for (const c of CATCHES) {
    if (x < c.chance) return c;
    x -= c.chance;
  }
  return CATCHES[0];
};

/** Toque en el lago: lanzar la caña, o pescar si pica. Tocar antes de tiempo no espanta al pez. */
export const tapPond = (state, now, rand = Math.random) => {
  const view = pondView(state.pond, now);
  if (view === 'waiting') return { state, msg: 'wait' };
  if (view === 'bite') {
    const c = pickCatch(rand);
    const r = reward({ ...state, pond: null }, c.sell, c.xp);
    return { ...r, fx: [{ kind: 'catch', emoji: c.emoji, text: `+${c.sell} 🪙  +${c.xp} ⭐` }], caught: c.id };
  }
  const escaped = !!state.pond;
  const biteAt = now + (BITE_MIN + rand() * (BITE_MAX - BITE_MIN)) * 1000;
  return { state: { ...state, pond: { castAt: now, biteAt } }, fx: [{ kind: 'cast', text: '🎣' }], msg: escaped ? 'escaped' : null };
};

// ---------- Tienda ----------

const SLOTS = { animal: 'pens', decor: 'decor', tree: 'trees' };
const ITEM = { animal: animalById, decor: decorById, tree: treeById };

/** ¿Por qué no se puede comprar este artículo? null si se puede. */
export const whyNot = (state, kind, item) => {
  if (item.level > levelOf(state)) return 'seedLocked';
  if (!state[SLOTS[kind]].includes(null)) return 'full';
  if (state.coins < item.cost) return 'noCoins';
  return null;
};

/** Compra un animal, un árbol o un adorno y lo pone en el primer sitio libre. */
export const buyItem = (state, kind, id) => {
  const item = ITEM[kind]?.(id);
  if (!item) return { state, msg: 'pickSeed' };
  const why = whyNot(state, kind, item);
  if (why) return { state, msg: why };
  const key = SLOTS[kind];
  const slot = state[key].indexOf(null);
  const value = kind === 'animal' ? { animal: id, fedAt: null }
    : kind === 'tree' ? { tree: id, phase: 'young', start: null } : id;
  const paid = { ...state, coins: state.coins - item.cost, [key]: setAt(state[key], slot, value) };
  const r = kind === 'decor' ? reward(paid, 0, item.xp) : { state: paid, levelUp: null };
  return { ...r, index: slot };
};

/** Cosas que se desbloquean justo en `level` (para el cartel de subir de nivel). */
export const unlocksAt = (level) => [...CROPS, ...ANIMALS, ...TREES, ...DECOR].filter((x) => x.level === level);
