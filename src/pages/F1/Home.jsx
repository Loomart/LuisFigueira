import { useF1 } from '../../lib/f1/data';
import { lastRace, nextEvent, raceLinks, sessionsOf, timeLeft } from '../../lib/f1/model';
import { usePage } from './context';
import { useNow } from './hooks';
import { NewsList } from './News';
import { VideoGrid } from './Videos';
import { Driver, Flag, Go, Out, Photo, Ready, Stat, Team, Track } from './ui';

const Next = ({ season, circuits }) => {
  const { a, f } = usePage();
  const now = useNow();
  const event = nextEvent(season, now);
  if (!event) return <div className="f1-card"><h2>{a('home.next')}</h2><p>{a('home.seasonOver', { year: season.year })}</p></div>;
  const { race, session, live } = event;
  const left = session && timeLeft(session.start, now);
  return (
    <section className="f1-next" aria-labelledby="f1-next">
      <div>
        <p className="f1-kicker" id="f1-next">{a('home.next')} · {a('round', { n: race.round })}{race.sprint && <span className="f1-tag">{a('sprint')}</span>}</p>
        <h2><Flag cc={race.cc} /> {f.gp(race)} {season.year}</h2>
        <p>{race.circuitName}, {race.place}</p>
        {session && (live
          ? <p className="f1-live"><strong>{a('home.live')}</strong> {a(`sessions.${session.id}`)}</p>
          : (
            <>
              <p>{a(`sessions.${session.id}`)}: {f.session(session.start)}</p>
              <dl className="f1-count">{['days', 'hours', 'minutes'].map((k) => <Stat key={k} label={a(`home.${k}`)} value={left[k]} />)}</dl>
            </>
          ))}
        <Go to={{ s: 'calendar' }} className="f1-btn is-main">{a('home.seeCalendar')}</Go>
      </div>
      <div className="f1-next-side">
        <Track path={circuits?.find((c) => c.id === race.circuit)?.path} label={a('circuits.trackOf', { name: race.circuitName })} />
        <ul className="f1-sessions">
          {sessionsOf(race).map((s) => <li key={s.id} className={s.end < now ? 'is-done' : ''}><span>{a(`sessions.${s.id}`)}</span><time dateTime={s.start.toISOString()}>{f.session(s.start)}</time></li>)}
        </ul>
        <small>{a('localTime')}</small>
      </div>
    </section>
  );
};

const Podium = ({ race, season }) => {
  const { a, f } = usePage();
  return (
    <section className="f1-card" aria-labelledby="f1-last">
      <h2 id="f1-last">{a('home.last')}: <Flag cc={race.cc} /> {f.gp(race)} {season.year}</h2>
      <ol className="f1-podium">
        {race.results.filter((r) => r.p <= 3).slice(0, 3).map((r) => (
          <li key={r.d}>
            <Photo item={`driver:${r.d}`} name={season.people[r.d].n} team={r.t} />
            <strong>{r.p}.</strong> <Driver id={r.d} people={season.people} /><Team id={r.t} squads={season.squads} />
          </li>
        ))}
      </ol>
      <p className="f1-actions"><Go to={{ s: 'results', year: season.year, race: race.id }} className="f1-btn">{a('home.fullResult')}</Go> <Out href={raceLinks(race, season.year).video} className="f1-btn">▶ {a('results.highlights')}</Out></p>
    </section>
  );
};

const Top = ({ season, kind }) => {
  const { a, f } = usePage();
  return (
    <section className="f1-card" aria-labelledby={`f1-top-${kind}`}>
      <h2 id={`f1-top-${kind}`}>{a(`standings.${kind}`)} {season.year}</h2>
      <ol className="f1-top">
        {season[kind].slice(0, 5).map((r) => <li key={r.id}><b>{r.p}</b>{kind === 'drivers' ? <Driver id={r.id} people={season.people} /> : <Team id={r.id} squads={season.squads} />}<span>{f.num(r.pts)}</span></li>)}
      </ol>
      <Go to={{ s: 'standings', year: season.year, ...(kind === 'teams' ? { of: 'teams' } : {}) }} className="f1-btn">{a('home.seeAll')}</Go>
    </section>
  );
};

/** Portada: próxima carrera, último podio, clasificaciones, titulares y vídeos. */
const Home = ({ index }) => {
  const { a } = usePage();
  const current = useF1(`seasons/${index.current}`); const latest = useF1(`seasons/${index.latest}`);
  const circuits = useF1('circuits').data;
  return (
    <>
      <Ready files={[current]}>{() => <Next season={current.data} circuits={circuits} />}</Ready>
      <Ready files={[latest]}>{() => (
        <>
          <Podium race={lastRace(latest.data)} season={latest.data} />
          <div className="f1-two"><Top season={latest.data} kind="drivers" /><Top season={latest.data} kind="teams" /></div>
        </>
      )}</Ready>
      <section className="f1-block" aria-labelledby="f1-hnews"><h2 id="f1-hnews">{a('tabs.news')}</h2><NewsList size={6} /><Go to={{ s: 'news' }} className="f1-btn">{a('home.seeAll')}</Go></section>
      <section className="f1-block" aria-labelledby="f1-hvideos"><h2 id="f1-hvideos">{a('tabs.videos')}</h2><VideoGrid size={4} /><Go to={{ s: 'videos' }} className="f1-btn">{a('home.seeAll')}</Go></section>
    </>
  );
};
export default Home;
