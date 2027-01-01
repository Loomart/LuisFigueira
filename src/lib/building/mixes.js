/**
 * Construcción civil: recetas de mortero y hormigón y su cuenta en los dos sentidos.
 *
 * Las recetas van en partes de volumen (cubos), como en la obra. Los kilos salen de la densidad de cada material suelto
 * y el volumen final, de sumar lo que ocupa cada grano sin huecos (densidad real), el agua y el aire que queda dentro.
 *
 * De dónde sale cada número:
 * - Proporciones de mortero 1:3, 1:4 y 1:6 y su resistencia orientativa: tabla 3.5 de la antigua NBE FL-90
 *   (M-160, M-80 y M-40, en kg/cm²; aquí en N/mm², redondeado).
 * - Proporciones de hormigón 1:2:3 y 1:2,5:3,5: guía de B&Q (diy.com). 1:3:6: tabla de Engineering ToolBox.
 * - Densidad suelta del cemento: 1,2-1,4 kg/L en los apuntes de la UTN; aquí 1,3.
 * - ESTIMACIONES: densidad suelta de arena y grava (1,5) y de la cal (0,55), densidades reales, aire, agua por kilo de
 *   cemento y humedad de la arena. Cambian con cada material: por eso el agua se da como margen y se añade poco a poco.
 */
export const DENSITY = { cement: 1.3, lime: 0.55, sand: 1.5, gravel: 1.5 }; // kg por litro, suelto y seco
export const SOLID = { cement: 3.1, lime: 2.3, sand: 2.65, gravel: 2.65 }; // kg por litro, sin huecos
export const INGREDIENTS = ['cement', 'lime', 'sand', 'gravel'];

/** `water`: litros por kilo de cemento con la arena seca. `strength`: N/mm² orientativos a los 28 días. */
export const MIXES = [
  { id: 'm3', kind: 'mortar', parts: { cement: 1, sand: 3 }, water: 0.6, strength: 16 },
  { id: 'm4', kind: 'mortar', parts: { cement: 1, sand: 4 }, water: 0.75, strength: 8 },
  { id: 'm6', kind: 'mortar', parts: { cement: 1, sand: 6 }, water: 1.05, strength: 4 },
  { id: 'lime', kind: 'mortar', parts: { cement: 1, lime: 1, sand: 6 }, water: 1.35 },
  { id: 'c3', kind: 'concrete', parts: { cement: 1, sand: 2, gravel: 3 }, water: 0.55 },
  { id: 'c35', kind: 'concrete', parts: { cement: 1, sand: 2.5, gravel: 3.5 }, water: 0.65 },
  { id: 'c6', kind: 'concrete', parts: { cement: 1, sand: 3, gravel: 6 }, water: 0.85 },
];
export const mixById = (id) => MIXES.find((m) => m.id === id) || MIXES[1];
const AIR = { mortar: 0.05, concrete: 0.02 };
export const WATER_RANGE = 0.1;

/** Arena: agua que ya lleva (por kilo seco) y kilos por litro tal como está. La húmeda abulta más que la seca. */
export const SAND = {
  dry: { water: 0, bulk: 1.5 },
  damp: { water: 0.05, bulk: 1.31 },
  wet: { water: 0.1, bulk: 1.57 },
};

export const BAG_KG = 25;
export const BUCKET_L = 10;
export const UNITS = ['kg', 'bucket', 'l', 'bag'];

const bulkOf = (id, sand) => (id === 'sand' ? SAND[sand].bulk : DENSITY[id]);
/** Pasa una cantidad (kilos, litros, cubos o sacos) a kilos. */
export const toKg = (id, amount, unit, sand = 'dry') => {
  if (unit === 'bag') return amount * BAG_KG;
  if (unit === 'l') return amount * bulkOf(id, sand);
  if (unit === 'bucket') return amount * BUCKET_L * bulkOf(id, sand);
  return amount;
};

/** Lo que sale con un litro de cemento suelto: kilos secos de cada cosa, agua total y litros de masa. */
const unitBatch = (mix) => {
  const dry = {};
  let solid = 0;
  for (const [id, parts] of Object.entries(mix.parts)) {
    dry[id] = parts * DENSITY[id];
    solid += dry[id] / SOLID[id];
  }
  const water = mix.water * dry.cement;
  return { dry, water, litres: (solid + water) / (1 - AIR[mix.kind]) };
};

const scale = (mix, k, sand) => {
  const unit = unitBatch(mix);
  const wet = SAND[sand].water;
  const materials = {};
  let mass = unit.water * k;
  for (const id of INGREDIENTS) {
    if (!unit.dry[id]) continue;
    const dry = unit.dry[id] * k;
    mass += dry;
    const kg = id === 'sand' ? dry * (1 + wet) : dry;
    materials[id] = { kg, litres: kg / bulkOf(id, sand) };
  }
  const water = Math.max(0, (unit.water - unit.dry.sand * wet) * k);
  return { mix, materials, water, waterMin: water * (1 - WATER_RANGE), waterMax: water * (1 + WATER_RANGE), litres: unit.litres * k, kg: mass };
};

/** Materiales para conseguir `litres` de masa. */
export const batchFor = ({ mix, litres, sand = 'dry' }) => {
  const m = mixById(mix);
  return scale(m, Math.max(0, litres) / unitBatch(m).litres, sand);
};

/**
 * Lo que sale con lo que hay. `have`: kilos de cada material tal como está; los que falten se calculan.
 * Manda el que antes se acaba (`limit`); de los demás se dice cuánto sobra (`left`) o, si no se dijo, cuánto hace falta.
 */
export const batchFrom = ({ mix, have, sand = 'dry' }) => {
  const m = mixById(mix);
  const need = scale(m, 1, sand).materials;
  const known = Object.keys(need).filter((id) => have[id] > 0);
  if (!known.length) return null;
  const limit = known.reduce((a, b) => (have[b] / need[b].kg < have[a] / need[a].kg - 1e-9 ? b : a));
  const batch = scale(m, have[limit] / need[limit].kg, sand);
  const left = Object.fromEntries(known.filter((id) => id !== limit).map((id) => [id, Math.max(0, have[id] - batch.materials[id].kg)]));
  return { ...batch, limit, known, left };
};
