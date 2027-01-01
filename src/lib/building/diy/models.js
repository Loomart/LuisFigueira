/**
 * Los 10 proyectos: con las medidas elegidas, cada función coloca las piezas (cm) y dice en qué fase del montaje
 * aparece cada una. De esas piezas salen los dibujos, la lista de corte y la compra, así que siempre coinciden.
 * `stage` = fase en la que aparece; `until` = fase en la que desaparece; `cut` = largo que hay que cortar;
 * `sheet` = [ancho, alto] que se corta de un tablero. Lo que no es una pieza (tornillos, arena…) va en `extras`.
 */
import { wall } from '../works.js';
import { box, disc, prism } from './geometry.js';

export const kit = () => {
  const parts = [];
  const add = (stage, mat, solid, o = {}) => { parts.push({ stage, mat, solid, ...o }); };
  return { parts, add };
};
export const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** Posiciones de n piezas de ancho w repartidas entre a y b, tocando los dos extremos. */
export const spread = (a, b, w, n) => seq(n, (i) => a + (n === 1 ? (b - a - w) / 2 : ((b - a - w) * i) / (n - 1)));
export const fit = (length, max, w) => Math.max(2, Math.ceil((length - w) / max) + 1);
export const boxes = (n, size) => Math.ceil(n / size) * size;
export const ceil = (v, step) => Math.round(Math.ceil(v / step - 1e-6) * step * 100) / 100;
export const ground = (k, x0, x1, y0, y1, h = 6) => k.add(0, 'grass', box(x0, y0, -h, x1 - x0, y1 - y0, h));
/** Suelo con un hueco: cuatro trozos alrededor. */
const pit = (k, stage, [x0, x1, y0, y1], [a, b, c, d], h) => {
  const o = { ground: true };
  k.add(0, 'grass', box(x0, y0, -h, x1 - x0, y1 - y0, h), { until: stage });
  k.add(stage, 'grass', box(x0, y0, -h, x1 - x0, c - y0, h), o); k.add(stage, 'grass', box(x0, d, -h, x1 - x0, y1 - d, h), o);
  k.add(stage, 'grass', box(x0, c, -h, a - x0, d - c, h), o); k.add(stage, 'grass', box(b, c, -h, x1 - b, d - c, h), o);
  k.add(stage, 'soil', box(a, c, -h - 1, b - a, d - c, 1), o);
};

/* ---------- 1. Caja nido ---------- */
const birdHouse = ({ hole }) => {
  const k = kit(); const r = hole / 20;
  k.add(1, 'board', box(0, 17, -5, 15, 2, 40), { cut: 40, name: 'back' });
  const side = (x) => k.add(1, 'board', prism('x', [[2, 0], [17, 0], [17, 24.67], [2, 19.67]], x, x + 2), { cut: 24.7, name: 'side' });
  k.add(1, 'board', box(2, 2, 0, 11, 15, 2), { cut: 15, name: 'floor', note: 'rip' });
  side(0); side(13);
  k.add(2, 'board', box(0, 0, 0, 15, 2, 19), { cut: 19, name: 'front' });
  k.add(2, 'dark', disc('y', [7.5, 12.5], r, -0.15, 0), { bare: true });
  k.add(3, 'board', prism('x', [[-5, 17.33], [17, 24.67], [17, 26.78], [-5, 19.44]], 0, 15), { cut: 23.2, name: 'roof', paint: 4 });
  k.add(3, 'rubber', prism('x', [[14, 25.83], [17, 26.83], [17, 27.1], [14, 26.1]], 0, 15));
  return { parts: k.parts, size: [15, 19, 40], extras: [['screws40', 16, 'u'], ['screws80', 2, 'u'], ['rubberStrip', 15, 'cm'], ['lasur', 0.25, 'L']] };
};

