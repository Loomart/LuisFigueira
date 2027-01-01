import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchChargers } from '../../lib/fuel/chargers';
import { districtsNear, provincesNear, tilesNear } from '../../lib/fuel/geo';
import { fetchDistrict } from '../../lib/fuel/portugal';
import { fetchProvince } from '../../lib/fuel/stations';
import { FUELS } from '../../lib/fuel/vehicles';

const NONE = { id: '', rows: [], ok: 0, failed: 0, updated: '' };

/** Trozos que hay que pedir: provincias («28»), distritos portugueses con su combustible («pt11:g95») o casillas. */
const partsOf = (kind, point, radius, fuel) => {
  if (!point || !kind) return { keys: '', noPortugal: false };
  if (kind === 'electric') return { keys: tilesNear(point, radius).join(' '), noPortugal: false };
  const districts = districtsNear(point, radius);
  const listed = Boolean(FUELS[fuel]?.pt);
  const keys = [...provincesNear(point, radius), ...(listed ? districts.map((d) => `pt${d}:${fuel}`) : [])];
  return { keys: keys.join(' '), noPortugal: !listed && districts.length > 0 };
};
const load = (kind, key) => {
  if (kind === 'electric') return fetchChargers(key);
  const [, district, fuel] = key.match(/^pt(\d+):(\w+)$/) || [];
  return district ? fetchDistrict(district, fuel) : fetchProvince(key);
};

/**
 * Lo que hay alrededor de un punto. Cada trozo se enseña en cuanto llega: el Ministerio español no
 * contesta fuera de España y no debe frenar a los demás. Si falla alguno, `partial`; si fallan todos, `error`.
 */
export const useNearby = (kind, point, radius, fuel) => {
  const { keys, noPortugal } = useMemo(() => partsOf(kind, point, radius, fuel), [kind, point, radius, fuel]);
  const [state, setState] = useState(NONE);
  const [turn, setTurn] = useState(0);
  const id = keys && `${kind} ${keys} ${turn}`;

  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    const add = (part) => {
      if (!alive) return;
      setState((old) => {
        const now = old.id === id ? old : { ...NONE, id };
        return part
          ? { ...now, rows: [...now.rows, ...part.rows], ok: now.ok + 1, updated: now.updated || part.updated }
          : { ...now, failed: now.failed + 1 };
      });
    };
    keys.split(' ').forEach((key) => { load(kind, key).then(add, () => add(null)); });
    return () => { alive = false; };
  }, [id, keys, kind]);

  const now = id && state.id === id ? state : NONE;
  const total = keys ? keys.split(' ').length : 0;
  const loading = now.ok + now.failed < total;
  return {
    rows: now.rows, updated: now.updated, loading, noPortugal,
    outside: Boolean(point && kind) && !keys && !noPortugal,
    error: total > 0 && now.failed === total, partial: !loading && now.failed > 0 && now.ok > 0,
    retry: useCallback(() => setTurn((n) => n + 1), []),
  };
};
