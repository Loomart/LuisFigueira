/**
 * Dibujo de "Tornillos" con Phaser.Graphics (sin imágenes): colores, tornillos con relieve,
 * piezas con grosor y sombra, y cajas. Vista de frente con un poco de profundidad (2,5D).
 */

// Colores de tornillos y cajas (índice = color del nivel). Cada uno lleva además una marca en la cabeza
// (cruz, raya, aspa, anillo, triángulo, cuadrado, punto, estrella) para distinguirlos sin depender del color.
export const SCREW_COLORS = [0xe63946, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7, 0xf97316, 0xec4899, 0xe2e8f0];
export const GLYPHS = ['plus', 'bar', 'cross', 'ring', 'tri', 'square', 'dot', 'star'];

// Materiales de las piezas (apagados, para que destaquen los tornillos).
export const PLATE_COLORS = [0xa8b5c8, 0xd4b896, 0xa9cfae, 0xe0b3b8, 0xb9b3dd, 0xe3d49a, 0x9ccfd8, 0xd9a98f, 0xc0c7a0, 0xb4bccd];

export const shade = (color, f) => {
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((color >> s) & 0xff) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
export const lighten = (color, f) => {
  const ch = (s) => { const v = (color >> s) & 0xff; return Math.round(v + (255 - v) * f); };
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

/** Marca de la cabeza del tornillo, centrada en (ox, oy). */
export function drawGlyph(g, glyph, r, color = 0x111827, alpha = 0.7, ox = 0, oy = 0) {
  g.lineStyle(Math.max(2, r * 0.17), color, alpha);
  const k = r * 0.5;
  const L = (x1, y1, x2, y2) => g.lineBetween(ox + x1, oy + y1, ox + x2, oy + y2);
  switch (glyph) {
    case 'plus': L(-k, 0, k, 0); L(0, -k, 0, k); break;
    case 'bar': L(-k, 0, k, 0); break;
    case 'cross': L(-k * 0.8, -k * 0.8, k * 0.8, k * 0.8); L(-k * 0.8, k * 0.8, k * 0.8, -k * 0.8); break;
    case 'ring': g.strokeCircle(ox, oy, k * 0.8); break;
    case 'dot': g.fillStyle(color, alpha).fillCircle(ox, oy, k * 0.55); break;
    case 'star': for (let a = 0; a < 3; a += 1) { const t = (a * Math.PI) / 3 + Math.PI / 2; L(-k * Math.cos(t), -k * Math.sin(t), k * Math.cos(t), k * Math.sin(t)); } break;
    case 'tri': g.strokeTriangle(ox, oy - k, ox + k, oy + k * 0.8, ox - k, oy + k * 0.8); break;
    default: g.strokeRect(ox - k * 0.75, oy - k * 0.75, k * 1.5, k * 1.5); break;
  }
}

/** Tornillo de frente, con sombra y brillo. */
export function drawScrew(g, color, r = 26, glyph = 'plus') {
  g.fillStyle(0x000000, 0.3).fillCircle(2, 4, r + 1);
  g.fillStyle(shade(color, 0.55), 1).fillCircle(0, 0, r);
  g.fillStyle(color, 1).fillCircle(0, -1, r * 0.86);
  g.fillStyle(lighten(color, 0.55), 0.55).fillCircle(-r * 0.28, -r * 0.34, r * 0.34);
  drawGlyph(g, glyph, r);
}

/** Pieza (centrada en 0,0) con sombra, canto y cara; los agujeros marcan dónde van los tornillos. */
export function drawPlate(g, w, h, color, holes) {
  const r = 18;
  const x = -w / 2;
  const y = -h / 2;
  g.fillStyle(0x000000, 0.14).fillRoundedRect(x + 4, y + 10, w + 6, h + 6, r + 4);
  g.fillStyle(0x000000, 0.22).fillRoundedRect(x + 4, y + 8, w, h, r);
  g.fillStyle(shade(color, 0.62), 1).fillRoundedRect(x, y + 9, w, h, r); // canto
  g.fillStyle(color, 1).fillRoundedRect(x, y, w, h, r); // cara
  g.fillStyle(lighten(color, 0.45), 0.55).fillRoundedRect(x + 5, y + 4, w - 10, 7, 4); // brillo superior
  g.lineStyle(2, shade(color, 0.78), 1).strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, r);
  holes.forEach(([hx, hy]) => {
    g.fillStyle(shade(color, 0.55), 1).fillCircle(hx, hy, 17);
    g.fillStyle(shade(color, 0.4), 1).fillCircle(hx, hy + 1, 13);
  });
}

/**
 * Contorno de una pieza con forma (máscara por filas, p. ej. '110/011') con las esquinas redondeadas.
 * Devuelve puntos en píxeles relativos al centro del rectángulo que la contiene; `u` es el lado de la
 * casilla y `inset` el margen hacia dentro (igual que las piezas rectangulares).
 */
export function shapeOutline(mask, u, inset = 5, radius = 18) {
  const rows = mask.split('/');
  const h = rows.length;
  const w = rows[0].length;
  const on = (c, r) => r >= 0 && r < h && c >= 0 && c < w && rows[r][c] === '1';
  // Aristas del borde en sentido horario (en casillas), encadenadas desde la primera.
  const next = new Map();
  for (let r = 0; r < h; r += 1) {
    for (let c = 0; c < w; c += 1) {
      if (!on(c, r)) continue;
      if (!on(c, r - 1)) next.set(`${c},${r}`, [c + 1, r]);
      if (!on(c + 1, r)) next.set(`${c + 1},${r}`, [c + 1, r + 1]);
      if (!on(c, r + 1)) next.set(`${c + 1},${r + 1}`, [c, r + 1]);
      if (!on(c - 1, r)) next.set(`${c},${r + 1}`, [c, r]);
    }
  }
  const startKey = next.keys().next().value;
  let pts = [startKey.split(',').map(Number)];
  for (let key = `${next.get(startKey)}`; key !== startKey; key = `${next.get(key)}`) pts.push(key.split(',').map(Number));
  // Quita los puntos en mitad de un lado recto.
  pts = pts.filter((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length];
    const b = pts[(i + 1) % pts.length];
    return (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0]) !== 0;
  });
  // A píxeles, metiendo cada vértice `inset` hacia dentro (en horario, el interior queda a la derecha).
  const n = pts.length;
  const px = pts.map((p, i) => {
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    const d1 = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])];
    const d2 = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])];
    // Normal hacia dentro de una arista con dirección (dx, dy) en pantalla (y hacia abajo): (-dy, dx).
    const nx = -d1[1] - d2[1];
    const ny = d1[0] + d2[0];
    return { x: (p[0] - w / 2) * u + nx * inset, y: (p[1] - h / 2) * u + ny * inset, convex: d1[0] * d2[1] - d1[1] * d2[0] > 0 };
  });
  // Esquinas redondeadas (curva cuadrática en cada vértice).
  const out = [];
  px.forEach((p, i) => {
    const a = px[(i + n - 1) % n];
    const b = px[(i + 1) % n];
    const r = p.convex ? radius : radius * 0.6;
    const la = Math.hypot(a.x - p.x, a.y - p.y);
    const lb = Math.hypot(b.x - p.x, b.y - p.y);
    const s = { x: p.x + ((a.x - p.x) / la) * Math.min(r, la / 2), y: p.y + ((a.y - p.y) / la) * Math.min(r, la / 2) };
    const e = { x: p.x + ((b.x - p.x) / lb) * Math.min(r, lb / 2), y: p.y + ((b.y - p.y) / lb) * Math.min(r, lb / 2) };
    for (let k = 0; k <= 6; k += 1) {
      const t = k / 6;
      out.push({
        x: (1 - t) ** 2 * s.x + 2 * (1 - t) * t * p.x + t ** 2 * e.x,
        y: (1 - t) ** 2 * s.y + 2 * (1 - t) * t * p.y + t ** 2 * e.y,
      });
    }
  });
  return out;
}

