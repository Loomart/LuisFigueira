import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchChargers } from '../../lib/fuel/chargers';
import { provincesNear, tilesNear } from '../../lib/fuel/geo';
import { fetchProvince } from '../../lib/fuel/stations';

const SOURCES = { fuel: [provincesNear, fetchProvince], electric: [tilesNear, fetchChargers] };
const NONE = { id: '', rows: [], failed: 0, updated: '' };

/** Lo que hay alrededor de un punto. Si falla una parte, `partial`; si fallan todas, `error`. */
export const useNearby = (kind, point, radius) => {
  const keys = useMemo(() => (point && kind ? SOURCES[kind][0](point, radius).join(' ') : ''), [kind, point, radius]);
  const [state, setState] = useState(NONE);
  const [turn, setTurn] = useState(0);
  const id = keys && `${kind} ${keys} ${turn}`;

  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    const list = keys.split(' ');
    Promise.allSettled(list.map(SOURCES[kind][1])).then((done) => {
      if (!alive) return;
      const ok = done.filter((r) => r.status === 'fulfilled').map((r) => r.value);
      setState({ id, rows: ok.flatMap((r) => r.rows), failed: list.length - ok.length, total: list.length, updated: ok[0]?.updated || '' });
    });
    return () => { alive = false; };
  }, [id, keys, kind]);

  const ready = Boolean(id) && state.id === id;
  return {
    rows: ready ? state.rows : NONE.rows, updated: ready ? state.updated : '',
    loading: Boolean(id) && !ready, outside: Boolean(point && kind) && !keys,
    error: ready && state.failed === state.total, partial: ready && state.failed > 0 && state.failed < state.total,
    retry: useCallback(() => setTurn((n) => n + 1), []),
  };
};
