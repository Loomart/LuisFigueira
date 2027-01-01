import { useEffect, useMemo, useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { usePage } from './context';

/** La hora, que avanza sola para la cuenta atrás. */
export const useNow = (ms = 20000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return now;
};

/** Opciones de piloto y equipo de la parrilla actual, para filtrar noticias y vídeos. */
export const useTopics = () => {
  const { a } = usePage();
  const drivers = useF1('drivers').data; const teams = useF1('teams').data;
  return useMemo(() => {
    const byName = (x, y) => x.name.localeCompare(y.name);
    return {
      drivers: [['all', a('all')], ...(drivers || []).filter((d) => d.team).sort(byName).map((d) => [d.id, d.name])],
      teams: [['all', a('all')], ...(teams || []).filter((t) => t.now).sort(byName).map((t) => [t.id, t.name])],
      name: (id) => (drivers || []).find((d) => d.id === id)?.name || id,
      teamOf: (id) => (drivers || []).find((d) => d.id === id)?.team,
    };
  }, [drivers, teams, a]);
};