/* ---------- 2. Mesa de palets ---------- */
const pallet = (k, stage, z, paint) => {
  const wide = [14.5, 10, 14.5, 10, 14.5]; const o = { paint };
  [0, 32.75, 65.5].forEach((y) => k.add(stage, 'pallet', box(0, y, z, 120, 14.5, 2.2), o));
  [0, 52.75, 105.5].forEach((x) => {
    [0, 32.75, 65.5].forEach((y) => k.add(stage, 'pallet', box(x, y, z + 2.2, 14.5, 14.5, 7.8), o));
    k.add(stage, 'pallet', box(x, 0, z + 10, 14.5, 80, 2.2), o);
  });
  let y = 0;
  wide.forEach((w) => { k.add(stage, 'pallet', box(0, y, z + 12.2, 120, w, 2.2), o); y += w + 4.125; });
};
const palletTable = ({ layers, glass }) => {
  const k = kit(); const wheel = 10;
  ground(k, -25, 145, -25, 105, 2);
  for (let i = 0; i < layers; i += 1) pallet(k, i ? 2 : 1, wheel + i * 14.4, 4);
  [5, 105].forEach((x) => [5, 65].forEach((y) => {
    k.add(3, 'metal', box(x, y, 8.6, 10, 10, 1.4));
    k.add(3, 'rubber', disc('x', [y + 5, 4.3], 4.3, x + 3, x + 7));
  }));
  // Mientras no hay ruedas, los palets se dibujan apoyados en tacos.
  [5, 105].forEach((x) => [5, 65].forEach((y) => k.add(1, 'timber', box(x, y, 0, 10, 10, wheel), { until: 3 })));
  const top = wheel + layers * 14.4;
  if (glass) k.add(5, 'glass', box(0, 0, top, 120, 80, 0.8));
  return {
    parts: k.parts, size: [120, 80, Math.round(top + (glass ? 0.8 : 0))],
    extras: [['palletEur', layers, 'u'], ['casters', 4, 'u'], ['screws5x40', 16, 'u'], layers > 1 && ['plates', (layers - 1) * 6, 'u'], layers > 1 && ['screws4x35', (layers - 1) * 24, 'u'], ['sandpaper', 6 * layers, 'u'], ['varnish', ceil(0.3 * layers, 0.25), 'L'], glass && ['glassTop', 1, 'u'], glass && ['pads', 8, 'u']],
  };
};

/* ---------- 3. Banco de jardín ---------- */
const bench = ({ length: L }) => {
  const k = kit(); const D = 44; const p = 3; const frames = L > 150 ? 3 : 2;
  ground(k, -25, L + 25, -25, D + 25, 2);
  const xs = spread(15, L - 15, 9, frames);
  xs.forEach((x) => {
    [2, D - 11].forEach((y) => k.add(1, 'post', box(x, y, 0, 9, 9, 31.5), { cut: 31.5, name: 'leg', paint: 4 }));
    k.add(1, 'post', box(x, 0, 31.5, 9, D, 9), { cut: D, name: 'crossbar', paint: 4 });
  });
  const gap = xs[1] - xs[0] - 9;
  xs.slice(1).forEach((x) => k.add(2, 'batten', box(x - gap, (D - 4.5) / 2, 33.5, gap, 4.5, 7), { cut: gap, name: 'brace', paint: 4 }));
  spread(0, D, 14, p).forEach((y) => k.add(3, 'plank', box(0, y, 40.5, L, 14, 4.5), { cut: L, name: 'seat', paint: 4 }));
  return { parts: k.parts, size: [L, D, 45], extras: [['screws6x140', frames * 4, 'u'], ['screws6x80', frames * 6 + (frames - 1) * 4, 'u'], ['sandpaper', 4, 'u'], ['lasur', ceil((L / 100) * 0.3, 0.25), 'L'], ['rubberFeet', frames * 2, 'u']] };
};

