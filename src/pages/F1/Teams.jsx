import { useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { colorOf, matches } from '../../lib/f1/model';
import { Career, Totals } from './Career';
import { usePage } from './context';
import { NewsList } from './News';
import { About, Choice, Flag, Go, Photo, Ready, Search, Select, Stat } from './ui';

const Detail = ({ team, drivers }) => {
  const { a, f } = usePage();
  const name = (id) => drivers.find((d) => d.id === id)?.name || id;
  return (
    <article>
      <Go to={{ s: 'teams' }} className="f1-back">← {a('teams.back')}</Go>
      <div className="f1-profile is-wide" style={{ '--team': colorOf(team.id) }}>
        <Photo item={`car:${team.id}`} name={team.name} team={team.id} credit />
        <div>
          <h2>{team.name}</h2>
          <p><Flag cc={team.cc} /> {f.country(team.cc)} · {team.entrant || team.full}</p>
          <dl className="f1-facts">
            {team.drivers && <Stat label={a('teams.lineup')} value={team.drivers.map((d, i) => <span key={d}>{i > 0 && ', '}<Go to={{ s: 'drivers', id: d }}>{name(d)}</Go></span>)} />}
            {team.chassis && <Stat label={a('teams.car')} value={team.chassis} />}
            {team.engine && <Stat label={a('teams.engine')} value={team.engine} />}
            {team.first && <Stat label={a('teams.years')} value={`${team.first}–${team.last}`} />}
            {team.line && <Stat label={a('teams.before')} value={team.line.map((l, i) => <span key={`${l.id}${l.from}`}>{i > 0 && ' → '}<Go to={{ s: 'teams', id: l.id }}>{l.name}</Go> ({l.from}–{l.to || ''})</span>)} />}
          </dl>
          <About item={`team:${team.id}`} />
        </div>
      </div>
      <Totals x={team} />
      <p className="f1-note">{a('teams.titlesNote')}</p>
      {team.now && <section className="f1-block" aria-labelledby="f1-tnews"><h3 id="f1-tnews">{a('tabs.news')}</h3><NewsList size={5} filter={(n) => n.t.includes(team.id)} /></section>}
      <Career kind="teams" id={team.id} />
    </article>
  );
};

/** Equipos: los actuales o todos los de la historia. */
const Teams = () => {
  const { a, f, nav } = usePage();
  const teams = useF1('teams'); const drivers = useF1('drivers');
  const [text, setText] = useState('');
  const scope = nav.q.scope || 'now'; const sort = nav.q.sort || 'wins'; const country = nav.q.country || 'all';
  return (
    <Ready files={[teams, drivers]}>{() => {
      if (nav.q.id) {
        const team = teams.data.find((t) => t.id === nav.q.id);
        return team ? <Detail key={team.id} team={team} drivers={drivers.data} /> : <p className="f1-note">{a('notFound')} <Go to={{ s: 'teams' }}>{a('teams.back')}</Go></p>;
      }
      const inScope = teams.data.filter((t) => scope === 'every' || (scope === 'now' ? t.now : t.titles > 0));
      const countries = [...new Set(inScope.map((t) => t.cc))].map((cc) => [cc, f.country(cc)]).sort((x, y) => x[1].localeCompare(y[1]));
      const list = inScope.filter((t) => (country === 'all' || t.cc === country) && matches(`${t.name} ${t.full}`, text))
        .sort((x, y) => (sort === 'name' ? 0 : y[sort] - x[sort]) || x.name.localeCompare(y.name));
      return (
        <>
          <h2>{a('tabs.teams')}</h2>
          <div className="f1-filters">
            <Choice label={a('show')} value={scope} onChange={(v) => nav.set({ scope: v, country: null })} options={['now', 'champions', 'every'].map((k) => [k, a(`teams.${k}`)])} />
            <Select label={a('country')} value={country} onChange={(v) => nav.set({ country: v })} options={[['all', a('all')], ...countries]} />
            <Select label={a('sortBy')} value={sort} onChange={(v) => nav.set({ sort: v })} options={['wins', 'titles', 'podiums', 'poles', 'starts', 'name'].map((k) => [k, a(k === 'name' ? 'name' : `stats.${k}`)])} />
            <Search label={a('search')} value={text} onChange={setText} />
          </div>
          <p role="status">{a('teams.count', { count: list.length })}</p>
          <ul className="f1-grid">{list.map((t) => (
            <li key={t.id}><Go to={{ s: 'teams', id: t.id }} className="f1-card f1-squad" style={{ '--team': colorOf(t.id) }}>
              {t.now && <Photo item={`car:${t.id}`} name={t.name} team={t.id} />}
              <strong>{t.name}</strong>
              <span><Flag cc={t.cc} /> {f.country(t.cc)}{!t.now && t.first ? ` · ${t.first}–${t.last}` : ''}</span>
              {t.drivers && <span>{t.drivers.map((d) => drivers.data.find((x) => x.id === d)?.name).join(' · ')}</span>}
              <span className="f1-muted">{t.titles > 0 && `🏆 ${t.titles} · `}{a('drivers.winsShort', { count: t.wins })}</span>
            </Go></li>))}
          </ul>
        </>
      );
    }}</Ready>
  );
};
export default Teams;
