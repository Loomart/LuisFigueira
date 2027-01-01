/**
 * Catálogo de cultivos. Textos en `agriculture.crops.<id>` (cuatro idiomas). Todo por hectárea y adulto.
 *
 * De dónde sale cada número:
 *  - `yields` (kg/ha): medias nacionales de ESYRCE (MAPA, final de campaña 2025, media de 10 años o de 5).
 *    En leñosos de regadío y en olivar, punto medio entre esa media (que incluye árboles viejos) y el de una
 *    plantación nueva bien llevada (IMIDA; AEMO en olivar). Almendra, con cáscara. Calabacín y lechuga no salen ahí: lechuga, estudios de costes de Murcia;
 *    calabacín, estimación.
 *  - `price` (€/kg que cobra el agricultor): estimación a partir de los precios en origen del MAPA (2026),
 *    rebajada en fruta y hortaliza porque aquellos incluyen el paso por almacén.
 *  - `kc` y `stages` (días): FAO-56, tablas 11 y 12; lo que no trae la tabla 11 (ajo, garbanzo) es estimación.
 *  - `frost` (°C con un 10 % y un 90 % de daño): FAO, Frost protection, tablas 4.5 a 4.10; aproximadas en
 *    olivo, aguacate, almendro, ajo, cebolla, lechuga y garbanzo.
 *  - `invest` (€/ha) y marcos: estudios de costes del IMIDA (Murcia); aguacate, estimación.
 *  - `deficit`: parte de las necesidades plenas que se riega (riego deficitario o copa que no cubre el suelo),
 *    ajustada a las dotaciones de los estudios del IMIDA.
 *  - `inputs`, `machine` (€/ha), `hours` (h/ha), `harvest` (h/t), `heat` y las variaciones de la
 *    temperatura crítica o del tipo de planta: estimaciones orientativas, contrastadas con ECREA y AEMO.
 *
 * Días: en los anuales, contados desde la siembra o plantación; en los leñosos, `b` = desde plena floración
 * (`bloom`, día del año en el litoral mediterráneo) y `d` = día del año.
 */
const fruitTree = { group: 'tree', kcDays: [60, 130, 280, 325] };

