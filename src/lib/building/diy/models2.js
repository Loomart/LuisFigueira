/**
 * Diez proyectos más, con las mismas reglas que models.js: cada función coloca las piezas (cm) y dice en qué fase
 * aparece cada una; de ahí salen los dibujos, los cortes y la compra. Las piezas pueden tocarse, nunca cruzarse.
 */
import { box, disc, prism } from './geometry.js';
import { BRICK, boxes, brickwork, ceil, fit, ground, kit, seq, spread } from './models.js';

const R2 = Math.SQRT2;
const r1 = (v) => Math.round(v * 10) / 10;
/** Posiciones intermedias de un reparto: sin la primera ni la última. */
const between = (a, b, w, n) => spread(a, b, w, n).slice(1, -1);

/* ---------- 11. Jardinera de madera ---------- */
const planter = ({ length: L, rows }) => {
  const k = kit(); const W = 40; const t = 4.5; const up = 10; const H = rows * 14;
  ground(k, -25, L + 25, -25, W + 25, 2);
  [t, L - 2 * t].forEach((x) => [t, W - t - 7].forEach((y) => k.add(1, 'batten', box(x, y, 0, t, 7, up + H), { cut: up + H, name: 'leg', paint: 4 })));
  for (let i = 0; i < rows; i += 1) {
    [0, W - t].forEach((y) => k.add(1, 'plank', box(0, y, up + i * 14, L, t, 14), { cut: L, name: 'sideLong', paint: 4 }));
    [0, L - t].forEach((x) => k.add(2, 'plank', box(x, t, up + i * 14, t, W - 2 * t, 14), { cut: W - 2 * t, name: 'sideShort', paint: 4 }));
  }
  [t, W - 2 * t].forEach((y) => k.add(3, 'batten', box(2 * t, y, up, L - 4 * t, t, 7), { cut: L - 4 * t, name: 'cleat' }));
  const n = Math.floor((L - 4 * t) / 15.5);
  spread(2 * t, L - 2 * t, 15, n).forEach((x) => k.add(3, 'board', box(x, t, up + 7, 15, W - 2 * t, 2), { cut: W - 2 * t, name: 'bottom' }));
  const z = up + 9; const inner = [L - 4 * t, W - 2 * t];
  k.add(4, 'fabric', box(2 * t, t, z, inner[0], inner[1], 0.3));
  const soil = H - 9.3 - 3;
  k.add(5, 'soil', box(2 * t, t, z + 0.3, inner[0], inner[1], soil));
  spread(2 * t + 6, L - 2 * t - 6, 8, Math.max(2, Math.floor(L / 25))).forEach((x) => k.add(5, 'plant', box(x, (W - 8) / 2, z + 0.3 + soil, 8, 8, 9), { bare: true }));
  const walls = (2 * (L + W) * H) / 1e4;
  return {
    parts: k.parts, size: [L, W, up + H],
    extras: [['screws6x80', boxes(rows * 16 + Math.ceil(L / 30) * 2, 10), 'u'], ['screws4x45', boxes(n * 4, 10), 'u'], ['geotextile', ceil((inner[0] * inner[1]) / 1e4 + walls, 0.5), 'm2'], ['staples', 1, 'box'], ['soilMix', ceil((inner[0] * inner[1] * soil) / 1000 * 1.15, 5), 'L'], ['lasur', ceil(walls * 0.25, 0.25), 'L'], ['rubberFeet', 4, 'u']],
  };
};

/* ---------- 12. Banco de trabajo ---------- */
const workbench = ({ length: L, depth: D }) => {
  const k = kit(); const s = 1.8; const H = 90 - s; const t = 4.5;
  k.add(0, 'floor', box(-25, -25, -2, L + 50, D + 50, 2));
  [0, L - 9].forEach((x) => [0, D - 9].forEach((y) => k.add(1, 'post', box(x, y, 0, 9, 9, H), { cut: H, name: 'leg' })));
  const mids = between(9, L - 9, t, fit(L - 18, 60, t));
  [15, H - 7].forEach((z) => {
    [0, L - t].forEach((x) => k.add(1, 'batten', box(x, 9, z, t, D - 18, 7), { cut: D - 18, name: 'sideRail' }));
    [0, D - t].forEach((y) => k.add(2, 'batten', box(9, y, z, L - 18, t, 7), { cut: L - 18, name: 'beam' }));
    mids.forEach((x) => k.add(3, 'batten', box(x, t, z, t, D - 2 * t, 7), { cut: D - 2 * t, name: 'crossbar' }));
  });
  k.add(4, 'sheet', box(9, 0, 22, L - 18, D, s), { sheet: [L - 18, D], name: 'shelf' });
  k.add(5, 'sheet', box(0, 0, H, L, D, s), { sheet: [L, D], name: 'top' });
  return {
    parts: k.parts, size: [L, D, 90],
    extras: [['screws6x100', boxes(32 + mids.length * 8, 10), 'u'], ['screws4x45', boxes(Math.ceil((4 * L + 4 * D) / 20), 10), 'u'], ['sandpaper', 3, 'u'], ['varnish', ceil(((L * D) / 1e4) * 0.3, 0.25), 'L']],
  };
};

