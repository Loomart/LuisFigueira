/**
 * Precios de España del portal agroalimentario de la Comisión Europea. Su API no admite llamadas desde
 * el navegador: scripts/agriculture/data/ los descarga una vez al día y los deja en la rama `agro-data`.
 *
 * `price: true` = lo que cobra el agricultor (o sale del silo): sustituye a la estimación de la página.
 * `price: false` = precio a la salida del almacén de envasado, que incluye ese trabajo: solo se enseña.
 */
import { monthOf } from './climate.js';
import { getJson } from './weather.js';

export const DATA_URL = 'https://raw.githubusercontent.com/Loomart/LuisFigueira/agro-data';

const farm = (variety) => ({ source: 'fruit', variety, stage: 'Farmgate price', price: true });
const packed = (variety) => ({ source: 'fruit', variety, stage: 'Ex-packaging station price', price: false });
// `variety` y `product` son el comienzo del nombre que da la API.
export const SERIES = {
  tomatoRound: farm('Tomatoes - Round'), tomatoCherry: farm('Tomatoes - Cherry'),
  appleGolden: farm('Apples - Golden'), appleGala: farm('Apples - Gala'), appleFuji: farm('Apples - Fuji'),
  orange: farm('Oranges - National weighted average'), peach: farm('Peaches - National weighted average'),
  pepper: packed('Peppers - All'), zucchini: packed('Courgettes - All'), melon: packed('Melons - All'), potato: packed('Ware potatoes'),
  onion: packed('Onions - All'), garlic: packed('Garlic - All'), lettuce: packed('Lettuces - All'), cherry: packed('Cherries - All types'), avocado: packed('Avocados - All'),
  carrot: packed('Carrots - All'), greenBean: packed('Beans - All'), cucumber: packed('Cucumbers - All'), eggplant: packed('Egg Plants - All'),
  watermelon: packed('Water Melons - All'), strawberry: packed('Strawberries - All'),
  wheatSoft: { source: 'cereal', product: 'Milling wheat', price: true }, wheatDurum: { source: 'cereal', product: 'Durum wheat', price: true },
  maize: { source: 'cereal', product: 'Feed maize', price: true },
  sunflowerOleic: { source: 'oilseed', product: 'Sunflower', oleic: true, price: true }, sunflower: { source: 'oilseed', product: 'Sunflower', oleic: false, price: true },
  virginOil: { source: 'olive', product: 'Virgin olive oil', price: true },
};
const BY_CROP = {
  tomato: { salad: 'tomatoRound', cherry: 'tomatoCherry' }, apple: { golden: 'appleGolden', gala: 'appleGala', fuji: 'appleFuji' },
  orange: 'orange', peach: 'peach', pepper: 'pepper', zucchini: 'zucchini', melon: 'melon', potato: 'potato', onion: 'onion', garlic: 'garlic',
  lettuce: 'lettuce', cherry: 'cherry', avocado: 'avocado', wheat: { soft: 'wheatSoft', durum: 'wheatDurum' }, maize: 'maize', carrot: 'carrot', greenBean: 'greenBean', cucumber: 'cucumber', eggplant: 'eggplant', watermelon: 'watermelon', strawberry: 'strawberry',
  sunflower: { oleic: 'sunflowerOleic', linoleic: 'sunflower' }, olive: 'virginOil',
};
export const seriesOf = (cropId, typeId) => { const s = BY_CROP[cropId]; return (typeof s === 'object' ? s[typeId] : s) || null; };

// Aceituna: 19 % de aceite y unos 5 céntimos por kilo de molturación.
const toCropPrice = (cropId, price) => (cropId === 'olive' ? Math.max(0, price * 0.19 - 0.05) : price);

/**
 * Precio de mercado del cultivo (€/kg) y el último dato. Fruta y hortaliza: media de los meses en que se
 * cosecha, de los últimos tres años. Lo que se almacena (grano, aceite): media de los últimos doce meses.
 * `usable` si puede sustituir a `estimate`; un valor muy lejos de ella se toma por error de la fuente.
 */
export const marketFor = (data, crop, harvest, estimate) => {
  const id = seriesOf(crop.id, crop.typeId);
  const s = id && data?.series?.[id];
  if (!s) return null;
  const months = new Set();
  for (let d = harvest[0]; d <= harvest[1]; d += 5) months.add(monthOf(d));
  months.add(monthOf(harvest[1]));
  const list = [...months].map((m) => s.months[m]).filter((v) => v > 0);
  const stored = SERIES[id].source !== 'fruit';
  const raw = stored ? s.year : list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
  const price = raw > 0 ? toCropPrice(crop.id, raw) : null;
  const sane = price !== null && price > estimate * 0.3 && price < estimate * 3.5;
  return { id, price, stored, last: s.last, usable: SERIES[id].price && sane };
};

let pending = null;
export const fetchMarket = () => {
  pending ||= getJson(`${DATA_URL}/prices.json`).catch((e) => { pending = null; throw e; });
  return pending;
};
