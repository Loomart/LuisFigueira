import { useF1 } from '../../lib/f1/data';
import { RECORDS, colorOf, ranking } from '../../lib/f1/model';
import { usePage } from './context';
import { Choice, Flag, Go, Ready, Select } from './ui';

/** Récords de la historia, de pilotos y de equipos, con barras. */
const Records = ({ index }) => {
  const { a, f, nav } = usePage();
  const of = nav.q.of === 'teams' ? 'teams' : 'drivers'; const stat = RECORDS.includes(nav.q.stat) ? nav.q.stat : 'wins'; const who = nav.q.who || 'all';
  const file = useF1(of);
  return (
    <>
      <h2>{a('tabs.records')}</h2>
      <div className="f1-filters">
        <Choice label={a('standings.of')} value={of} onChange={(v) => nav.set({ of: v })} options={[['drivers', a('standings.drivers')], ['teams', a('standings.teams')]]} />
        <Select label={a('records.stat')} value={stat} onChange={(v) => nav.set({ stat: v })} options={RECORDS.map((k) => [k, a(`stats.${k}`)])} />
        <Choice label={a('show')} value={who} onChange={(v) => nav.set({ who: v })} options={[['all', a('records.ever')], ['now', a('records.active')]]} />
      </div>
      <Ready files={[file]}>{() => {
        const list = ranking(file.data.filter((x) => who === 'all' || x.team || x.now), stat);
        const max = list[0]?.value || 1;
        return (
          <ol className="f1-bars" aria-label={a(`stats.${stat}`)}>
            {list.map(({ x, value, pos }) => (
              <li key={x.id}><span className="f1-bar-pos">{pos}</span><span className="f1-bar-name"><Flag cc={x.cc} /> <Go to={{ s: of, id: x.id }}>{x.name}</Go></span>
                <span className="f1-bar"><i style={{ width: `${(100 * value) / max}%`, ...(of === 'teams' ? { background: colorOf(x.id) } : {}) }} /></span>
                <b>{f.num(Math.round(value * 10) / 10)}{stat === 'winRate' ? ' %' : ''}</b></li>))}
          </ol>
        );
      }}</Ready>
      <p className="f1-note">{a('records.note', { year: index.latest })}{stat === 'winRate' && ` ${a('records.rateNote')}`}{stat === 'points' && ` ${a('records.pointsNote')}`}{of === 'teams' && ` ${a('teams.titlesNote')}`}</p>
    </>
  );
};
export default Records;
