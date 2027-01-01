/**
 * Cálculos de la sección de agricultura: funciones puras, sin React ni red.
 * La rentabilidad es una simulación de Monte Carlo con semilla fija: mismos datos, mismo resultado.
 */
import {
  MONTH_DAYS, daily, effectiveRain, et0, monthOf, normalCdf, wrapDay, zoneById,
} from './climate.js';
import { cropById, withType } from './crops.js';
import { marketFor } from './market.js';

export const EFFICIENCY = { drip: 0.9, sprinkler: 0.75, furrow: 0.6 };
const SOIL_WATER = { sandy: 70, loam: 140, clay: 170 }; // mm útiles por metro de suelo
const ROOT = { veg: 0.5, field: 0.9, tree: 0.9 };
const PROTECT_FROST = { degrees: 2.5, cost: { veg: 900, tree: 900 } };
const PROTECT_HEAT = { degrees: 3, cost: { veg: 1200, tree: 350 } };
const OVERHEAD = 0.08;
const DIRECT = { priceK: 1.7, sold: 0.85, hoursPerTonne: 12 };
const BLOCK = 10; // días: una ola de calor o una entrada de aire frío se decide por bloques

export const DEFAULTS = {
  crop: 'tomato', type: 'salad', area: 100, zone: 'mediterranean', water: 'irrigated', system: 'drip', soil: 'loam',
  channel: 'wholesale', ownLabour: true, frostGuard: false, heatGuard: false, wage: 12, rent: 0,
  price: null, yield: null, waterPrice: null,
};
export const AREA = { min: 10, max: 5000000 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const sum = (a) => a.reduce((x, y) => x + y, 0);
export const quantile = (sorted, q) => sorted[clamp(Math.floor(q * (sorted.length - 1) + 0.5), 0, sorted.length - 1)];

const mulberry = (seed) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const normalFrom = (rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

/** ¿Se puede cultivar sin riego en esa zona con las medias que tenemos? */
export const canRainfed = (crop, zoneId) => !!crop.yields.rainfed && (!crop.rainZones || crop.rainZones.includes(zoneId));

const positive = (v, max) => (v !== null && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(Number(v), max) : null);

/** Corrige entradas imposibles (tipo de otro cultivo, secano donde no cabe…). Devuelve entradas completas. */
export const normalize = (input) => {
  const crop = cropById(input.crop);
  const type = withType(crop, input.type);
  const zone = zoneById(input.zone);
  const area = Number(input.area);
  return {
    ...DEFAULTS, ...input, crop: crop.id, type: type.typeId, zone: zone.id,
    area: clamp(Number.isFinite(area) && area > 0 ? area : DEFAULTS.area, AREA.min, AREA.max),
    water: input.water === 'rainfed' && canRainfed(crop, zone.id) ? 'rainfed' : 'irrigated',
    channel: input.channel === 'direct' && type.direct ? 'direct' : 'wholesale',
    system: EFFICIENCY[input.system] ? input.system : DEFAULTS.system,
    soil: SOIL_WATER[input.soil] ? input.soil : DEFAULTS.soil,
    wage: positive(input.wage, 500) ?? DEFAULTS.wage,
    rent: positive(input.rent, 100000) ?? 0,
    price: positive(input.price, 1000) || null,
    yield: positive(input.yield, 1000000) || null,
    waterPrice: positive(input.waterPrice ?? null, 100),
    ownLabour: !!input.ownLabour,
    frostGuard: !!input.frostGuard && crop.group !== 'field',
    heatGuard: !!input.heatGuard && crop.group !== 'field',
  };
};

/** Parón del invierno en los cultivos de otoño de ciclo largo (cereal, ajo, haba, fresa). */
const winterWait = (crop, zone) => (crop.season === 'autumn' && sum(crop.stages) > 150 ? (zone.winter || 0) * (crop.winterK || 1) : 0);

/** Fechas (día del año, pueden pasar de 365) del cultivo en la zona. */
export const schedule = (crop, zone) => {
  if (crop.group === 'tree') {
    const bloom = crop.bloom + zone.bloom;
    const at = (w) => (w.b ? [bloom + w.b[0], bloom + w.b[1]] : [w.d[0], w.d[1]]);
    return {
      bloom,
      harvest: at(crop.harvest),
      pruning: crop.pruning.map((p) => {
        const [a, b] = at(p);
        const late = p.frosty && zone.DH[2] > 5 ? p.frosty : 0; // zonas frías: podar más tarde
        return { id: p.id, from: a + late, to: b + late };
      }),
      frost: crop.frost.map((f) => ({ from: at(f)[0], to: at(f)[1], t10: f.t[0] + (crop.frostShift || 0), t90: f.t[1] + (crop.frostShift || 0) })),
      heat: { ...crop.heat, from: at(crop.heat)[0], to: at(crop.heat)[1] },
      grow: crop.evergreen ? [1, 365] : [crop.kcDays[0] + zone.bloom / 2, crop.kcDays[3] - zone.bloom / 2],
    };
  }
  const k = crop.cycleK || 1;
  const plant = crop.plant + (crop.season === 'autumn' ? zone.cool : zone.warm * (crop.warmK || 1));
  const wait = winterWait(crop, zone);
  const at = (a, b) => [a, b].map((d) => plant + d * k + (d >= 60 ? wait : 0));
  const [hf, ht] = at(...crop.harvest);
  return {
    plant,
    at,
    harvest: [hf, ht],
    pruning: crop.pruning.map((p) => ({ id: p.id, from: at(p.from, p.to)[0], to: at(p.from, p.to)[1] })),
    frost: crop.frost.map(([a, b, t10, t90]) => ({ from: at(a, b)[0], to: at(a, b)[1], t10, t90 })),
    heat: { ...crop.heat, from: at(crop.heat.from, crop.heat.to)[0], to: at(crop.heat.from, crop.heat.to)[1] },
    grow: [plant, plant + sum(crop.stages) * k + wait],
  };
};

/** Coeficiente de cultivo Kc en un día dado (curva FAO-56). 0 = fuera de cultivo. */
export const kcOn = (crop, plan, d) => {
  const [ini, mid, end] = crop.kc;
  let n; let x;
  if (crop.group === 'tree') {
    n = crop.kcDays;
    x = wrapDay(d);
    if (x < n[0] || x > n[3]) return crop.evergreen ? (ini + end) / 2 : (x < plan.grow[0] || x > plan.grow[1] ? 0 : ini);
    if (!crop.evergreen && (x < plan.grow[0] || x > plan.grow[1])) return 0;
  } else {
    const k = crop.cycleK || 1;
    const [a, b, c, e] = crop.stages.map((s, i) => s * k + (i === 1 ? plan.grow[1] - plan.plant - sum(crop.stages) * k : 0));
    n = [a, a + b, a + b + c, a + b + c + e];
    x = d - plan.plant;
    if (x < 0) x += 365;
    if (x >= n[3]) return 0;
    if (x < n[0]) return ini;
  }
  if (x < n[1]) return ini + ((mid - ini) * (x - n[0])) / (n[1] - n[0]);
  if (x < n[2]) return mid;
  return mid + ((end - mid) * (x - n[2])) / (n[3] - n[2]);
};

/** Riego mes a mes: necesidades (mm), m³/ha, y por planta cada cuántos días y cuántos litros. */
export const irrigation = (crop, plan, zone, { water, system, soil, area }) => {
  const perPlant = crop.spacing ? crop.spacing[0] * crop.spacing[1] : null;
  const store = SOIL_WATER[soil] * ROOT[crop.group] * 0.4 * (system === 'drip' ? (crop.group === 'tree' ? 0.15 : 0.35) : 1);
  const longest = system === 'drip' ? 5 : 20; // el goteo riega poco y a menudo
  let day = 0;
  return MONTH_DAYS.map((days, m) => {
    let etc = 0; let active = 0;
    for (let i = 0; i < days; i++) {
      day += 1;
      const kc = kcOn(crop, plan, day);
      if (kc > 0) active += 1;
      etc += kc * et0(zone, day);
    }
    etc *= crop.deficit || 1;
    const rain = effectiveRain(zone.R[m]) * (active / days);
    const net = water === 'irrigated' ? Math.max(0, etc - rain) : 0;
    const gross = net / EFFICIENCY[system];
    const need = active ? net / active : 0;
    const every = need > 0.05 ? clamp(Math.round(store / need), 1, longest) : null;
    return {
      month: m, etc, rain, active, mm: gross, m3ha: gross * 10, m3: (gross * area) / 1000,
      every, doseMm: every ? (need * every) / EFFICIENCY[system] : 0,
      litresPlant: every && perPlant ? ((need * every) / EFFICIENCY[system]) * perPlant : null,
    };
  });
};

const blocksOf = (from, to) => {
  const out = [];
  for (let d = from; d < to; d += BLOCK) out.push({ mid: (d + Math.min(d + BLOCK, to)) / 2, days: Math.min(BLOCK, to - d) });
  return out;
};

/** Parte dañada (0-1) por una mínima `t` con umbrales del 10 % y del 90 %. */
export const frostDamage = (t, t10, t90) => {
  if (t >= t10 + 1) return 0;
  if (t >= t10) return 0.1 * (t10 + 1 - t);
  if (t > t90) return 0.1 + (0.8 * (t10 - t)) / (t10 - t90);
  return Math.min(1, 0.9 + 0.1 * (t90 - t));
};

/** Años de clima simulados: pérdida de cosecha por helada y por calor, y riesgo de cada mes. */
export const simulateClimate = (crop, plan, zone, { frostGuard, heatGuard }, years = 400, seed = 7) => {
  const rng = mulberry(seed);
  const shift = frostGuard ? PROTECT_FROST.degrees : 0;
  const cool = heatGuard ? PROTECT_HEAT.degrees : 0;
  // Lo ya recogido no se pierde en los anuales ni en los frutos rojos, que se cogen durante semanas.
  const allAtOnce = crop.group === 'tree' && crop.shelf !== 'berry';
  const [hFrom, hTo] = plan.harvest;
  const pending = (d) => clamp((hTo - d) / (hTo - hFrom), 0, 1);
  const frostBlocks = plan.frost.flatMap((f) => blocksOf(f.from, f.to).map((b) => ({ ...b, t10: f.t10, t90: f.t90, tm: daily(zone.Tm, b.mid), m: monthOf(b.mid), left: allAtOnce ? 1 : pending(b.mid) })));
  const heatBlocks = blocksOf(plan.heat.from, plan.heat.to).map((b) => ({ ...b, tx: daily(zone.TM, b.mid), m: monthOf(b.mid) }));
  const frostMonths = Array(12).fill(0);
  const heatMonths = Array(12).fill(0);
  const out = [];
  for (let y = 0; y < years; y++) {
    let frost = 0; let heat = 0;
    const fm = new Set(); const hm = new Set();
    for (const b of frostBlocks) {
      // Mínima más baja del bloque: unas 4 noches independientes por cada 10 días.
      let z = -normalFrom(rng);
      for (let i = 1; i < Math.max(1, Math.round(b.days / 2.5)); i++) z = Math.min(z, normalFrom(rng));
      const t = b.tm + zone.sdMin * z;
      if (t <= b.t10) fm.add(b.m);
      frost = Math.max(frost, b.left * frostDamage(t + shift, b.t10, b.t90));
    }
    for (const b of heatBlocks) {
      const mean = b.tx + zone.sdMax * 0.75 * normalFrom(rng);
      const days = (limit) => b.days * (1 - normalCdf((limit - mean) / (zone.sdMax * 0.66)));
      if (days(plan.heat.t) >= 3) hm.add(b.m);
      heat += days(plan.heat.t + cool) * plan.heat.loss;
    }
    fm.forEach((m) => { frostMonths[m] += 1; });
    hm.forEach((m) => { heatMonths[m] += 1; });
    const spare = crop.overset || 0; // el frutal cuaja de sobra: perder pocas flores no quita cosecha
    frost = Math.max(0, (frost - spare) / (1 - spare));
    heat = Math.min(0.6, heat);
    out.push({ frost, heat, loss: 1 - (1 - frost) * (1 - heat) });
  }
  return {
    years: out,
    frostMonths: frostMonths.map((n) => n / years),
    heatMonths: heatMonths.map((n) => n / years),
    frostLoss: sum(out.map((o) => o.frost)) / years,
    heatLoss: sum(out.map((o) => o.heat)) / years,
    loss: sum(out.map((o) => o.loss)) / years,
  };
};

/** Encaje del cultivo en la zona: frío invernal, calor de verano y pérdidas medias por el clima. */
export const fit = (crop, zone, climate) => {
  const reasons = [];
  let factor = 1;
  if (crop.chillMax && zone.T[0] > crop.chillMax) { reasons.push('chill'); factor *= 0.6; }
  if (crop.minSummer && Math.max(...zone.T) < crop.minSummer) { reasons.push('cool'); factor *= 0.6; }
  if (climate.frostLoss > 0.12) reasons.push('frost');
  if (climate.heatLoss > 0.12) reasons.push('heat');
  const score = factor * (1 - climate.loss);
  return { factor, reasons, level: score > 0.82 ? 'good' : score > 0.55 ? 'fair' : 'poor' };
};

/** Las parcelas pequeñas piden más horas y gasto por hectárea (trabajo a mano, compras pequeñas). */
export const smallPlot = (ha) => clamp((1 / ha) ** 0.18, 0.85, 3);

const spread = (months, from, to, amount) => {
  const days = Math.max(1, Math.round(to - from));
  for (let i = 0; i < days; i++) months[monthOf(from + i)] += amount / days;
};

/**
 * Plan completo para unas entradas. `runs` = campañas simuladas.
 * Balance y gastos en € para toda la parcela (la página los enseña como puntos, sin moneda); horas para toda la parcela.
 * `local` = clima del pueblo (localClimate.js) en vez de la zona tipo; `market` = precios de la UE (market.js).
 */
export const buildPlan = (raw, runs = 2000, { local = null, market = null } = {}) => {
  const input = normalize(raw);
  const crop = withType(cropById(input.crop), input.type);
  const zone = local || zoneById(input.zone);
  const ha = input.area / 10000;
  const plan = schedule(crop, zone);
  const rainfed = input.water === 'rainfed';
  const months = irrigation(crop, plan, zone, input);
  const climate = simulateClimate(crop, plan, zone, input);
  const suited = fit(crop, zone, climate);
  const k = smallPlot(ha);
  const kSoft = Math.sqrt(k);
  const direct = input.channel === 'direct';
  const tree = crop.group === 'tree';

  const plants = crop.spacing ? Math.max(1, Math.round(input.area / (crop.spacing[0] * crop.spacing[1]))) : null;
  const yieldHa = input.yield || crop.yields[input.water] * (crop.yieldK || 1);
  const estimate = crop.price * (crop.priceK || 1);
  const quote = marketFor(market, crop, plan.harvest, estimate);
  const price = input.price || (quote?.usable ? quote.price : estimate) * (direct ? DIRECT.priceK : 1);
  const waterPrice = input.waterPrice ?? zone.waterPrice;
  const waterM3 = sum(months.map((m) => m.m3));
  const inputsHa = crop.inputs * (crop.inputsK || 1) * (rainfed ? crop.rainInputsK || 0.8 : 1);
  const machineHa = crop.machine * (crop.machineK || 1) * (rainfed ? 0.85 : 1);
  const careHours = crop.hours * (crop.hoursK || 1) * (rainfed ? 0.75 : 1) * ha * k;
  const harvestPerT = (direct ? crop.directHarvest ?? crop.harvestHours : crop.harvestHours) * (crop.harvestK || 1) * kSoft + (direct ? DIRECT.hoursPerTonne : 0);
  const guards = ((input.frostGuard ? PROTECT_FROST.cost[crop.group] : 0) + (input.heatGuard ? PROTECT_HEAT.cost[crop.group] : 0)) * ha * kSoft;

  // Costes de un año con la parte `f` de la cosecha de un árbol adulto (1 en los anuales) y `t` toneladas.
  const costs = (f, t) => {
    const young = tree ? 0.4 + 0.6 * f : 1;
    const c = {
      inputs: inputsHa * ha * kSoft * young,
      machine: machineHa * ha * kSoft * young,
      water: waterM3 * waterPrice * young,
      labour: input.ownLabour ? 0 : (careHours * young + harvestPerT * t) * input.wage,
      protection: guards,
      rent: input.rent * ha,
    };
    c.overhead = (c.inputs + c.machine + c.water + c.labour) * OVERHEAD;
    return c;
  };

  const sold = direct ? DIRECT.sold : 1;
  const baseT = (yieldHa * ha * suited.factor) / 1000;
  const rng = mulberry(2027);
  const draw = (slowY, slowP) => {
    const a = normalFrom(rng); const b = normalFrom(rng);
    const mix = (slow, fast) => (slow === null ? fast : Math.SQRT1_2 * (slow + fast));
    const zy = mix(slowY, a);
    const zp = mix(slowP, -0.35 * a + Math.sqrt(1 - 0.35 ** 2) * b); // mala cosecha general, mejor precio
    const loss = climate.years[Math.floor(rng() * climate.years.length)].loss;
    return {
      y: Math.exp(crop.cvYield * zy - crop.cvYield ** 2 / 2) * (1 - loss),
      p: price * Math.exp(crop.cvPrice * zp - crop.cvPrice ** 2 / 2),
    };
  };
  const margin = (f, s) => {
    const t = baseT * f * s.y;
    return t * 1000 * sold * s.p - sum(Object.values(costs(f, t)));
  };

  const margins = []; const tonnes = [];
  for (let i = 0; i < runs; i++) {
    const s = draw(null, null);
    tonnes.push(baseT * s.y);
    margins.push(margin(1, s));
  }
  const sorted = [...margins].sort((a, b) => a - b);
  const sortedT = [...tonnes].sort((a, b) => a - b);
  const meanT = sum(tonnes) / runs;
  const yearCosts = costs(1, meanT);
  const costTotal = sum(Object.values(yearCosts));

  let orchard = null;
  if (tree) {
    const invest = (crop.invest[input.water] ?? crop.invest.irrigated) * (crop.investK || 1) * ha * kSoft;
    const paths = Math.min(600, runs);
    const totals = []; const paybacks = [];
    const byYear = Array.from({ length: crop.life }, () => []);
    for (let i = 0; i < paths; i++) {
      const sy = normalFrom(rng); const sp = normalFrom(rng);
      let acc = -invest; let back = null;
      for (let y = 0; y < crop.life; y++) {
        acc += margin(crop.curve[Math.min(y, crop.curve.length - 1)], draw(sy, sp));
        byYear[y].push(acc);
        if (acc < 0) back = null; else back ??= y + 1;
      }
      totals.push(acc);
      paybacks.push(back ?? Infinity);
    }
    totals.sort((a, b) => a - b);
    paybacks.sort((a, b) => a - b);
    const median = quantile(paybacks, 0.5);
    orchard = {
      invest, life: crop.life,
      firstHarvest: crop.curve.findIndex((v) => v > 0) + 1,
      fullHarvest: crop.curve.length,
      payback: Number.isFinite(median) ? median : null,
      recovered: totals.filter((v) => v >= 0).length / paths,
      total: [0.1, 0.5, 0.9].map((q) => quantile(totals, q)),
      path: byYear.map((v, i) => {
        v.sort((a, b) => a - b);
        return { year: i + 1, p10: quantile(v, 0.1), p50: quantile(v, 0.5), p90: quantile(v, 0.9) };
      }),
    };
  }

  // Horas de trabajo por mes.
  const hours = Array(12).fill(0);
  const pruneHours = plan.pruning.length && crop.group === 'tree' ? careHours * 0.45 : 0;
  plan.pruning.forEach((p) => pruneHours && spread(hours, p.from, p.to, pruneHours / plan.pruning.length));
  if (tree) spread(hours, plan.grow[0], plan.grow[1], careHours - pruneHours);
  else {
    spread(hours, plan.plant - 15, plan.plant + 10, careHours * 0.35);
    spread(hours, plan.plant + 10, plan.grow[1], careHours * 0.65);
  }
  const harvestHours = harvestPerT * meanT;
  spread(hours, plan.harvest[0], plan.harvest[1], harvestHours);
  const totalHours = careHours + harvestHours;

  return {
    input, crop, zone, ha, plan, plants, months, climate, fit: suited, orchard, price, quote, waterPrice, yieldHa,
    seedKg: crop.seed ? crop.seed * ha : null,
    water: { m3: waterM3, m3ha: waterM3 / ha },
    tonnes: { sorted: sortedT, p10: quantile(sortedT, 0.1), p50: quantile(sortedT, 0.5), p90: quantile(sortedT, 0.9), mean: meanT },
    costs: yearCosts, costTotal,
    breakEven: meanT > 0 ? costTotal / (meanT * 1000 * sold) : null,
    margin: {
      sorted, p10: quantile(sorted, 0.1), p50: quantile(sorted, 0.5), p90: quantile(sorted, 0.9),
      mean: sum(margins) / runs, lossProb: margins.filter((v) => v < 0).length / runs,
    },
    hours: { months: hours, total: totalHours, care: careHours, harvest: harvestHours },
    days: tree ? null : { first: Math.round(plan.harvest[0] - plan.plant), last: Math.round(plan.harvest[1] - plan.plant) },
  };
};

/** Histograma de resultados entre los percentiles 1 y 99, con un corte siempre en 0. */
export const histogram = (sorted, target = 24) => {
  const lo = quantile(sorted, 0.01); const hi = quantile(sorted, 0.99);
  const raw = Math.max(1e-6, (hi - lo) / target);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw);
  const from = Math.floor(lo / step) * step;
  const n = Math.max(1, Math.ceil((hi - from) / step));
  const bins = Array.from({ length: n }, (_, i) => ({ from: from + i * step, to: from + (i + 1) * step, count: 0 }));
  sorted.forEach((v) => { bins[clamp(Math.floor((v - from) / step), 0, n - 1)].count += 1; });
  return bins.map((b) => ({ ...b, share: b.count / sorted.length }));
};
