import { useF1 } from '../../lib/f1/data';
import { isPast, nextEvent, raceLinks, sessionsOf, toIcs } from '../../lib/f1/model';
import { usePage } from './context';
import { useNow } from './hooks';
import { Choice, Driver, Flag, Go, Out, Ready, Track, Year } from './ui';

const Card = ({ race, season, path, next, now }) => {
  const { a, f } = usePage();
  const sessions = sessionsOf(race); const winner = race.results?.find((r) => r.p === 1);
  return (
    <li className={`f1-card f1-gp${next ? ' is-next' : ''}`}>
      <div className="f1-gp-head">
        <div>
          <p className="f1-kicker">{a('round', { n: race.round })} · {f.shortDate(race.date)}{race.sprint && <span className="f1-tag">{a('sprint')}</span>}{next && <span className="f1-tag is-next">{a('calendar.next')}</span>}</p>
          <h3><Flag cc={race.cc} /> {f.gp(race)}</h3>
          <p><Go to={{ s: 'circuits', id: race.circuit }}>{race.circuitName}</Go></p>
          <p className="f1-muted">{race.place} · {a('calendar.laps', { count: race.laps })} · {f.num(race.distance)} km</p>
        </div>
        <Track path={path} />
      </div>
      {winner && <p>🏆 <Driver id={winner.d} people={season.people} /></p>}
      {sessions.length > 0 && (
        <details open={next || undefined}><summary>{a('calendar.sessions')}</summary>
          <ul className="f1-sessions">{sessions.map((s) => <li key={s.id} className={s.end < now ? 'is-done' : ''}><span>{a(`sessions.${s.id}`)}</span><time dateTime={s.start.toISOString()}>{f.session(s.start)}</time></li>)}</ul>
        </details>
      )}
      {race.results && <p className="f1-actions"><Go to={{ s: 'results', year: season.year, race: race.id }} className="f1-btn">{a('tabs.results')}</Go> <Out href={raceLinks(race, season.year).video} className="f1-btn">▶ {a('results.highlights')}</Out></p>}
    </li>
  );
};

/** Calendario de cualquier temporada, con horarios locales y descarga para el móvil. */
const Calendar = ({ index }) => {
  const { a, f, nav } = usePage();
  const now = useNow();
  const year = Number(nav.q.year) || index.current; const show = nav.q.show || 'all';
  const file = useF1(`seasons/${year}`); const circuits = useF1('circuits').data;
  return (
    <>
      <h2>{a('calendar.title', { year })}</h2>
      <div className="f1-filters">
        <Year years={index.years} value={year} onChange={(y) => nav.set({ year: y })} />
        <Choice label={a('show')} value={show} onChange={(v) => nav.set({ show: v })} options={[['all', a('calendar.all')], ['next', a('calendar.upcoming')], ['past', a('calendar.past')], ['sprint', a('sprint')]]} />
      </div>
      <Ready files={[file]}>{() => {
        const season = file.data;
        const next = nextEvent(season, now)?.race;
        const list = season.races.filter((r) => show === 'all' || (show === 'sprint' ? r.sprint : isPast(r, now) === (show === 'past')));
        const ics = season.races.filter((r) => r.start && !isPast(r, now));
        const download = () => {
          const url = URL.createObjectURL(new Blob([toIcs(ics, (r, s) => `F1 ${f.gp(r)}: ${a(`sessions.${s}`)}`)], { type: 'text/calendar' }));
          Object.assign(document.createElement('a'), { href: url, download: `f1-${year}.ics` }).click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
        return (
          <>
            {ics.length > 0 && <p className="f1-actions"><button type="button" className="f1-btn is-main" onClick={download}>📅 {a('calendar.download')}</button> <small>{a('localTime')}</small></p>}
            {list.length ? <ul className="f1-grid">{list.map((r) => <Card key={`${year}-${r.round}`} race={r} season={season} next={r === next} now={now} path={year >= index.latest ? circuits?.find((c) => c.id === r.circuit)?.path : null} />)}</ul> : <p className="f1-note">{a('calendar.none')}</p>}
          </>
        );
      }}</Ready>
    </>
  );
};
export default Calendar;