/* ---------- 4. Bancal elevado ---------- */
const raisedBed = ({ length: L, width: W, rows }) => {
  const k = kit(); const H = rows * 14; const t = 4.5;
  ground(k, -30, L + 30, -30, W + 30, 3);
  const mid = L > 150 ? 1 : 0;
  spread(t, L - t, 9, 2 + mid).forEach((x) => [t, W - t - 9].forEach((y) => k.add(1, 'post', box(x, y, 0, 9, 9, H), { cut: H, name: 'post' })));
  for (let i = 0; i < rows; i += 1) {
    const s = i === 0 ? 1 : 2;
    [0, W - t].forEach((y) => k.add(s, 'plank', box(0, y, i * 14, L, t, 14), { cut: L, name: 'sideLong', paint: 3 }));
    [0, L - t].forEach((x) => k.add(s, 'plank', box(x, t, i * 14, t, W - 2 * t, 14), { cut: W - 2 * t, name: 'sideShort', paint: 3 }));
  }
  // El relleno se dibuja entre los postes para que no se crucen.
  const inner = (stage, mat, z, h, o) => k.add(stage, mat, box(t + 9, t, z, L - 2 * t - 18, W - 2 * t, h), o);
  if (!mid) inner(4, 'gravel', 0, 5); else k.add(4, 'gravel', box(t + 9, t + 9, 0, L - 2 * t - 18, W - 2 * t - 18, 5));
  const y0 = mid ? t + 9 : t; const d = W - 2 * y0;
  k.add(5, 'soil', box(t + 9, y0, 5, L - 2 * t - 18, d, H - 8));
  const cols = Math.max(2, Math.floor((L - 40) / 30)); const lines = Math.max(2, Math.floor((d - 10) / 25));
  spread(t + 15, L - t - 15, 8, cols).forEach((x) => spread(y0 + 6, W - y0 - 6, 8, lines).forEach((y) => k.add(6, 'plant', box(x, y, H - 3, 8, 8, 7), { bare: true })));
  const area = ((L - 2 * t) * (W - 2 * t)) / 1e4;
  return {
    parts: k.parts, size: [L, W, H], pitch: 42,
    extras: [['screws6x100', rows * (8 + mid * 4), 'u'], ['geotextile', ceil(area + (2 * (L + W) * H) / 1e4, 0.5), 'm2'], ['staples', 1, 'box'], ['gravel', ceil(area * 50, 5), 'L'], ['soilMix', ceil(area * (H - 8) * 10 * 1.15, 10), 'L'], ['lasur', ceil(((2 * (L + W) * H) / 1e4) * 0.2, 0.25), 'L']],
  };
};

/* ---------- 5. Estantería de taller ---------- */
const shelf = ({ length: L, depth: D, shelves }) => {
  const k = kit(); const H = 180; const t = 4.5;
  k.add(0, 'floor', box(-20, -30, -2, L + 40, D + 30, 2)); k.add(0, 'wall', box(-20, D, -2, L + 40, 6, H + 22), { backdrop: true });
  const zs = spread(12, H - 10, 7, shelves);
  [0, L - t].forEach((x) => {
    [0, D - 7].forEach((y) => k.add(1, 'batten', box(x, y, 0, t, 7, H), { cut: H, name: 'upright' }));
    zs.forEach((z) => k.add(1, 'batten', box(x, 7, z, t, D - 14, 7), { cut: D - 14, name: 'sideRail' }));
  });
  zs.forEach((z) => [0, D - t].forEach((y) => k.add(2, 'batten', box(t, y, z, L - 2 * t, t, 7), { cut: L - 2 * t, name: 'beam' })));
  zs.forEach((z) => k.add(3, 'sheet', box(t, 0, z + 7, L - 2 * t, D, 1.8), { sheet: [L - 2 * t, D], name: 'shelf' }));
  [t, L - t - 4].forEach((x) => k.add(4, 'metal', box(x, D - 0.3, H - 6, 4, 0.3, 5)));
  return { parts: k.parts, size: [L, D, H], extras: [['screws6x80', boxes(shelves * 16, 10), 'u'], ['screws4x35', boxes(shelves * 8, 10), 'u'], ['angles', 2, 'u'], ['plugs', 2, 'u'], ['sandpaper', 3, 'u']] };
};

