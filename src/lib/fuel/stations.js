/**
 * Gasolineras: precios del Ministerio (Geoportal de carburantes), pedidos desde el navegador y por
 * provincia. El servicio solo responde a conexiones desde España, así que no se puede copiar con GitHub Actions.
 */
import { getJson } from '../places.js';
import { distance } from './geo.js';
import { DEFAULT_RANGE, FUELS } from './vehicles.js';

export const MINISTRY = 'https://energia.serviciosmin.gob.es';
const PATH = '/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroProvincia/';
const FRESH = 10 * 60e3;

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** «1,459» → 1.459; vacío o raro → null. */
export const readNumber = (v) => {
  const s = String(v ?? '').trim().replace(',', '.');
  const n = Number(s);
  return s && Number.isFinite(n) ? n : null;
};
/** Los nombres llegan en mayúsculas: «CALLE MAYOR, 3» → «Calle Mayor, 3». */
export const tidy = (v) => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s && s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(/.'-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s;
};
const inSpain = (lat, lon) => lat > 27 && lat < 44.5 && lon > -18.6 && lon < 4.7;
const FIELDS = Object.entries(FUELS).map(([id, f]) => [id, f.fields.map(plain), f.range || DEFAULT_RANGE]);

/** Respuesta de la API → estaciones abiertas a todo el público con algún precio. */
export const readStations = (data) => {
  if (!Array.isArray(data?.ListaEESSPrecio)) throw new Error('formato inesperado');
  return data.ListaEESSPrecio.flatMap((raw) => {
    const row = Object.fromEntries(Object.entries(raw).map(([k, v]) => [plain(k), v]));
    const lat = readNumber(row.latitud); const lon = readNumber(row['longitud (wgs84)']);
    if (!inSpain(lat, lon) || row['tipo venta'] === 'R') return []; // R = solo socios de la cooperativa o flotas
    const prices = {};
    for (const [id, fields, [min, max]] of FIELDS) {
      const found = fields.map((f) => readNumber(row[f])).filter((p) => p >= min && p <= max);
      if (found.length) prices[id] = Math.min(...found);
    }
    if (!Object.keys(prices).length) return [];
    return [{ id: String(row.ideess), name: tidy(row.rotulo), address: tidy(row.direccion), town: tidy(row.localidad || row.municipio), hours: String(row.horario ?? '').trim(), lat, lon, prices }];
  });
};

const cache = new Map();
/** Una provincia, con la hora que da el Ministerio. Se reutiliza diez minutos. */
export const fetchProvince = (code) => {
  const old = cache.get(code);
  if (old && Date.now() - old.at < FRESH) return old.job;
  const job = getJson(`${MINISTRY}${PATH}${code}`, 30000).then((data) => ({ rows: readStations(data), updated: data.Fecha || '' }));
  cache.set(code, { at: Date.now(), job });
  job.catch(() => cache.delete(code));
  return job;
};

/** Las que tienen ese carburante dentro del radio, por precio o por distancia. */
export const nearbyStations = (rows, point, { fuel, radius, sort }) => {
  const list = rows.filter((s) => s.prices[fuel]).map((s) => ({ ...s, price: s.prices[fuel], km: distance(point, s) })).filter((s) => s.km <= radius);
  return list.sort(sort === 'near' ? (a, b) => a.km - b.km : (a, b) => a.price - b.price || a.km - b.km);
};
export const median = (values) => {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b); const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
