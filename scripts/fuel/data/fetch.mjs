/**
 * Descarga el registro oficial de puntos de recarga y lo deja en casillas de 1° en la carpeta indicada
 * (.github/workflows/fuel-data.yml las publica en la rama `fuel-data`):
 *   node scripts/fuel/data/fetch.mjs <carpeta vacía>
 * Si algo falla no escribe nada y la rama se queda con la copia anterior.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { groupTiles, readSiteXml, splitSites } from './parse.mjs';

const dir = process.argv[2] || 'fuel-data';
const PATH = '/datex2/v3/miterd/EnergyInfrastructureTablePublication/electrolineras.xml';
const HOSTS = ['https://nap.dgt.es', 'https://infocar.dgt.es'];
const MIN_SITES = 3000; // hay más de diez mil: con menos, el fichero ha llegado cortado o ha cambiado

const download = async (host) => {
  const res = await fetch(host + PATH, { headers: { Accept: 'application/xml' }, signal: AbortSignal.timeout(8 * 60e3) });
  if (!res.ok) throw new Error(`${res.status}`);
  const rows = []; let seen = 0;
  for await (const xml of splitSites(res.body.pipeThrough(new TextDecoderStream()))) {
    seen += 1;
    const row = readSiteXml(xml);
    if (row) rows.push(row);
  }
  console.log(`${host}: ${seen} emplazamientos, ${rows.length} válidos`);
  if (rows.length < MIN_SITES) throw new Error(`solo ${rows.length} puntos`);
  return rows;
};

let rows = null;
for (const host of [...HOSTS, ...HOSTS]) {
  try { rows = await download(host); break; } catch (e) { console.error(`✗ ${host}: ${e.message}`); }
}
if (!rows) process.exit(1);
const tiles = groupTiles(rows);
mkdirSync(dir, { recursive: true });
for (const [key, list] of Object.entries(tiles)) writeFileSync(`${dir}/${key}.json`, JSON.stringify(list));
writeFileSync(`${dir}/index.json`, JSON.stringify({ updated: new Date().toISOString(), tiles: Object.fromEntries(Object.entries(tiles).map(([k, l]) => [k, l.length])) }));
console.log(`✓ ${rows.length} puntos en ${Object.keys(tiles).length} casillas`);
