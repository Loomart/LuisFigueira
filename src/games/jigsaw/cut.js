// Corte de las piezas del puzzle (sin React).
// Cada partida usa una semilla nueva: los bordes entre piezas se generan al azar con ella, así que
// el mismo puzzle nunca se corta igual dos veces y, dentro de un corte, cada pieza tiene su forma.
// La semilla se guarda con la partida para volver a cortar las mismas piezas al continuar.

/** Tamaños que ofrece el selector (piezas aproximadas; la rejilla se ajusta a la forma de la imagen). */
export const SIZES = [9, 16, 25, 36, 64, 100, 150, 300, 500, 1000];

/** Estilos de pieza. `classic`: lengüetas redondas; `wavy`: bordes ondulados; `dovetail`: cola de milano; `square`: losetas. */
export const STYLES = ['classic', 'wavy', 'dovetail', 'square'];

/** Generador pseudoaleatorio con semilla (mulberry32). */
export const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const newSeed = () => {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] || 1;
  } catch {
    return (Math.random() * 4294967295) >>> 0 || 1;
  }
};

/**
 * Columnas y filas para unas `pieces` en una imagen de proporción `aspect` (ancho / alto): la rejilla
 * que más se acerca al número pedido sin deformar mucho las casillas.
 */
export const gridFor = (pieces, aspect) => {
  if (pieces <= 9) return { cols: 3, rows: 3 }; // el más pequeño siempre es 3×3
  let best = null;
  for (let cols = 2; cols <= pieces; cols += 1) {
    const rows = Math.max(2, Math.round(pieces / cols));
    const score = (Math.abs(cols * rows - pieces) / pieces) * 4 + Math.abs(Math.log(cols / rows / aspect));
    if (!best || score < best.score) best = { cols, rows, score };
  }
  return { cols: best.cols, rows: best.rows };
};

// Un borde va de (0,0) a (1,0) en coordenadas normalizadas: u a lo largo del borde (0..1) y
// v hacia un lado, en unidades del lado corto de la casilla. Se guarda como tramos cúbicos
// [c1u, c1v, c2u, c2v, u, v]. Un tramo recto lleva los puntos de control sobre sus extremos.
const line = (u0, v0, u1, v1) => [u0, v0, u1, v1, u1, v1];
const between = (r, a, b) => a + (b - a) * r();

const classicEdge = (r) => {
  const t = between(r, 0.42, 0.58); // centro de la lengüeta
  const w = between(r, 0.17, 0.22); // medio ancho de la cabeza
  const nw = w * between(r, 0.5, 0.62); // medio ancho del cuello
  const h = between(r, 0.2, 0.26); // alto
  const tilt = between(r, -0.03, 0.03); // la cabeza algo ladeada
  const j1 = between(r, -0.025, 0.025);
  const j2 = between(r, -0.025, 0.025);
  const wl = w * between(r, 0.92, 1.08);
  const wr = w * between(r, 0.92, 1.08);
  return [
    [t * 0.45, j1, t - nw - 0.04, j1 * 0.5, t - nw, 0],
    [t - nw + 0.045, h * 0.22, t - wl * 1.22, h * 0.34, t - wl * 0.92 + tilt, h * 0.66],
    [t - wl * 0.7 + tilt, h * 0.96, t - wl * 0.38 + tilt, h, t + tilt, h],
    [t + wr * 0.38 + tilt, h, t + wr * 0.7 + tilt, h * 0.96, t + wr * 0.92 + tilt, h * 0.66],
    [t + wr * 1.22, h * 0.34, t + nw - 0.045, h * 0.22, t + nw, 0],
    [t + nw + 0.04, j2 * 0.5, (1 + t) / 2 + 0.05, j2, 1, 0],
  ];
};

const wavyEdge = (r) => {
  const a = between(r, 0.12, 0.2) * (r() < 0.5 ? -1 : 1);
  const b = -a * between(r, 0.7, 1.15);
  const m = between(r, 0.42, 0.58);
  const mv = between(r, -0.04, 0.04);
  return [
    [m * 0.35, a, m * 0.7, mv - (a - b) * 0.25, m, mv],
    [m + (1 - m) * 0.3, mv + (a - b) * 0.25, m + (1 - m) * 0.65, b, 1, 0],
  ];
};

