/**
 * Comprueba el planificador de /agricultura: textos en los cuatro idiomas, clima (los días de helada
 * simulados se parecen a los medidos por AEMET), riego (cerca de las dotaciones del IMIDA en Murcia),
 * cuentas coherentes en todas las combinaciones, y los avisos de la previsión con días inventados.
 */
import { readFileSync } from 'node:fs';
import { CROPS, GROUPS } from '../../src/lib/agriculture/crops.js';
import { MONTH_DAYS, ZONES, daily, monthOf, normalCdf, wrapDay } from '../../src/lib/agriculture/climate.js';
import { AREA, buildPlan, canRainfed, frostDamage, histogram, normalize } from '../../src/lib/agriculture/model.js';
import { PHASES, PROCESS, buildProcess, finalProduct, monthRuns, seedNeeds } from '../../src/lib/agriculture/process.js';
import { nearestZone, summarize, toZone } from '../../src/lib/agriculture/localClimate.js';
import { SERIES, marketFor, seriesOf } from '../../src/lib/agriculture/market.js';
import { parseParcel, readParcel } from '../../src/lib/agriculture/sigpac.js';
import { inPolygon, warningsAt } from '../../src/lib/agriculture/warnings.js';
import { buildPrices, buildWarnings, readPrice, readTar } from './data/parse.mjs';
import { dayOfYear, readForecast, soilByDay } from '../../src/lib/agriculture/weather.js';

const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// Textos: mismas claves que en español, y todo lo que pide el catálogo.
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const texts = Object.fromEntries(['es', 'en', 'pt', 'fr'].map((l) => [l, JSON.parse(readFileSync(`src/i18n/locales/${l}/translation.json`, 'utf8')).agriculture]));
const esKeys = flat(texts.es).map(([k]) => k).sort();
for (const [lang, tree] of Object.entries(texts)) {
  const rows = flat(tree);
  check(JSON.stringify(rows.map(([k]) => k).sort()) === JSON.stringify(esKeys), `${lang}: claves distintas del español`);
  rows.forEach(([k, v]) => check(typeof v === 'string' && v.trim() === v && v !== '', `${lang}: texto vacío en ${k}`));
  const es = Object.fromEntries(flat(texts.es));
  rows.forEach(([k, v]) => check(JSON.stringify((v.match(/{{\w+}}/g) || []).sort()) === JSON.stringify((es[k]?.match(/{{\w+}}/g) || []).sort()), `${lang}: variables distintas en ${k}`));
  for (const c of CROPS) {
    const own = tree.crops[c.id];
    check(own?.name && own.water, `${lang}: faltan textos de ${c.id}`);
    c.types.forEach((x) => check(own?.types[x.id], `${lang}: falta el tipo ${c.id}.${x.id}`));
    [...c.pruning, ...c.types.flatMap((x) => x.pruning || [])].forEach((x) => check(own?.pruning?.[x.id]?.title && own.pruning[x.id].text, `${lang}: falta la poda ${c.id}.${x.id}`));
  }
  ZONES.forEach((z) => check(tree.zones[z.id], `${lang}: falta la zona ${z.id}`));
  ['frost', 'heat'].forEach((h) => ['before', 'during', 'after'].forEach((w) => GROUPS.forEach((g) => check(tree.climate[h][w][g]?.length >= 2, `${lang}: faltan medidas ${h}.${w}.${g}`))));
}