/* ---------- 6. Caseta de perro ---------- */
export const DOG_SIZES = { s: [70, 55, 50], m: [95, 70, 68], l: [120, 85, 84] };
const dogHouse = ({ dog }) => {
  const [L, W, H] = DOG_SIZES[dog]; const k = kit(); const s = 1.8; const b = 7;
  ground(k, -30, L + 30, -30, W + 30, 3);
  [0, W - 4.5].forEach((y) => k.add(1, 'batten', box(0, y, 0, L, 4.5, b), { cut: L, name: 'frameLong' }));
  spread(0, L, 4.5, L > 100 ? 4 : 3).forEach((x) => k.add(1, 'batten', box(x, 4.5, 0, 4.5, W - 9, b), { cut: W - 9, name: 'frameShort' }));
  k.add(2, 'sheet', box(0, 0, b, L, W, s), { sheet: [L, W], name: 'floor' });
  const z = b + s; const back = H - Math.round(W * 0.15);
  const slope = (y) => z + H - ((H - back) * y) / W;
  const roofAngle = Math.hypot(W, H - back) / W;
  // Costados y trasera; el frente, con la puerta descentrada, sale de un solo tablero.
  const side = (x) => k.add(3, 'sheet', prism('x', [[s, z], [W - s, z], [W - s, slope(W - s)], [s, slope(s)]], x, x + s), { sheet: [W - 2 * s, H], name: 'side', paint: 5 });
  side(0); side(L - s);
  k.add(3, 'sheet', box(0, W - s, z, L, s, back), { sheet: [L, back], name: 'back', paint: 5 });
  const dw = Math.round(L * 0.36); const dh = Math.round(H * 0.72); const dx = 8; const lip = 8;
  k.add(3, 'sheet', box(0, 0, z, dx, s, H - 0.5), { sheet: [L, H], name: 'frontDoor', paint: 5 });
  k.add(3, 'sheet', box(dx + dw, 0, z, L - dx - dw, s, H - 0.5), { paint: 5 });
  k.add(3, 'sheet', box(dx, 0, z, dw, s, lip), { paint: 5 }); k.add(3, 'sheet', box(dx, 0, z + dh, dw, s, H - 0.5 - dh), { paint: 5 });
  const roof = (stage, mat, lift, t, o) => k.add(stage, mat, prism('x', [[-10, slope(-10) + lift], [W + 6, slope(W + 6) + lift], [W + 6, slope(W + 6) + lift + t], [-10, slope(-10) + lift + t]], -6, L + 6), o);
  roof(4, 'sheet', 0.1, s, { sheet: [L + 12, Math.ceil((W + 16) * roofAngle)], name: 'roof' }); roof(5, 'felt', 0.1 + s, 0.5);
  const inner = 2 * (L + W) - 30;
  return {
    parts: k.parts, size: [L, W, H + b + s],
    extras: [['battenSmall', Math.ceil(inner / 240 + 4 * (H / 240)), 'u'], ['screws6x100', 12, 'u'], ['screws4x35', boxes((2 * (L + W) * 4) / 15, 10), 'u'], ['felt', ceil(((L + 24) * (W + 28)) / 1e4, 0.5), 'm2'], ['feltNails', 40, 'u'], ['hinges', 2, 'u'], ['lasur', ceil(((2 * (L + W) * H) / 1e4) * 0.25, 0.25), 'L']],
    inside: [L - 2 * s, W - 2 * s], door: [dw, dh - lip],
  };
};

/* ---------- 7. Camino de losas ---------- */
const path = ({ length, columns }) => {
  const k = kit(); const L = length * 100; const shown = Math.min(L, 330); const W = columns * 41 - 1 + 2 * 5; const h = 18;
  // Se dibujan 3,3 m como mucho: el resto del camino es igual.
  pit(k, 1, [-10, shown + 10, -45, W + 45], [0, shown, 0, W], h);
  [-4, W + 3].forEach((y) => { [0, shown - 3].forEach((x) => k.add(0, 'timber', box(x, y - 1, 0, 3, 3, 22), { until: 5 })); k.add(0, 'string', box(3, y, 14, shown - 6, 1, 1), { until: 5 }); });
  k.add(2, 'gravel', box(0, 0, -18, shown, W, 10)); k.add(4, 'sand', box(0, 5, -8, shown, W - 10, 4));
  [0, W - 5].forEach((y) => k.add(3, 'kerb', box(0, y, -8, shown, 5, 8.6)));
  const rows = Math.floor((shown + 1) / 41);
  seq(rows, (i) => seq(columns, (c) => k.add(5, 'slab', box(i * 41, 5 + c * 41, -4, 40, 40, 4))));
  // En el paso 6 las juntas se ven llenas de arena.
  seq(rows - 1, (i) => k.add(6, 'sand', box(i * 41 + 40, 5, -4, 1, W - 10, 3.9))); seq(columns - 1, (c) => seq(rows, (i) => k.add(6, 'sand', box(i * 41, 45 + c * 41, -4, 40, 1, 3.9))));
  const m2 = (L * (W - 10)) / 1e4; const total = Math.ceil((L + 1) / 41) * columns;
  return {
    parts: k.parts, size: [L, W, 0], shown: shown < L ? shown : 0, pitch: 34,
    extras: [['slabs40', Math.ceil(total * 1.05), 'u'], ['kerbs', Math.ceil((2 * L) / 100), 'u'], ['gravelSub', ceil(((L * W * 10) / 1e6) * 1.25, 0.05), 'm3'], ['sandBed', ceil(((m2 * 4) / 100) * 1.2, 0.05), 'm3'], ['geotextile', ceil((L * (W + 20)) / 1e4, 0.5), 'm2'], ['jointSand', ceil(m2 * 4, 5), 'kg'], ['skip', ceil(((L * W * h) / 1e6) * 1.25, 0.05), 'm3']],
    mix: [['concrete', ((2 * L * 5 * 8) / 1e6) * 1.2]],
  };
};

