/**
 * Reglas de "Tornillos" sin dependencias de Phaser: las usan el juego y los scripts de scripts/screwJam/.
 *
 * Un nivel (ver levels.js):
 *   plates: [[x, y, w, h, [[cx, cy, color], ...], forma?], ...]  de abajo (primera) a arriba (última).
 *           Medidas en casillas de un tablero COLS × ROWS; cada tornillo está en el centro de la casilla (cx, cy).
 *           `forma` (opcional) es una máscara por filas dentro del rectángulo, p. ej. '110/011' (una S);
 *           sin ella la pieza es el rectángulo entero.
 *           Dos tornillos pueden compartir casilla si son de piezas distintas: el de abajo queda tapado.
 *   boxes:  colores de las cajas, en el orden en que van llegando.
 *   slots:  cuántas cajas hay a la vez sobre la mesa.
 *
 * Reglas:
 *  - Un tornillo se puede sacar si ninguna pieza que aún esté puesta (tiene tornillos) y esté por encima lo tapa.
 *  - Va a la caja de su color con hueco que ya tenga más tornillos (si empatan, la de la izquierda).
 *    Si no hay ninguna, no se puede sacar.
 *  - Una caja con CAP tornillos se llena, se retira y entra la siguiente de la cola.
 *  - Una pieza sin tornillos cae. Se gana al sacar todos; se pierde si quedan tornillos y ninguno se puede sacar.
 */
export const COLS = 6;
export const ROWS = 6;
export const CAP = 3;

/** Convierte los datos del nivel en plates [{ x, y, w, h }] y screws [{ id, plate, cx, cy, color }]. */
export function parseLevel(raw) {
  const plates = [];
  const screws = [];
  raw.plates.forEach(([x, y, w, h, list, shape], plate) => {
    const mask = shape ? shape.split('/') : null;
    if (mask && (mask.length !== h || mask.some((row) => row.length !== w || !/^[01]+$/.test(row)))) throw new Error(`Bad shape on plate ${plate}`);
    const p = { x, y, w, h, count: list.length, mask };
    plates.push(p);
    const here = new Set();
    list.forEach(([cx, cy, color]) => {
      if (!plateHas(p, cx, cy)) throw new Error(`Screw outside plate ${plate}`);
      if (here.has(`${cx},${cy}`)) throw new Error(`Two screws in one cell of plate ${plate}`);
      here.add(`${cx},${cy}`);
      screws.push({ id: screws.length, plate, cx, cy, color });
    });
  });
  return { plates, screws, boxes: raw.boxes.slice(), slots: raw.slots };
}

/** ¿La pieza ocupa la casilla (cx, cy)? (rectángulo y, si la hay, máscara de forma) */
export function plateHas(p, cx, cy) {
  if (cx < p.x || cy < p.y || cx >= p.x + p.w || cy >= p.y + p.h) return false;
  return !p.mask || p.mask[cy - p.y][cx - p.x] === '1';
}

export function initState(L) {
  const slots = [];
  for (let i = 0; i < L.slots; i += 1) slots.push(i < L.boxes.length ? { color: L.boxes[i], n: 0 } : null);
  return {
    removed: new Array(L.screws.length).fill(false),
    left: L.plates.map((p) => p.count),
    slots,
    next: Math.min(L.slots, L.boxes.length),
    done: 0,
  };
}

export const cloneState = (st) => ({
  removed: st.removed.slice(),
  left: st.left.slice(),
  slots: st.slots.map((s) => (s ? { ...s } : null)),
  next: st.next,
  done: st.done,
});

/** Pieza que tapa el tornillo (la de más arriba), o -1 si se puede sacar. */
export function coveredBy(L, st, s) {
  for (let q = L.plates.length - 1; q > s.plate; q -= 1) {
    if (st.left[q] > 0 && plateHas(L.plates[q], s.cx, s.cy)) return q;
  }
  return -1;
}

/**
 * Caja donde iría un tornillo de ese color, o -1. Si hay dos de ese color con hueco, va a la que ya tiene
 * más tornillos (y, si empatan, a la de la izquierda): es lo que espera el jugador, terminar la caja empezada.
 */
export function slotFor(st, color) {
  let best = -1;
  st.slots.forEach((b, i) => {
    if (b && b.color === color && b.n < CAP && (best < 0 || b.n > st.slots[best].n)) best = i;
  });
  return best;
}

export const isWon = (L, st) => st.removed.every(Boolean);

/** Tornillos que se pueden sacar ahora (libres y con caja). */
export function legalMoves(L, st) {
  const out = [];
  for (const s of L.screws) {
    if (!st.removed[s.id] && coveredBy(L, st, s) < 0 && slotFor(st, s.color) >= 0) out.push(s.id);
  }
  return out;
}

