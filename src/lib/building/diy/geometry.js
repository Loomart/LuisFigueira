/**
 * Dibujo en 3D sin librerías para los proyectos: cada pieza es un sólido convexo (caja o prisma) en centímetros,
 * x = largo, y = fondo, z = alto. `drawScene` las proyecta, las ordena de atrás adelante y da caras para un SVG.
 */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n, v[2] / n]; };

const solid = (verts, faces) => {
  const c = [0, 1, 2].map((i) => verts.reduce((s, v) => s + v[i], 0) / verts.length);
  return {
    verts,
    faces: faces.map((ids) => {
      const p = ids.map((i) => verts[i]);
      let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
      if (dot(n, sub(p[0], c)) < 0) n = n.map((x) => -x);
      return { pts: p, n, d: dot(n, p[0]) };
    }),
  };
};

/** Prisma: un polígono convexo en el plano perpendicular a `axis`, alargado desde `from` hasta `to`. */
export const prism = (axis, poly, from, to) => {
  const at = { x: ([a, b], k) => [k, a, b], y: ([a, b], k) => [a, k, b], z: ([a, b], k) => [a, b, k] }[axis];
  const n = poly.length;
  const ring = poly.map((_, i) => i);
  return solid(
    [...poly.map((p) => at(p, from)), ...poly.map((p) => at(p, to))],
    [ring, ring.map((i) => i + n), ...ring.map((i) => [i, (i + 1) % n, ((i + 1) % n) + n, i + n])],
  );
};
export const box = (x, y, z, w, d, h) => prism('z', [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z, z + h);
export const disc = (axis, [a, b], r, from, to) => prism(axis, Array.from({ length: 20 }, (_, i) => [a + r * Math.cos((i * Math.PI) / 10), b + r * Math.sin((i * Math.PI) / 10)]), from, to);

export const camera = (yaw = 35, pitch = 26) => {
  const t = (yaw * Math.PI) / 180; const p = (pitch * Math.PI) / 180;
  const h = [Math.sin(t), -Math.cos(t)];
  return {
    right: [Math.cos(t), Math.sin(t), 0],
    up: [-h[0] * Math.sin(p), -h[1] * Math.sin(p), Math.cos(p)],
    eye: [h[0] * Math.cos(p), h[1] * Math.cos(p), Math.sin(p)],
  };
};
export const project = (cam, p) => [dot(p, cam.right), -dot(p, cam.up)];

const EPS = 0.06;
/**
 * 1 si b puede tapar a a, -1 si a puede tapar a b, 0 si da igual. Cada cara que separa las dos piezas dice cuál
 * está más cerca; si dos caras se contradicen, ninguna tapa a la otra (y añadir un orden crearía ciclos).
 */
const order = (a, b, eye) => {
  let side = 0;
  for (const [s, o, sign] of [[a, b, 1], [b, a, -1]]) {
    for (const f of s.faces) {
      if (!o.verts.every((v) => dot(f.n, v) >= f.d - EPS)) continue;
      const k = dot(f.n, eye);
      if (Math.abs(k) < 1e-6) return 0;
      const now = k > 0 ? sign : -sign;
      if (side && now !== side) return 0;
      side = now;
    }
  }
  return side || Math.sign(b.depth - a.depth);
};

/** Recorta el segmento p→q (2D) a un polígono convexo. */
const clip = (p, q, poly) => {
  let t0 = 0; let t1 = 1;
  const area = poly.reduce((s, a, i) => { const b = poly[(i + 1) % poly.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
  const s = Math.sign(area); const dx = q[0] - p[0]; const dy = q[1] - p[1];
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    const ex = (b[0] - a[0]) * s; const ey = (b[1] - a[1]) * s;
    const num = ex * (p[1] - a[1]) - ey * (p[0] - a[0]); const den = ex * dy - ey * dx;
    if (Math.abs(den) < 1e-9) { if (num < 1e-6) return null; } else {
      const t = -num / den;
      if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    }
  }
  if (t1 - t0 < 1e-4) return null;
  return [[p[0] + dx * t0, p[1] + dy * t0], [p[0] + dx * t1, p[1] + dy * t1]];
};

/** Líneas de una cara: hiladas de ladrillo (`brick`), tablas (`plank`: a lo largo o de pie) o rejilla (`grid`). */
const pattern = (face, pat) => {
  const { n, pts } = face;
  const flat = Math.abs(n[2]) > 0.5;
  if (pat.type === 'brick' && flat) return [];
  if (pat.faces === 'top' && !flat) return [];
  const u = Math.abs(n[0]) > Math.abs(n[1]) && !flat ? 1 : 0; // eje horizontal de la cara
  const v = flat ? 1 : 2;
  const poly = pts.map((p) => [p[u], p[v]]);
  const lo = [0, 1].map((i) => Math.min(...poly.map((p) => p[i])));
  const hi = [0, 1].map((i) => Math.max(...poly.map((p) => p[i])));
  const w = [0, 1, 2].find((i) => i !== u && i !== v);
  const back = ([a, b]) => { const p = []; p[u] = a; p[v] = b; p[w] = (face.d - n[u] * a - n[v] * b) / n[w]; return p; };
  const out = [];
  const add = (p, q) => { const s = clip(p, q, poly); if (s) out.push(s.map(back)); };
  const rows = (step, off = 0) => { for (let k = Math.ceil((lo[1] - off) / step); off + k * step < hi[1]; k += 1) add([lo[0], off + k * step], [hi[0], off + k * step]); };
  const cols = (step, off = 0) => { for (let k = Math.ceil((lo[0] - off) / step); off + k * step < hi[0]; k += 1) add([off + k * step, lo[1]], [off + k * step, hi[1]]); };
  const off = pat.off || 0;
  if (pat.type === 'brick') {
    rows(8, off);
    for (let r = Math.floor((lo[1] - off) / 8); off + r * 8 < hi[1]; r += 1) {
      const shift = r % 2 ? 12.5 : 0;
      for (let k = Math.ceil((lo[0] - shift) / 25); shift + k * 25 < hi[0]; k += 1) add([shift + k * 25, off + r * 8], [shift + k * 25, off + (r + 1) * 8]);
    }
  } else if (pat.type === 'grid') { rows(pat.step, off); cols(pat.step, off); } else if (pat.dir === 'v') cols(pat.step, off); else rows(pat.step, off);
  return out;
};

const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Ordena y proyecta las piezas. Devuelve, de atrás adelante, { part, faces: [{ pts, light, lines }] }. */
export const drawScene = (parts, cam) => {
  const items = parts.map((part) => {
    const s = part.solid;
    const pts = s.verts.map((v) => project(cam, v));
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
    return { part, verts: s.verts, faces: s.faces, rect: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], depth: s.verts.reduce((t, v) => t + dot(v, cam.eye), 0) / s.verts.length, behind: [] };
  });
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (!overlap(items[i].rect, items[j].rect)) continue;
      const o = order(items[i], items[j], cam.eye);
      if (o > 0) items[j].behind.push(items[i]); else if (o < 0) items[i].behind.push(items[j]);
    }
  }
  const sorted = [];
  const visit = (it) => { if (it.seen) return; it.seen = true; it.behind.sort((a, b) => a.depth - b.depth).forEach(visit); sorted.push(it); };
  [...items].sort((a, b) => a.depth - b.depth).forEach(visit);
  return sorted.map(({ part, faces }) => ({
    part,
    faces: faces.filter((f) => dot(f.n, cam.eye) > 1e-6).map((f) => ({
      pts: f.pts.map((p) => project(cam, p)),
      light: 0.6 + 0.42 * Math.max(0, f.n[2]) + 0.26 * Math.max(0, -(f.n[1] * 0.9 + f.n[0] * 0.1)) + 0.1 * Math.max(0, f.n[0]),
      lines: part.pat ? pattern(f, part.pat).map((l) => l.map((p) => project(cam, p))) : [],
    })),
  }));
};

export const sceneBounds = (parts, cam) => {
  const pts = parts.flatMap((p) => p.solid.verts.map((v) => project(cam, v)));
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