/* ---------- 13. Compostador ---------- */
const compostBin = ({ size: S, slats }) => {
  const k = kit(); const H = slats * 17 - 2;
  ground(k, -30, S + 30, -30, S + 30, 3);
  [0, S - 9].forEach((x) => [0, S - 9].forEach((y) => k.add(1, 'post', box(x, y, 0, 9, 9, H), { cut: H, name: 'post' })));
  for (let i = 0; i < slats; i += 1) {
    [-2, S].forEach((x) => k.add(1, 'board', box(x, 0, i * 17, 2, S, 15), { cut: S, name: 'sideSlat' }));
    k.add(2, 'board', box(-2, S, i * 17, S + 4, 2, 15), { cut: S + 4, name: 'backSlat' });
    k.add(3, 'board', box(0, -2, i * 17, S, 2, 15), { cut: S, name: 'frontSlat' });
  }
  const fill = Math.round(H * 0.55);
  k.add(4, 'soil', box(9, 0.5, 0, S - 18, S - 1, fill)); k.add(4, 'plant', box(9, 0.5, fill, S - 18, S - 1, 5), { bare: true });
  return {
    parts: k.parts, size: [S, S, H], litres: Math.round((S * S * H) / 1000 / 10) * 10,
    extras: [['screws4x45', boxes(slats * 16, 10), 'u'], ['wireMesh', ceil((S * S) / 1e4, 0.5), 'm2'], ['staples', 1, 'box']],
  };
};

/* ---------- 14. Leñero ---------- */
const logStore = ({ length: L }) => {
  const k = kit(); const D = 40; const b = 4; const t = 4.5; const hf = 160; const hb = 145;
  ground(k, -35, L + 35, -35, D + 35, 2);
  const s = (hf - hb) / (D - 9); const hyp = Math.hypot(1, s); const v = 7 * hyp;
  const line = (y) => b + hf + (9 - y) * s;
  const slope = (y0, y1, lift, h) => [[y0, line(y0) + lift], [y1, line(y1) + lift], [y1, line(y1) + lift + h], [y0, line(y0) + lift + h]];
  [0, L - 9].forEach((x) => {
    k.add(1, 'slab', box(x - 15.5, 0, 0, 40, 40, b));
    k.add(1, 'post', box(x, 0, b, 9, 9, hf), { cut: hf, name: 'postFront', paint: 5 });
    k.add(1, 'post', box(x, D - 9, b, 9, 9, hb), { cut: hb, name: 'postBack', paint: 5 });
    k.add(1, 'batten', box(x + 2.25, 9, b + 10, t, D - 18, 7), { cut: D - 18, name: 'sideRail', paint: 5 });
    k.add(1, 'batten', prism('x', slope(-8, D + 8, 0, v), x + 2.25, x + 6.75), { cut: r1((D + 16) * hyp), name: 'rafter', paint: 5 });
  });
  [0, D - t].forEach((y) => k.add(2, 'plank', box(9, y, b + 10, L - 18, t, 14), { cut: L - 18, name: 'beam', paint: 5 }));
  k.add(2, 'batten', box(9, D - t, b + 110, L - 18, t, 7), { cut: L - 18, name: 'backRail', paint: 5 });
  spread(9, L - 9, 7, fit(L - 18, 30, 7)).forEach((x) => k.add(3, 'batten', box(x, 0, b + 24, 7, D, t), { cut: D, name: 'slat' }));
  [-6, D - 1].forEach((y) => k.add(4, 'batten', prism('x', slope(y, y + 7, v, t * hyp), -10, L + 10), { cut: L + 20, name: 'purlin', paint: 5 }));
  const lift = v + t * hyp + 0.05; const roofD = Math.ceil((D + 24) * hyp);
  k.add(4, 'sheet', prism('x', slope(-16, D + 8, lift, 1.8 * hyp), -14, L + 14), { sheet: [L + 28, roofD], name: 'roof' });
  k.add(5, 'felt', prism('x', slope(-16, D + 8, lift + 1.8 * hyp + 0.05, 0.5), -14, L + 14));
  // Leña: troncos de 14 cm apilados al tresbolillo.
  const r = 7; const cols = Math.floor((L - 18) / 14);
  seq(4, (row) => seq(cols - (row % 2), (i) => k.add(6, 'log', disc('y', [9 + r + (row % 2) * r + i * 14 + (L - 18 - cols * 14) / 2, b + 28.5 + r + row * 12.2], r, 3, D - 3), { bare: true })));
  const roof = ((L + 28) * roofD) / 1e4;
  return {
    parts: k.parts, size: [L, D, Math.round(line(-16) + lift + 2.5)], stere: r1(((L - 18) * 33 * 110) / 1e6),
    extras: [['slabs40', 2, 'u'], ['screws6x100', boxes(40 + fit(L - 18, 30, 7) * 4, 10), 'u'], ['screws4x45', boxes(Math.ceil((2 * (L + 28)) / 20), 10), 'u'], ['felt', ceil(roof * 1.15, 0.5), 'm2'], ['feltNails', boxes(roof * 40, 10), 'u'], ['lasur', ceil((L / 100) * 0.4, 0.25), 'L']],
  };
};

