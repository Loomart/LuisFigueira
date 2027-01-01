/**
 * Genera src/lib/fuel/provinces.js: qué provincias toca cada celda de 0,2°, para saber cuáles pedir al
 * Ministerio alrededor de un punto sin enviar el punto. Límites del IGN (paquete es-atlas), que no es
 * dependencia de la web. En una carpeta aparte: `npm i es-atlas topojson-client` y
 *   node scripts/fuel/provinces.mjs <esa-carpeta>/node_modules > src/lib/fuel/provinces.js
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const root = resolve(process.argv[2]);
const { feature } = createRequire(`${root}/`)(`${root}/topojson-client`);
const topo = JSON.parse(readFileSync(`${root}/es-atlas/es/provinces.json`, 'utf8'));
const SIZE = 0.2;
const cells = {};
for (const f of feature(topo, topo.objects.provinces).features) {
  const code = String(f.id).padStart(2, '0');
  if (!(Number(code) >= 1 && Number(code) <= 52)) continue;
  const set = new Set();
  const add = (lon, lat) => set.add(`${Math.floor(lat / SIZE)},${Math.floor(lon / SIZE)}`);
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const [ring] of polygons) {
    // El contorno, a pasos cortos, y luego el interior fila a fila.
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1]; const [x1, y1] = ring[i];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.01));
      for (let k = 0; k <= n; k++) add(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
    }
    const ys = ring.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys) / SIZE); y <= Math.floor(Math.max(...ys) / SIZE); y++) {
      const lat = (y + 0.5) * SIZE;
      const xs = [];
      for (let i = 1; i < ring.length; i++) {
        const [x0, y0] = ring[i - 1]; const [x1, y1] = ring[i];
        if ((y0 > lat) !== (y1 > lat)) xs.push(x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = xs[i]; x < xs[i + 1]; x += SIZE / 2) add(x, lat);
    }
  }
  const rows = {};
  for (const c of set) { const [y, x] = c.split(',').map(Number); (rows[y] ||= []).push(x); }
  cells[code] = Object.entries(rows).sort((a, b) => a[0] - b[0]).map(([y, xs]) => {
    xs.sort((a, b) => a - b);
    const runs = [];
    for (const x of xs) { const last = runs.at(-1); if (last && last[1] === x - 1) last[1] = x; else runs.push([x, x]); }
    return `${y}:${runs.map(([a, b]) => (a === b ? a : `${a}_${b}`)).join(',')}`;
  }).join(' ');
}
console.log(`/** Generado por scripts/fuel/provinces.mjs (límites del IGN). Código de provincia → filas «latitud:longitudes» de celdas de ${SIZE}°. */`);
console.log(`export const CELL = ${SIZE};`);
console.log(`export const PROVINCE_CELLS = {\n${Object.entries(cells).sort().map(([k, v]) => `  '${k}': '${v}',`).join('\n')}\n};`);
