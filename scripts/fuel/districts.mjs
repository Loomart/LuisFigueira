/**
 * Genera src/lib/fuel/districts.js: en qué celdas de 0,2° tiene gasolineras cada distrito de Portugal
 * continental, para saber cuáles pedir a la DGEG alrededor de un punto. Sale de la propia lista oficial:
 *   node scripts/fuel/districts.mjs > src/lib/fuel/districts.js
 */
const API = 'https://precoscombustiveis.dgeg.gov.pt/api/PrecoComb';
const SIZE = 0.2;
const get = async (path) => {
  const res = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()).resultado;
};
const ids = Object.fromEntries((await get('GetDistritos')).map((d) => [d.Descritivo, d.Id]));
const rows = await get('PesquisarPostos?idsTiposComb=3201,2101,2150,1120&idMarca=&idTipoPosto=&idDistrito=&idsMunicipios=&qtdPorPagina=20000&pagina=1');
if (rows.length < 5000) throw new Error(`solo ${rows.length} precios`);
const cells = {};
for (const r of rows) ((cells[ids[r.Distrito]] ||= {})[Math.floor(r.Latitude / SIZE)] ||= new Set()).add(Math.floor(r.Longitude / SIZE));
const line = (rowsOf) => Object.entries(rowsOf).sort((a, b) => a[0] - b[0]).map(([y, set]) => {
  const runs = [];
  for (const x of [...set].sort((a, b) => a - b)) { const last = runs.at(-1); if (last && last[1] === x - 1) last[1] = x; else runs.push([x, x]); }
  return `${y}:${runs.map(([a, b]) => (a === b ? a : `${a}_${b}`)).join(',')}`;
}).join(' ');
console.log('/** Generado por scripts/fuel/districts.mjs (lista de la DGEG). Distrito → celdas con gasolineras, como en provinces.js. */');
console.log(`export const DISTRICT_CELLS = {\n${Object.keys(cells).sort((a, b) => a - b).map((k) => `  ${k}: '${line(cells[k])}',`).join('\n')}\n};`);
