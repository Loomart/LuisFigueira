import { useMemo, useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { ageOn, colorOf, headToHead, matches } from '../../lib/f1/model';
import { Career, Totals } from './Career';
import { usePage } from './context';
import { NewsList } from './News';
import { About, Choice, Flag, Go, Photo, Ready, Search, Select, Stat, Team } from './ui';

const SORTS = ['name', 'titles', 'wins', 'podiums', 'poles', 'starts', 'points'];

const Card = ({ d, teamName }) => {
  const { a, f } = usePage();
  return (
    <li><Go to={{ s: 'drivers', id: d.id }} className="f1-card f1-person" style={{ '--team': colorOf(d.team) }}>
      <Photo item={`driver:${d.id}`} name={d.name} team={d.team} />
      <span className="f1-person-text">
        <strong>{d.name}</strong>
        <span><Flag cc={d.cc} /> {f.country(d.cc)}{d.team && d.num ? ` · #${d.num}` : ''}</span>
        <span className="f1-muted">{d.team ? teamName : d.first ? `${d.first}–${d.last}` : ''}</span>
        <span className="f1-muted">{d.titles > 0 && `🏆 ${d.titles} · `}{a('drivers.winsShort', { count: d.wins })}</span>
      </span>
    </Go></li>
  );
};

/** Ficha de un piloto. */
const Detail = ({ d, teams }) => {
  const { a, f } = usePage();
  const team = teams.find((t) => t.id === d.team);
  return (
    <article>
      <Go to={{ s: 'drivers' }} className="f1-back">← {a('drivers.back')}</Go>
      <div className="f1-profile" style={{ '--team': colorOf(d.team) }}>
        <Photo item={`driver:${d.id}`} name={d.name} team={d.team} credit />
        <div>
          <h2>{d.name}</h2>
          <p><Flag cc={d.cc} /> {f.country(d.cc)}{team && <> · <Team id={team.id} squads={{ [team.id]: team.name }} /></>}{d.team && d.num ? ` · #${d.num}` : ''}</p>
          <dl className="f1-facts">
            <Stat label={a('drivers.born')} value={`${f.date(d.born)}, ${d.place}${d.placeCc && d.placeCc !== d.cc ? ` (${f.country(d.placeCc)})` : ''}`} />
            {d.died ? <Stat label={a('drivers.died')} value={`${f.date(d.died)} (${a('drivers.age', { count: ageOn(d.born, d.died) })})`} /> : d.team && <Stat label={a('drivers.ageLabel')} value={a('drivers.age', { count: ageOn(d.born) })} />}
            {d.first && <Stat label={a('drivers.years')} value={`${d.first}–${d.last}`} />}
          </dl>
          <About item={`driver:${d.id}`} />
          {d.team && <Go to={{ s: 'drivers', vs: d.id }} className="f1-btn">{a('drivers.compare')}</Go>}
        </div>
      </div>
      <Totals x={d} />
      {d.team && <section className="f1-block" aria-labelledby="f1-dnews"><h3 id="f1-dnews">{a('tabs.news')}</h3><NewsList size={5} filter={(n) => n.d.includes(d.id)} /></section>}
      <Career kind="drivers" id={d.id} />
    </article>
  );
};

/** Comparación de dos pilotos: totales y, en la última temporada, quién quedó delante de quién. */
const Compare = ({ drivers, index }) => {
  const { a, f, nav } = usePage();
  const list = drivers.filter((d) => d.starts > 0).sort((x, y) => x.name.localeCompare(y.name));
  const first = list.find((d) => d.id === nav.q.vs) || list.find((d) => d.team);
  const mate = list.find((d) => d.id !== first.id && d.team && d.team === first.team) || list.find((d) => d.id !== first.id && d.team);
  const second = list.find((d) => d.id === nav.q.with && d.id !== first.id) || mate;
  const year = Math.min(first.last, second.last, index.latest);
  const season = useF1(`seasons/${year}`).data;
  const duel = season && headToHead(season, first.id, second.id);
  const options = list.map((d) => [d.id, d.name]);
  const rows = [...['titles', 'wins', 'podiums', 'poles', 'fastest', 'starts', 'points'].map((k) => [a(`stats.${k}`), first[k], second[k], k !== 'starts']),
    [a('stats.winRate'), (100 * first.wins) / first.starts, (100 * second.wins) / second.starts, true]];
  if (duel && duel.race[0] + duel.race[1]) rows.push([a('drivers.duelRace', { year }), ...duel.race, true], [a('drivers.duelQuali', { year }), ...duel.quali, true]);
  const cell = (v, other, counts) => <td className={`is-num${counts && v > other ? ' is-best' : ''}`}>{f.num(Math.round(v * 10) / 10)}{counts && v > other && <span className="f1-sr"> ({a('drivers.ahead')})</span>}</td>;
  return (
    <article>
      <Go to={{ s: 'drivers' }} className="f1-back">← {a('drivers.back')}</Go>
      <h2>{a('drivers.compare')}</h2>
      <div className="f1-filters">
        <Select label={`${a('driver')} 1`} value={first.id} onChange={(v) => nav.set({ vs: v, with: second.id === v ? first.id : second.id })} options={options} />
        <Select label={`${a('driver')} 2`} value={second.id} onChange={(v) => nav.set({ vs: first.id === v ? second.id : first.id, with: v })} options={options} />
      </div>
      <table className="f1-table f1-vs"><caption className="f1-sr">{a('drivers.compare')}</caption>
        <thead><tr><td />{[first, second].map((d) => <th key={d.id} scope="col"><Photo item={`driver:${d.id}`} name={d.name} team={d.team} /><Go to={{ s: 'drivers', id: d.id }}>{d.name}</Go></th>)}</tr></thead>
        <tbody>{rows.map(([label, x, y, counts]) => <tr key={label}><th scope="row">{label}</th>{cell(x, y, counts)}{cell(y, x, counts)}</tr>)}</tbody>
      </table>
      <p className="f1-note">{a('drivers.compareNote')}</p>
    </article>
  );
};

/** Pilotos: la parrilla actual, los campeones o todos desde 1950, con filtros. */
const List = ({ drivers, teams }) => {
  const { a, f, nav } = usePage();
  const [text, setText] = useState('');
  const [pages, setPages] = useState(1);
  const { q } = nav;
  const scope = q.scope || 'grid'; const team = q.team || 'all'; const country = q.country || 'all'; const sort = q.sort || (scope === 'grid' ? 'name' : 'titles');
  const careers = useF1(scope !== 'grid' && team !== 'all' ? 'careers' : null).data;
  const names = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  const inScope = useMemo(() => drivers.filter((d) => (scope === 'grid' ? d.team : scope === 'champions' ? d.titles > 0 : true)), [drivers, scope]);
  const countries = [...new Set(inScope.map((d) => d.cc))].filter(Boolean).map((cc) => [cc, f.country(cc)]).sort((x, y) => x[1].localeCompare(y[1]));
  const drove = (d) => (scope === 'grid' ? d.team === team : careers?.drivers[d.id]?.some((y) => y.with.includes(team)));
  const list = inScope.filter((d) => (country === 'all' || d.cc === country) && (team === 'all' || drove(d)) && matches(`${d.name} ${d.abbr || ''}`, text))
    .sort((x, y) => (sort === 'name' ? 0 : (y[sort] || 0) - (x[sort] || 0)) || x.name.localeCompare(y.name));
  const teamOptions = teams.filter((t) => scope !== 'grid' || t.now).sort((x, y) => x.name.localeCompare(y.name)).map((t) => [t.id, t.name]);
  const change = (patch) => { setPages(1); nav.set(patch); };
  return (
    <>
      <h2>{a('tabs.drivers')}</h2>
      <div className="f1-filters">
        <Choice label={a('show')} value={scope} onChange={(v) => change({ scope: v, team: null, country: null, sort: null })} options={['grid', 'champions', 'every'].map((k) => [k, a(`drivers.${k}`)])} />
        <Select label={a('team')} value={team} onChange={(v) => change({ team: v })} options={[['all', a('all')], ...teamOptions]} />
        <Select label={a('country')} value={country} onChange={(v) => change({ country: v })} options={[['all', a('all')], ...countries]} />
        <Select label={a('sortBy')} value={sort} onChange={(v) => change({ sort: v })} options={SORTS.map((k) => [k, a(k === 'name' ? 'name' : `stats.${k}`)])} />
        <Search label={a('search')} value={text} onChange={(v) => { setText(v); setPages(1); }} />
      </div>
      <p className="f1-actions"><Go to={{ s: 'drivers', vs: list[0]?.starts ? list[0].id : 'max-verstappen' }} className="f1-btn">⚖️ {a('drivers.compare')}</Go> <span role="status">{a('drivers.count', { count: list.length })}</span></p>
      <ul className="f1-people">{list.slice(0, 48 * pages).map((d) => <Card key={d.id} d={d} teamName={names[d.team]} />)}</ul>
      {list.length > 48 * pages && <button type="button" className="f1-btn" onClick={() => setPages(pages + 1)}>{a('more')}</button>}
    </>
  );
};

const Drivers = ({ index }) => {
  const { a, nav } = usePage();
  const drivers = useF1('drivers'); const teams = useF1('teams');
  return (
    <Ready files={[drivers, teams]}>{() => {
      if (nav.q.vs) return <Compare drivers={drivers.data} index={index} />;
      if (!nav.q.id) return <List drivers={drivers.data} teams={teams.data} />;
      const d = drivers.data.find((x) => x.id === nav.q.id);
      return d ? <Detail key={d.id} d={d} teams={teams.data} /> : <p className="f1-note">{a('notFound')} <Go to={{ s: 'drivers' }}>{a('drivers.back')}</Go></p>;
    }}</Ready>
  );
};
export default Drivers;
