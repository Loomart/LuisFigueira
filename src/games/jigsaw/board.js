// Estado de la mesa del puzzle (sin React ni lienzo).
// Las piezas se mueven en grupos: un grupo es un conjunto de piezas ya unidas que comparte una
// transformación (x, y, giro). Todas las piezas viven en coordenadas del puzzle (la imagen entera,
// origen arriba a la izquierda), así que la posición en la mesa es: mundo = Giro(q)·local + (x, y).
// El sitio bueno de todo el puzzle es x = y = 0 sin giro: un grupo que llega ahí queda fijo.

import { rng } from './cut';

// Giro de un cuarto de vuelta q (0..3) en el sentido de las agujas del reloj (y hacia abajo).
const rot = (q, x, y) => {
  switch (q & 3) {
    case 1: return [-y, x];
    case 2: return [-x, -y];
    case 3: return [y, -x];
    default: return [x, y];
  }
};

export const toWorld = (g, x, y) => {
  const [rx, ry] = rot(g.q, x, y);
  return [rx + g.x, ry + g.y];
};
export const toLocal = (g, x, y) => rot(4 - (g.q & 3), x - g.x, y - g.y);

/**
 * Partida nueva: cada pieza en su propio grupo, repartidas alrededor del marco del puzzle
 * (sin taparlo) y, si `rotate`, con un giro al azar.
 */
