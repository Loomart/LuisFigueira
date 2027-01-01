/**
 * De la semilla al producto final: los pasos de cada cultivo, en orden y con sus fechas en la parcela.
 * Los textos largos están en `process/<idioma>.json` (se descargan al abrir la página), no en translation.json.
 *
 * De dónde sale cada número:
 *  - `soil` (°C del suelo: mínima e ideal) y `emerge` (días en tierra templada y fresca) de tomate, pimiento, melón,
 *    calabacín, cebolla, lechuga y maíz: tabla de germinación de la Universidad de California (UC ANR).
 *    El resto (también los cultivos añadidos después), y la nascencia del calabacín, son estimaciones.
 *  - `to` del aceite de oliva: rendimiento medio del 19 % previsto en Andalucía para 2025/26 (aforo de la Junta).
 *  - Semillero, profundidad, peso y germinación de la semilla, `ground`, curado, rotación y el resto de `to`: estimaciones orientativas.
 *
 * `sow`: how 'tray' (semillero) | 'direct' | 'clove' | 'tuber' | 'stock' (patrón e injerto) | 'cutting' (estaca)
 * | 'runner' (planta de vivero de estolón o rebrote);
 * nursery = días de semillero; grams = peso de 1000 semillas (o de un diente o tubérculo); ground = °C mínimos del
 * suelo para plantar. Días de `form` y `care`: desde la siembra o plantación, como en crops.js.
 */
import { monthOf } from './climate.js';

const CELLS = 104; // alvéolos de una bandeja corriente
const SPARE = 1.1; // un 10 % más por si fallan
const EMERGED = 0.95; // en campo no nace toda la semilla buena