const dovetailEdge = (r) => {
  const t = between(r, 0.42, 0.58);
  const nw = between(r, 0.08, 0.11);
  const w = nw + between(r, 0.06, 0.09);
  const h = between(r, 0.18, 0.24);
  const sk = between(r, -0.025, 0.025);
  return [
    line(0, 0, t - nw, 0),
    line(t - nw, 0, t - w + sk, h),
    line(t - w + sk, h, t + w + sk, h),
    line(t + w + sk, h, t + nw, 0),
    line(t + nw, 0, 1, 0),
  ];
};

const makeEdge = (style, r) => {
  const sign = r() < 0.5 ? -1 : 1;
  const segs = style === 'classic' ? classicEdge(r)
    : style === 'wavy' ? wavyEdge(r)
      : style === 'dovetail' ? dovetailEdge(r)
        : [line(0, 0, 1, 0)];
  return segs.map(([a, b, c, d, e, f]) => [a, b * sign, c, d * sign, e, f * sign]);
};

/**
 * Corta un puzzle de `cols`×`rows` casillas de `cw`×`ch` píxeles con la semilla `seed`.
 * Devuelve las piezas con su contorno (`Path2D` si hay navegador, si no `null`) en coordenadas
 * del puzzle (la imagen entera, origen arriba a la izquierda) y `pad`, lo que puede sobresalir
 * una pieza de su casilla.
 */
export const cutPuzzle = ({ cols, rows, cw, ch, style, seed }) => {
  const r = rng(seed);
  const k = Math.min(cw, ch);
  // h[row][col]: borde horizontal en y = row·ch (filas 1..rows-1), de izquierda a derecha, v hacia abajo.
  // v[row][col]: borde vertical en x = col·cw (columnas 1..cols-1), de arriba abajo, v hacia la derecha.
  const hEdges = [];
  const vEdges = [];
  for (let y = 1; y < rows; y += 1) {
    hEdges[y] = [];
    for (let x = 0; x < cols; x += 1) hEdges[y][x] = makeEdge(style, r);
  }
  for (let y = 0; y < rows; y += 1) {
    vEdges[y] = [];
    for (let x = 1; x < cols; x += 1) vEdges[y][x] = makeEdge(style, r);
  }

  // Pasa un borde normalizado a tramos absolutos; `map(u, v)` da el punto del puzzle.
  const absolute = (segs, map) => segs.map(([a, b, c, d, e, f]) => [...map(a, b), ...map(c, d), ...map(e, f)]);
  // El mismo borde recorrido al revés, empezando en `start` (el final del original).
  const reverse = (abs, start) => {
    const out = [];
    for (let i = abs.length - 1; i >= 0; i -= 1) {
      const prev = i > 0 ? [abs[i - 1][4], abs[i - 1][5]] : start;
      out.push([abs[i][2], abs[i][3], abs[i][0], abs[i][1], prev[0], prev[1]]);
    }
    return out;
  };
  const hAbs = (y, x) => absolute(hEdges[y][x], (u, v) => [(x + u) * cw, y * ch + v * k]);
  const vAbs = (y, x) => absolute(vEdges[y][x], (u, v) => [x * cw + v * k, (y + u) * ch]);

  const hasPath2D = typeof Path2D !== 'undefined';
  const pieces = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const x0 = x * cw; const y0 = y * ch; const x1 = x0 + cw; const y1 = y0 + ch;
      const segs = [];
      if (y === 0) segs.push([x0, y0, x1, y0, x1, y0]); else segs.push(...hAbs(y, x));
      if (x === cols - 1) segs.push([x1, y0, x1, y1, x1, y1]); else segs.push(...vAbs(y, x + 1));
      if (y === rows - 1) segs.push([x1, y1, x0, y1, x0, y1]); else segs.push(...reverse(hAbs(y + 1, x), [x0, y1]));
      if (x === 0) segs.push([x0, y1, x0, y0, x0, y0]); else segs.push(...reverse(vAbs(y, x), [x0, y0]));
      let path = null;
      if (hasPath2D) {
        path = new Path2D();
        path.moveTo(x0, y0);
        segs.forEach(([a, b, c, d, e, f]) => path.bezierCurveTo(a, b, c, d, e, f));
        path.closePath();
      }
      pieces.push({
        index: y * cols + x, col: x, row: y,
        edge: x === 0 || y === 0 || x === cols - 1 || y === rows - 1,
        path, segs,
      });
    }
  }
  return { pieces, pad: Math.ceil(k * 0.32) + 2, k };
};
