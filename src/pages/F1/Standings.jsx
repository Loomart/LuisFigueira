import { useMemo, useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { progression, seasonTally } from '../../lib/f1/model';
import { usePage } from './context';
import PointsChart from './PointsChart';
import { Choice, Driver, Ready, Team, Year } from './ui';

const SLOTS = 5;

const Table = ({ season, of }) => {
  const { a, f } = usePage();
  const key = of === 'teams' ? 't' : 'd';
  const rows = season[of];
  const tally = useMemo(() => seasonTally(season, key), [season, key]);
  // Cada elegido conserva su color aunque se quiten otros.
  const [slots, setSlots] = useState(() => Object.fromEntries([...new Set(rows.map((r) => r.id))].slice(0, SLOTS).map((id, i) => [id, i + 1])));
  const chosen = Object.keys(slots).sort((x, y) => slots[x] - slots[y]);
  const toggle = (id) => setSlots((s) => {
    if (s[id]) { const rest = { ...s }; delete rest[id]; return Object.keys(rest).length ? rest : s; }
    const free = [1, 2, 3, 4, 5].find((n) => !Object.values(s).includes(n));
    return free ? { ...s, [id]: free } : s;
  });
  const name = (id) => (key === 'd' ? season.people[id]?.n : season.squads[id]);
  const lines = progression(season, key, chosen).map((s) => ({ ...s, slot: slots[s.id], name: name(s.id) }));
  const drawable = lines[0]?.points.length > 1;
  const leader = rows[0]?.pts || 0;
  const full = chosen.length >= SLOTS;
  return (
    <>
      <div className="f1-scroll" tabIndex={0} role="region" aria-label={a(`standings.${of}`)}>
        <table className="f1-table"><caption className="f1-sr">{a(`standings.${of}`)} {season.year}</caption>
          <thead><tr><th scope="col">{a('pos')}</th><th scope="col">{a(key === 'd' ? 'driver' : 'team')}</th><th scope="col" className="is-num">{a('points')}</th><th scope="col" className="is-num">{a('standings.gap')}</th><th scope="col" className="is-num">{a('stats.wins')}</th><th scope="col" className="is-num">{a('stats.podiums')}</th><th scope="col" className="is-num">{a('stats.poles')}</th>{drawable && <th scope="col">{a('standings.inChart')}</th>}</tr></thead>
          <tbody>{rows.map((r, i) => {
            const s = tally[r.id] || {};
            return (
              <tr key={`${r.id}-${i}`}><td><b>{r.p}</b></td><td>{key === 'd' ? <Driver id={r.id} people={season.people} /> : <><Team id={r.id} squads={season.squads} />{r.e && <small className="f1-muted"> {r.e}</small>}</>}</td>
                <td className="is-num"><b>{f.num(r.pts)}</b></td><td className="is-num">{i ? `−${f.num(leader - r.pts)}` : '–'}</td><td className="is-num">{s.wins || 0}</td><td className="is-num">{s.podiums || 0}</td><td className="is-num">{s.poles || 0}</td>
                {drawable && <td><label className="f1-check"><input type="checkbox" checked={Boolean(slots[r.id])} disabled={!slots[r.id] && full} onChange={() => toggle(r.id)} /><span className="f1-sr">{name(r.id)}</span></label></td>}</tr>
            );
          })}</tbody>
        </table>
      </div>
      {drawable && <section className="f1-block" aria-labelledby="f1-evo"><h3 id="f1-evo">{a('standings.evolution')}</h3><p className="f1-note">{a('standings.chartNote', { n: SLOTS })}</p><PointsChart series={lines} label={a('standings.evolution')} /></section>}
      {season.year < 1991 && <p className="f1-note">{a('standings.dropped')}</p>}
    </>
  );
};

/** Clasificación de pilotos y constructores de cualquier temporada, con la evolución de los puntos. */
const Standings = ({ index }) => {
  const { a, nav } = usePage();
  const year = Number(nav.q.year) || index.latest; const of = nav.q.of === 'teams' ? 'teams' : 'drivers';
  const file = useF1(`seasons/${year}`);
  return (
    <>
      <h2>{a('standings.title', { year })}</h2>
      <div className="f1-filters">
        <Year years={index.years.filter((y) => y <= index.latest)} value={year} onChange={(y) => nav.set({ year: y })} />
        <Choice label={a('standings.of')} value={of} onChange={(v) => nav.set({ of: v })} options={[['drivers', a('standings.drivers')], ['teams', a('standings.teams')]]} />
      </div>
      <Ready files={[file]}>{() => (
        <>
          <p className="f1-note">{a(file.data.finished ? 'standings.final' : 'standings.partial')}</p>
          {file.data[of].length ? <Table key={`${year}-${of}`} season={file.data} of={of} /> : <p className="f1-note">{a('standings.noTeams')}</p>}
        </>
      )}</Ready>
    </>
  );
};
export default Standings;
