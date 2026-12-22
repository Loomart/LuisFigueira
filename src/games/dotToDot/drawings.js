// Dibujos de «Une los puntos», hechos para este juego en un cuadro de 100 × 100. `points` es el contorno
// cerrado, en el orden en que se une. `kind` dice qué lleva cada punto (ver labelOf). Las formas de
// `details` (tipo, atributos) se pintan encima del color al terminar.
// Los `id` son las claves del progreso guardado: no cambiarlos.
// Puntos vecinos a 8 unidades o más, para dedos pequeños (lo comprueba npm run verify:learning-games).

const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 20 : 45;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return [Math.round(50 + r * Math.cos(a)), Math.round(52 + r * Math.sin(a))];
});

const eye = (cx, cy, r = 3) => [['circle', { cx, cy, r, fill: '#1e293b' }], ['circle', { cx: cx + r * 0.3, cy: cy - r * 0.35, r: r * 0.35, fill: '#fff' }]];
const line = (d, stroke = '#1e293b', strokeWidth = 1.6) => ['path', { d, stroke, strokeWidth, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }];

export const DRAWINGS = [
  {
    id: 'house', kind: 'numbers', fill: '#fcd34d',
    points: [[20, 90], [20, 45], [50, 14], [80, 45], [80, 90]],
    details: [
      ['path', { d: 'M20,45 L50,14 L80,45 Z', fill: '#ef4444' }],
      ['rect', { x: 42, y: 64, width: 16, height: 26, rx: 2, fill: '#92400e' }], ['circle', { cx: 54, cy: 78, r: 1.4, fill: '#fde68a' }],
      ['rect', { x: 26, y: 54, width: 12, height: 12, fill: '#bae6fd', stroke: '#fff', strokeWidth: 1.5 }],
      ['rect', { x: 62, y: 54, width: 12, height: 12, fill: '#bae6fd', stroke: '#fff', strokeWidth: 1.5 }],
      ['circle', { cx: 50, cy: 35, r: 5, fill: '#bae6fd', stroke: '#fff', strokeWidth: 1.5 }],
    ],
  },
  {
    id: 'crown', kind: 'letters', fill: '#facc15',
    points: [[12, 82], [8, 30], [30, 52], [50, 14], [70, 52], [92, 30], [88, 82]],
    details: [
      ['path', { d: 'M12,82 L11,70 H89 L88,82 Z', fill: '#d97706' }],
      ['circle', { cx: 50, cy: 58, r: 5, fill: '#ef4444' }], ['circle', { cx: 26, cy: 62, r: 4, fill: '#0ea5e9' }], ['circle', { cx: 74, cy: 62, r: 4, fill: '#22c55e' }],
    ],
  },
  {
    id: 'boat', kind: 'numbers', fill: '#f8fafc',
    points: [[10, 66], [44, 66], [44, 10], [84, 54], [58, 66], [92, 66], [76, 88], [24, 88]],
    details: [
      ['path', { d: 'M10,66 H92 L76,88 H24 Z', fill: '#dc2626' }], ['path', { d: 'M44,10 L84,54 L58,66 H44 Z', fill: '#38bdf8' }],
      ['circle', { cx: 38, cy: 76, r: 3.5, fill: '#fff' }], ['circle', { cx: 50, cy: 76, r: 3.5, fill: '#fff' }], ['circle', { cx: 62, cy: 76, r: 3.5, fill: '#fff' }],
    ],
  },
  {
    id: 'star', kind: 'numbers', fill: '#fde047', points: star,
    details: [...eye(42, 48), ...eye(58, 48), line('M42,58 Q50,66 58,58'), ['circle', { cx: 36, cy: 55, r: 3, fill: '#fb923c' }], ['circle', { cx: 64, cy: 55, r: 3, fill: '#fb923c' }]],
  },
  {
    id: 'fish', kind: 'numbers', fill: '#fb923c',
    points: [[8, 50], [28, 29], [52, 25], [73, 44], [92, 26], [86, 50], [92, 74], [73, 56], [52, 75], [28, 71]],
    details: [
      ['path', { d: 'M40,27 Q48,50 40,73 L50,75 Q58,50 50,25 Z', fill: '#fff' }], ['path', { d: 'M60,32 Q66,50 60,68 L67,62 Q71,50 67,38 Z', fill: '#fff' }],
      ...eye(24, 45, 4), line('M12,55 Q18,60 24,57'),
    ],
  },
  {
    id: 'mushroom', kind: 'back', fill: '#fef3c7',
    points: [[8, 52], [18, 28], [38, 14], [62, 14], [82, 28], [92, 52], [62, 54], [66, 88], [34, 88], [38, 54]],
    details: [
      ['path', { d: 'M8,52 L18,28 L38,14 H62 L82,28 L92,52 L62,54 H38 Z', fill: '#ef4444' }],
      ['circle', { cx: 50, cy: 25, r: 6, fill: '#fff' }], ['circle', { cx: 28, cy: 38, r: 5, fill: '#fff' }], ['circle', { cx: 72, cy: 38, r: 5, fill: '#fff' }],
      ...eye(44, 65), ...eye(56, 65), line('M45,74 Q50,79 55,74'),
    ],
  },
  {
    id: 'heart', kind: 'letters', fill: '#f43f5e',
    points: [[50, 30], [60, 16], [76, 12], [90, 24], [91, 42], [80, 60], [65, 76], [50, 90], [35, 76], [20, 60], [9, 42], [10, 24], [24, 12], [40, 16]],
    details: [['path', { d: 'M20,30 Q22,21 31,21', stroke: '#fff', strokeWidth: 4, fill: 'none', strokeLinecap: 'round' }], ...eye(40, 44), ...eye(60, 44), line('M42,55 Q50,63 58,55')],
  },
  {
    id: 'cat', kind: 'numbers', fill: '#fdba74',
    points: [[18, 12], [36, 26], [64, 26], [82, 12], [88, 40], [86, 62], [74, 80], [58, 90], [42, 90], [26, 80], [14, 62], [12, 40]],
    details: [
      ['path', { d: 'M20,19 L31,28 L20,34 Z M80,19 L69,28 L80,34 Z', fill: '#fda4af' }],
      ...eye(35, 50, 5), ...eye(65, 50, 5), ['path', { d: 'M46,62 H54 L50,67 Z', fill: '#e11d48' }],
      line('M50,67 Q44,75 38,70 M50,67 Q56,75 62,70'), line('M28,64 L8,60 M28,69 L10,74 M72,64 L92,60 M72,69 L90,74', '#7c2d12', 1.2),
    ],
  },
  {
    id: 'gem', kind: 'twos', fill: '#67e8f9',
    points: [[25, 18], [50, 18], [75, 18], [94, 42], [72, 66], [50, 90], [28, 66], [6, 42]],
    details: [['path', { d: 'M25,18 L36,42 L50,18 L64,42 L75,18 Z', fill: '#cffafe' }], ['path', { d: 'M36,42 H64 L50,90 Z', fill: '#22d3ee' }], line('M6,42 H94 M36,42 L50,90 L64,42', '#0891b2', 1.2)],
  },
  {
    id: 'tree', kind: 'numbers', fill: '#22c55e',
    points: [[50, 6], [68, 28], [59, 28], [76, 50], [64, 50], [84, 74], [57, 74], [57, 92], [43, 92], [43, 74], [16, 74], [36, 50], [24, 50], [41, 28], [32, 28]],
    details: [
      ['rect', { x: 43, y: 74, width: 14, height: 18, fill: '#92400e' }],
      ['circle', { cx: 50, cy: 8, r: 5, fill: '#fde047' }], ['circle', { cx: 46, cy: 40, r: 3.4, fill: '#ef4444' }], ['circle', { cx: 57, cy: 47, r: 3.4, fill: '#0ea5e9' }],
      ['circle', { cx: 36, cy: 65, r: 3.4, fill: '#fde047' }], ['circle', { cx: 53, cy: 63, r: 3.4, fill: '#f472b6' }], ['circle', { cx: 69, cy: 68, r: 3.4, fill: '#ef4444' }], ['circle', { cx: 52, cy: 24, r: 3, fill: '#f472b6' }],
    ],
  },
  {
    id: 'rocket', kind: 'numbers', fill: '#e2e8f0',
    points: [[50, 5], [62, 20], [67, 40], [67, 58], [84, 74], [84, 90], [66, 80], [58, 90], [42, 90], [34, 80], [16, 90], [16, 74], [33, 58], [33, 40], [38, 20]],
    details: [
      ['path', { d: 'M50,5 L62,20 H38 Z', fill: '#ef4444' }], ['path', { d: 'M67,58 L84,74 V90 L66,80 Z M33,58 L16,74 V90 L34,80 Z', fill: '#ef4444' }],
      ['circle', { cx: 50, cy: 40, r: 9, fill: '#38bdf8', stroke: '#475569', strokeWidth: 2.5 }], ['path', { d: 'M42,90 L50,100 L58,90 Z', fill: '#f59e0b' }],
      ['rect', { x: 46, y: 60, width: 8, height: 20, rx: 4, fill: '#ef4444' }],
    ],
  },
  {
    id: 'apple', kind: 'fives', fill: '#ef4444',
    points: [[50, 28], [64, 20], [82, 26], [90, 46], [84, 68], [68, 86], [50, 82], [32, 86], [16, 68], [10, 46], [18, 26], [36, 20]],
    details: [
      line('M50,28 Q49,16 55,7', '#78350f', 3.5), ['path', { d: 'M56,14 Q68,2 80,10 Q70,20 56,14 Z', fill: '#22c55e' }],
      ['path', { d: 'M22,46 Q22,34 32,31', stroke: '#fff', strokeWidth: 4, fill: 'none', strokeLinecap: 'round' }],
      ...eye(40, 52), ...eye(60, 52), line('M42,62 Q50,70 58,62'),
    ],
  },
  {
    id: 'whale', kind: 'letters', fill: '#38bdf8',
    points: [[6, 58], [12, 38], [30, 26], [50, 27], [62, 39], [76, 50], [80, 34], [68, 20], [84, 24], [94, 12], [95, 30], [90, 50], [84, 70], [66, 82], [42, 84], [20, 78]],
    details: [
      ['path', { d: 'M6,58 Q30,66 52,62 Q58,76 42,84 L20,78 Z', fill: '#e0f2fe' }], ...eye(24, 48, 3.6), line('M9,60 Q22,66 34,60'),
      line('M34,22 Q32,10 22,9 M34,22 Q36,10 46,9', '#0ea5e9', 2.6),
    ],
  },
  {
    id: 'mountain', kind: 'tens', fill: '#a8a29e',
    points: [[6, 88], [22, 54], [33, 62], [52, 14], [64, 42], [74, 32], [85, 58], [94, 88], [66, 88], [36, 88]],
    details: [
      ['path', { d: 'M52,14 L43,37 L49,33 L54,39 L58,32 L61,36 Z', fill: '#fff' }], ['path', { d: 'M74,32 L69,37 L74,42 L79,43 Z', fill: '#fff' }],
      ['path', { d: 'M6,88 Q25,74 44,82 T94,88 Z', fill: '#4ade80' }], ['circle', { cx: 14, cy: 18, r: 9, fill: '#fde047' }],
    ],
  },
  {
    id: 'butterfly', kind: 'letters', fill: '#c084fc',
    points: [[50, 30], [64, 12], [84, 10], [94, 28], [86, 46], [70, 53], [86, 66], [82, 86], [64, 88], [50, 68], [36, 88], [18, 86], [14, 66], [30, 53], [14, 46], [6, 28], [16, 10], [36, 12]],
    details: [
      ['circle', { cx: 76, cy: 28, r: 8, fill: '#fde047' }], ['circle', { cx: 24, cy: 28, r: 8, fill: '#fde047' }], ['circle', { cx: 72, cy: 74, r: 6, fill: '#f472b6' }], ['circle', { cx: 28, cy: 74, r: 6, fill: '#f472b6' }],
      ['ellipse', { cx: 50, cy: 50, rx: 5, ry: 22, fill: '#4c1d95' }], line('M48,29 Q44,16 38,17 M52,29 Q56,16 62,17', '#4c1d95', 1.8),
    ],
  },
  {
    id: 'dino', kind: 'numbers', fill: '#4ade80',
    points: [[10, 22], [20, 12], [32, 16], [35, 32], [38, 48], [54, 42], [70, 48], [82, 62], [97, 58], [84, 76], [74, 78], [74, 92], [62, 92], [62, 76], [46, 76], [46, 92], [34, 92], [32, 74], [24, 58], [22, 34], [10, 32]],
    details: [
      ...eye(22, 20, 2.6), line('M11,30 Q17,31 22,28'), ['circle', { cx: 52, cy: 54, r: 4, fill: '#16a34a' }], ['circle', { cx: 65, cy: 60, r: 3.4, fill: '#16a34a' }],
      ['circle', { cx: 42, cy: 64, r: 3, fill: '#16a34a' }], ['circle', { cx: 28, cy: 46, r: 2.4, fill: '#16a34a' }], ['circle', { cx: 76, cy: 68, r: 2.6, fill: '#16a34a' }],
    ],
  },
];
export const DRAWING_IDS = DRAWINGS.map((d) => d.id);

