/**
 * Puntos de recarga de los registros oficiales (puntos de acceso nacional: DGT en España, MOBI.E en
 * Portugal). Pesan unos 80 y 190 MB: .github/workflows/fuel-data.yml los reparte cada día en casillas de
 * 1° en la rama `fuel-data` (las portuguesas empiezan por `pt_`). Sin precios ni si el punto está libre:
 * las tarifas de MOBI.E son solo la parte del operador, sin la energía, y darían un precio falso.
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
  const { updated, tiles: known, pt } = await fetchIndex();
  const files = [known?.[key] && key, pt?.tiles[key] && `pt_${key}`].filter(Boolean);
  return { rows: (await Promise.all(files.map(fetchTile))).flat().map(readSite), updated: updated || pt?.updated || '' };
};

export const nearbyChargers = (rows, point, { radius, plug, minKw, sort }) => {
  const fits = (p) => (plug === 'all' || p.type === plug) && (!minKw || p.kw >= minKw);
  const list = rows.map((s) => ({ ...s, fit: s.plugs.filter(fits), km: distance(point, s) })).filter((s) => s.fit.length && s.km <= radius)
    .map((s) => ({ ...s, kw: Math.max(...s.fit.map((p) => p.kw || 0)) }));
  return list.sort(sort === 'power' ? (a, b) => b.kw - a.kw || a.km - b.km : (a, b) => a.km - b.km);
};
