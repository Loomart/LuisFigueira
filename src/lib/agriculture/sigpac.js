/**
 * Parcela real del SIGPAC (FEGA, datos CC BY 4.0), por coordenadas o por referencia. El servicio no da
 * la superficie: se calcula con el contorno.
 */
import { inPolygon } from './warnings.js';
import { getJson } from './weather.js';

const ITEMS = 'https://sigpac-hubcloud.es/ogcapi/collections/recintos/items';
const FIELDS = ['provincia', 'municipio', 'agregado', 'zona', 'poligono', 'parcela', 'recinto'];

/** «39.12, -1.45» → { lat, lon }; «46:235:0:0:4:50:7» (o sin agregado y zona) → { ref }; si no, null. */
export const parseParcel = (text) => {
  const s = text.trim();
  const point = s.match(/^(-?\d{1,2}[.,]\d+)\s*[,;\s]\s*(-?\d{1,3}[.,]\d+)$/);
  if (point) {
    const [lat, lon] = point.slice(1).map((v) => Number(v.replace(',', '.')));
    return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
  }
  if (!/^\d+([\s:/-]+\d+)+$/.test(s)) return null;
  const n = s.split(/[\s:/-]+/).map(Number);
  if (n.length === 5) n.splice(2, 0, 0, 0);
  return n.length === 7 ? { ref: Object.fromEntries(FIELDS.map((f, i) => [f, n[i]])) } : null;
};

/** Metros por grado de latitud y de longitud (elipsoide WGS84). */
const metres = (lat) => {
  const p = (lat * Math.PI) / 180;
  return [111132.92 - 559.82 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p), 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p)];
};
const polygonsOf = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
const ringArea = (ring, [ky, kx]) => {
  const [x0, y0] = ring[0];
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) a += ((ring[i][0] - x0) * (ring[i + 1][1] - y0) - (ring[i + 1][0] - x0) * (ring[i][1] - y0)) * kx * ky;
  return Math.abs(a / 2);
};

/** Recinto listo para la página: referencia, superficie (m²), altitud, centro y contorno para dibujarlo. */
export const readParcel = (feature) => {
  const polygons = polygonsOf(feature?.geometry);
  if (!polygons.length) return null;
  const points = polygons.flatMap((p) => p[0]);
  const xs = points.map((p) => p[0]); const ys = points.map((p) => p[1]);
  const [west, east] = [Math.min(...xs), Math.max(...xs)]; const [south, north] = [Math.min(...ys), Math.max(...ys)];
  const k = metres((south + north) / 2);
  const area = polygons.reduce((sum, [outer, ...holes]) => sum + ringArea(outer, k) - holes.reduce((a, h) => a + ringArea(h, k), 0), 0);
  const width = (east - west) * k[1]; const height = (north - south) * k[0];
  const path = polygons.flat().map((ring) => `M${ring.map(([x, y]) => `${((x - west) * k[1]).toFixed(1)} ${((north - y) * k[0]).toFixed(1)}`).join('L')}Z`).join('');
  const p = feature.properties || {};
  return {
    ref: FIELDS.map((f) => p[f] ?? 0).join(':'), area, altitude: Number.isFinite(p.altitud) ? p.altitud : null,
    lat: Math.round(((south + north) / 2) * 100) / 100, lon: Math.round(((west + east) / 2) * 100) / 100, width, height, path,
  };
};

export const fetchParcel = async (query) => {
  const q = new URLSearchParams({ f: 'json', limit: '10' });
  if (query.ref) Object.entries(query.ref).forEach(([k, v]) => q.set(k, String(v)));
  else q.set('bbox', [query.lon - 2e-5, query.lat - 2e-5, query.lon + 2e-5, query.lat + 2e-5].map((v) => v.toFixed(6)).join(','));
  const list = (await getJson(`${ITEMS}?${q}`, 20000)).features || [];
  const own = query.ref ? list[0] : list.find((x) => polygonsOf(x.geometry).some(([ring]) => inPolygon(query.lat, query.lon, ring.map(([a, b]) => [b, a]))));
  return own ? readParcel(own) : null;
};
