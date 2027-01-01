/** Mortero y hormigón de los proyectos, con las mismas recetas que la calculadora de mezclas de la página. */
import { BAG_KG, batchFor, mixById } from '../mixes.js';

const RECIPE = { mortar: 'm4', concrete: 'c3' };
export const MIX = Object.fromEntries(Object.entries(RECIPE).map(([kind, id]) => [kind, mixById(id).parts]));
const NAMES = { sand: 'sandMix', gravel: 'gravelMix' };

/** Litros de cada masa: `mix` es la lista [clase, m³] del modelo. */
export const mixLitres = (mix, kind) => mix.filter(([k]) => k === kind).reduce((s, [, m3]) => s + m3 * 1000, 0);

/** Sacos de cemento y áridos para todas las masas del proyecto, como [material, cantidad, unidad]. */
export const mixItems = (mix) => {
  const sum = {};
  mix.forEach(([kind, m3]) => {
    const { materials } = batchFor({ mix: RECIPE[kind], litres: m3 * 1000 });
    Object.entries(materials).forEach(([id, { kg, litres }]) => { sum[id] = (sum[id] || 0) + (id === 'cement' ? kg : litres); });
  });
  return Object.entries(sum).map(([id, n]) => {
    if (id === 'cement') return ['cement', Math.ceil(n / BAG_KG - 1e-9), 'bag'];
    return n >= 200 ? [NAMES[id], Math.ceil(n / 50 - 1e-9) / 20, 'm3'] : [NAMES[id], Math.ceil(n / 5 - 1e-9) * 5, 'L'];
  });
};