// De la semilla al producto: los mismos textos en cada idioma, y ningún cultivo sin alguno de sus pasos.
const process_ = Object.fromEntries(['es', 'en', 'pt', 'fr'].map((l) => [l, JSON.parse(readFileSync(`src/lib/agriculture/process/${l}.json`, 'utf8'))]));
const CROP_TEXTS = ['seed', 'plant', 'care', 'form', 'pests', 'harvest', 'store', 'product'];
const varsIn = (v) => JSON.stringify((v?.match(/{{\w+}}/g) || []).sort());
const esProcess = Object.fromEntries(flat(process_.es));
for (const [lang, tree] of Object.entries(process_)) {
  const rows = flat(tree);
  check(JSON.stringify(rows.map(([k]) => k).sort()) === JSON.stringify(Object.keys(esProcess).sort()), `proceso ${lang}: claves distintas del español`);
  rows.forEach(([k, v]) => check(typeof v === 'string' && v.trim() === v && v.length > 1 && varsIn(v) === varsIn(esProcess[k]), `proceso ${lang}: texto mal en ${k}`));
  CROPS.forEach((c) => check(CROP_TEXTS.every((k) => tree.crops[c.id]?.[k]), `proceso ${lang}: faltan pasos de ${c.id}`));
}
const ALWAYS = ['seed', 'soil', 'plant', 'care', 'form', 'pests', 'harvest', 'store', 'product', 'next'];
for (const c of CROPS) for (const type of c.types) for (const z of ZONES) for (const water of ['irrigated', 'rainfed']) {
  const r = buildPlan({ crop: c.id, type: type.id, zone: z.id, water, area: 10000 }, 50);
  const steps = buildProcess(r);
  const ids = steps.map((x) => x.id);
  const name = `proceso ${c.id}/${type.id}/${z.id}/${water}`;
  check([...ALWAYS, ...(c.group === 'tree' ? ['train'] : ['emerge'])].every((x) => ids.includes(x)), `${name}: falta un paso (${ids})`);
  check(new Set(ids).size === ids.length && ids[0] === 'seed' && ids.at(-1) === 'next', `${name}: pasos repetidos o mal empezados`);
  check(ids.includes('water') || r.water.m3 < 1, `${name}: riega y no lo cuenta`);
  check(ids.includes('prune') === r.plan.pruning.length > 0, `${name}: podas sin paso`);
  const order = steps.map((x) => PHASES.indexOf(x.phase));
  check(order.every((n, i) => n >= 0 && (i === 0 || n >= order[i - 1])), `${name}: fases desordenadas`);
  steps.forEach((x) => {
    check(process_.es.titles[x.title], `${name}: sin título ${x.title}`);
    x.text.forEach((k) => check(k.startsWith('crop.') ? process_.es.crops[c.id][k.slice(5)] : process_.es.shared[k], `${name}: sin texto ${k}`));
    check(x.from === undefined || (Number.isFinite(x.from) && x.to >= x.from), `${name}: fechas mal en ${x.id}`);
  });
  if (c.group !== 'tree') {
    const day = (id) => steps.find((x) => x.id === id).from;
    const line = PROCESS[c.id].sow.how === 'tray' ? ['seed', 'emerge', 'harden', 'plant', 'form', 'harvest'] : ['seed', 'soil', 'plant', 'emerge', 'form', 'harvest'];
    line.forEach((id, i) => check(i === 0 || day(id) > day(line[i - 1]), `${name}: ${id} va antes que ${line[i - 1]}`));
  }
  const need = seedNeeds(r);
  check(need.trees ? need.trees >= r.plants : need.kg > 0, `${name}: cantidad de semilla imposible`);
  const made = finalProduct(r);
  check(!made || (made.amount > 0 && made.amount < r.tonnes.p50 * 1000 && texts.es.process.made[made.id]), `${name}: producto final imposible`);
}
check(JSON.stringify([monthRuns([0, 1, 10, 11]), monthRuns([3, 4, 6]), monthRuns([...Array(12).keys()])]) === '[[[10,1]],[[3,4],[6,6]],[[0,11]]]', 'Tramos de meses');
// Dosis de siembra habituales por hectárea (kg).
const DOSE = { tomato: [0.05, 0.3], onion: [1, 3], potato: [1800, 3000], garlic: [700, 1300], maize: [20, 35], sunflower: [3, 6], chickpea: [80, 180], wheat: [150, 220], lettuce: [0.04, 0.15], carrot: [1.2, 3], greenBean: [40, 100], dryBean: [70, 140], pea: [80, 180], broadBean: [80, 180], spinach: [6, 20], broccoli: [0.1, 0.3], watermelon: [0.1, 0.4], cucumber: [0.4, 1.5] };
for (const [id, [lo, hi]] of Object.entries(DOSE)) {
  const { kg } = seedNeeds(buildPlan({ crop: id, area: 10000 }, 50));
  check(kg >= lo && kg <= hi, `Semilla de ${id}: ${kg.toFixed(2)} kg/ha, lo habitual es ${lo}-${hi}`);
}