/* ---------- 15. Mesa de jardín ---------- */
const gardenTable = ({ length: L }) => {
  const k = kit(); const p = 6; const W = p * 14 + (p - 1); const h = 70.5; const t = 4.5;
  ground(k, -30, L + 30, -30, W + 30, 2);
  [10, L - 19].forEach((x) => [6, W - 15].forEach((y) => k.add(1, 'post', box(x, y, 0, 9, 9, h), { cut: h, name: 'leg', paint: 5 })));
  [10, L - 10 - t].forEach((x) => k.add(1, 'batten', box(x, 15, h - 7, t, W - 30, 7), { cut: W - 30, name: 'sideRail', paint: 5 }));
  [6, W - 6 - t].forEach((y) => k.add(2, 'batten', box(19, y, h - 7, L - 38, t, 7), { cut: L - 38, name: 'beam', paint: 5 }));
  const mids = between(19, L - 19, t, fit(L - 38, 60, t));
  mids.forEach((x) => k.add(3, 'batten', box(x, 6 + t, h - 7, t, W - 12 - 2 * t, 7), { cut: W - 12 - 2 * t, name: 'crossbar', paint: 5 }));
  spread(0, W, 14, p).forEach((y) => k.add(4, 'plank', box(0, y, h, L, 14, t), { cut: L, name: 'top', paint: 5 }));
  return {
    parts: k.parts, size: [L, W, 75], seats: L >= 180 ? 8 : 6,
    extras: [['screws6x140', 8, 'u'], ['screws6x80', boxes(16 + mids.length * 4 + p * (mids.length + 2) * 2, 10), 'u'], ['sandpaper', 6, 'u'], ['lasur', ceil(((L * W) / 1e4) * 0.5, 0.25), 'L'], ['rubberFeet', 4, 'u']],
  };
};

