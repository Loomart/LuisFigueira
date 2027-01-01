/**
 * Descarga los registros oficiales de puntos de recarga de España (DGT) y Portugal (MOBI.E) y los deja en
 * casillas de 1° en la carpeta indicada (.github/workflows/fuel-data.yml las publica en la rama `fuel-data`):
 *   node scripts/fuel/data/fetch.mjs <carpeta con la copia anterior, o vacía>
 * Si un país falla se queda su copia anterior, y el error sale al final.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { groupTiles, readSiteXml, splitSites } from './parse.mjs';

const dir = process.argv[2] || 'fuel-data';
// `min`: con menos emplazamientos, el fichero ha llegado cortado o ha cambiado.
const COUNTRIES = {
  es: { name: 'DGT', min: 6000, prefix: '', url: 'https://nap.dgt.es/datex2/v3/miterd/EnergyInfrastructureTablePublication/electrolineras.xml' },
  pt: { name: 'MOBI.E', min: 5000, prefix: 'pt_', url: 'https://pgm.mobie.pt/integration/nap/evChargingInfra' },
};

const download = async ({ name, min, url }) => {
  const res = await fetch(url, { headers: { Accept: 'application/xml' }, signal: AbortSignal.timeout(12 * 60e3) });
  if (!res.ok) throw new Error(`${res.status}`);
  const rows = []; let seen = 0;
  for await (const xml of splitSites(res.body.pipeThrough(new TextDecoderStream()))) {
    seen += 1;
    const row = readSiteXml(xml);
    if (row) rows.push(row);
  }
  console.log(`${name}: ${seen} emplazamientos, ${rows.length} válidos`);
  if (rows.length < min) throw new Error(`solo ${rows.length} puntos`);
  return rows;
};
const retry = async (country) => {
  for (let i = 1; ; i++) {
    try { return await download(country); } catch (e) {
      console.error(`✗ ${country.name}: ${e.message}`);
      if (i >= 3) throw e;
      await new Promise((r) => { setTimeout(r, 20000 * i); });
    }
  }
};

mkdirSync(dir, { recursive: true });
let index = {};
try { index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')); } catch { /* primera copia */ }
const save = async (id) => {
  const country = COUNTRIES[id];
  const tiles = groupTiles(await retry(country));
  const own = new RegExp(`^${country.prefix}-?\\d+_-?\\d+\\.json$`);
  readdirSync(dir).filter((f) => own.test(f)).forEach((f) => rmSync(`${dir}/${f}`));
  for (const [key, list] of Object.entries(tiles)) writeFileSync(`${dir}/${country.prefix}${key}.json`, JSON.stringify(list));
  const entry = { updated: new Date().toISOString(), tiles: Object.fromEntries(Object.entries(tiles).map(([k, l]) => [k, l.length])) };
  if (id === 'es') Object.assign(index, entry); else index[id] = entry;
  console.log(`✓ ${country.name}: ${Object.keys(tiles).length} casillas`);
};
const done = await Promise.allSettled(Object.keys(COUNTRIES).map(save));
if (Object.keys(index).length) writeFileSync(`${dir}/index.json`, JSON.stringify(index));
if (done.some((r) => r.status === 'rejected')) process.exitCode = 1;