/** Pieza con forma: como drawPlate, pero siguiendo el contorno `outline` (de shapeOutline). */
export function drawShapedPlate(g, outline, color, holes) {
  const at = (dx, dy) => outline.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  g.fillStyle(0x000000, 0.14).fillPoints(at(7, 13), true);
  g.fillStyle(0x000000, 0.22).fillPoints(at(4, 8), true);
  g.fillStyle(shade(color, 0.62), 1).fillPoints(at(0, 9), true); // canto
  g.fillStyle(color, 1).fillPoints(outline, true); // cara
  g.lineStyle(2, shade(color, 0.78), 1).strokePoints(outline, true);
  holes.forEach(([hx, hy]) => {
    g.fillStyle(shade(color, 0.55), 1).fillCircle(hx, hy, 17);
    g.fillStyle(shade(color, 0.4), 1).fillCircle(hx, hy + 1, 13);
  });
}

/** Caja abierta (centrada en 0,0): `back` va debajo de los tornillos que caen dentro y `front` encima. */
export function drawBox(back, front, color, w = 128, glyph = 'plus') {
  const x = -w / 2;
  back.fillStyle(0x000000, 0.25).fillRoundedRect(x + 3, -36, w, 100, 16);
  back.fillStyle(shade(color, 0.55), 1).fillRoundedRect(x, -46, w, 100, 16);
  back.fillStyle(0x131824, 1).fillRoundedRect(x + 8, -40, w - 16, 44, 12);
  [-1, 0, 1].forEach((i) => back.fillStyle(0x2a3347, 1).fillCircle(i * 38, -18, 18));
  front.fillStyle(color, 1).fillRoundedRect(x, -10, w, 64, 14);
  front.fillStyle(lighten(color, 0.45), 0.5).fillRoundedRect(x + 6, -6, w - 12, 6, 3);
  front.fillStyle(shade(color, 0.7), 1).fillRoundedRect(x, 44, w, 10, { tl: 0, tr: 0, bl: 14, br: 14 });
  // Etiqueta con la marca del color.
  front.fillStyle(0xffffff, 0.92).fillCircle(0, 24, 15);
  drawGlyph(front, glyph, 20, shade(color, 0.55), 1, 0, 24);
}