// Clima: la variación diaria de mínimas debe dar los días de helada medidos.
for (const z of ZONES) {
  [z.T, z.TM, z.Tm, z.R, z.DH].forEach((a) => check(a.length === 12, `${z.id}: faltan meses`));
  const year = z.Tm.reduce((a, tm, m) => a + MONTH_DAYS[m] * normalCdf(-tm / z.sdMin), 0);
  const real = z.DH.reduce((a, b) => a + b, 0);
  check(near(year, real, Math.max(2, real * 0.15)), `${z.id}: ${year.toFixed(1)} días de helada simulados y ${real.toFixed(1)} medidos`);
}
check(wrapDay(366) === 1 && wrapDay(0) === 365 && monthOf(365) === 11 && monthOf(1) === 0 && monthOf(32) === 1, 'Días del año mal calculados');
check(near(daily(ZONES[0].T, 1), 12.2, 0.2) && near(daily(ZONES[0].T, 365), 12.2, 0.2), 'La interpolación falla en fin de año');

// Riego: dotaciones del IMIDA (Murcia, m³/ha) frente al litoral mediterráneo.
const IMIDA = { olive: 3969, almond: 3806, vine: 1400, orange: 6082, cherry: 4525, peach: 5471, apple: 5343 };
for (const [id, m3] of Object.entries(IMIDA)) {
  const got = buildPlan({ crop: id, area: 10000 }, 50).water.m3ha;
  check(near(got, m3, m3 * 0.15), `Riego de ${id}: ${Math.round(got)} m³/ha, IMIDA ${m3}`);
}

// Todas las combinaciones.
let plans = 0;
for (const c of CROPS) for (const type of c.types) for (const z of ZONES) for (const water of ['irrigated', 'rainfed']) {
  if (water === 'rainfed' && !canRainfed(c, z.id)) continue;
  for (const area of [50, 10000, 300000]) {
    const r = buildPlan({ crop: c.id, type: type.id, zone: z.id, water, area }, 120);
    const name = `${c.id}/${type.id}/${z.id}/${water}/${area}`;
    plans += 1;
    check([r.margin.p10, r.margin.p50, r.margin.p90, r.costTotal, r.hours.total, r.water.m3, r.tonnes.p50].every(Number.isFinite), `${name}: número no válido`);
    check(r.margin.p10 <= r.margin.p50 && r.margin.p50 <= r.margin.p90, `${name}: percentiles desordenados`);
    check(r.margin.lossProb >= 0 && r.margin.lossProb <= 1 && r.costTotal > 0, `${name}: probabilidad o coste imposible`);
    check(near(r.hours.months.reduce((a, b) => a + b, 0), r.hours.total, r.hours.total * 0.001), `${name}: las horas por mes no suman el total`);
    check((water === 'rainfed') === (r.water.m3 === 0), `${name}: riego incoherente`);
    check(near(histogram(r.margin.sorted).reduce((a, b) => a + b.share, 0), 1, 1e-9), `${name}: el histograma no suma 1`);
    check(r.months.every((m) => m.etc >= 0 && m.etc < 300), `${name}: consumo mensual imposible`);
  }
}

