/**
 * Cuánto tarda en cargar un eléctrico. Estimación:
 * - La potencia es la menor entre el cargador y lo que admite el coche.
 * - `dc` dice si es continua; sin él, lo es por encima de 22 kW (hay puntos de alterna de 43 kW).
 * - Alterna: potencia constante; se pierde un 12 % entre el enchufe y la batería.
 * - Continua: se pierde un 5 %, el coche sostiene de media un 70 % de su máximo y del 80 % en adelante
 *   baja a un tercio.
 */
import { DC_FROM } from './chargers.js';

export const HOME_KW = [2.3, 3.7, 7.4, 11, 22];
export const PUBLIC_KW = [50, 150];
const AC_EFF = 0.88; const DC_EFF = 0.95; const DC_MEAN = 0.7; const SLOW_FROM = 80; const SLOW = 1 / 3;

/** null si falta algún dato; `{ noDc: true }` si el coche no admite carga rápida. */
export const chargePlan = ({ battery, from, to, kw, carAc, carDc, price, use, dc: known }) => {
  if (!(battery > 0 && kw > 0 && Number.isFinite(from) && from >= 0 && to <= 100 && to > from)) return null;
  const dc = typeof known === 'boolean' ? known : kw > DC_FROM;
  if (dc && !(carDc > 0)) return { noDc: true };
  if (!dc && !(carAc > 0)) return null;
  const limit = dc ? carDc * DC_MEAN : carAc;
  const power = Math.min(kw, limit);
  const eff = dc ? DC_EFF : AC_EFF;
  const stored = (battery * (to - from)) / 100;
  const slow = dc ? (battery * Math.max(0, to - Math.max(from, SLOW_FROM))) / 100 : 0;
  const hours = (stored - slow) / (power * eff) + slow / (power * eff * SLOW);
  const grid = stored / eff;
  return { dc, power, carLimits: limit < kw, stored, grid, hours, cost: price > 0 ? grid * price : null, km: use > 0 ? (stored / use) * 100 : null };
};
