/**
 * Clima del pueblo elegido: diez años de datos diarios de Open-Meteo (archivo histórico, sin clave)
 * resumidos en la misma forma que las seis zonas de climate.js. Son datos de modelo en cuadrícula:
 * suavizan las heladas de las hondonadas. Como no cambian, se guardan 30 días (en el navegador solo
 * si se aceptan las preferencias; si no, en memoria).
 */
import { STORAGE_KEYS } from '../../config/constants.js';
import { MONTH_DAYS, ZONES } from './climate.js';
import { getJson } from './weather.js';

const ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive';
const YEARS = 10;
const KEEP = 30 * 864e5;
const MAX_PLACES = 5;

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const deviation = (list) => { const m = mean(list); return Math.sqrt(mean(list.map((v) => (v - m) ** 2))); };
const round = (v) => Math.round(v * 10) / 10;

/** Zona tipo más parecida por temperaturas, y su diferencia media en °C. */
export const nearestZone = ({ TM, Tm }) => ZONES
  .map((zone) => ({ zone, gap: mean(TM.map((v, m) => (Math.abs(v - zone.TM[m]) + Math.abs(Tm[m] - zone.Tm[m])) / 2)) }))
  .reduce((a, b) => (b.gap < a.gap ? b : a));

/** Resume `daily` de Open-Meteo en datos mensuales. null si faltan demasiados días. */
export const summarize = (daily, lat) => {
  const max = Array.from({ length: 12 }, () => []); const min = max.map(() => []);
  const rain = Array(12).fill(0); const rainDays = Array(12).fill(0);
  (daily?.time || []).forEach((time, i) => {
    const m = Number(time.slice(5, 7)) - 1;
    const hi = daily.temperature_2m_max?.[i]; const lo = daily.temperature_2m_min?.[i]; const mm = daily.precipitation_sum?.[i];
    if (Number.isFinite(hi) && Number.isFinite(lo)) { max[m].push(hi); min[m].push(lo); }
    if (Number.isFinite(mm)) { rain[m] += mm; rainDays[m] += 1; }
  });
  if (max.some((l) => l.length < 60) || rainDays.some((n) => n < 60)) return null;
  const TM = max.map(mean); const Tm = min.map(mean);
  return {
    lat,
    sdMin: round(mean([0, 1, 2, 3, 11].map((m) => deviation(min[m])))),
    sdMax: round(mean([5, 6, 7].map((m) => deviation(max[m])))),
    T: TM.map((v, m) => round((v + Tm[m]) / 2)), TM: TM.map(round), Tm: Tm.map(round),
    R: rain.map((v, m) => Math.round((v / rainDays[m]) * MONTH_DAYS[m])),
    DH: min.map((l, m) => round((l.filter((v) => v <= 0).length / l.length) * MONTH_DAYS[m])),
  };
};

/** Zona completa para el modelo. Lo que no mide el clima (fechas de siembra, precio del agua) viene de la más parecida. */
export const toZone = (data, name) => {
  const { zone, gap } = nearestZone(data);
  return { ...zone, ...data, station: name, local: true, far: gap > 4 };
};

const memory = new Map();
const readStore = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.AGRO_CLIMATE)) || {}; } catch { return {}; }
};

export const fetchLocalZone = async ({ lat, lon, name }, canPersist) => {
  if (lat < 0) throw new Error('south'); // las fechas de la página son las del hemisferio norte
  const key = `${lat},${lon}`;
  const store = canPersist ? readStore() : {};
  let hit = memory.get(key) || store[key];
  if (!hit || Date.now() - hit.at > KEEP) {
    const last = new Date(Date.now() - 10 * 864e5).getFullYear() - 1; // los últimos días del año tardan en publicarse
    const q = new URLSearchParams({
      latitude: String(lat), longitude: String(lon), timezone: 'auto',
      start_date: `${last - YEARS + 1}-01-01`, end_date: `${last}-12-31`,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
    });
    const data = summarize((await getJson(`${ARCHIVE}?${q}`, 25000)).daily, lat);
    if (!data) throw new Error('empty');
    hit = { at: Date.now(), data };
  }
  memory.set(key, hit);
  if (canPersist) {
    const all = Object.entries({ ...store, [key]: hit }).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_PLACES);
    try { localStorage.setItem(STORAGE_KEYS.AGRO_CLIMATE, JSON.stringify(Object.fromEntries(all))); } catch { /* sin sitio: queda en memoria */ }
  }
  return toZone(hit.data, name);
};
