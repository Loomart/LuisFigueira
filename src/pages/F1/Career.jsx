import { useF1 } from '../../lib/f1/data';
import { usePage } from './context';
import { Go, Ready, Stat } from './ui';

const KEYS = ['titles', 'wins', 'podiums', 'poles', 'fastest', 'starts', 'points', 'sprintWins'];
export const Totals = ({ x }) => {
  const { a, f } = usePage();
  return (
    <dl className="f1-stats">
      {KEYS.map((k) => <Stat key={k} label={a(`stats.${k}`)} value={f.num(x[k] || 0)} />)}
      {x.best && <Stat label={a('stats.best')} value={x.best === 1 ? '1' : f.num(x.best)} />}
      {x.starts > 0 && <Stat label={a('stats.winRate')} value={`${f.num(Math.round((1000 * x.wins) / x.starts) / 10)} %`} />}
    </dl>
  );
};

/** Año a año: con quién corrió, puesto final y victorias. */
export const Career = ({ kind, id }) => {
  const { a, f } = usePage();
  const careers = useF1('careers'); const names = useF1(kind === 'drivers' ? 'teams' : 'drivers');
  return (
    <section className="f1-block" aria-labelledby="f1-career"><h3 id="f1-career">{a('career')}</h3>
      <Ready files={[careers, names]}>{() => {
        const nameOf = Object.fromEntries(names.data.map((n) => [n.id, n.name]));
        const rows = [...(careers.data[kind][id] || [])].reverse();
        if (!rows.length) return <p className="f1-note">{a('noRaces')}</p>;
        return (
          <div className="f1-scroll" tabIndex={0} role="region" aria-label={a('career')}>
            <table className="f1-table"><caption className="f1-sr">{a('career')}</caption>
              <thead><tr><th scope="col">{a('season')}</th><th scope="col">{a(kind === 'drivers' ? 'team' : 'drivers.title')}</th><th scope="col" className="is-num">{a('pos')}</th><th scope="col" className="is-num">{a('points')}</th>{['wins', 'podiums', 'poles', 'starts'].map((k) => <th key={k} scope="col" className="is-num">{a(`stats.${k}`)}</th>)}</tr></thead>
              <tbody>{rows.map((y) => (
                <tr key={y.y} className={y.champion ? 'is-marked' : ''}><th scope="row"><Go to={{ s: 'standings', year: y.y, ...(kind === 'teams' ? { of: 'teams' } : {}) }}>{y.y}</Go>{y.champion && <span role="img" aria-label={a('champion')}> 🏆</span>}</th>
                  <td>{y.with.map((w, i) => <span key={w}>{i > 0 && ', '}<Go to={{ s: kind === 'drivers' ? 'teams' : 'drivers', id: w }}>{nameOf[w] || w}</Go></span>)}</td>
                  <td className="is-num">{y.pos ?? '–'}</td><td className="is-num">{f.num(y.points)}</td>{['wins', 'podiums', 'poles', 'starts'].map((k) => <td key={k} className="is-num">{y[k]}</td>)}</tr>))}
              </tbody>
            </table>
          </div>
        );
      }}</Ready>
    </section>
  );
};
