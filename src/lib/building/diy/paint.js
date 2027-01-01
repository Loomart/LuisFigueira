/** De las piezas a los trazos del SVG: qué se ve en cada fase, colores por material y cotas. */
import { camera, drawScene, project, sceneBounds } from './geometry.js';

const COLORS = {
  grass: '#9dbb78', soil: '#7a5a40', floor: '#c9ccd1', wall: '#e6e2d8', gravel: '#b4b2ad', sand: '#e5cf9c', concrete: '#c3c5c6', kerb: '#aeb1b3', slab: '#d8cdb9',
  board: '#e3bd84', pallet: '#dcb47c', post: '#d3a365', plank: '#deb577', batten: '#e6c38d', timber: '#c89a5f', cladding: '#e2b678', sheet: '#e8cb9a',
  brick: '#c8694a', metal: '#8f98a3', grill: '#59616b', mesh: '#7b6a5d', rubber: '#3c4046', dark: '#2b2320', felt: '#5d6670', panel: '#8fa3b5',
  glass: '#b9e0ea', plant: '#4f9a4a', string: '#e2483d', door: '#4f7d6b',
  picket: '#e3bd84', beam: '#d9ad6e', fabric: '#4a4f57', cushion: '#e9e2d0', log: '#a9794c',
};
const PAINTED = { board: '#7fa58c', pallet: '#b98a55', post: '#a8703c', plank: '#b67c45', batten: '#a8703c', sheet: '#7fa58c', cladding: '#8fb7c4', brick: '#c8694a', picket: '#b67c45', beam: '#a8703c' };
const EDGES = 'rgba(40, 30, 24, 0.55)';

const shade = (hex, light) => {
  const k = Math.min(1.08, light);
  const c = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))));
  return `rgb(${c.join(',')})`;
};
const d = (pts, close = true) => `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}${close ? 'Z' : ''}`;

const visible = (parts, stage) => parts.filter((p) => p.stage <= stage && !(p.until <= stage));

/** Cotas de largo, fondo y alto pegadas a los cantos que mira la cámara. */
const dimensions = ({ size, shown }, cam) => {
  const [, D, H] = size; const L = shown || size[0];
  const y = cam.eye[1] < 0 ? 0 : D; const x = cam.eye[0] > 0 ? L : 0;
  const oy = (y ? 1 : -1) * 9; const ox = (x ? 1 : -1) * 9;
  const line = (id, a, b, value) => { const p = project(cam, a); const q = project(cam, b); return { id, p, q, value }; };
  const left = [[0, 0], [L, 0], [0, D], [L, D]].sort((a, b) => project(cam, [...a, 0])[0] - project(cam, [...b, 0])[0])[0];
  const out = cam.right;
  return [
    line('x', [0, y + oy, 0], [L, y + oy, 0], size[0]), line('y', [x + ox, 0, 0], [x + ox, D, 0], D),
    line('z', [left[0] - out[0] * 9, left[1] - out[1] * 9, 0], [left[0] - out[0] * 9, left[1] - out[1] * 9, H], H),
  ].filter((l) => l.value > 0);
};

/** Todo lo que necesita el SVG de una fase. `mark` resalta con el borde naranja las piezas nuevas. */
export const sceneOf = (model, { stage = 98, yaw = 35, mark = false, dims = false } = {}) => {
  const cam = camera(yaw, model.pitch);
  // La pared del fondo se quita al mirar desde atrás, para que no tape nada.
  const seen = visible(model.parts, stage).filter((p) => !p.backdrop || cam.eye[1] < 0);
  const shapes = drawScene(seen, cam).flatMap(({ part, faces }) => {
    const isNew = mark && stage > 0 && part.stage === stage && !part.ground;
    const base = part.paint <= stage ? PAINTED[part.mat] : COLORS[part.mat];
    const brick = part.mat === 'brick';
    const old = brick && mark && stage > 0 && !isNew;
    return faces.flatMap((f) => {
      const fill = shade(old ? '#b58a7a' : base, f.light);
      const out = [{ d: d(f.pts), fill, stroke: isNew && !brick && !part.bare ? '#d9480f' : (brick && part.pat) || part.bare ? fill : EDGES, w: isNew && !brick && !part.bare ? 1.6 : 0.8, o: part.mat === 'glass' ? 0.72 : 1 }];
      if (f.lines.length) out.push({ d: f.lines.map((l) => d(l, false)).join(''), fill: 'none', stroke: brick ? 'rgba(245, 235, 220, 0.75)' : 'rgba(40, 30, 24, 0.38)', w: brick ? 1 : 0.7, o: 1 });
      return out;
    });
  });
  const lines = dims ? dimensions(model, cam) : [];
  const [x0, y0, x1, y1] = sceneBounds(model.parts, cam);
  const pts = lines.flatMap((l) => [l.p, l.q]);
  const size = Math.max(x1 - x0, y1 - y0); const pad = size * (dims ? 0.09 : 0.03);
  const bx = [Math.min(x0, ...pts.map((p) => p[0])) - pad, Math.min(y0, ...pts.map((p) => p[1])) - pad, Math.max(x1, ...pts.map((p) => p[0])) + pad, Math.max(y1, ...pts.map((p) => p[1])) + pad];
  return { shapes, lines, box: [bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]], unit: size / 100 };
};
