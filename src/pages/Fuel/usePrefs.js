import { useCallback, useState } from 'react';
import { STORAGE_KEYS } from '../../config/constants';
import { useCanPersist } from '../../hooks/useCanPersist';
import { PLUGS } from '../../lib/fuel/chargers';
import { vehicleOf } from '../../lib/fuel/vehicles';

export const RADII = [5, 10, 25, 50];
const DEFAULTS = { vehicle: 'petrol', fuel: 'g95', radius: 10, plug: 'all', minKw: 0, cars: {} };
// Batería y carga de cada tipo de vehículo enchufable.
const CAR = { from: 20, to: 80, kw: 7.4, price: 0.15 };
const CAR_FIELDS = ['battery', 'carAc', 'carDc', 'use', ...Object.keys(CAR)];

let memory = null; // sin permiso para guardar, dura lo que la visita

const clean = (raw) => {
  const p = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
  p.vehicle = vehicleOf(p.vehicle).id;
  const { fuels } = vehicleOf(p.vehicle);
  if (!fuels.includes(p.fuel)) p.fuel = fuels[0] || null;
  if (!RADII.includes(p.radius)) p.radius = DEFAULTS.radius;
  if (p.plug !== 'all' && !PLUGS.includes(p.plug)) p.plug = 'all';
  if (!Number.isFinite(p.minKw)) p.minKw = 0;
  if (!p.cars || typeof p.cars !== 'object') p.cars = {};
  return p;
};
const read = (canPersist) => {
  if (memory) return memory;
  if (!canPersist) return clean(null);
  try { return clean(JSON.parse(localStorage.getItem(STORAGE_KEYS.FUEL_PREFS))); } catch { return clean(null); }
};

/** Vehículo y filtros elegidos. Nunca guarda el lugar. */
export const usePrefs = () => {
  const canPersist = useCanPersist();
  const [prefs, setPrefs] = useState(() => read(canPersist));
  const change = useCallback((patch) => {
    setPrefs((old) => {
      const next = clean({ ...old, ...patch });
      memory = next;
      if (canPersist) try { localStorage.setItem(STORAGE_KEYS.FUEL_PREFS, JSON.stringify(next)); } catch { /* sin espacio: solo en memoria */ }
      return next;
    });
  }, [canPersist]);
  return [prefs, change];
};

/** Datos de carga del vehículo: los de ejemplo más lo que haya escrito la persona (texto de los campos). */
export const carOf = (prefs) => {
  const base = { ...CAR, ...vehicleOf(prefs.vehicle).electric };
  const own = prefs.cars[prefs.vehicle] || {};
  return Object.fromEntries(CAR_FIELDS.map((k) => [k, String(own[k] ?? base[k])]));
};
