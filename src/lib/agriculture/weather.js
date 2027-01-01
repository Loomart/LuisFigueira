/**
 * Previsión de 16 días para los avisos de helada y de ola de calor: API gratuita y sin clave de
 * Open-Meteo (uso no comercial, datos CC BY 4.0). Solo se llama cuando la persona busca un lugar;
 * se envía el texto buscado y unas coordenadas redondeadas, y no se guarda nada.
 */
import { EFFICIENCY, kcOn } from './model.js';
import { PROCESS } from './process.js';

const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT = 12000;

export const getJson = async (url, timeout = TIMEOUT) => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`${new URL(url).hostname} ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

export const searchPlaces = async (name, lang) => {
  const q = new URLSearchParams({ name: name.trim().slice(0, 80), count: '5', language: lang, format: 'json' });
  const data = await getJson(`${GEO}?${q}`);
  return (data.results || []).map((r) => ({
    id: r.id, name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: Math.round(r.latitude * 100) / 100, lon: Math.round(r.longitude * 100) / 100, spain: r.country_code === 'ES',
  }));
};

/** Temperatura media del suelo a 6 cm de cada día (los modelos solo la dan los primeros días). */
export const soilByDay = (hourly) => {
  const days = {};
  (hourly?.time || []).forEach((time, i) => {
    const v = hourly.soil_temperature_6cm?.[i];
    if (Number.isFinite(v)) (days[time.slice(0, 10)] ||= []).push(v);
  });
  return Object.fromEntries(Object.entries(days).map(([d, list]) => [d, list.reduce((a, b) => a + b, 0) / list.length]));
};

export const fetchForecast = async ({ lat, lon }) => {
  const q = new URLSearchParams({
    latitude: String(lat), longitude: String(lon), timezone: 'auto', forecast_days: '16',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration',
    hourly: 'soil_temperature_6cm',
  });
  const { daily, hourly } = await getJson(`${FORECAST}?${q}`);
  const soil = soilByDay(hourly);
  return daily.time.map((date, i) => ({
    date, max: daily.temperature_2m_max[i], min: daily.temperature_2m_min[i],
    rain: daily.precipitation_sum[i] ?? 0, et0: daily.et0_fao_evapotranspiration[i], soil: soil[date] ?? null,
  })).filter((d) => Number.isFinite(d.max) && Number.isFinite(d.min));
};

/** Día del año de una fecha AAAA-MM-DD (el 29 de febrero cuenta como 1 de marzo). */
export const dayOfYear = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86400000) + 1;
};

export const todayOfYear = () => {
  const now = new Date();
  return dayOfYear(`${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`);
};

const inside = (w, doy) => [doy, doy + 365, doy - 365].some((d) => d >= w.from && d <= w.to);

/**
 * Avisos para el cultivo elegido. Por día: `frost` 'high' (baja del umbral de daño) o 'watch' (a menos
 * de 2 °C), `heat` true si pasa su umbral. Una ola de calor son 3 o más días seguidos.
 */
export const readForecast = (result, days) => {
  const { plan, crop, input } = result;
  const rows = days.map((d) => {
    const doy = dayOfYear(d.date);
    const limits = plan.frost.filter((w) => inside(w, doy)).map((w) => w.t10);
    const limit = limits.length ? Math.max(...limits) : null;
    const hot = inside(plan.heat, doy);
    return {
      ...d, kc: kcOn(crop, plan, doy), limit, sensitiveHeat: hot,
      frost: limit === null ? null : d.min <= limit ? 'high' : d.min <= limit + 2 ? 'watch' : null,
      heat: hot && d.max >= plan.heat.t,
    };
  });
  let wave = null; let run = [];
  for (const r of [...rows, null]) {
    if (r?.heat) { run.push(r); continue; }
    if (run.length >= 3 && !wave) wave = { from: run[0].date, to: run[run.length - 1].date, days: run.length };
    run = [];
  }
  // ¿Está la tierra a punto para sembrar o plantar? Solo cerca de la fecha del cultivo.
  let ground = null;
  const soil = rows.slice(0, 7).map((r) => r.soil).filter(Number.isFinite);
  if (crop.group !== 'tree' && soil.length >= 3 && rows.slice(0, 7).some((r) => inside({ from: plan.plant - 21, to: plan.plant + 21 }, dayOfYear(r.date)))) {
    const limit = PROCESS[crop.id].sow.ground;
    const temp = soil.reduce((a, b) => a + b, 0) / soil.length;
    ground = { temp, limit, ready: temp >= limit };
  }
  const week = rows.slice(0, 7).filter((r) => Number.isFinite(r.et0));
  const need = week.reduce((a, r) => a + r.et0 * r.kc * (crop.deficit || 1), 0);
  const rain = week.reduce((a, r) => a + (r.kc > 0 ? r.rain * 0.8 : 0), 0);
  const mm = input.water === 'irrigated' ? Math.max(0, need - rain) / EFFICIENCY[input.system] : 0;
  return {
    rows, wave, ground,
    frostHigh: rows.filter((r) => r.frost === 'high'),
    frostWatch: rows.filter((r) => r.frost === 'watch'),
    hotDays: rows.filter((r) => r.heat).length,
    growing: rows.some((r) => r.kc > 0),
    week: { mm, m3: (mm * input.area) / 1000, rain: rows.slice(0, 7).reduce((a, r) => a + r.rain, 0) },
  };
};
