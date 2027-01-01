import { summarize, toZone } from '../../src/lib/agriculture/localClimate.js';
import { ZONES } from '../../src/lib/agriculture/climate.js';
const get = async (u) => { const r = await fetch(u, { headers: { Origin: 'https://example.com' } }); const d = await r.json().catch(() => null); return [d, `${r.status} cors=${r.headers.get('access-control-allow-origin')}`]; };
const step = async (k, f) => { try { await f(); } catch (e) { console.log(`PROBE ${k} ERROR`, String(e.cause || e)); } };
for (const [id, la, lo] of [['mediterranean', 39.48, -0.37], ['plateau', 41.64, -4.75]]) await step(id, async () => {
  const [d, s] = await get(`https://archive-api.open-meteo.com/v1/archive?latitude=${la}&longitude=${lo}&start_date=2016-01-01&end_date=2025-12-31&timezone=auto&daily=temperature_2m_max,temperature_2m_min,precipitation_sum`);
  const z = toZone(summarize(d.daily, la), 'x'); const n = ZONES.find((q) => q.id === id);
  console.log('PROBE archive', s, z.id); for (const k of ['TM', 'Tm', 'R', 'DH', 'sdMin', 'sdMax']) console.log(k, JSON.stringify(z[k]), 'AEMET', JSON.stringify(n[k]));
});
await step('forecast', async () => { const [d, s] = await get('https://api.open-meteo.com/v1/forecast?latitude=39.12&longitude=-1.46&timezone=auto&forecast_days=16&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration&hourly=soil_temperature_6cm'); console.log('PROBE forecast', s, JSON.stringify(d).slice(0, 300), Object.entries(d.daily || {}).map(([k, v]) => `${k}:${v.length}/${v.filter((x) => x !== null).length}`).join(' '), 'soil', d.hourly?.soil_temperature_6cm.filter((x) => x !== null).length); });
for (const q of ['bbox=-0.400020,39.299980,-0.399980,39.300020', 'provincia=46&municipio=235&agregado=0&zona=0&poligono=4&parcela=50&recinto=7']) await step('sigpac', async () => { const [d, s] = await get(`https://sigpac-hubcloud.es/ogcapi/collections/recintos/items?f=json&limit=10&${q}`); console.log('PROBE sigpac', s, d?.features?.length, JSON.stringify(d?.features?.[0] || d).slice(0, 700)); });
