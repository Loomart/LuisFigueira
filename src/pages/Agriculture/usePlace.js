import { useCallback, useRef, useState } from 'react';
import { useCanPersist } from '../../hooks/useCanPersist';
import { fetchLocalZone } from '../../lib/agriculture/localClimate';
import { fetchWarnings, warningsAt } from '../../lib/agriculture/warnings';
import { fetchForecast } from '../../lib/agriculture/weather';

const EMPTY = { place: null, zone: null, days: null, warnings: null, failed: [], loading: false };

/**
 * El lugar elegido y lo que se sabe de él: clima de diez años, previsión y avisos oficiales.
 * Cada servicio va por su cuenta: si uno falla (`failed`), los demás se ven igual.
 */
export const usePlace = () => {
  const canPersist = useCanPersist();
  const [state, setState] = useState(EMPTY);
  const turn = useRef(0);

  const choose = useCallback(async (place) => {
    const mine = ++turn.current;
    setState({ ...EMPTY, place, loading: true });
    const jobs = {
      zone: fetchLocalZone(place, canPersist),
      days: fetchForecast(place),
      warnings: place.spain ? fetchWarnings().then((data) => warningsAt(data, place)) : Promise.resolve(null),
    };
    const ids = Object.keys(jobs);
    const done = await Promise.allSettled(Object.values(jobs));
    if (mine !== turn.current) return null;
    const next = { ...EMPTY, place };
    done.forEach((r, i) => { if (r.status === 'fulfilled') next[ids[i]] = r.value; });
    next.failed = ids.filter((_, i) => done[i].status === 'rejected');
    setState(next);
    return next.zone;
  }, [canPersist]);

  /** Volver a una zona tipo sin perder la previsión. */
  const dropZone = useCallback(() => setState((s) => (s.zone ? { ...s, zone: null } : s)), []);
  return { ...state, choose, dropZone };
};
