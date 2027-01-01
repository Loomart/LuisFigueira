/**
 * Gasolineras de Portugal continental: lista oficial de la DGEG (precoscombustiveis.dgeg.gov.pt), pedida
 * desde el navegador por distrito y combustible. La DGEG no incluye Azores ni Madeira.
 */
import { getJson } from '../places.js';
import { tidy } from './stations.js';
import { DEFAULT_RANGE, FUELS } from './vehicles.js';

const DGEG = 'https://precoscombustiveis.dgeg.gov.pt/api/PrecoComb/PesquisarPostos';
const FRESH = 10 * 60e3;

/** «1,595 €» → 1.595 */
const readPrice = (v) => { const n = Number(String(v ?? '').replace(/[^\d,.]/g, '').replace(',', '.')); return n > 0 ? n : null; };

export const readPostos = (data, fuel) => {
  if (!data?.status || !Array.isArray(data.resultado)) throw new Error('formato inesperado');
  const [min, max] = FUELS[fuel].range || DEFAULT_RANGE;
  const byId = new Map();
  for (const r of data.resultado) {
    const price = readPrice(r.Preco); const lat = Number(r.Latitude); const lon = Number(r.Longitude);
    if (!(price >= min && price <= max) || !(lat > 36.8 && lat < 42.3 && lon > -9.7 && lon < -6)) continue;
    const old = byId.get(r.Id);
    if (old && old.prices[fuel] <= price) continue; // dos variantes del mismo combustible: la más barata
    byId.set(r.Id, {
      id: `pt${r.Id}`, name: tidy(r.Nome), address: tidy(r.Morada), town: tidy(r.Localidade || r.Municipio), hours: '', lat, lon,
      prices: { [fuel]: price }, date: String(r.DataAtualizacao || '').slice(0, 10),
    });
  }
  return [...byId.values()];
};

const cache = new Map();
export const fetchDistrict = (district, fuel) => {
  const key = `${district} ${fuel}`;
  const old = cache.get(key);
  if (old && Date.now() - old.at < FRESH) return old.job;
  const q = new URLSearchParams({ idsTiposComb: FUELS[fuel].pt.join(','), idMarca: '', idTipoPosto: '', idDistrito: district, idsMunicipios: '', qtdPorPagina: '5000', pagina: '1' });
  const job = getJson(`${DGEG}?${q}`, 30000).then((data) => ({ rows: readPostos(data, fuel), updated: '' }));
  cache.set(key, { at: Date.now(), job });
  job.catch(() => cache.delete(key));
  return job;
};
