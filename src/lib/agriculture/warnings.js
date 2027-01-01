/**
 * Avisos oficiales de AEMET (Meteoalerta) para un lugar. Se publican sin clave, pero no se pueden leer
 * desde el navegador: scripts/agriculture/data/ los descarga cada hora en la rama `agro-data`.
 */
import { DATA_URL } from './market.js';
import { getJson } from './weather.js';

const STALE = 6 * 36e5;
const EXPIRED = 24 * 36e5;
const LEVELS = { rojo: 3, naranja: 2, amarillo: 1 };

/** ¿Está el punto dentro del polígono [[lat, lon], …]? */
export const inPolygon = (lat, lon, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ya, xa] = poly[i]; const [yb, xb] = poly[j];
    if ((ya > lat) !== (yb > lat) && lon < ((xb - xa) * (lat - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
};

/** Avisos vigentes o por llegar, de más a menos graves. `old`: la copia tiene más de un día y no sirve. */
export const warningsAt = (data, { lat, lon }, now = Date.now()) => {
  const age = now - Date.parse(data.updated);
  if (!(age < EXPIRED)) return { old: true, stale: true, updated: data.updated, list: [] };
  const here = new Set(Object.entries(data.zones).filter(([, z]) => z.polygons.some((p) => inPolygon(lat, lon, p))).map(([id]) => id));
  const list = data.alerts.filter((x) => here.has(x.zone) && Date.parse(x.to) > now)
    .map((x) => ({ ...x, area: data.zones[x.zone].name, rank: LEVELS[x.level] || 0 }))
    .sort((a, b) => b.rank - a.rank || Date.parse(a.from) - Date.parse(b.from));
  return { old: false, stale: age > STALE, updated: data.updated, list };
};

export const fetchWarnings = () => getJson(`${DATA_URL}/warnings.json`);