export const PROCESS = {
  tomato: { sow: { how: 'tray', nursery: [40, 50], depth: 1, grams: 3, germ: 0.9, soil: [10, 18, 29], emerge: [6, 14], ground: 13 }, care: [7, 60], form: ['bloom', 25, 115], cure: 2, save: 'Self', rest: 4, to: { industry: ['paste', 0.17, 'kg'] } },
  pepper: { sow: { how: 'tray', nursery: [50, 65], depth: 1, grams: 6.5, germ: 0.85, soil: [16, 18, 24], emerge: [8, 25], ground: 15 }, care: [10, 60], form: ['bloom', 25, 95], cure: 2, save: 'Self', rest: 4 },
  zucchini: { sow: { how: 'tray', nursery: [18, 25], depth: 2.5, grams: 130, germ: 0.9, soil: [16, 29, 35], emerge: [4, 9], ground: 15 }, care: [7, 45], form: ['bloom', 30, 90], cure: 1, save: 'Cross', rest: 3 },
  melon: { sow: { how: 'tray', nursery: [30, 40], depth: 2, grams: 30, germ: 0.9, soil: [16, 24, 29], emerge: [4, 9], ground: 16 }, care: [10, 60], form: ['bloom', 35, 60], cure: 2, save: 'Cross', rest: 4 },
  potato: { sow: { how: 'tuber', prepare: [45, 20], depth: 10, grams: 50, soil: [8, 12, 20], emerge: [15, 30], ground: 8 }, care: [20, 45], form: ['tuberForm', 45, 105], cure: 14, save: 'Clone', rest: 4 },
  onion: { sow: { how: 'tray', nursery: [60, 75], depth: 1, grams: 4, germ: 0.8, soil: [0, 18, 29], emerge: [4, 13], ground: 5 }, care: [15, 80], form: ['bulb', 80, 140], cure: 15, save: 'Cross', rest: 4 },
  garlic: { sow: { how: 'clove', prepare: [40, 2], depth: 4, grams: 5, soil: [3, 10, 18], emerge: [10, 25], ground: 4 }, care: [30, 135], form: ['bulb', 150, 200], cure: 20, save: 'Clone', rest: 4 },
  lettuce: { sow: { how: 'tray', nursery: [30, 40], depth: 0.5, grams: 1.1, germ: 0.9, soil: [0, 16, 24], emerge: [3, 7], ground: 5 }, care: [10, 45], form: ['head', 35, 70], cure: 1, save: 'Self', rest: 2 },
  carrot: { sow: { how: 'direct', prepare: [45, 10], depth: 1, grams: 1.3, germ: 0.75, soil: [5, 10, 29], emerge: [7, 20], ground: 7 }, care: [20, 70], form: ['root', 45, 100], cure: 2, save: 'Cross', rest: 4 },
  greenBean: { sow: { how: 'direct', prepare: [40, 2], depth: 3.5, grams: 300, germ: 0.9, soil: [12, 16, 29], emerge: [7, 15], ground: 14 }, care: [15, 50], form: ['bloom', 35, 75], cure: 1, save: 'Self', rest: 3 },
  dryBean: { sow: { how: 'direct', prepare: [45, 10], depth: 4.5, grams: 400, germ: 0.9, soil: [12, 16, 29], emerge: [7, 15], ground: 13 }, care: [15, 50], form: ['bloom', 42, 85], cure: 7, save: 'Self', rest: 3 },
  pumpkin: { sow: { how: 'tray', nursery: [18, 25], depth: 2.5, grams: 180, germ: 0.9, soil: [16, 21, 32], emerge: [5, 10], ground: 15 }, care: [10, 45], form: ['bloom', 40, 75], cure: 10, save: 'Cross', rest: 3 },
  cucumber: { sow: { how: 'tray', nursery: [20, 28], depth: 1.5, grams: 28, germ: 0.9, soil: [16, 18, 35], emerge: [3, 10], ground: 15 }, care: [7, 60], form: ['bloom', 28, 95], cure: 1, save: 'Cross', rest: 3 },
  eggplant: { sow: { how: 'tray', nursery: [50, 65], depth: 1, grams: 4.5, germ: 0.85, soil: [16, 24, 32], emerge: [6, 14], ground: 16 }, care: [10, 90], form: ['bloom', 35, 115], cure: 1, save: 'Self', rest: 4 },
  watermelon: { sow: { how: 'tray', nursery: [35, 45], depth: 2, grams: 45, germ: 0.9, soil: [16, 21, 35], emerge: [4, 10], ground: 16 }, care: [10, 50], form: ['bloom', 38, 65], cure: 1, save: 'Cross', rest: 4 },
  broccoli: { sow: { how: 'tray', nursery: [30, 42], depth: 1, grams: 4, germ: 0.9, soil: [5, 10, 29], emerge: [4, 10], ground: 6 }, care: [12, 70], form: ['flowerHead', 75, 125], cure: 1, save: 'Cross', rest: 4 },
  pea: { sow: { how: 'direct', prepare: [45, 5], depth: 4, grams: 250, germ: 0.9, soil: [5, 10, 24], emerge: [7, 20], ground: 5 }, care: [15, 50], form: ['bloom', 50, 90], cure: 1, save: 'Self', rest: 4 },
  broadBean: { sow: { how: 'direct', prepare: [45, 5], depth: 5.5, grams: 1700, germ: 0.9, soil: [3, 8, 20], emerge: [10, 25], ground: 5 }, care: [30, 110], form: ['bloom', 95, 140], cure: 1, save: 'Cross', rest: 4 },
  spinach: { sow: { how: 'direct', prepare: [40, 5], depth: 2, grams: 10, germ: 0.8, soil: [2, 7, 24], emerge: [6, 15], ground: 4 }, care: [15, 40], form: ['leaves', 20, 55], cure: 1, save: 'Cross', rest: 3 },
  strawberry: { sow: { how: 'runner', prepare: [90, 40], emerge: [7, 15], ground: 10 }, care: [60, 150], form: ['bloom', 125, 215], cure: 1, save: 'Runner', rest: 3 },
  wheat: { sow: { how: 'direct', prepare: [45, 10], depth: 3, soil: [3, 12, 25], emerge: [8, 20], ground: 4 }, care: [40, 120], form: ['bloom', 145, 190], cure: 5, save: 'Self', rest: 2, to: { soft: ['flour', 0.75, 'kg'], durum: ['semolina', 0.65, 'kg'] } },
  maize: { sow: { how: 'direct', prepare: [60, 10], depth: 4, grams: 330, germ: 0.95, soil: [10, 18, 35], emerge: [4, 12], ground: 10 }, care: [15, 50], form: ['bloom', 65, 110], cure: 7, save: 'Cross', rest: 2 },
  sunflower: { sow: { how: 'direct', prepare: [60, 10], depth: 4, grams: 65, germ: 0.9, soil: [8, 15, 25], emerge: [7, 18], ground: 9 }, care: [15, 45], form: ['bloom', 65, 100], cure: 5, save: 'Cross', rest: 4, to: { '*': ['sunOil', 0.45, 'L'] } },
  chickpea: { sow: { how: 'direct', prepare: [45, 10], depth: 5, grams: 450, germ: 0.9, soil: [5, 15, 25], emerge: [8, 20], ground: 7 }, gramsOf: { pedrosillano: 250 }, care: [15, 50], form: ['bloom', 60, 95], cure: 5, save: 'Self', rest: 4 },
  olive: { sow: { how: 'cutting' }, care: [60, 180], cure: 1, to: { '*': ['oliveOil', 0.207, 'L'] } },
  almond: { sow: { how: 'stock' }, care: [50, 180], cure: 10, to: { '*': ['kernel', 0.3, 'kg'] } },
  vine: { sow: { how: 'cutting', graft: true }, care: [75, 200], cure: 0, to: { '*': ['wine', 0.7, 'L'] } },
  orange: { sow: { how: 'stock' }, care: [60, 270], cure: 5, to: { '*': ['juice', 0.45, 'L'] } },
  cherry: { sow: { how: 'stock' }, care: [60, 230], cure: 2 },
  peach: { sow: { how: 'stock' }, care: [60, 210], cure: 2 },
  apple: { sow: { how: 'stock' }, care: [75, 220], cure: 5 },
  avocado: { sow: { how: 'stock' }, care: [60, 270], cure: 10 },
  raspberry: { sow: { how: 'runner' }, care: [75, 200], cure: 1 },
  blackberry: { sow: { how: 'runner' }, care: [75, 200], cure: 1 },
};
export const PHASES = ['seed', 'plant', 'grow', 'product'];