export const CROPS = [
  {
    id: 'tomato', icon: '🍅', group: 'veg', season: 'warm', plant: 100, stages: [30, 40, 45, 30], kc: [0.6, 1.15, 0.8],
    harvest: [75, 145], spacing: [1.4, 0.4], yields: { irrigated: 55000 }, cvYield: 0.2, price: 0.45, cvPrice: 0.28,
    inputs: 6500, machine: 900, hours: 260, harvestHours: 10, direct: true, minSummer: 18.5,
    frost: [[0, 145, -0.5, -2]], heat: { t: 35, from: 30, to: 125, loss: 0.012 },
    pruning: [{ id: 'suckers', from: 20, to: 110 }, { id: 'topping', from: 105, to: 120 }],
    types: [{ id: 'salad' }, { id: 'cherry', yieldK: 0.6, priceK: 2, harvestK: 1.9 },
      { id: 'industry', yieldK: 1.5, priceK: 0.31, hoursK: 0.35, harvestK: 0.05, inputsK: 0.5, machineK: 1.8, direct: false, pruning: [] }],
  },
  {
    id: 'pepper', icon: '🫑', group: 'veg', season: 'warm', plant: 110, stages: [30, 35, 40, 20], kc: [0.6, 1.05, 0.9],
    harvest: [70, 125], spacing: [1, 0.4], yields: { irrigated: 33500 }, cvYield: 0.2, price: 0.65, cvPrice: 0.28,
    inputs: 6000, machine: 800, hours: 240, harvestHours: 10, direct: true, minSummer: 19,
    frost: [[0, 125, -0.7, -2]], heat: { t: 34, from: 35, to: 110, loss: 0.011 },
    pruning: [{ id: 'firstFlower', from: 20, to: 40 }],
    types: [{ id: 'italian' }, { id: 'bell', yieldK: 1.05, priceK: 0.95 }, { id: 'padron', yieldK: 0.45, priceK: 2.9, harvestK: 3.4 }],
  },
  {
    id: 'zucchini', icon: '🥒', group: 'veg', season: 'warm', plant: 105, stages: [25, 35, 25, 15], kc: [0.5, 0.95, 0.75],
    harvest: [45, 100], spacing: [1.5, 0.7], yields: { irrigated: 42000 }, cvYield: 0.22, price: 0.42, cvPrice: 0.32,
    inputs: 4500, machine: 600, hours: 200, harvestHours: 9, direct: true, minSummer: 17,
    frost: [[0, 100, -0.5, -2]], heat: { t: 36, from: 35, to: 100, loss: 0.01 },
    pruning: [{ id: 'oldLeaves', from: 45, to: 90 }],
    types: [{ id: 'green' }, { id: 'round', yieldK: 0.8, priceK: 1.3 }],
  },
  {
    id: 'melon', icon: '🍈', group: 'veg', season: 'warm', plant: 115, stages: [25, 35, 40, 20], kc: [0.5, 1.05, 0.75],
    harvest: [95, 120], spacing: [2, 1], yields: { irrigated: 36000 }, cvYield: 0.2, price: 0.27, cvPrice: 0.3,
    inputs: 3600, machine: 500, hours: 110, harvestHours: 3.5, direct: true, minSummer: 20,
    frost: [[0, 120, -0.8, -2]], heat: { t: 39, from: 40, to: 115, loss: 0.01 },
    pruning: [{ id: 'pinching', from: 25, to: 45 }],
    types: [{ id: 'toad' }, { id: 'galia', yieldK: 0.85, priceK: 1.25 }, { id: 'cantaloupe', yieldK: 0.8, priceK: 1.35 }],
  },
  {
    id: 'potato', icon: '🥔', group: 'veg', season: 'warm', plant: 55, stages: [25, 30, 45, 30], kc: [0.5, 1.15, 0.75],
    harvest: [120, 135], spacing: [0.75, 0.3], yields: { irrigated: 41600, rainfed: 25900 }, rainZones: ['atlantic'],
    cvYield: 0.15, price: 0.24, cvPrice: 0.35, inputs: 3600, machine: 1000, hours: 35, harvestHours: 1, direct: true,
    frost: [[20, 100, -1.2, -3]], heat: { t: 32, from: 45, to: 115, loss: 0.008 }, pruning: [],
    types: [{ id: 'mid' }, { id: 'early', cycleK: 0.8, yieldK: 0.75, priceK: 1.35 }, { id: 'late', cycleK: 1.15, yieldK: 1.1, priceK: 0.9 }],
  },
  {
    id: 'onion', icon: '🧅', group: 'veg', season: 'warm', plant: 70, warmK: 0.7, stages: [15, 25, 70, 40], kc: [0.7, 1.05, 0.75],
    harvest: [140, 155], spacing: [0.3, 0.12], yields: { irrigated: 60500 }, cvYield: 0.15, price: 0.17, cvPrice: 0.38,
    inputs: 3200, machine: 700, hours: 100, harvestHours: 2.2, direct: true,
    frost: [[0, 60, -4, -9]], heat: { t: 36, from: 60, to: 130, loss: 0.006 }, pruning: [],
    types: [{ id: 'grano' }, { id: 'sweet', yieldK: 0.85, priceK: 1.4 }],
  },
  {
    id: 'garlic', icon: '🧄', group: 'veg', season: 'autumn', plant: 325, stages: [30, 70, 75, 30], kc: [0.7, 1, 0.7],
    harvest: [200, 215], spacing: [0.5, 0.12], yields: { irrigated: 12100 }, cvYield: 0.15, price: 1.15, cvPrice: 0.28,
    inputs: 4200, machine: 900, hours: 110, harvestHours: 9, direct: true,
    frost: [[20, 200, -12, -20]], heat: { t: 32, from: 150, to: 205, loss: 0.01 }, pruning: [{ id: 'scapes', from: 165, to: 185 }],
    types: [{ id: 'purple', yieldK: 0.85, priceK: 1.25 }, { id: 'white' }],
  },
  {
    id: 'lettuce', icon: '🥬', group: 'veg', season: 'warm', plant: 70, warmK: 0.7, stages: [20, 30, 15, 10], kc: [0.7, 1, 0.95],
    harvest: [62, 78], spacing: [0.5, 0.33], yields: { irrigated: 26500 }, cvYield: 0.15, price: 0.44, cvPrice: 0.3,
    inputs: 3800, machine: 500, hours: 230, harvestHours: 9, direct: true,
    frost: [[0, 75, -3, -7]], heat: { t: 29, from: 25, to: 75, loss: 0.02 }, pruning: [],
    types: [{ id: 'spring' }, { id: 'autumn', plant: 262, season: 'autumn', cycleK: 1.15 }],
  },
  {
    id: 'wheat', icon: '🌾', group: 'field', season: 'autumn', plant: 325, stages: [30, 115, 40, 30], kc: [0.7, 1.15, 0.35],
    harvest: [208, 222], seed: 180, yields: { irrigated: 5450, rainfed: 3010 }, cvYield: 0.25, price: 0.225, cvPrice: 0.18,
    inputs: 430, machine: 250, hours: 7, harvestHours: 0.2, deficit: 0.5, rainInputsK: 0.8,
    frost: [[10, 130, -12, -20], [145, 165, -1.5, -4], [165, 190, -3, -6]], heat: { t: 31, from: 150, to: 200, loss: 0.012 }, pruning: [],
    types: [{ id: 'soft' }, { id: 'durum', yieldK: 0.82, priceK: 1.1 }],
  },
  {
    id: 'maize', icon: '🌽', group: 'field', season: 'warm', plant: 95, stages: [30, 40, 50, 30], kc: [0.3, 1.2, 0.5],
    harvest: [150, 175], spacing: [0.75, 0.17], yields: { irrigated: 12960, rainfed: 7670 }, rainZones: ['atlantic'],
    cvYield: 0.12, price: 0.225, cvPrice: 0.16, inputs: 1150, machine: 520, hours: 15, harvestHours: 0.15, minSummer: 18,
    frost: [[10, 150, -1.2, -3]], heat: { t: 35, from: 60, to: 115, loss: 0.01 }, pruning: [],
    types: [{ id: 'long' }, { id: 'short', cycleK: 0.8, yieldK: 0.8, inputsK: 0.9 }],
  },
  {
    id: 'sunflower', icon: '🌻', group: 'field', season: 'warm', plant: 80, stages: [25, 35, 45, 25], kc: [0.35, 1.05, 0.35],
    harvest: [132, 148], spacing: [0.7, 0.25], yields: { irrigated: 2200, rainfed: 1010 }, cvYield: 0.25, price: 0.48, cvPrice: 0.2,
    inputs: 210, machine: 190, hours: 5, harvestHours: 0.3, deficit: 0.6, rainInputsK: 0.7, minSummer: 18,
    frost: [[0, 25, -5, -8], [55, 130, -2, -4]], heat: { t: 37, from: 60, to: 115, loss: 0.01 }, pruning: [],
    types: [{ id: 'oleic', priceK: 1.1 }, { id: 'linoleic' }],
  },
  {
    id: 'chickpea', icon: '🫘', group: 'field', season: 'warm', plant: 60, warmK: 0.7, stages: [30, 40, 40, 25], kc: [0.4, 1, 0.35],
    harvest: [135, 150], spacing: [0.4, 0.08], yields: { irrigated: 1320, rainfed: 850 }, cvYield: 0.25, price: 0.5, cvPrice: 0.22,
    inputs: 260, machine: 200, hours: 7, harvestHours: 0.4, deficit: 0.4, rainInputsK: 0.85, minSummer: 18,
    frost: [[10, 60, -5, -9], [60, 130, -1.5, -3]], heat: { t: 34, from: 65, to: 120, loss: 0.01 }, pruning: [],
    types: [{ id: 'castilian' }, { id: 'pedrosillano', yieldK: 1.1, priceK: 0.85 }],
  },
  {
    id: 'olive', icon: '🫒', group: 'tree', evergreen: true, bloom: 140, kcDays: [60, 150, 210, 300], kc: [0.65, 0.7, 0.7], deficit: 0.75,
    harvest: { d: [305, 380] }, spacing: [8, 8], yields: { irrigated: 6000, rainfed: 2785 }, cvYield: 0.35, price: 0.62, cvPrice: 0.3,
    inputs: 620, machine: 380, hours: 32, harvestHours: 12, rainInputsK: 0.6, minSummer: 21,
    invest: { irrigated: 11685, rainfed: 1849 }, life: 25, curve: [0, 0, 0, 0.15, 0.3, 0.5, 0.75, 1],
    frost: [{ d: [335, 420], t: [-7, -12] }, { b: [-45, 10], t: [-1.5, -4] }], heat: { t: 39, b: [-10, 110], loss: 0.01 },
    pruning: [{ id: 'main', d: [45, 95], frosty: 20 }, { id: 'suckers', d: [200, 250] }],
    types: [{ id: 'traditional' }, { id: 'intensive', spacing: [7, 5], yieldK: 1.75, hoursK: 0.9, harvestK: 0.45, inputsK: 1.2, life: 25, curve: [0, 0, 0.1, 0.3, 0.6, 0.85, 1] },
      { id: 'hedge', spacing: [4, 1.5], yieldK: 1.9, hoursK: 0.9, harvestK: 0.12, inputsK: 1.4, machineK: 1.5, investK: 1.15, curve: [0, 0, 0.25, 0.6, 1] }],
  },
  {
    id: 'almond', icon: '🌰', ...fruitTree, bloom: 45, kc: [0.4, 0.9, 0.65], deficit: 0.55,
    harvest: { d: [235, 270] }, spacing: [7, 5.5], yields: { irrigated: 3280, rainfed: 532 }, cvYield: 0.3, price: 1.5, cvPrice: 0.25,
    inputs: 800, machine: 420, hours: 40, harvestHours: 9, rainInputsK: 0.3, minSummer: 21, overset: 0.3, chillMax: 13,
    invest: { irrigated: 11891, rainfed: 2003 }, life: 25, curve: [0, 0, 0.15, 0.4, 0.7, 1],
    frost: [{ b: [-12, -2], t: [-3, -7] }, { b: [-2, 10], t: [-1.9, -4.5] }, { b: [10, 45], t: [-1.1, -3.3] }],
    heat: { t: 40, d: [150, 240], loss: 0.006 },
    pruning: [{ id: 'main', d: [300, 365] }, { id: 'green', d: [135, 165] }],
    types: [{ id: 'late', bloom: 70 }, { id: 'extraLate', bloom: 85, yieldK: 0.95 }, { id: 'early', priceK: 1.15 }],
  },
  {
    id: 'vine', icon: '🍇', ...fruitTree, bloom: 150, kcDays: [90, 150, 215, 290], kc: [0.3, 0.7, 0.45], deficit: 0.4,
    harvest: { d: [245, 280] }, spacing: [3, 1.5], yields: { irrigated: 9290, rainfed: 5510 }, cvYield: 0.22, price: 0.42, cvPrice: 0.25,
    inputs: 850, machine: 480, hours: 85, harvestHours: 6, rainInputsK: 0.7, minSummer: 18.5,
    invest: { irrigated: 13085, rainfed: 3461 }, life: 25, curve: [0, 0, 0.4, 0.8, 1],
    frost: [{ b: [-60, -48], t: [-3.9, -8.9] }, { b: [-48, -30], t: [-2.5, -6] }, { b: [-30, 10], t: [-2.2, -3.3] }],
    heat: { t: 38, d: [150, 260], loss: 0.01 },
    pruning: [{ id: 'main', d: [10, 70], frosty: 20 }, { id: 'green', d: [120, 180] }],
    types: [{ id: 'trellis' }, { id: 'bush', spacing: [2.5, 2.5], yieldK: 0.75, priceK: 1.2, hoursK: 0.9, machineK: 0.8, investK: 0.75 }],
  },
  {
    id: 'orange', icon: '🍊', group: 'tree', evergreen: true, bloom: 100, kcDays: [60, 150, 240, 330], kc: [0.7, 0.65, 0.7],
    harvest: { d: [320, 395] }, spacing: [6, 4], yields: { irrigated: 30500 }, cvYield: 0.18, price: 0.26, cvPrice: 0.27,
    inputs: 2300, machine: 450, hours: 95, harvestHours: 0, directHarvest: 8, direct: true, minSummer: 21,
    invest: { irrigated: 13100 }, life: 22, curve: [0, 0, 0.15, 0.4, 0.65, 0.85, 1],
    frost: [{ d: [320, 425], t: [-2.5, -5] }, { b: [-15, 20], t: [-1.5, -3.5] }], heat: { t: 38, b: [0, 75], loss: 0.015 },
    pruning: [{ id: 'main', d: [45, 95] }, { id: 'suckers', d: [195, 245] }],
    types: [{ id: 'navelina' }, { id: 'valencia', harvest: { d: [75, 145] }, priceK: 1.1 }],
  },
  {
    id: 'cherry', icon: '🍒', ...fruitTree, bloom: 88, kcDays: [75, 125, 255, 310], kc: [0.5, 0.95, 0.7], deficit: 0.65,
    harvest: { b: [60, 80] }, spacing: [5, 3], yields: { irrigated: 10500, rainfed: 3690 }, rainZones: ['atlantic', 'mountain'],
    cvYield: 0.35, price: 1.5, cvPrice: 0.3, inputs: 1700, machine: 600, hours: 130, harvestHours: 50, rainInputsK: 0.6, direct: true, overset: 0.3, chillMax: 11,
    invest: { irrigated: 15826, rainfed: 9000 }, life: 15, curve: [0, 0, 0.1, 0.35, 0.65, 1],
    frost: [{ b: [-10, -2], t: [-2.8, -4.1] }, { b: [-2, 10], t: [-2.4, -3.9] }, { b: [10, 40], t: [-2.2, -3.6] }],
    heat: { t: 35, b: [30, 130], loss: 0.006 },
    pruning: [{ id: 'main', d: [200, 260] }, { id: 'green', d: [140, 160] }],
    types: [{ id: 'mid' }, { id: 'early', harvest: { b: [45, 60] }, yieldK: 0.8, priceK: 1.35 }, { id: 'late', harvest: { b: [80, 100] }, yieldK: 1.05 }],
  },
  {
    id: 'peach', icon: '🍑', ...fruitTree, bloom: 65, kcDays: [60, 110, 250, 300], kc: [0.5, 0.9, 0.65], deficit: 0.75,
    harvest: { b: [115, 145] }, spacing: [5, 3.5], yields: { irrigated: 32000 }, cvYield: 0.22, price: 0.46, cvPrice: 0.25,
    inputs: 3000, machine: 800, hours: 270, harvestHours: 9, direct: true, overset: 0.5, chillMax: 12.5,
    invest: { irrigated: 15221 }, life: 15, curve: [0, 0.05, 0.5, 0.85, 1],
    frost: [{ b: [-12, -2], t: [-3.3, -5.9] }, { b: [-2, 12], t: [-2.7, -4.9] }, { b: [12, 45], t: [-2.5, -3.9] }],
    heat: { t: 38, b: [60, 145], loss: 0.01 },
    pruning: [{ id: 'main', d: [345, 405] }, { id: 'thinning', b: [35, 60] }, { id: 'green', d: [150, 180] }],
    types: [{ id: 'mid' }, { id: 'early', chillMax: 14, harvest: { b: [75, 100] }, yieldK: 0.7, priceK: 1.3 }, { id: 'late', harvest: { b: [165, 205] }, yieldK: 1.2, priceK: 0.9 }],
  },
  {
    id: 'apple', icon: '🍎', ...fruitTree, bloom: 98, kcDays: [75, 125, 265, 315], kc: [0.5, 0.95, 0.7], deficit: 0.7,
    harvest: { b: [145, 170] }, spacing: [4, 1.5], yields: { irrigated: 46000, rainfed: 8260 }, rainZones: ['atlantic'],
    cvYield: 0.2, price: 0.42, cvPrice: 0.22, inputs: 3200, machine: 900, hours: 220, harvestHours: 7, rainInputsK: 0.4, direct: true, overset: 0.5, chillMax: 11,
    invest: { irrigated: 13224, rainfed: 8000 }, life: 15, curve: [0, 0.1, 0.45, 0.8, 1],
    frost: [{ b: [-10, -2], t: [-2.3, -3.9] }, { b: [-2, 10], t: [-2.9, -4.7] }, { b: [10, 40], t: [-1.9, -3] }],
    heat: { t: 34, b: [60, 160], loss: 0.004 },
    pruning: [{ id: 'main', d: [340, 415] }, { id: 'thinning', b: [25, 60] }, { id: 'green', d: [185, 215] }],
    types: [{ id: 'golden' }, { id: 'gala', harvest: { b: [120, 140] }, yieldK: 0.95, priceK: 1.1 }, { id: 'fuji', harvest: { b: [180, 205] }, yieldK: 0.95, priceK: 1.15 }],
  },
  {
    id: 'avocado', icon: '🥑', group: 'tree', evergreen: true, bloom: 105, kcDays: [60, 130, 270, 330], kc: [0.6, 0.85, 0.75],
    harvest: { d: [335, 430] }, spacing: [6, 4], yields: { irrigated: 6310 }, cvYield: 0.3, price: 2.5, cvPrice: 0.22,
    inputs: 1900, machine: 400, hours: 150, harvestHours: 12, direct: true, minSummer: 21,
    invest: { irrigated: 18000 }, life: 25, curve: [0, 0, 0.15, 0.4, 0.7, 1],
    frost: [{ d: [320, 440], t: [-1.5, -4] }, { b: [-20, 25], t: [-0.8, -2.5] }], heat: { t: 36, b: [0, 120], loss: 0.012 },
    pruning: [{ id: 'main', d: [70, 110] }, { id: 'green', d: [215, 245] }],
    types: [{ id: 'hass' }, { id: 'bacon', priceK: 0.6, yieldK: 1.1, frostShift: -1.5 }],
  },
];

export const GROUPS = ['veg', 'field', 'tree'];
export const cropById = (id) => CROPS.find((c) => c.id === id) || CROPS[0];
/** Cultivo con los cambios de su tipo de planta (los `…K` se multiplican en model.js). */
export const withType = (crop, typeId) => {
  const type = crop.types.find((t) => t.id === typeId) || crop.types[0];
  return { ...crop, ...type, id: crop.id, typeId: type.id };
};