// Comportamiento.
const base = { crop: 'almond', type: 'late', zone: 'plateau', area: 10000 };
const plain = buildPlan(base);
check(JSON.stringify(plain.margin) === JSON.stringify(buildPlan(base).margin), 'El mismo dato da resultados distintos');
check(buildPlan({ ...base, frostGuard: true }).climate.frostLoss < plain.climate.frostLoss * 0.6, 'Proteger de heladas no baja la pérdida');
check(buildPlan({ ...base, type: 'extraLate' }).climate.frostLoss < plain.climate.frostLoss, 'Florecer más tarde no baja las heladas');
check(buildPlan({ ...base, type: 'early' }).climate.frostLoss > plain.climate.frostLoss, 'Florecer antes no sube las heladas');
const hot = { crop: 'tomato', zone: 'south', area: 10000 };
check(buildPlan({ ...hot, heatGuard: true }).climate.heatLoss < buildPlan(hot).climate.heatLoss * 0.7, 'Proteger del calor no baja la pérdida');
check(buildPlan({ ...hot, ownLabour: true }).costs.labour === 0, 'El trabajo propio cuenta como coste');
check(buildPlan({ crop: 'avocado', zone: 'mountain' }).fit.level === 'poor', 'El aguacate no puede ir bien con heladas fuertes');
check(buildPlan({ crop: 'avocado', zone: 'subtropical' }).fit.level === 'good', 'El aguacate debe ir bien en la costa subtropical');
check(buildPlan({ crop: 'wheat', zone: 'plateau', water: 'rainfed' }).fit.level === 'good', 'El trigo debe ir bien en la meseta');
check(frostDamage(-2, -2, -4) === 0.1 && near(frostDamage(-4, -2, -4), 0.9, 1e-9) && frostDamage(1, -2, -4) === 0 && frostDamage(-9, -2, -4) === 1, 'Curva de daño por helada');
// La página es para la familia: nada de monedas, precios ni ventas en sus textos (decisión del dueño).
for (const l of ['es', 'en', 'pt', 'fr']) {
  const money = `${JSON.stringify(texts[l])}${JSON.stringify(process_[l])}`.replace(/"[^"]*":/g, '').match(/[€$£]|\b(euros?|dinero|money|dinheiro|precios?|prices?|preços?|prix|rentabilidad|beneficio|profit|lucro|bénéfice|vender?|sell|sold|vendre)\b/i);
  check(!money, `${l}: texto de dinero en Agricultura («${money?.[0]}»)`);
}
const odd = normalize({ crop: 'x', type: 'y', zone: 'z', area: 'abc', wage: '-3', price: 'NaN', system: 'q', soil: 'q' });
check(odd.crop === 'tomato' && odd.type === 'salad' && odd.area === 100 && odd.wage === 12 && odd.price === null && odd.system === 'drip' && odd.soil === 'loam', 'Entradas raras sin corregir');
check(normalize({ area: 1e12 }).area === AREA.max && normalize({ area: 1 }).area === AREA.min, 'Tamaño fuera de límites');
check(normalize({ crop: 'tomato', water: 'rainfed' }).water === 'irrigated', 'Tomate de secano');

check(buildPlan({ crop: 'raspberry', zone: 'south', area: 10000 }).fit.level === 'poor' && buildPlan({ crop: 'broadBean', type: 'spring', zone: 'plateau', area: 10000 }).fit.level !== 'poor', 'La frambuesa de otoño no aguanta el calor del sur y el haba tardía sí vale en la meseta');
check(buildPlan({ crop: 'strawberry', type: 'tunnel', zone: 'mediterranean', area: 10000 }).tonnes.mean > buildPlan({ crop: 'strawberry', type: 'open', zone: 'mediterranean', area: 10000 }).tonnes.mean * 1.8, 'La fresa en túnel da más');