/** Cuándo se plantan los árboles: los de hoja caduca en parada; los de hoja perenne, pasado el frío. */
export const treePlanting = (crop) => (crop.evergreen ? [75, 130] : [330, 425]);

/** Semilla, bandejas o plantas que hay que conseguir para la parcela. `kg` es null si se compran árboles. */
export const seedNeeds = ({ crop, plants, seedKg }) => {
  const data = PROCESS[crop.id];
  const s = data.sow;
  if (crop.group === 'tree' || s.how === 'runner') return { how: s.how, trees: Math.ceil(plants * 1.03), kg: null, seeds: null, trays: null };
  if (seedKg) return { how: s.how, kg: seedKg, seeds: null, trays: null };
  const grams = data.gramsOf?.[crop.typeId] || s.grams;
  if (s.how === 'clove' || s.how === 'tuber') return { how: s.how, kg: (plants * SPARE * grams) / 1000, seeds: null, trays: null };
  const seeds = Math.ceil((plants * (s.how === 'tray' ? SPARE : 1 / EMERGED)) / s.germ);
  return { how: s.how, seeds, kg: (seeds * grams) / 1e6, trays: s.how === 'tray' ? Math.ceil(seeds / CELLS) : null };
};

/** Lo que sale al transformar la cosecha de un año normal: { id, amount, unit } o null si se vende tal cual. */
export const finalProduct = ({ crop, tonnes }) => {
  const to = PROCESS[crop.id].to;
  const hit = to?.[crop.typeId] || to?.['*'];
  return hit && tonnes.p50 > 0 ? { id: hit[0], amount: tonnes.p50 * 1000 * hit[1], unit: hit[2] } : null;
};

/**
 * Pasos en orden. Cada uno: `id`, `phase`, `title` (clave de titles), `text` (claves: `crop.x` del cultivo o de
 * shared), y fechas `from`/`to` (día del año, puede pasar de 365) o `when` ('nursery' | 'young') si no son del año.
 */
