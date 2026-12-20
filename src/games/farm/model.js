// Reglas de «Mi granja» como funciones puras: reciben el estado y devuelven uno nuevo.
// El tiempo corre con marcas de reloj (Date.now), así que las plantas siguen creciendo
// con el juego cerrado: es la gracia de plantar, irse y volver.
import {
  CROPS, ANIMALS, DECOR, TREES, CATCHES, PLOT_COUNT, START_PLOTS, PEN_COUNT, TREE_COUNT, DECOR_COUNT, START_COINS,
  SWEEP_XP, WEED_XP, WEED_MEAN, CLEAN_XP, SNOW_XP, DIRT_MEAN, SNOW_MEAN, HOUSE_PARTS, BITE_MIN, BITE_MAX, BITE_WINDOW,
  plotPrice, levelFor, levelBonus, cropById, animalById, decorById, treeById,
  ITEMS, RECIPES, NEIGHBOURS, ORDER_COUNT, ORDER_BONUS, SEASON_BONUS, seasonAt, treeItem,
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
  decorAt: Array(DECOR_COUNT).fill(null), // desde cuándo junta monedas cada adorno
  harvests: 0,
  storage: {}, // granero: { id de ITEMS: cantidad }
  orders: [], // pedidos de los vecinos: { id, who, needs: { item: n }, coins, xp }
  orderSeq: 0,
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
    // Partidas de antes no tienen `decorAt`: sus adornos empiezan con las monedas listas (0).
    decorAt: Array.from({ length: DECOR_COUNT }, (_, k) => (decorById(raw.decor?.[k])
      ? (Number.isFinite(raw.decorAt?.[k]) ? raw.decorAt[k] : 0) : null)),
    harvests: Math.floor(num(raw.harvests, 0)),
    storage: Object.fromEntries(Object.entries(raw.storage || {})
      .filter(([k, n]) => ITEMS[k] && Number.isInteger(n) && n > 0)),
    orders: (Array.isArray(raw.orders) ? raw.orders : [])
      .filter((o) => o && typeof o.id === 'string' && o.needs && Object.keys(o.needs).every((k) => ITEMS[k])
        && Number.isFinite(o.coins) && Number.isFinite(o.xp))
      .slice(0, ORDER_COUNT),
    orderSeq: Math.floor(num(raw.orderSeq, 0)),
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

/** Mete `n` unidades de `item` en el granero. */
const store = (state, item, n = 1) => (ITEMS[item]
  ? { ...state, storage: { ...state.storage, [item]: (state.storage[item] || 0) + n } } : state);

/** ¿Es `cropId` cosecha de temporada en `now`? */
export const inSeason = (cropId, now) => seasonAt(now).crops.includes(cropId);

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
    const bonus = inSeason(crop.id, now);
    const coins = bonus ? Math.round(crop.sell * SEASON_BONUS) : crop.sell;
    const cleared = store({ ...state, plots: setAt(state.plots, i, null), harvests: state.harvests + 1 }, crop.id);
    const r = reward(cleared, coins, crop.xp);
    return { ...r, fx: [{ kind: 'harvest', emoji: crop.emoji, text: `+${coins} 🪙  +${crop.xp} ⭐${bonus ? ` ${seasonAt(now).emoji}` : ''}` }] };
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
    const r = reward(store({ ...state, pens: setAt(state.pens, i, { ...pen, fedAt: null }) }, animal.productId), animal.sell, animal.xp);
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
    const r = reward(store({ ...state, trees: setAt(state.trees, i, { ...t, phase: 'fallen', start: null }) }, treeItem(tree.id)), tree.sell, tree.xp);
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
    const r = reward(store({ ...state, pond: null }, c.id), c.sell, c.xp);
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
export const buyItem = (state, kind, id, now = Date.now()) => {
  const item = ITEM[kind]?.(id);
  if (!item) return { state, msg: 'pickSeed' };
  const why = whyNot(state, kind, item);
  if (why) return { state, msg: why };
  const key = SLOTS[kind];
  const slot = state[key].indexOf(null);
  const value = kind === 'animal' ? { animal: id, fedAt: null }
    : kind === 'tree' ? { tree: id, phase: 'young', start: null } : id;
  const paid = { ...state, coins: state.coins - item.cost, [key]: setAt(state[key], slot, value) };
  if (kind === 'decor') paid.decorAt = setAt(state.decorAt, slot, now);
  const r = kind === 'decor' ? reward(paid, 0, item.xp) : { state: paid, levelUp: null };
  return { ...r, index: slot };
};

/** Cuánto le falta a un adorno para tener sus moneditas (0…1). */
export const decorProgress = (state, k, now, speed = 1) => {
  const item = decorById(state.decor[k]);
  if (!item) return 0;
  return Math.min(1, Math.max(0, ((now - (state.decorAt[k] ?? now)) / 1000) * speed / item.every));
};

/** Toque en un adorno: si ya tiene sus moneditas, se apanham; un sitio vacío abre la tienda. */
export const tapDecor = (state, k, now, speed = 1) => {
  const item = decorById(state.decor[k]);
  if (!item) return { state, msg: 'openShop', tab: 'decor' };
  if (decorProgress(state, k, now, speed) < 1) {
    const left = Math.ceil(item.every / speed - (now - state.decorAt[k]) / 1000);
    return { state, msg: 'decorWait', seconds: Math.max(1, left) };
  }
  return {
    state: { ...state, coins: state.coins + item.coins, decorAt: setAt(state.decorAt, k, now) },
    fx: [{ kind: 'collect', emoji: '🪙', text: `+${item.coins} 🪙` }],
  };
};

/** Qué sitio del campo corresponde a cada tipo de toque, para poder quitar lo que hay. */
const KIND_OF = { pen: 'animal', tree: 'tree', decor: 'decor' };

/**
 * ¿Qué hay en este sitio que se pueda quitar? Devuelve { kind, id, emoji, refund } o null.
 * Se devuelve la mitad de lo que costó (una planta, la mitad de la semilla).
 */
export const removeInfo = (state, type, i) => {
  if (type === 'plot') {
    const plot = i < state.unlocked ? state.plots[i] : null;
    const crop = plot && !plot.weed ? cropById(plot.crop) : null;
    return crop ? { kind: 'crop', id: crop.id, emoji: crop.emoji, refund: Math.floor(crop.cost / 2) } : null;
  }
  const kind = KIND_OF[type];
  const value = kind ? state[SLOTS[kind]][i] : null;
  if (!value) return null;
  const id = kind === 'animal' ? value.animal : kind === 'tree' ? value.tree : value;
  const item = ITEM[kind](id);
  if (!item) return null;
  const emoji = kind === 'tree' ? (id === 'pine' ? '🎄' : '🌳') : item.emoji;
  return { kind, id, emoji, refund: Math.floor(item.cost / 2) };
};

/** Quita lo que hay en un sitio (planta, animal, árbol o adorno) y deja el sitio libre para otra cosa. */
export const removeAt = (state, type, i) => {
  const info = removeInfo(state, type, i);
  if (!info) return { state, msg: 'nothingHere' };
  const key = type === 'plot' ? 'plots' : SLOTS[info.kind];
  const next = { ...state, coins: state.coins + info.refund, [key]: setAt(state[key], i, null) };
  if (type === 'decor') next.decorAt = setAt(state.decorAt, i, null);
  return {
    state: next,
    fx: [{ kind: 'remove', emoji: '💨', text: info.refund ? `+${info.refund} 🪙` : '' }],
  };
};

/** Cosas que se desbloquean justo en `level` (para el cartel de subir de nivel). */
export const unlocksAt = (level) => [...CROPS, ...ANIMALS, ...TREES, ...DECOR].filter((x) => x.level === level);

// ---------- Cocina ----------

/** ¿Por qué no se puede cocinar esta receta? null si se puede. */
export const whyNotCook = (state, recipe, christmas = false) => {
  if (recipe.level > levelOf(state)) return 'seedLocked';
  if (recipe.season === 'christmas' && !christmas) return 'notSeason';
  const missing = Object.entries(recipe.needs).some(([k, n]) => (state.storage[k] || 0) < n);
  return missing ? 'missing' : null;
};

const take = (storage, needs) => {
  const out = { ...storage };
  Object.entries(needs).forEach(([k, n]) => {
    out[k] = (out[k] || 0) - n;
    if (out[k] <= 0) delete out[k];
  });
  return out;
};

/** Cocina una receta: gasta los ingredientes del granero y da monedas y XP. */
export const cook = (state, recipeId, christmas = false) => {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { state, msg: 'missing' };
  const why = whyNotCook(state, recipe, christmas);
  if (why) return { state, msg: why };
  const r = reward({ ...state, storage: take(state.storage, recipe.needs) }, recipe.sell, recipe.xp);
  return { ...r, fx: [{ kind: 'cook', emoji: recipe.emoji, text: `+${recipe.sell} 🪙  +${recipe.xp} ⭐` }] };
};

// ---------- Pedidos de los vecinos ----------

/** Cosas que el jugador puede conseguir ahora (para no pedir lo imposible). */
export const availableItems = (state) => {
  const level = levelOf(state);
  const animals = new Set(state.pens.filter(Boolean).map((p) => p.animal));
  const trees = new Set(state.trees.filter(Boolean).map((t) => t.tree));
  return Object.entries(ITEMS).filter(([id, it]) => {
    if (it.fish) return id !== 'blowfish';
    if (it.from) return animals.has(it.from) || trees.has(it.from);
    return it.level <= level;
  }).map(([id]) => id);
};

/** Crea un pedido nuevo con cosas que se pueden conseguir. */
export const makeOrder = (state, rand = Math.random) => {
  const level = levelOf(state);
  const pool = availableItems(state);
  const kinds = Math.min(pool.length, 1 + Math.floor(rand() * Math.min(3, 1 + Math.floor(level / 2))));
  const needs = {};
  const bag = pool.slice();
  for (let k = 0; k < kinds; k += 1) {
    const [item] = bag.splice(Math.floor(rand() * bag.length), 1);
    needs[item] = 1 + Math.floor(rand() * Math.min(5, 2 + Math.floor(level / 2)));
  }
  const worth = Object.entries(needs).reduce((sum, [k, n]) => sum + ITEMS[k].value * n, 0);
  const count = Object.values(needs).reduce((a, b) => a + b, 0);
  const seq = state.orderSeq + 1;
  const order = {
    id: `o${seq}`, who: NEIGHBOURS[Math.floor(rand() * NEIGHBOURS.length)], needs,
    coins: Math.round(worth * ORDER_BONUS), xp: 2 + count,
  };
  return { state: { ...state, orderSeq: seq }, order };
};

/** Completa la lista de pedidos hasta ORDER_COUNT. */
export const fillOrders = (state, rand = Math.random) => {
  let next = state;
  const orders = state.orders.slice();
  while (orders.length < ORDER_COUNT) {
    const made = makeOrder(next, rand);
    next = made.state;
    orders.push(made.order);
  }
  return orders.length === state.orders.length ? state : { ...next, orders };
};

export const canDeliver = (state, order) => Object.entries(order.needs).every(([k, n]) => (state.storage[k] || 0) >= n);

/** Entrega el pedido `id`: gasta las cosas, da el premio y llega un pedido nuevo. */
export const deliver = (state, id, rand = Math.random) => {
  const order = state.orders.find((o) => o.id === id);
  if (!order) return { state };
  if (!canDeliver(state, order)) return { state, msg: 'missing' };
  const paid = { ...state, storage: take(state.storage, order.needs), orders: state.orders.filter((o) => o.id !== id) };
  const r = reward(paid, order.coins, order.xp);
  return { ...r, state: fillOrders(r.state, rand), fx: [{ kind: 'order', emoji: order.who, text: `+${order.coins} 🪙  +${order.xp} ⭐` }] };
};

/** Cambia un pedido por otro (sin coste). */
export const skipOrder = (state, id, rand = Math.random) => {
  const kept = { ...state, orders: state.orders.filter((o) => o.id !== id) };
  return { state: fillOrders(kept, rand) };
};