/* ---------- 16. Sofá de palets ---------- */
/** Un europalet (120 × 80 × 14,4) tumbado o, con `up`, de pie con las tablas mirando al frente. */
const pallet = (k, stage, [ox, oy, oz], up, o) => {
  const put = (x, y, z, w, d, h) => k.add(stage, 'pallet', up ? box(ox + x, oy + 14.4 - z - h, oz + y, w, h, d) : box(ox + x, oy + y, oz + z, w, d, h), o);
  [0, 32.75, 65.5].forEach((y) => put(0, y, 0, 120, 14.5, 2.2));
  [0, 52.75, 105.5].forEach((x) => { [0, 32.75, 65.5].forEach((y) => put(x, y, 2.2, 14.5, 14.5, 7.8)); put(x, 0, 10, 14.5, 80, 2.2); });
  let y = 0;
  [14.5, 10, 14.5, 10, 14.5].forEach((w) => { put(0, y, 12.2, 120, w, 2.2); y += w + 4.125; });
};
const palletSofa = ({ pallets: n }) => {
  const k = kit(); const seat = 28.8; const o = { paint: 4 };
  k.add(0, 'floor', box(-30, -40, -2, n * 120 + 60, 165, 2));
  seq(n, (i) => { pallet(k, 1, [i * 120, 0, 0], false, o); pallet(k, 2, [i * 120, 0, 14.4], false, o); pallet(k, 3, [i * 120, 80, 0], true, o); });
  seq(n * 2, (j) => { k.add(5, 'cushion', box(j * 60, 0, seat, 60, 68, 12)); k.add(5, 'cushion', box(j * 60, 68, seat, 60, 12, 45)); });
  const plates = n * 8 + (n - 1) * 4;
  return {
    parts: k.parts, size: [n * 120, 94, 80],
    extras: [['palletEur', n * 3, 'u'], ['plates', plates, 'u'], ['screws4x35', boxes(plates * 4, 10), 'u'], ['sandpaper', n * 12, 'u'], ['varnish', ceil(n * 0.9, 0.25), 'L'], ['seatCushion', n * 2, 'u'], ['backCushion', n * 2, 'u'], ['rubberFeet', n * 6, 'u']],
  };
};

/* ---------- 17. Arenero ---------- */
const sandbox = ({ size: S }) => {
  const k = kit(); const t = 4.5; const H = 28; const deep = 18;
  ground(k, -30, S + 30, -30, S + 30, 3);
  [t, S - 2 * t].forEach((x) => [t, S - t - 7].forEach((y) => k.add(1, 'batten', box(x, y, 0, t, 7, H), { cut: H, name: 'corner' })));
  for (let i = 0; i < 2; i += 1) {
    [0, S - t].forEach((y) => k.add(i + 1, 'plank', box(0, y, i * 14, S, t, 14), { cut: S, name: 'sideLong', paint: 4 }));
    [0, S - t].forEach((x) => k.add(i + 1, 'plank', box(x, t, i * 14, t, S - 2 * t, 14), { cut: S - 2 * t, name: 'sideShort', paint: 4 }));
  }
  const c = 45; const q = c - 14 * R2;
  [0, 1].forEach((a) => [0, 1].forEach((bb) => {
    const f = ([x, y]) => [a ? S - x : x, bb ? S - y : y];
    k.add(3, 'plank', prism('z', [[0, c], [c, 0], [q, 0], [0, q]].map(f), H, H + t), { cut: r1(c * R2), name: 'cornerSeat', paint: 4 });
  }));
  k.add(4, 'fabric', box(2 * t, t, 0, S - 4 * t, S - 2 * t, 0.3));
  k.add(5, 'sand', box(2 * t, t, 0.3, S - 4 * t, S - 2 * t, deep));
  [t, S - 2 * t].forEach((x) => k.add(5, 'sand', box(x, t + 7, 0, t, S - 2 * t - 14, deep + 0.3)));
  const area = (S - 2 * t) ** 2 / 1e4;
  return {
    parts: k.parts, size: [S, S, H + t], pitch: 38,
    extras: [['screws6x80', boxes(32 + 16, 10), 'u'], ['geotextile', ceil(area * 1.2, 0.5), 'm2'], ['staples', 1, 'box'], ['playSand', ceil(area * (deep / 100) * 1500, 25), 'kg'], ['sandpaper', 6, 'u'], ['lasur', ceil(((4 * S * H * 2) / 1e4) * 0.12, 0.25), 'L'], ['cover', 1, 'u']],
  };
};

