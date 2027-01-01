/**
 * Puntos de recarga del registro oficial (Punto de Acceso Nacional de la DGT). El fichero pesa unos 80 MB:
 * .github/workflows/fuel-data.yml lo reparte cada día en casillas de 1° en la rama `fuel-data`.
 * El registro no incluye precios ni si el punto está libre.
 */
import { getJson } from '../places.js';
import { distance } from './geo.js';

const DATA_URL = 'https://raw.githubusercontent.com/Loomart/LuisFigueira/fuel-data';
export const PLUGS = ['t2', 'ccs', 'chademo', 'schuko', 'other'];
export const DC_FROM = 22.5; // kW: por encima se supone corriente continua, si no se sabe el conector
export const isDc = (plug) => plug === 'ccs' || plug === 'chademo';

let index = null;
const fetchIndex = () => {
  index ||= getJson(`${DATA_URL}/index.json`).catch((e) => { index = null; throw e; });
  return index;
};
const tiles = new Map();
const fetchTile = (key) => {
  if (!tiles.has(key)) {
    const job = getJson(`${DATA_URL}/${key}.json`, 20000);
    tiles.set(key, job);
    job.catch(() => tiles.delete(key));
  }
  return tiles.get(key);
};
/** Fila compacta (la escribe scripts/fuel/data/parse.mjs) → punto de recarga. */
export const readSite = ([id, name, address, town, lat, lon, operator, hours, plugs]) => ({
  id, name, address, town, lat, lon, operator, hours, plugs: plugs.map(([type, kw, count]) => ({ type, kw, count })),
});
export const fetchChargers = async (key) => {
  const { updated, tiles: known } = await fetchIndex();
  return { rows: known[key] ? (await fetchTile(key)).map(readSite) : [], updated };
};

export const nearbyChargers = (rows, point, { radius, plug, minKw, sort }) => {
  const fits = (p) => (plug === 'all' || p.type === plug) && (!minKw || p.kw >= minKw);
  const list = rows.map((s) => ({ ...s, fit: s.plugs.filter(fits), km: distance(point, s) })).filter((s) => s.fit.length && s.km <= radius)
    .map((s) => ({ ...s, kw: Math.max(...s.fit.map((p) => p.kw || 0)) }));
  return list.sort(sort === 'power' ? (a, b) => b.kw - a.kw || a.km - b.km : (a, b) => a.km - b.km);
};
