/**
 * Comprueba el planificador de /agricultura: textos en los cuatro idiomas, clima (los días de helada
 * simulados se parecen a los medidos por AEMET), riego (cerca de las dotaciones del IMIDA en Murcia),
 * cuentas coherentes en todas las combinaciones, y los avisos de la previsión con días inventados.
 */
import { readFileSync } from 'node:fs';
import { CROPS, GROUPS } from '../../src/lib/agriculture/crops.js';
import { MONTH_DAYS, ZONES, daily, monthOf, normalCdf, wrapDay } from '../../src/lib/agriculture/climate.js';
import { AREA, buildPlan, canRainfed, frostDamage, histogram, normalize } from '../../src/lib/agriculture/model.js';
import { dayOfYear, readForecast } from '../../src/lib/agriculture/weather.js';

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
    c.pruning.forEach((x) => check(own?.pruning?.[x.id]?.title && own.pruning[x.id].text, `${lang}: falta la poda ${c.id}.${x.id}`));
  }
  ZONES.forEach((z) => check(tree.zones[z.id], `${lang}: falta la zona ${z.id}`));
  ['frost', 'heat'].forEach((h) => ['before', 'during', 'after'].forEach((w) => GROUPS.forEach((g) => check(tree.climate[h][w][g]?.length >= 2, `${lang}: faltan medidas ${h}.${w}.${g}`))));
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
const odd = normalize({ crop: 'x', type: 'y', zone: 'z', area: 'abc', wage: '-3', price: 'NaN', system: 'q', soil: 'q' });
check(odd.crop === 'tomato' && odd.type === 'salad' && odd.area === 1000 && odd.wage === 12 && odd.price === null && odd.system === 'drip' && odd.soil === 'loam', 'Entradas raras sin corregir');
check(normalize({ area: 1e12 }).area === AREA.max && normalize({ area: 1 }).area === AREA.min, 'Tamaño fuera de límites');
check(normalize({ crop: 'tomato', water: 'rainfed' }).water === 'irrigated', 'Tomate de secano');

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

if (errors.length) {
  console.error(`✗ ${errors.length} problemas:\n- ${errors.slice(0, 40).join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ Agricultura: ${CROPS.length} cultivos, ${ZONES.length} climas, ${plans} planes, riego, heladas, calor y textos en 4 idiomas.`);