// Avisos con previsiones inventadas.
const week = (start, list) => list.map(([min, max, rain = 0], i) => ({ date: new Date(Date.parse(start) + i * 864e5).toISOString().slice(0, 10), min, max, rain, et0: 5 }));
check(dayOfYear('2027-12-31') === 365 && dayOfYear('2028-02-29') === 60 && dayOfYear('2027-01-01') === 1, 'Día del año de una fecha');
const bloom = readForecast(buildPlan({ crop: 'almond', type: 'early', area: 10000 }), week('2027-02-12', [[5, 15], [-3, 12], [0, 12], [6, 16]]));
check(bloom.frostHigh.length === 1 && bloom.frostWatch.length === 1, 'Aviso de helada en flor del almendro');
const summer = week('2027-06-20', [[20, 34], [20, 37], [21, 38], [22, 39], [20, 30], [20, 36], [20, 30]]);
const wave = readForecast(buildPlan({ crop: 'tomato', area: 1000 }), summer);
check(wave.wave?.days === 3 && wave.wave.from === '2027-06-21' && wave.hotDays === 4 && wave.week.m3 > 20 && wave.week.m3 < 60, 'Aviso de ola de calor en tomate');
const winter = readForecast(buildPlan({ crop: 'tomato', area: 1000 }), week('2027-01-02', [[-5, 8], [-4, 8]]));
check(!winter.growing && !winter.frostHigh.length && winter.week.m3 === 0, 'El tomate no está en el campo en enero');
const wrap = readForecast(buildPlan({ crop: 'orange', area: 1000 }), week('2027-01-02', [[-4, 9]]));
check(wrap.frostHigh.length === 1, 'La naranja en el árbol sufre en enero');

const soil = (temp) => week('2027-04-05', Array(7).fill([9, 20])).map((d) => ({ ...d, soil: temp }));
const garden = buildPlan({ crop: 'tomato', area: 1000 });
check(readForecast(garden, soil(10)).ground?.ready === false && readForecast(garden, soil(15)).ground?.ready === true, 'Aviso de tierra fría o a punto');
check(readForecast(garden, summer.map((d) => ({ ...d, soil: 25 }))).ground === null && readForecast(garden, week('2027-04-05', [[9, 20]])).ground === null, 'Aviso de tierra fuera de fecha o sin datos');
check(soilByDay({ time: ['2027-04-05T00:00', '2027-04-05T01:00', '2027-04-06T00:00'], soil_temperature_6cm: [10, 12, null] })['2027-04-05'] === 11 && Object.keys(soilByDay(undefined)).length === 0, 'Media diaria del suelo');

// Clima del pueblo: diez años inventados a partir de cada zona tienen que dar otra vez esa zona.
for (const zone of ZONES) {
  const days = { time: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_sum: [] };
  for (let d = Date.UTC(2017, 0, 1), i = 0; d < Date.UTC(2027, 0, 1); d += 864e5, i++) {
    const time = new Date(d).toISOString().slice(0, 10); const m = Number(time.slice(5, 7)) - 1;
    const z = [-1.5, -0.5, 0.5, 1.5][i % 4] / Math.sqrt(1.25);
    days.time.push(time); days.temperature_2m_max.push(zone.TM[m] + z * zone.sdMax); days.temperature_2m_min.push(zone.Tm[m] + z * zone.sdMin);
    days.precipitation_sum.push(zone.R[m] / MONTH_DAYS[m]);
  }
  const local = toZone(summarize(days, zone.lat), 'Ejemplo');
  check(local.id === zone.id && local.local && !local.far && local.station === 'Ejemplo', `${zone.id}: el clima local no reconoce su zona`);
  check(local.TM.every((v, m) => near(v, zone.TM[m], 0.15)) && local.R.every((v, m) => near(v, zone.R[m], 1)) && near(local.sdMin, zone.sdMin, 0.15), `${zone.id}: resumen del clima local`);
  const input = { crop: 'almond', type: 'early', area: 10000, zone: zone.id };
  check(near(buildPlan(input, 300, { local }).tonnes.mean, buildPlan(input, 300).tonnes.mean, 0.35), `${zone.id}: el clima local da otra cosecha`);
}
check(summarize({ time: ['2026-01-01'], temperature_2m_max: [1], temperature_2m_min: [0], precipitation_sum: [0] }, 40) === null && summarize(undefined, 40) === null, 'Clima local con pocos datos');
check(nearestZone({ TM: Array(12).fill(33), Tm: Array(12).fill(25) }).gap > 4, 'Un clima tropical no se marca como lejano');