/* ---------- 18. Jardinera de ladrillo ---------- */
const brickPlanter = ({ bricks, courses }) => {
  const k = kit(); const L = bricks * 25 - 1; const D = 74; const t = BRICK.w; const C = BRICK.course; const base = 10; const e = 6.75; const f = 25;
  ground(k, -45, L + 45, -45, D + 45, 4);
  const hole = [f - e, f - e, L + 2 * e - 2 * f, D + 2 * e - 2 * f]; // x, y, ancho, fondo del hueco del cimiento
  const T = (solid) => k.add(1, 'timber', solid, { until: 3 });
  T(box(-e - 2, -e - 2, 0, L + 2 * e + 4, 2, base)); T(box(-e - 2, D + e, 0, L + 2 * e + 4, 2, base));
  [-e - 2, L + e].forEach((x) => T(box(x, -e, 0, 2, D + 2 * e, base)));
  T(box(hole[0], hole[1], 0, hole[2], 2, base)); T(box(hole[0], hole[1] + hole[3] - 2, 0, hole[2], 2, base));
  [hole[0], hole[0] + hole[2] - 2].forEach((x) => T(box(x, hole[1] + 2, 0, 2, hole[3] - 4, base)));
  [-e, D + e - f].forEach((y) => k.add(2, 'concrete', box(-e, y, 0, L + 2 * e, f, base)));
  [-e, L + e - f].forEach((x) => k.add(2, 'concrete', box(x, hole[1], 0, f, hole[3], base)));
  const z = (n) => base + n * C; const pat = { pat: { type: 'brick', off: base } };
  const ring = (stage, a, b) => {
    const h = z(b) - z(a);
    [0, D - t].forEach((y) => k.add(stage, 'brick', box(0, y, z(a), L, t, h), pat));
    [0, L - t].forEach((x) => k.add(stage, 'brick', box(x, t, z(a), t, D - 2 * t, h), pat));
  };
  ring(3, 0, 1); ring(4, 1, courses);
  const inner = [L - 2 * t, D - 2 * t]; const drain = 8;
  k.add(5, 'gravel', box(hole[0], hole[1], 0, hole[2], hole[3], base)); k.add(5, 'gravel', box(t, t, base, inner[0], inner[1], drain));
  k.add(5, 'fabric', box(t, t, base + drain, inner[0], inner[1], 0.3));
  const soil = courses * C - 1 - drain - 0.3 - 3;
  k.add(6, 'soil', box(t, t, base + drain + 0.3, inner[0], inner[1], soil));
  spread(t + 8, L - t - 8, 9, Math.max(2, Math.floor(L / 30))).forEach((x) => [t + 8, D - t - 17].forEach((y) => k.add(6, 'plant', box(x, y, base + drain + 0.3 + soil, 9, 9, 10), { bare: true })));
  const m2 = ((2 * L + 2 * inner[1]) * courses * C) / 1e4; const w = brickwork(m2);
  const ringArea = (L + 2 * e) * (D + 2 * e) - hole[2] * hole[3];
  const inside = (2 * (inner[0] + inner[1]) * courses * C) / 1e4;
  return {
    parts: k.parts, size: [L, D, base + courses * C - 1],
    extras: [['brickSolid', w.bricks, 'u'], ['formwork', ceil((2 * (L + D + 4 * e) + 2 * (hole[2] + hole[3])) / 100, 0.5), 'm'], ['bitumen', ceil(inside * 0.8, 0.5), 'L'], ['gravel', ceil((hole[2] * hole[3] * base + inner[0] * inner[1] * drain) / 1000, 5), 'L'], ['geotextile', ceil((inner[0] * inner[1]) / 1e4, 0.5), 'm2'], ['soilMix', ceil(((inner[0] * inner[1] * soil) / 1000) * 1.15, 10), 'L']],
    mix: [['concrete', (ringArea * base * 1.1) / 1e6], ['mortar', w.mortar]],
  };
};