/* ---------- Ladrillo: 24 × 11,5 × 7 cm con junta de 1 cm ---------- */
export const BRICK = { l: 24, w: 11.5, h: 7, joint: 1, course: 8 };
/** Ladrillos y m³ de mortero de una pared de medio pie, con un 10 % de más para roturas y pérdidas. */
export const brickwork = (m2) => {
  const w = wall({ length: m2, height: 1, brick: { l: BRICK.l, h: BRICK.h, t: BRICK.w }, joint: BRICK.joint, waste: 0.1 });
  return { bricks: w.bricks, mortar: w.mortar / 1000 };
};

/* ---------- 8. Barbacoa ---------- */
const barbecue = ({ bricks }) => {
  const k = kit(); const L = bricks * 25 - 1; const D = 74; const t = BRICK.w; const C = BRICK.course; const base = 10;
  ground(k, -50, L + 50, -50, D + 40, 4);
  k.add(1, 'timber', box(-12, -12, 0, L + 24, 2, base), { until: 3 }); k.add(1, 'timber', box(-12, D + 10, 0, L + 24, 2, base), { until: 3 });
  [-12, L + 10].forEach((x) => k.add(1, 'timber', box(x, -10, 0, 2, D + 20, base), { until: 3 }));
  k.add(1, 'concrete', box(-10, -10, 0, L + 20, D + 20, base));
  const z = (n) => base + n * C; const ring = (stage, a, b) => {
    const h = z(b) - z(a);
    k.add(stage, 'brick', box(0, D - t, z(a), L, t, h), { pat: { type: 'brick', off: base } });
    [0, L - t].forEach((x) => k.add(stage, 'brick', box(x, 0, z(a), t, D - t, h), { pat: { type: 'brick', off: base } }));
  };
  ring(3, 0, 4); ring(4, 4, 7);
  const ledge = (stage, n) => [t, L - t - 12.5].forEach((x) => seq(3, (i) => k.add(stage, 'brick', box(x, 3 + i * 20, z(n), 12.5, t, 7))));
  ledge(4, 6); ring(5, 7, 12); ledge(5, 8);
  const inner = L - 2 * t;
  k.add(6, 'metal', box(t + 1, 1, z(6) + 7, inner - 2, D - t - 2, 1.2));
  k.add(6, 'grill', box(t + 1, 1, z(8) + 7, inner - 2, D - t - 2, 1), { pat: { type: 'grid', step: 5, faces: 'top' } });
  const m2 = ((L + 2 * (D - t)) * 12 * C) / 1e4; const w = brickwork(m2);
  return {
    parts: k.parts, size: [L, D, base + 12 * C - 1],
    extras: [['brickSolid', w.bricks + 12, 'u'], ['mesh', ceil(((L + 20) * (D + 20)) / 1e4, 0.5), 'm2'], ['formwork', ceil((2 * (L + D + 40)) / 100, 0.5), 'm'], ['tray', 1, 'u'], ['grill', 1, 'u']],
    mix: [['concrete', ((L + 20) * (D + 20) * base * 1.1) / 1e6], ['mortar', w.mortar]], inner: [inner - 2, D - t - 2],
  };
};

