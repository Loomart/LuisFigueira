/** Búsqueda de lugares por nombre (Open-Meteo, sin clave) y lectura de JSON con tiempo límite. */
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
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
    lat: Math.round(r.latitude * 100) / 100, lon: Math.round(r.longitude * 100) / 100, spain: r.country_code === 'ES', country: r.country_code,
  }));
};
