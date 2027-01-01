import { useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { mapLink, matches } from '../../lib/f1/model';
import { usePage } from './context';
import { About, Choice, Flag, Go, Out, Photo, Ready, Search, Select, Stat, Track } from './ui';

/** Quién ha ganado más veces en un circuito: `k` es la posición del piloto (2) o del equipo (3) en la fila. */
const most = (winners, k) => {
  const n = {};
  for (const w of winners) n[w[k]] = (n[w[k]] || 0) + 1;
  const top = Math.max(0, ...Object.values(n));
  return { top, ids: Object.keys(n).filter((id) => n[id] === top) };
};

const Detail = ({ c, drivers, teams }) => {
  const { a, f } = usePage();
  const nameOf = Object.fromEntries([...drivers, ...teams].map((x) => [x.id, x.name]));
  const winners = c.winners || [];
  const kings = most(winners, 2); const makes = most(winners, 3);
  return (
    <article>
      <Go to={{ s: 'circuits' }} className="f1-back">← {a('circuits.back')}</Go>
      <h2>{c.full}</h2>
      <p><Flag cc={c.cc} /> {c.place}, {f.country(c.cc)} · <Out href={mapLink(c)}>{a('circuits.map')}</Out></p>
      <div className="f1-two">
        <div className="f1-card"><Track path={c.path} label={a('circuits.trackOf', { name: c.full })} /></div>
        <Photo item={`circuit:${c.id}`} name={c.full} credit optional />
      </div>
      <About item={`circuit:${c.id}`} />
      <dl className="f1-stats">
        <Stat label={a('circuits.length')} value={`${f.num(c.length)} km`} /><Stat label={a('circuits.turns')} value={c.turns} />
        <Stat label={a('circuits.type')} value={a(`circuits.types.${c.type}`)} /><Stat label={a('circuits.direction')} value={a(`circuits.dirs.${c.dir}`)} />
        {c.now && <Stat label={a('circuits.race')} value={`${a('calendar.laps', { count: c.laps })} · ${f.num(c.distance)} km`} />}
        <Stat label={a('circuits.held')} value={c.races} />{c.races > 0 && <Stat label={a('circuits.years')} value={`${c.first}–${c.last}`} />}
        {kings.top > 1 && kings.ids.length <= 3 && <Stat label={a('circuits.king')} value={`${kings.ids.map((d) => nameOf[d]).join(', ')} (${kings.top})`} />}
        {makes.top > 1 && makes.ids.length <= 3 && <Stat label={a('circuits.kingTeam')} value={`${makes.ids.map((d) => nameOf[d]).join(', ')} (${makes.top})`} />}
      </dl>
      {winners.length > 0 && (
        <section className="f1-block" aria-labelledby="f1-winners"><h3 id="f1-winners">{a('circuits.winners')}</h3>
          <div className="f1-scroll" tabIndex={0} role="region" aria-label={a('circuits.winners')}>
            <table className="f1-table"><thead><tr><th scope="col">{a('season')}</th><th scope="col">{a('driver')}</th><th scope="col">{a('team')}</th></tr></thead>
              <tbody>{[...winners].reverse().map(([y, gp, d, t], i) => <tr key={`${y}-${gp}-${i}`}><th scope="row"><Go to={{ s: 'results', year: y, race: gp }}>{y}</Go></th><td><Go to={{ s: 'drivers', id: d }}>{nameOf[d]}</Go></td><td><Go to={{ s: 'teams', id: t }}>{nameOf[t]}</Go></td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </article>
  );
};

/** Circuitos, con su trazado, datos y ganadores. */
const Circuits = () => {
  const { a, f, nav } = usePage();
  const circuits = useF1('circuits'); const drivers = useF1('drivers'); const teams = useF1('teams');
  const [text, setText] = useState('');
  const scope = nav.q.scope || 'now'; const type = nav.q.type || 'all'; const sort = nav.q.sort || 'name';
  return (
    <Ready files={[circuits, drivers, teams]}>{() => {
      if (nav.q.id) {
        const c = circuits.data.find((x) => x.id === nav.q.id);
        return c ? <Detail key={c.id} c={c} drivers={drivers.data} teams={teams.data} /> : <p className="f1-note">{a('notFound')} <Go to={{ s: 'circuits' }}>{a('circuits.back')}</Go></p>;
      }
      const list = circuits.data.filter((c) => (scope === 'every' || c.now) && (type === 'all' || c.type === type) && matches(`${c.name} ${c.full} ${c.place} ${f.country(c.cc)}`, text))
        .sort((x, y) => (sort === 'name' ? 0 : y[sort] - x[sort]) || x.name.localeCompare(y.name));
      return (
        <>
          <h2>{a('tabs.circuits')}</h2>
          <div className="f1-filters">
            <Choice label={a('show')} value={scope} onChange={(v) => nav.set({ scope: v })} options={['now', 'every'].map((k) => [k, a(`circuits.${k}`)])} />
            <Select label={a('circuits.type')} value={type} onChange={(v) => nav.set({ type: v })} options={[['all', a('all')], ...['RACE', 'STREET', 'ROAD'].map((k) => [k, a(`circuits.types.${k}`)])]} />
            <Select label={a('sortBy')} value={sort} onChange={(v) => nav.set({ sort: v })} options={[['name', a('name')], ['length', a('circuits.length')], ['turns', a('circuits.turns')], ['races', a('circuits.held')]]} />
            <Search label={a('search')} value={text} onChange={setText} />
          </div>
          <p role="status">{a('circuits.count', { count: list.length })}</p>
          <ul className="f1-grid">{list.map((c) => (
            <li key={c.id}><Go to={{ s: 'circuits', id: c.id }} className="f1-card f1-squad"><Track path={c.path} /><strong>{c.name}</strong><span><Flag cc={c.cc} /> {c.place}, {f.country(c.cc)}</span><span className="f1-muted">{f.num(c.length)} km · {a('circuits.turnsN', { count: c.turns })}</span></Go></li>))}
          </ul>
        </>
      );
    }}</Ready>
  );
};
export default Circuits;