/* ---------- 9. Casita de madera ---------- */
const woodHouse = ({ length: L, width: W }) => {
  const k = kit(); const H = 125; const a = 4.5; const d = 7; const base = 19;
  ground(k, -45, L + 45, -45, W + 45, 4);
  const nx = L > 170 ? 3 : 2; const ny = W > 140 ? 3 : 2;
  spread(0, L, 20, nx).forEach((x) => spread(0, W, 20, ny).forEach((y) => k.add(1, 'concrete', box(x, y, 0, 20, 20, 10))));
  [0, W - a].forEach((y) => k.add(2, 'batten', box(0, y, 10, L, a, d), { cut: L, name: 'frameLong' }));
  spread(0, L, a, fit(L, 40, a)).forEach((x) => k.add(2, 'batten', box(x, a, 10, a, W - 2 * a, d), { cut: W - 2 * a, name: 'joist' }));
  const planks = { type: 'plank', step: 11.5 };
  k.add(3, 'cladding', box(0, 0, 17, L, W, 2), { pat: { ...planks, dir: 'h', faces: 'top' } });
  // Paredes: canto abajo y arriba, y montantes entre medias.
  const top = base + H; const stud = H - 2 * a; const door = { x: 16.5, w: 55, h: 105 };
  const wx = Math.round((door.x + door.w + a + L - a - 40) / 2); const win = { x: wx, w: 40, z: base + 60, h: 35 };
  const B = (...args) => k.add(4, 'batten', ...args);
  const studs = (list, y) => list.forEach((x) => B(box(x, y, base + a, a, d, stud), { cut: stud, name: 'stud' }));
  B(box(0, 0, base, door.x, d, a), { cut: door.x, name: 'plate' }); B(box(door.x + door.w, 0, base, L - door.x - door.w, d, a), { cut: L - door.x - door.w, name: 'plate' });
  [0, W - d].forEach((y) => B(box(0, y, top - a, L, d, a), { cut: L, name: 'plate' })); B(box(0, W - d, base, L, d, a), { cut: L, name: 'plate' });
  studs([0, door.x - a, door.x + door.w, win.x - a, win.x + win.w, L - a], 0); studs(spread(0, L, a, fit(L, 60, a)), W - d);
  B(box(door.x, 0, base + door.h, door.w, d, a), { cut: door.w, name: 'header' });
  [win.z - a, win.z + win.h].forEach((z) => B(box(win.x, 0, z, win.w, d, a), { cut: win.w, name: 'header' }));
  const S = W - 2 * d;
  [0, L - d].forEach((x) => {
    [base, top - a].forEach((z) => B(box(x, d, z, d, S, a), { cut: S, name: 'plateSide' }));
    spread(d, W - d, a, fit(S, 60, a)).forEach((y) => B(box(x, y, base + a, d, a, stud), { cut: stud, name: 'stud' }));
  });
  // Cubierta a dos aguas, con la cumbrera a lo largo.
  const pitch = 0.7; const cos = 1 / Math.hypot(1, pitch); const v = d / cos; const mid = W / 2; const peak = top + mid * pitch;
  const clad = { pat: { ...planks, dir: 'h', off: base - 2 }, paint: 7 };
  const C = (solid) => k.add(5, 'cladding', solid, clad); const hi = top - 1.5;
  C(box(0, -2, base - 2, door.x, 2, hi - base + 2)); C(box(door.x, -2, base + door.h, door.w, 2, hi - base - door.h));
  C(box(door.x + door.w, -2, base - 2, win.x - door.x - door.w, 2, hi - base + 2)); C(box(win.x + win.w, -2, base - 2, L - win.x - win.w, 2, hi - base + 2));
  C(box(win.x, -2, base - 2, win.w, 2, win.z - base + 2)); C(box(win.x, -2, win.z + win.h, win.w, 2, hi - win.z - win.h));
  C(box(0, W, base - 2, L, 2, hi - base + 2));
  const gable = [[0, base - 2], [0, top + v], [mid, peak + v], [W, top + v], [W, base - 2]];
  C(prism('x', gable, -2, 0)); C(prism('x', gable, L, L + 2));
  const ridge = peak + v; k.add(6, 'plank', box(0, mid - 2.25, ridge - 14 - 1.6, L, 4.5, 14), { cut: L, name: 'ridge' });
  const over = 10; const rafter = Math.round(((mid - 2.25 + over) / cos) * 10) / 10;
  const xs = spread(0, L, a, fit(L, 60, a));
  xs.forEach((x) => [1, -1].forEach((s) => {
    const y = (q) => (s === 1 ? q : W - q); const z = (q) => top + q * pitch;
    k.add(6, 'batten', prism('x', [[y(-over), z(-over)], [y(mid - 2.25), z(mid - 2.25)], [y(mid - 2.25), z(mid - 2.25) + v], [y(-over), z(-over) + v]], x, x + a), { cut: rafter, name: 'rafter' });
  }));
  const deck = (stage, mat, lift, t, o) => [1, -1].forEach((s) => {
    const y = (q) => (s === 1 ? q : W - q); const z = (q) => top + v + lift + q * pitch; const e = over + 2;
    k.add(stage, mat, prism('x', [[y(-e), z(-e)], [y(mid), z(mid)], [y(mid), z(mid) + t / cos], [y(-e), z(-e) + t / cos]], -12, L + 12), o);
  });
  deck(6, 'cladding', 0.05, 2, { pat: { ...planks, dir: 'h', step: 11.5 * cos } }); deck(7, 'felt', 2.6, 0.5, { pat: { type: 'grid', step: 16 } });
  const walls = (2 * (L + W) * H + 2 * mid * mid * pitch - door.w * door.h - win.w * win.h) / 1e4; const roof = (2 * (L + 24) * (mid + 12)) / cos / 1e4;
  const clads = (m2) => Math.ceil((m2 / 0.115 / 2.4) * 1.12);
  return {
    parts: k.parts, size: [L, W, Math.round(ridge + 2 / cos)],
    extras: [['blocks20', nx * ny, 'u'], ['claddingBoard', clads((L * W) / 1e4) + clads(walls) + clads(roof), 'u'], ['screws6x100', boxes(k.parts.filter((p) => p.cut).length * 3, 50), 'u'], ['screws4x45', boxes(((L * W) / 1e4 + walls + roof) * 35, 100), 'u'], ['gravel', ceil(nx * ny * 8, 10), 'L'], ['geotextile', ceil(((L + 20) * (W + 20)) / 1e4, 0.5), 'm2'], ['shingles', ceil(roof * 1.1, 0.5), 'm2'], ['feltNails', boxes(roof * 50, 50), 'u'], ['angles', xs.length * 2 + 8, 'u'], ['paintToy', ceil(walls * 2 * 0.1, 0.25), 'L']],
    door, win,
  };
};