export const newBoard = ({ cols, rows, cw, ch, rotate, seed }) => {
  const r = rng((seed ^ 0x9e3779b9) >>> 0);
  const W = cols * cw; const H = rows * ch;
  const n = cols * rows;
  const step = Math.max(cw, ch) * 1.38;
  // Anillo alrededor del marco con sitio de sobra para todas las piezas.
  let m = (-(W + H) + Math.sqrt((W + H) ** 2 + 4 * n * step * step * 1.15)) / 4;
  m = Math.max(m, step * 1.1);
  let spots = [];
  for (let tries = 0; tries < 8 && spots.length < n; tries += 1) {
    spots = [];
    const gap = step * 0.35;
    for (let y = -m + step / 2; y < H + m - step / 2; y += step) {
      for (let x = -m + step / 2; x < W + m - step / 2; x += step) {
        const inside = x > -gap - step / 2 && x < W + gap + step / 2 && y > -gap - step / 2 && y < H + gap + step / 2;
        if (!inside) spots.push([x, y]);
      }
    }
    if (spots.length < n) m *= 1.15;
  }
  for (let i = spots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const jitter = step * 0.12;
  const groups = [];
  for (let i = 0; i < n; i += 1) {
    const col = i % cols; const row = Math.floor(i / cols);
    const q = rotate ? Math.floor(r() * 4) : 0;
    const [sx, sy] = spots[i];
    const px = sx + (r() - 0.5) * 2 * jitter;
    const py = sy + (r() - 0.5) * 2 * jitter;
    const [cx, cy] = rot(q, (col + 0.5) * cw, (row + 0.5) * ch);
    groups.push({ id: i, x: px - cx, y: py - cy, q, pieces: [i], locked: false });
  }
  return fromGroups({ cols, rows, cw, ch, groups, table: { x: -m, y: -m, w: W + 2 * m, h: H + 2 * m } });
};

const fromGroups = ({ cols, rows, cw, ch, groups, table }) => {
  const owner = new Int32Array(cols * rows);
  const byId = new Map();
  groups.forEach((g) => { byId.set(g.id, g); g.pieces.forEach((p) => { owner[p] = g.id; }); });
  return { cols, rows, cw, ch, table, byId, owner, order: groups.map((g) => g.id) };
};

/** Estado para guardar (JSON): grupos en orden de dibujo (el último, encima). */
export const serialize = (b) => ({
  table: b.table,
  groups: b.order.map((id) => {
    const g = b.byId.get(id);
    return [Math.round(g.x * 10) / 10, Math.round(g.y * 10) / 10, g.q, g.locked ? 1 : 0, g.pieces];
  }),
});

/** Vuelve a montar la mesa guardada; `null` si no encaja con la rejilla. */
export const restore = ({ cols, rows, cw, ch }, saved) => {
  try {
    const seen = new Set();
    const groups = saved.groups.map(([x, y, q, locked, pieces]) => {
      pieces.forEach((p) => { if (p < 0 || p >= cols * rows || seen.has(p)) throw new Error('pieza'); seen.add(p); });
      return { id: pieces[0], x, y, q: q & 3, locked: !!locked, pieces: pieces.slice() };
    });
    if (seen.size !== cols * rows) return null;
    return fromGroups({ cols, rows, cw, ch, groups, table: saved.table });
  } catch {
    return null;
  }
};

export const groupCount = (b) => b.order.length;
/** 0..1: cuánto está unido (1 = un solo grupo). */
export const progressOf = (b) => {
  const n = b.cols * b.rows;
  return n <= 1 ? 1 : (n - b.order.length) / (n - 1);
};
export const isDone = (b) => b.order.length === 1 && b.byId.get(b.order[0]).locked;

/** Sube un grupo encima de todos (los fijos se quedan abajo). */
export const bringToFront = (b, id) => {
  const i = b.order.indexOf(id);
  if (i < 0 || i === b.order.length - 1) return;
  b.order.splice(i, 1);
  b.order.push(id);
};

const sendToBack = (b, id) => {
  const i = b.order.indexOf(id);
  if (i > 0) { b.order.splice(i, 1); b.order.unshift(id); }
};

export const moveGroup = (b, id, dx, dy) => {
  const g = b.byId.get(id);
  g.x += dx; g.y += dy;
};

/** Gira un grupo un cuarto de vuelta alrededor del punto (cx, cy) de la mesa. */
export const rotateGroup = (b, id, cx, cy) => {
  const g = b.byId.get(id);
  const [nx, ny] = rot(1, g.x - cx, g.y - cy);
  g.q = (g.q + 1) & 3;
  g.x = nx + cx; g.y = ny + cy;
};

const merge = (b, from, into) => {
  const a = b.byId.get(from);
  const g = b.byId.get(into);
  g.pieces.push(...a.pieces);
  a.pieces.forEach((p) => { b.owner[p] = into; });
  b.byId.delete(from);
  b.order.splice(b.order.indexOf(from), 1);
};

/**
 * Suelta un grupo: se une a los grupos vecinos que estén en su sitio relativo (mismo giro y a menos
 * de `tol` píxeles) y, si queda sin giro cerca de su sitio en el marco, se fija.
 * Devuelve { id, joined, locked } (id del grupo resultante).
 */
export const dropGroup = (b, id, tol) => {
  let cur = id;
  let joined = 0;
  const { cols, rows } = b;
  for (let again = true; again;) {
    again = false;
    const g = b.byId.get(cur);
    for (const p of g.pieces) {
      const x = p % cols; const y = Math.floor(p / cols);
      const nbrs = [];
      if (x > 0) nbrs.push(p - 1);
      if (x < cols - 1) nbrs.push(p + 1);
      if (y > 0) nbrs.push(p - cols);
      if (y < rows - 1) nbrs.push(p + cols);
      const hit = nbrs.map((nb) => b.owner[nb]).find((oid) => {
        if (oid === cur) return false;
        const o = b.byId.get(oid);
        return o.q === g.q && Math.abs(o.x - g.x) < tol && Math.abs(o.y - g.y) < tol;
      });
      if (hit !== undefined) {
        // El grupo soltado encaja en el otro (que no se mueve).
        const o = b.byId.get(hit);
        const keep = o.locked || o.pieces.length >= g.pieces.length ? hit : cur;
        const other = keep === hit ? cur : hit;
        const k = b.byId.get(keep);
        if (keep === cur) { k.x = o.x; k.y = o.y; }
        merge(b, other, keep);
        cur = keep;
        joined += 1;
        again = true;
        break;
      }
    }
  }
  const g = b.byId.get(cur);
  let locked = false;
  if (!g.locked && g.q === 0 && Math.abs(g.x) < tol && Math.abs(g.y) < tol) {
    g.x = 0; g.y = 0; g.locked = true; locked = true;
  }
  if (g.locked) {
    // Todos los fijos son el mismo grupo (están en su sitio).
    b.order.slice().forEach((oid) => {
      if (oid !== cur && b.byId.get(oid)?.locked) merge(b, oid, cur);
    });
    sendToBack(b, cur);
  } else {
    bringToFront(b, cur);
  }
  // Un solo grupo: el puzzle está hecho; se coloca en el marco.
  if (b.order.length === 1 && !g.locked) {
    g.x = 0; g.y = 0; g.q = 0; g.locked = true; locked = true;
  }
  return { id: cur, joined, locked };
};
