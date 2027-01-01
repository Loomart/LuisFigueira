import { useF1 } from '../../lib/f1/data';
import { raceLinks } from '../../lib/f1/model';
import { usePage } from './context';
import { Choice, Driver, Flag, Go, Out, Ready, Select, Stat, Team, Year } from './ui';

/** «DNF», «DSQ»… con su significado, y la causa traducida si la conocemos. */
const Place = ({ p }) => {
  const { a } = usePage();
  return typeof p === 'number' ? p : <abbr title={a(`out.${p}`)}>{p}</abbr>;
};
const useReason = () => {
  const { a, t } = usePage();
  return (text) => { const key = text.toLowerCase().replace(/[^a-z]+/g, '_'); return t(`f1.reasons.${key}`, { defaultValue: '' }) || a('reasonRaw', { text }); };
};
const Gain = ({ r }) => {
  const { a } = usePage();
  if (typeof r.p !== 'number' || typeof r.grid !== 'number') return null;
  const n = r.grid - r.p;
  if (!n) return null;
  return <small className={n > 0 ? 'is-up' : 'is-down'}> <span aria-hidden="true">{n > 0 ? '▲' : '▼'}{Math.abs(n)}</span><span className="f1-sr">{a(n > 0 ? 'results.gained' : 'results.lost', { count: Math.abs(n) })}</span></small>;
};

/** «+1 lap» de F1DB en el idioma de la página. */
const useGap = () => {
  const { a } = usePage();
  return (gap) => { const laps = gap?.match(/^\+(\d+) laps?$/); return laps ? `+${a('calendar.laps', { count: Number(laps[1]) })}` : gap; };
};

const RaceTable = ({ rows, season, caption, mark }) => {
  const { a, f } = usePage();
  const reason = useReason(); const gap = useGap();
  return (
    <div className="f1-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table className="f1-table"><caption className="f1-sr">{caption}</caption>
        <thead><tr><th scope="col">{a('pos')}</th><th scope="col">{a('driver')}</th><th scope="col">{a('team')}</th><th scope="col" className="is-num">{a('results.grid')}</th><th scope="col" className="is-num">{a('results.laps')}</th><th scope="col">{a('results.time')}</th><th scope="col" className="is-num">{a('points')}</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={`${r.d}-${i}`} className={mark?.includes(r.d) || mark?.includes(r.t) ? 'is-marked' : ''}>
            <td><b><Place p={r.p} /></b></td><td><Driver id={r.d} people={season.people} /></td><td><Team id={r.t} squads={season.squads} /></td>
            <td className="is-num">{r.grid === 'PL' ? <abbr title={a('results.pitlane')}>PL</abbr> : r.grid ?? '–'}<Gain r={r} /></td><td className="is-num">{r.laps ?? '–'}</td>
            <td>{r.out ? reason(r.out) : r.p === 1 ? r.time : gap(r.gap) || r.time || '–'}</td><td className="is-num">{r.pts ? f.num(r.pts) : ''}</td>
          </tr>))}
        </tbody>
      </table>
    </div>
  );
};
const QualiTable = ({ rows, season, caption }) => {
  const { a } = usePage();
  const parts = ['q1', 'q2', 'q3'].filter((q) => rows.some((r) => r[q]));
  return (
    <div className="f1-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table className="f1-table"><caption className="f1-sr">{caption}</caption>
        <thead><tr><th scope="col">{a('pos')}</th><th scope="col">{a('driver')}</th><th scope="col">{a('team')}</th>{parts.length ? parts.map((q) => <th key={q} scope="col">{q.toUpperCase()}</th>) : <th scope="col">{a('results.time')}</th>}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={`${r.d}-${i}`}><td><b><Place p={r.p} /></b></td><td><Driver id={r.d} people={season.people} /></td><td><Team id={r.t} squads={season.squads} /></td>{parts.length ? parts.map((q) => <td key={q}>{r[q] || '–'}</td>) : <td>{r.time || '–'}</td>}</tr>)}</tbody>
      </table>
    </div>
  );
};