/* ---------- 10. Caseta de ladrillo ---------- */
const brickHouse = ({ length: L, width: W }) => {
  const k = kit(); const t = BRICK.w; const C = BRICK.course; const z0 = 5;
  const e = 10; const deep = 25; const Hf = 27 * C; const Hb = 24 * C;
  pit(k, 1, [-60, L + 60, -60, W + 50], [-e, L + e, -e, W + e], deep);
  [[-25, -25], [L + 25, -25], [-25, W + 25], [L + 25, W + 25]].forEach(([x, y]) => k.add(1, 'timber', box(x - 2, y - 2, 0, 4, 4, 30), { until: 4 }));
  [-25, W + 25].forEach((y) => k.add(1, 'string', box(-23, y - 0.3, 22, L + 46, 0.6, 0.6), { until: 4 })); [-25, L + 25].forEach((x) => k.add(1, 'string', box(x - 0.3, -23, 22, 0.6, W + 46, 0.6), { until: 4 }));
  k.add(2, 'gravel', box(-e, -e, -25, L + 2 * e, W + 2 * e, 15));
  k.add(3, 'mesh', box(-e + 4, -e + 4, -5, L + 2 * e - 8, W + 2 * e - 8, 0.6), { until: 4, pat: { type: 'grid', step: 15, faces: 'top' } });
  [-e - 2, W + e].forEach((y) => k.add(3, 'timber', box(-e - 2, y, 0, L + 2 * e + 4, 2, z0), { until: 5 })); [-e - 2, L + e].forEach((x) => k.add(3, 'timber', box(x, -e, 0, 2, W + 2 * e, z0), { until: 5 }));
  k.add(4, 'concrete', box(-e, -e, -10, L + 2 * e, W + 2 * e, 10 + z0));
  const pat = { pat: { type: 'brick', off: z0 }, paint: 99 };
  const run = (stage, x, y, w, d, a, b) => { if (w > 0.1 && b > a) k.add(stage, 'brick', box(x, y, z0 + a, w, d, b - a), pat); };
  const door = { x: 25, w: 80, h: 25 * C }; const S = W - 2 * t; const win = { y: t + (S - 60) / 2, w: 60, a: 13 * C, b: 21 * C };
  const pier = L > 250;
  const band = (stage, a, b) => {
    run(stage, 0, 0, door.x, t, a, b); run(stage, door.x + door.w, 0, L - door.x - door.w, t, a, b);
    run(stage, 0, W - t, L, t, a, Math.min(b, Hb)); run(stage, 0, t, t, S, a, Math.min(b, 22 * C));
    if (pier) run(stage, L / 2 - 12, W - 2 * t, 24, t, a, Math.min(b, 22 * C));
    const lo = Math.min(b, win.a); run(stage, L - t, t, t, S, a, lo);
    const m = [Math.max(a, win.a), Math.min(b, win.b)];
    run(stage, L - t, t, t, win.y - t, ...m); run(stage, L - t, win.y + win.w, t, W - t - win.y - win.w, ...m);
  };
  band(6, 0, 4 * C); band(7, 4 * C, 25 * C);
  const lintel = (x, y, w, d, a) => k.add(8, 'concrete', box(x, y, z0 + a, w, d, C));
  lintel(door.x - 20, 0, door.w + 40, t, door.h); run(8, 0, 0, door.x - 20, t, door.h, door.h + C); run(8, door.x + door.w + 20, 0, L - door.x - door.w - 20, t, door.h, door.h + C); run(8, 0, 0, L, t, door.h + C, Hf);
  lintel(L - t, win.y - 15, t, win.w + 30, win.b); run(8, L - t, t, t, win.y - 15 - t, win.b, 22 * C); run(8, L - t, win.y + win.w + 15, t, W - t - win.y - win.w - 15, win.b, 22 * C);
  // Cubierta a un agua, hacia atrás: los costados se rematan con la pendiente.
  const fall = (Hf - Hb) / (W - t); const line = (y) => z0 + Hf - fall * (y - t);
  const edge = (y) => Math.min(line(y), z0 + Hf);
  [0, L - t].forEach((x) => k.add(8, 'brick', prism('x', [[t, z0 + 22 * C], [W - t, z0 + 22 * C], [W - t, edge(W - t)], [t, edge(t)]], x, x + t), pat));
  const len = Math.hypot(1, fall); const v = 14 * len; const f = 15; const r = 20;
  const xs = spread(0, L, a45, fit(L, 60, a45));
  xs.forEach((x) => k.add(9, 'plank', prism('x', [[-f, line(-f)], [W + r, line(W + r)], [W + r, line(W + r) + v], [-f, line(-f) + v]], x, x + a45), { cut: Math.round((W + f + r) * len * 10) / 10, name: 'rafter' }));
  const gap = xs[1] - xs[0] - a45;
  xs.slice(1).forEach((x) => [2, W - 6].forEach((y) => k.add(9, 'plank', box(x - gap, y, line(y) + 0.1, gap, a45, 14 - 1), { cut: gap, name: 'blocking' })));
  const ends = [-20, W + 25]; const roofZ = (y) => line(y) + v + 0.1;
  k.add(10, 'panel', prism('x', [[ends[0], roofZ(ends[0])], [ends[1], roofZ(ends[1])], [ends[1], roofZ(ends[1]) + 3], [ends[0], roofZ(ends[0]) + 3]], -12, L + 12), { pat: { type: 'plank', step: 25, dir: 'v', faces: 'top' } });
  k.add(11, 'door', box(door.x, 3, z0, door.w, 4, door.h), { pat: { type: 'plank', step: 12, dir: 'v' } });
  k.add(11, 'glass', box(L - 7, win.y, z0 + win.a, 4, win.w, win.b - win.a));
  const m2 = (L * Hf + L * Hb + 2 * S * ((Hf + Hb) / 2) - door.w * door.h - win.w * (win.b - win.a) + (pier ? 24 * 22 * C : 0)) / 1e4;
  const w = brickwork(m2); const slab = (L + 2 * e) * (W + 2 * e);
  return {
    parts: k.parts, size: [L, W, Math.round(z0 + Hf + v + 3)],
    extras: [['brickPerf', w.bricks, 'u'], ['gravelSub', ceil(((slab * 15) / 1e6) * 1.25, 0.05), 'm3'], ['dpm', ceil((slab * 1.25) / 1e4, 0.5), 'm2'], ['mesh', ceil((slab * 1.1) / 1e4, 0.5), 'm2'], ['spacers', Math.ceil((slab / 1e4) * 4), 'u'], ['formwork', ceil((2 * (L + W + 4 * e)) / 100, 0.5), 'm'], ['lintelDoor', 1, 'u'], ['lintelWindow', 1, 'u'], ['doorSet', 1, 'u'], ['windowSet', 1, 'u'], ['roofPanel', ceil(((L + 24) * (ends[1] - ends[0]) * len) / 1e4, 0.5), 'm2'], ['roofScrews', boxes(xs.length * 5, 10), 'u'], ['angles', xs.length * 2, 'u'], ['anchors', xs.length * 2, 'u'], ['skip', ceil(((slab * deep) / 1e6) * 1.25, 0.05), 'm3']],
    mix: [['concrete', ((slab * 15) / 1e6) * 1.1], ['mortar', w.mortar]], wallM2: m2,
  };
};
const a45 = 4.5;

export const MODELS = { birdHouse, palletTable, bench, raisedBed, shelf, dogHouse, path, barbecue, woodHouse, brickHouse };
