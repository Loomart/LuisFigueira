/**
 * Descarga los datos públicos que /agricultura no puede pedir desde el navegador y deja JSON pequeños
 * en la carpeta indicada (.github/workflows/agro-data.yml los publica en la rama `agro-data`):
 *   node scripts/agriculture/data/fetch.mjs <carpeta>
 * `warnings.json` (AEMET) en cada ejecución; `prices.json` (Comisión Europea) si tiene más de 20 horas.
 * Si un servicio falla se queda la copia anterior, y el error sale al final.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildPrices, buildWarnings, readTar } from './parse.mjs';

const dir = process.argv[2] || 'agro-data';
mkdirSync(dir, { recursive: true });
const EU = 'https://api.tech.ec.europa.eu/agrifood/api';
const AEMET = 'https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss/CAP_AFAE_RSS.xml';
const get = async (url, none = false) => {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { headers: { Accept: '*/*' }, signal: AbortSignal.timeout(90000) });
      if (none && res.status === 404) return null;
      if (!res.ok) throw new Error(`${new URL(url).hostname}: ${res.status}`);
      return res;
    } catch (e) {
      if (i >= 2) throw e;
      await new Promise((r) => { setTimeout(r, 5000 * (i + 1)); });
    }
  }
};
const read = (name) => { try { return JSON.parse(readFileSync(`${dir}/${name}`, 'utf8')); } catch { return null; } };
const save = (name, data) => writeFileSync(`${dir}/${name}`, JSON.stringify({ updated: new Date().toISOString(), ...data }));

const prices = async () => {
  if (Date.now() - Date.parse(read('prices.json')?.updated) < 20 * 36e5) return 'precios: aún recientes';
  const year = new Date().getFullYear();
  const years = [year - 3, year - 2, year - 1, year];
  const rows = async (path) => {
    const out = [];
    for (const y of years) {
      const res = await get(`${EU}/${path}?memberStateCodes=ES&beginDate=01/01/${y}&endDate=31/12/${y}`, true);
      const data = res && await res.json(); // 404 = todavía no hay datos de ese año
      if (Array.isArray(data)) out.push(...data);
    }
    if (!out.length) throw new Error('sin datos');
    return out;
  };
  const sources = { fruit: 'fruitAndVegetable/pricesSupplyChain', cereal: 'cereal/prices', olive: 'oliveOil/prices', oilseed: 'oilseeds/prices' };
  const bySource = {}; const failed = [];
  for (const [id, path] of Object.entries(sources)) {
    try { bySource[id] = await rows(path); } catch (e) { failed.push(`${id}: ${e.message}`); }
  }
  const series = { ...read('prices.json')?.series, ...buildPrices(bySource) };
  if (!Object.keys(series).length) throw new Error(`sin precios (${failed.join('; ')})`);
  save('prices.json', { series });
  if (failed.length) throw new Error(`precios incompletos (${failed.join('; ')})`);
  return `precios: ${Object.keys(series).length} series (${Object.keys(series).join(', ')})`;
};

const warnings = async () => {
  const rss = await (await get(AEMET)).text();
  const link = rss.match(/https?:\/\/[^\s<"]+_AFAE\.tar(?:\.gz)?/)?.[0];
  if (!link || new URL(link).hostname !== 'www.aemet.es') throw new Error('AEMET: no aparece el fichero de avisos');
  const files = readTar(Buffer.from(await (await get(link)).arrayBuffer()));
  if (!files.length) throw new Error('AEMET: fichero vacío');
  const data = buildWarnings(files);
  save('warnings.json', data);
  return `avisos: ${files.length} ficheros, ${data.alerts.length} avisos en ${Object.keys(data.zones).length} zonas`;
};

const results = await Promise.allSettled([warnings(), prices()]);
results.forEach((r) => (r.status === 'fulfilled' ? console.log(`✓ ${r.value}`) : console.error(`✗ ${r.reason.message}`)));
if (results.some((r) => r.status === 'rejected')) process.exitCode = 1;