const STEPS = { numbers: 1, twos: 2, fives: 5, tens: 10 };

/** Lo que lleva el punto i: un número, o un índice del abecedario si `kind` es 'letters'. */
export const labelOf = (drawing, i) => {
  if (drawing.kind === 'letters') return i;
  if (drawing.kind === 'back') return drawing.points.length - i;
  return (i + 1) * STEPS[drawing.kind];
};

export const NEAR = 9; // a esta distancia (unidades del cuadro) un toque cuenta como tocar el punto

/** Qué punto se toca en (x, y), o -1. El siguiente (`next`) tiene preferencia si está cerca. */
export const dotAt = (drawing, x, y, next) => {
  const dist = (i) => Math.hypot(drawing.points[i][0] - x, drawing.points[i][1] - y);
  if (next < drawing.points.length && dist(next) < NEAR * 0.75) return next;
  let best = -1;
  drawing.points.forEach((_, i) => { if (dist(i) < NEAR && (best < 0 || dist(i) < dist(best))) best = i; });
  return best;
};

/** Dónde se escribe la etiqueta del punto i: hacia fuera de la esquina que forma con sus vecinos. */
export const labelPlace = (drawing, i) => {
  const { points } = drawing;
  const n = points.length;
  const [x, y] = points[i];
  const [ax, ay] = points[(i + n - 1) % n];
  const [bx, by] = points[(i + 1) % n];
  const unit = (dx, dy) => { const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const [ux, uy] = unit(ax - x, ay - y);
  const [vx, vy] = unit(bx - x, by - y);
  // Hacia fuera: a la izquierda de la marcha si el contorno va en el sentido del reloj (y al revés si no).
  const area = points.reduce((sum, [px, py], k) => {
    const [qx, qy] = points[(k + 1) % n];
    return sum + px * qy - qx * py;
  }, 0);
  const side = area > 0 ? 1 : -1;
  const [nx, ny] = unit((by - ay) * side, (ax - bx) * side);
  let [ox, oy] = [-(ux + vx), -(uy + vy)];
  if (Math.hypot(ox, oy) < 0.35) [ox, oy] = [nx, ny]; // casi recta: perpendicular
  else if (ox * nx + oy * ny < 0) [ox, oy] = [-ox, -oy]; // esquina entrante
  [ox, oy] = unit(ox, oy);
  return [x + ox * 6.2, y + oy * 6.2];
};