// Precios de la UE.
check(readPrice('€204.12') === 204.12 && readPrice('€238,40') === 238.4 && readPrice('€1.204,50') === 1204.5 && readPrice('€1371.75') === 1371.75 && readPrice('') === null && readPrice('n.a.') === null, 'Lectura de precios');
const fruit = (date, price, productStage = 'Farmgate price', periodType = 'Week') => ({ beginDate: date, price, unit: '€/100Kg', periodType, variety: 'Tomatoes - Round', productStage });
const oil = (date, price) => ({ beginDate: date, price, unit: '€/100kg', product: 'Virgin olive oil (up to 2%)', market: 'x' });
const seed = (productType, price) => ({ beginDate: '22/12/2026', price, unit: 'national currency/ton', product: 'Sunflower seed', productType });
const series = buildPrices({
  fruit: [fruit('06/07/2026', '€50.00'), fruit('13/07/2026', '€70.00'), fruit('13/07/2026', '€999.00', 'Retail buying price'), fruit('01/07/2026', '€999.00', 'Farmgate price', 'Month')],
  cereal: [{ beginDate: '06/07/2026', price: '€238,40', unit: 'TONNES', productName: 'Milling wheat' }],
  olive: [oil('02/01/2024', '€800.00'), oil('01/06/2026', '€300.00'), oil('01/12/2026', '€400.00')],
  oilseed: [seed('High-oleic', '€558.69'), seed('Standard', '€452.95')],
});
check(series.tomatoRound?.months[6] === 0.6 && series.tomatoRound.months[0] === null && series.tomatoRound.last.price === 0.7, 'Serie del tomate');
check(series.wheatSoft?.year === 0.238 && series.virginOil?.year === 3.5 && series.sunflowerOleic?.year === 0.559 && series.sunflower?.year === 0.453 && !series.maize, 'Series de grano y aceite');
const market = { series };
const salad = { crop: 'tomato', type: 'salad', area: 1000 };
check(near(buildPlan(salad, 100, { market }).price, 0.6, 1e-9) && near(buildPlan({ ...salad, channel: 'direct' }, 100, { market }).price, 1.02, 1e-9), 'El precio de mercado no se usa');
check(buildPlan({ ...salad, price: 0.9 }, 100, { market }).price === 0.9 && buildPlan(salad, 100).price === 0.45 && buildPlan({ ...salad, type: 'industry' }, 100, { market }).quote === null, 'Mandan el precio propio y la estimación');
check(near(buildPlan({ crop: 'olive', area: 10000 }, 100, { market }).price, 3.5 * 0.19 - 0.05, 1e-9), 'Precio de la aceituna');
check(marketFor({ series: { pepper: { months: Array(12).fill(1), last: { date: '2026-12-21', price: 1 } } } }, { id: 'pepper', typeId: 'bell' }, [200, 220], 0.65).usable === false, 'El precio de almacén no es el del agricultor');
check(marketFor({ series: { tomatoRound: { months: Array(12).fill(60), last: {} } } }, { id: 'tomato', typeId: 'salad' }, [200, 220], 0.45).usable === false, 'Un precio disparatado se usa');
CROPS.forEach((c) => c.types.forEach((x) => { const id = seriesOf(c.id, x.id); check(!id || SERIES[id], `${c.id}.${x.id}: serie desconocida`); }));