/* ---------- 19. Pérgola ---------- */
const pergola = ({ length: L, width: W }) => {
  const k = kit(); const b = 3; const H = 230; const top = b + H; const t = 4.5;
  ground(k, -60, L + 60, -60, W + 60, 3);
  const feet = [0, L - 9].flatMap((x) => [0, W - 9].map((y) => [x, y]));
  [[-25, -25], [L + 25, -25], [-25, W + 25], [L + 25, W + 25]].forEach(([x, y]) => k.add(1, 'timber', box(x - 2, y - 2, 0, 4, 4, 30), { until: 3 }));
  [4.5, W - 4.5].forEach((y) => k.add(1, 'string', box(-23, y - 0.3, 22, L + 46, 0.6, 0.6), { until: 3 })); [4.5, L - 4.5].forEach((x) => k.add(1, 'string', box(x - 0.3, -23, 21, 0.6, W + 46, 0.6), { until: 3 }));
  feet.forEach(([x, y]) => {
    k.add(1, 'soil', box(x - 10.5, y - 10.5, 0, 30, 30, 0.3), { until: 2, ground: true });
    k.add(2, 'concrete', box(x - 10.5, y - 10.5, 0, 30, 30, 2)); k.add(2, 'metal', box(x, y, 2, 9, 9, 1));
    k.add(3, 'post', box(x, y, b, 9, 9, H), { cut: H, name: 'post', paint: 6 });
  });
  [1.5, W - 7.5].forEach((y) => k.add(4, 'beam', box(-25, y, top, L + 50, 6, 16), { cut: L + 50, name: 'beam', paint: 6 }));
  const knee = (zt) => [[9, zt - 60], [69, zt], [69 - 7 * R2, zt], [9, zt - 60 + 7 * R2]];
  const brace = { cut: r1(60 * R2), name: 'kneeBrace', paint: 6 };
  [0, 1].forEach((m) => {
    [2.25, W - 6.75].forEach((y) => k.add(4, 'batten', prism('y', knee(top).map(([x, z]) => [m ? L - x : x, z]), y, y + t), brace));
    [2.25, L - 6.75].forEach((x) => k.add(5, 'batten', prism('x', knee(top + 16).map(([y, z]) => [m ? W - y : y, z]), x, x + t), brace));
  });
  const xs = spread(2.25, L - 2.25, t, fit(L - t, 50, t));
  xs.forEach((x) => k.add(5, 'plank', box(x, -25, top + 16, t, W + 50, 14), { cut: W + 50, name: 'rafter', paint: 6 }));
  return {
    parts: k.parts, size: [L, W, top + 30], shade: r1(((L + 50) * (W + 50)) / 1e4),
    extras: [['postAnchors', 4, 'u'], ['anchorBolts', 16, 'u'], ['bolts10', 24, 'u'], ['screws6x140', boxes(xs.length * 4, 10), 'u'], ['lasur', ceil(((L + W) / 100) * 0.35, 0.25), 'L']],
    mix: [['concrete', 4 * 0.3 * 0.3 * 0.5 * 1.1]],
  };
};

/* ---------- 20. Valla de madera ---------- */
const fence = ({ bays, height: H }) => {
  const k = kit(); const step = 180; const T = bays * step + 9; const t = 4.5;
  ground(k, -30, T + 30, -45, 45, 3);
  [-20, T + 17].forEach((x) => k.add(1, 'timber', box(x, -9, 0, 3, 3, 30), { until: 4 }));
  k.add(1, 'string', box(-17, -8, 20, T + 34, 0.6, 0.6), { until: 4 });
  seq(bays + 1, (i) => {
    k.add(1, 'soil', box(i * step - 10.5, -10.5, 0, 30, 30, 1), { until: 3, ground: true });
    k.add(2, 'post', box(i * step, 0, 1, 9, 9, H + 4), { cut: H + 65, name: 'post', paint: 6 });
    k.add(3, 'concrete', box(i * step - 10.5, -10.5, 0, 30, 30, 1));
  });
  seq(bays, (i) => {
    const x0 = i ? i * step + t : 0; const x1 = i === bays - 1 ? T : (i + 1) * step + t;
    [25, H - 15].forEach((z) => k.add(4, 'batten', box(x0, -t, z, x1 - x0, t, 7), { cut: x1 - x0, name: 'rail', paint: 6 }));
  });
  const n = Math.floor((T + 4) / 13.5);
  spread(0, T, 9.5, n).forEach((x) => k.add(5, 'picket', box(x, -t - 2, 5, 9.5, 2, H - 1), { cut: H - 1, name: 'picket', paint: 6 }));
  const area = (T * H) / 1e4;
  return {
    parts: k.parts, size: [T, 9, H + 5], pitch: 20,
    extras: [['screws6x80', boxes(bays * 16, 10), 'u'], ['screws4x45', boxes(n * 4, 50), 'u'], ['postCaps', bays + 1, 'u'], ['gravel', (bays + 1) * 5, 'L'], ['lasur', ceil(area * 2 * 0.15, 0.25), 'L']],
    mix: [['concrete', (bays + 1) * (0.3 * 0.3 - 0.09 * 0.09) * 0.6 * 1.1]],
  };
};

export const MORE_MODELS = { planter, workbench, compostBin, logStore, gardenTable, palletSofa, sandbox, brickPlanter, pergola, fence };