export const buildProcess = (result) => {
  const { crop, plan, months, orchard, input } = result;
  const d = PROCESS[crop.id];
  const s = d.sow;
  const tree = crop.group === 'tree';
  const berry = crop.shelf === 'berry';
  const steps = [];
  const add = (phase, id, title, text, range, extra) => steps.push({ phase, id, title, text, from: range?.[0], to: range?.[1], ...extra });
  const at = (a, b) => (tree ? [a, b] : plan.at(a, b));
  const planting = tree ? treePlanting(crop) : [plan.plant - 7, plan.plant + 10];

  if (tree) {
    add('seed', 'seed', s.how, ['crop.seed'], berry ? [planting[0] - 150, planting[0] - 30] : null, berry ? null : { when: 'nursery' });
    if (s.how === 'stock') add('seed', 'graft', 'graft', ['graft'], null, { when: 'nursery' });
    add('plant', 'soil', 'soil', [berry ? 'soilBerry' : 'soilTree'], [planting[0] - (crop.evergreen ? 240 : 130), planting[0] - 10]);
    add('plant', 'plant', berry ? 'set' : 'plantTree', ['crop.plant'], planting);
    if (berry) add('plant', 'train', 'rooting', ['trainBerry'], [planting[1], planting[1] + 210]);
    else add('plant', 'train', 'train', ['train'], null, { when: 'young', years: Math.max(2, Math.min(4, orchard.fullHarvest - 1)) });
  } else if (s.how === 'tray') {
    const [lo, hi] = s.nursery;
    const sown = [plan.plant - hi, plan.plant - lo];
    add('seed', 'seed', 'tray', ['crop.seed'], sown);
    add('seed', 'emerge', 'emerge', ['emerge'], [sown[0] + s.emerge[0], sown[1] + s.emerge[1]], { vars: { a: s.emerge[0], b: s.emerge[1] } });
    add('seed', 'harden', 'harden', ['harden'], [plan.plant - 10, plan.plant - 1]);
    add('plant', 'soil', 'soil', [crop.group === 'field' ? 'soilField' : 'soilVeg'], [plan.plant - 30, plan.plant - 8]);
    add('plant', 'plant', 'plant', ['crop.plant'], planting);
  } else {
    add('seed', 'seed', s.how, ['crop.seed'], [plan.plant - s.prepare[0], plan.plant - s.prepare[1]]);
    add('plant', 'soil', 'soil', [berry ? 'soilBerry' : crop.group === 'field' ? 'soilField' : 'soilVeg'], [plan.plant - 30, plan.plant - 8]);
    add('plant', 'plant', s.how === 'direct' ? 'sow' : 'set', ['crop.plant'], planting);
    const take = s.how === 'runner' ? 'rooting' : 'emerge';
    add('plant', 'emerge', take, [take], [planting[0] + s.emerge[0], planting[1] + s.emerge[1]], { vars: { a: s.emerge[0], b: s.emerge[1] } });
  }

  const care = at(...d.care);
  const form = tree ? [plan.bloom - 8, plan.bloom + 12] : at(d.form[1], d.form[2]);
  add('grow', 'care', 'care', ['crop.care'], care);
  const wet = months.filter((m) => m.mm > 2).map((m) => m.month);
  if (input.water === 'rainfed') add('grow', 'water', 'water', ['rain'], null);
  else if (wet.length) add('grow', 'water', 'water', ['water'], null, { months: wet });
  if (plan.pruning.length) add('grow', 'prune', 'prune', ['prune'], null, { pruning: plan.pruning });
  add('grow', 'form', tree ? 'bloom' : d.form[0], ['crop.form'], form);
  add('grow', 'pests', 'pests', ['crop.pests'], tree ? [plan.bloom - 20, plan.harvest[1]] : [planting[1], plan.harvest[1]]);

  add('product', 'harvest', 'harvest', ['crop.harvest'], plan.harvest);
  add('product', 'store', 'store', ['crop.store'], d.cure ? [plan.harvest[0], plan.harvest[1] + d.cure] : plan.harvest);
  add('product', 'product', 'product', ['crop.product'], null);
  add('product', 'next', 'next', tree ? [berry ? 'renewBerry' : 'renew'] : ['next', `save${d.save}`], null, { vars: tree ? { life: orchard.life } : { n: d.rest } });
  return steps;
};

/** Meses (0-11) seguidos como tramos [primero, último]; un tramo puede cruzar el fin de año. */
export const monthRuns = (list) => {
  if (list.length === 12) return [[0, 11]];
  return list.filter((m) => !list.includes((m + 11) % 12)).map((m) => {
    let end = m;
    while (list.includes((end + 1) % 12)) end = (end + 1) % 12;
    return [m, end];
  });
};

/** ¿Toca este paso el día `doy`? Los que no tienen fecha, por sus meses (riego, podas) o nunca. */
export const isNow = (step, doy) => {
  const within = (a, b) => [doy, doy + 365, doy - 365].some((x) => x >= Math.round(a) && x <= Math.round(b));
  if (step.months) return step.months.includes(monthOf(doy));
  if (step.pruning) return step.pruning.some((p) => within(p.from, p.to));
  return step.from !== undefined && within(step.from, step.to);
};