/** Un gran premio: carrera, sprint y clasificación, con los datos destacados. */
const OneRace = ({ season, race }) => {
  const { a, f, nav } = usePage();
  const views = [['race', race.results], ['sprint', race.sprintResults], ['quali', race.quali]].filter(([, rows]) => rows).map(([id]) => id);
  const view = views.includes(nav.q.view) ? nav.q.view : 'race';
  const name = (id) => season.people[id]?.n || id;
  const caption = `${f.gp(race)} ${season.year}: ${a(`sessions.${view}`)}`;
  return (
    <article>
      <h3><Flag cc={race.cc} /> {f.gp(race)} {season.year}</h3>
      <p>{race.official}</p>
      <p><Go to={{ s: 'circuits', id: race.circuit }}>{race.circuitName}</Go> · {f.date(race.date)}</p>
      <dl className="f1-stats">
        {race.pole && <Stat label={a('results.pole')} value={name(race.pole)} />}
        {race.fastest && <Stat label={a('results.fastest')} value={`${name(race.fastest.d)} (${race.fastest.time || '–'})`} />}
        {race.pit && <Stat label={a('results.pit')} value={`${name(race.pit.d)} (${race.pit.time} s)`} />}
        {race.dotd && <Stat label={a('results.dotd')} value={`${name(race.dotd.d)}${race.dotd.pct ? ` (${f.num(race.dotd.pct)} %)` : ''}`} />}
      </dl>
      {race.pit && <p className="f1-note">{a('results.pitNote')}</p>}
      {views.length > 1 && <Choice label={a('results.session')} value={view} onChange={(v) => nav.set({ view: v })} options={views.map((v) => [v, a(`sessions.${v}`)])} />}
      {view === 'quali' ? <QualiTable rows={race.quali} season={season} caption={caption} /> : <RaceTable rows={view === 'sprint' ? race.sprintResults : race.results} season={season} caption={caption} />}
      <p className="f1-actions"><Out href={raceLinks(race, season.year).video} className="f1-btn">▶ {a('results.highlights')}</Out></p>
    </article>
  );
};

/** La temporada entera en una tabla: el puesto de cada piloto en cada carrera. */
const Matrix = ({ season, races }) => {
  const { a, f, nav } = usePage();
  const team = nav.q.team || 'all';
  const place = (race, id) => race.results.filter((r) => r.d === id).sort((x, y) => (typeof x.p === 'number' ? x.p : 99) - (typeof y.p === 'number' ? y.p : 99))[0];
  const rows = season.drivers.filter((r) => team === 'all' || races.some((race) => race.results.some((x) => x.d === r.id && x.t === team)));
  const teams = Object.entries(season.squads).sort((x, y) => x[1].localeCompare(y[1]));
  return (
    <>
      <div className="f1-filters"><Select label={a('team')} value={team} onChange={(v) => nav.set({ team: v })} options={[['all', a('all')], ...teams]} /></div>
      <p className="f1-note">{a('results.matrixNote')}</p>
      <div className="f1-scroll" tabIndex={0} role="region" aria-label={a('results.matrix')}>
        <table className="f1-table f1-matrix"><caption className="f1-sr">{a('results.matrix')} {season.year}</caption>
          <thead><tr><th scope="col" className="is-pin">{a('driver')}</th>{races.map((r) => <th key={r.round} scope="col"><Go to={{ s: 'results', year: season.year, race: r.id }} aria-label={f.gp(r)} title={f.gp(r)}><Flag cc={r.cc} /><small>{r.gp.slice(0, 3).toUpperCase()}</small></Go></th>)}<th scope="col" className="is-num">{a('points')}</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><th scope="row" className="is-pin"><Driver id={r.id} people={season.people} /></th>
              {races.map((race) => { const x = place(race, r.id); return <td key={race.round} className={x ? `is-p${typeof x.p === 'number' ? (x.p <= 3 ? x.p : x.pts ? 'pts' : 'no') : 'out'}` : ''}>{x ? x.p : ''}</td>; })}
              <td className="is-num"><b>{f.num(r.pts)}</b></td></tr>))}
          </tbody>
        </table>
      </div>
    </>
  );
};

const Results = ({ index }) => {
  const { a, f, nav } = usePage();
  const year = Number(nav.q.year) || index.latest;
  const file = useF1(`seasons/${year}`);
  return (
    <>
      <h2>{a('results.title', { year })}</h2>
      <Ready files={[file]}>{() => {
        const season = file.data; const races = season.races.filter((r) => r.results);
        const id = nav.q.race || races.at(-1)?.id; const race = races.find((r) => r.id === id);
        return (
          <>
            <div className="f1-filters">
              <Year years={index.years.filter((y) => y <= index.latest)} value={year} onChange={(y) => nav.set({ year: y, race: nav.q.race === 'season' ? 'season' : null, team: null, view: null })} />
              <Select label={a('results.race')} value={id || ''} onChange={(v) => nav.set({ race: v, view: null })} options={[['season', a('results.matrix')], ...[...races].reverse().map((r) => [r.id, `${r.round}. ${f.gp(r)}`])]} />
            </div>
            {id === 'season' ? <Matrix season={season} races={races} /> : race ? <OneRace season={season} race={race} /> : <p className="f1-note">{a('results.none')}</p>}
          </>
        );
      }}</Ready>
    </>
  );
};
export default Results;
