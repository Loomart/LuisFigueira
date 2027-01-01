import { AREA, DEFAULTS, normalize } from '../../lib/agriculture/model';

/** Los datos de la parcela viajan en la dirección de la página: se puede compartir y no se guarda nada. */
const KEYS = {
  crop: 'cultivo', type: 'tipo', area: 'm2', zone: 'zona', water: 'agua', system: 'riego', soil: 'suelo', channel: 'venta',
  ownLabour: 'propia', frostGuard: 'heladas', heatGuard: 'calor', wage: 'jornal', rent: 'renta', price: 'precio', yield: 'kg', waterPrice: 'm3',
};
const BOOLS = ['ownLabour', 'frostGuard', 'heatGuard'];

export const readParams = (params) => {
  const out = {};
  for (const [field, key] of Object.entries(KEYS)) {
    const v = params.get(key);
    if (v === null) continue;
    out[field] = BOOLS.includes(field) ? v === '1' : v;
  }
  return normalize({ ...DEFAULTS, ...out });
};

export const writeParams = (input) => {
  const out = {};
  for (const [field, key] of Object.entries(KEYS)) {
    const v = input[field];
    if (v === null || v === undefined) continue;
    if (v !== DEFAULTS[field] || field === 'crop') out[key] = BOOLS.includes(field) ? (v ? '1' : '0') : String(v);
  }
  // Los tipos dependen del cultivo: si no es el de por defecto, se escribe siempre.
  out[KEYS.type] = input.type;
  return out;
};

export { AREA };