// Avisos de AEMET: un fichero CAP dentro de un tar, como los publica.
const now = Date.parse('2027-01-01T12:00:00+01:00');
const cap = (level, expires, language = 'es-ES') => `<alert><status>Actual</status><msgType>Alert</msgType><info><language>${language}</language><eventCode><valueName>AEMET-Meteoalerta fenomeno</valueName><value>BT;Temperaturas mínimas</value></eventCode><onset>2027-01-02T00:00:00+01:00</onset><expires>${expires}</expires><parameter><valueName>AEMET-Meteoalerta nivel</valueName><value>${level}</value></parameter><parameter><valueName>AEMET-Meteoalerta parametro</valueName><value>BT;Temperatura mínima;-6 ºC</value></parameter><area><areaDesc>Zona de ejemplo</areaDesc><polygon>40,-2 40,-1 39,-1 39,-2 40,-2</polygon><geocode><valueName>AEMET-Meteoalerta zona</valueName><value>000001</value></geocode></area></info></alert>`;
const tar = (texts2) => Buffer.concat([...texts2.flatMap((x) => {
  const body = Buffer.from(x); const head = Buffer.alloc(512);
  head.write('a.xml', 0); head.write(body.length.toString(8).padStart(11, '0'), 124); head.write('0', 156);
  return [head, body, Buffer.alloc((512 - (body.length % 512)) % 512)];
}), Buffer.alloc(1024)]);
const good = cap('naranja', '2027-01-02T09:00:00+01:00');
const files = readTar(tar([good, good, cap('verde', '2027-01-02T09:00:00+01:00'), cap('rojo', '2027-01-01T09:00:00+01:00'), cap('rojo', '2027-01-02T09:00:00+01:00', 'en-GB')]));
check(files.length === 5 && files[0] === good, 'Lectura del tar');
const official = { updated: new Date(now).toISOString(), ...buildWarnings(files, now) };
check(official.alerts.length === 1 && official.alerts[0].value === 'Temperatura mínima: -6 ºC' && official.alerts[0].code === 'BT', 'Lectura de los avisos CAP');
check(warningsAt(official, { lat: 39.5, lon: -1.5 }, now).list[0]?.rank === 2 && warningsAt(official, { lat: 38, lon: -1.5 }, now).list.length === 0, 'Aviso del lugar');
check(warningsAt(official, { lat: 39.5, lon: -1.5 }, now + 7 * 36e5).stale && warningsAt(official, { lat: 39.5, lon: -1.5 }, now + 25 * 36e5).old, 'Copia vieja de los avisos');
check(inPolygon(0.5, 0.5, [[0, 0], [0, 1], [1, 1], [1, 0]]) && !inPolygon(1.5, 0.5, [[0, 0], [0, 1], [1, 1], [1, 0]]), 'Punto en polígono');

// SIGPAC.
check(JSON.stringify(parseParcel('39.12, -1.45')) === '{"lat":39.12,"lon":-1.45}' && parseParcel('39,12 -1,45')?.lon === -1.45, 'Coordenadas');
check(parseParcel('12:34:0:0:5:67:1')?.ref.recinto === 1 && parseParcel('12-34-5-67-1')?.ref.poligono === 5 && parseParcel('hola') === null && parseParcel('12:34') === null && parseParcel('95.1, 2.1') === null, 'Referencia del SIGPAC');
const square = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]];
const plot = readParcel({ properties: { provincia: 1, recinto: 2, altitud: 9 }, geometry: { type: 'Polygon', coordinates: [square(-1, 40, 0.001), square(-0.9995, 40.0002, 0.0005)] } });
check(near(plot.area, 111.04 * 85.39 * 0.75, 15) && plot.altitude === 9 && plot.ref === '1:0:0:0:0:0:2' && readParcel({}) === null, 'Superficie de la parcela');

if (errors.length) {
  console.error(`✗ ${errors.length} problemas:\n- ${errors.slice(0, 40).join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ Agricultura: ${CROPS.length} cultivos, ${ZONES.length} climas, ${plans} planes, pasos de la semilla al producto, riego, heladas, calor, clima local, precios de la UE, avisos de AEMET, SIGPAC y textos en 4 idiomas.`);