/** Tornillos libres (aunque no tengan caja). */
export function freeScrews(L, st) {
  return L.screws.filter((s) => !st.removed[s.id] && coveredBy(L, st, s) < 0).map((s) => s.id);
}

/** Saca el tornillo (cambia `st`). Devuelve { slot, filled, fell } con la caja usada, si se llenó y qué pieza cayó (o -1). */
export function applyMove(L, st, id) {
  const s = L.screws[id];
  const slot = slotFor(st, s.color);
  st.removed[id] = true;
  st.left[s.plate] -= 1;
  const box = st.slots[slot];
  box.n += 1;
  let filled = false;
  if (box.n === CAP) {
    filled = true;
    st.done += 1;
    st.slots[slot] = st.next < L.boxes.length ? { color: L.boxes[st.next], n: 0 } : null;
    st.next += 1;
  }
  return { slot, filled, fell: st.left[s.plate] === 0 ? s.plate : -1 };
}

export const stateKey = (st) =>
  `${st.removed.map((r) => (r ? 1 : 0)).join('')}|${st.slots.map((b) => (b ? `${b.color}${b.n}` : '-')).join('')}|${st.next}`;

/**
 * Busca una solución (lista de ids de tornillo) por profundidad con memoria de estados fallidos.
 * Devuelve la lista, `null` si no hay solución, o `undefined` si se pasa de `limit` estados.
 */
export function solve(L, limit = 400000) {
  const failed = new Set();
  let nodes = 0;
  let aborted = false;
  const path = [];
  const dfs = (st) => {
    if (st.removed.every(Boolean)) return true;
    const key = stateKey(st);
    if (failed.has(key)) return false;
    nodes += 1;
    if (nodes > limit) { aborted = true; return false; }
    const moves = legalMoves(L, st);
    // Primero los que llenan una caja: suelen ser los buenos.
    moves.sort((a, b) => {
      const fa = st.slots[slotFor(st, L.screws[a].color)].n === CAP - 1 ? 0 : 1;
      const fb = st.slots[slotFor(st, L.screws[b].color)].n === CAP - 1 ? 0 : 1;
      return fa - fb;
    });
    for (const id of moves) {
      const next = cloneState(st);
      applyMove(L, next, id);
      path.push(id);
      if (dfs(next)) return true;
      path.pop();
      if (aborted) return false;
    }
    failed.add(key);
    return false;
  };
  const ok = dfs(initState(L));
  if (ok) return path.slice();
  return aborted ? undefined : null;
}

/** Generador pseudoaleatorio determinista (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Partida de un jugador despistado: elige al azar, pero prefiere seguir llenando una caja ya empezada. */
export function playout(L, rand) {
  const st = initState(L);
  for (;;) {
    if (st.removed.every(Boolean)) return true;
    const moves = legalMoves(L, st);
    if (!moves.length) return false;
    const weights = moves.map((id) => (st.slots[slotFor(st, L.screws[id].color)].n > 0 ? 6 : 1));
    let r = rand() * weights.reduce((a, b) => a + b, 0);
    let pick = 0;
    while (pick < moves.length - 1 && r >= weights[pick]) { r -= weights[pick]; pick += 1; }
    applyMove(L, st, moves[pick]);
  }
}

/** Dificultad: parte de 600 partidas de ese jugador (semilla fija) que acaban atascadas. De 0 a 1. */
export function difficulty(L, games = 600) {
  const rand = rng(12345);
  let lost = 0;
  for (let i = 0; i < games; i += 1) if (!playout(L, rand)) lost += 1;
  return Math.round((lost / games) * 1000) / 1000;
}

/**
 * ¿Ya no se puede perder? Cierto si, juegue como juegue, toda partida desde `st` acaba en victoria
 * (ninguna jugada lleva a un atasco). Es la fase de «solo queda completar» en la que el juego ofrece
 * terminarlo solo. Busca un atasco por profundidad con memoria; si se pasa de `limit` estados contesta
 * `false` (aún hay demasiado por jugar para que sea seguro).
 */
export function cannotLose(L, st, limit = 20000) {
  const safe = new Set();
  let nodes = 0;
  const dfs = (s) => {
    if (s.removed.every(Boolean)) return true;
    const key = stateKey(s);
    if (safe.has(key)) return true;
    nodes += 1;
    if (nodes > limit) return false;
    const moves = legalMoves(L, s);
    if (!moves.length) return false;
    for (const id of moves) {
      const next = cloneState(s);
      applyMove(L, next, id);
      if (!dfs(next)) return false;
    }
    safe.add(key);
    return true;
  };
  return dfs(st);
}

/** Jugada para terminar solo: la que llena una caja o sigue una empezada; si no, la primera. */
export function autoMove(L, st) {
  const moves = legalMoves(L, st);
  const fill = (id) => st.slots[slotFor(st, L.screws[id].color)].n;
  return moves.reduce((best, id) => (best < 0 || fill(id) > fill(best) ? id : best), -1);
}
