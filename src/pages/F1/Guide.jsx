import { useF1 } from '../../lib/f1/data';
import { usePage } from './context';
import { Out, Ready } from './ui';

const RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]; const SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1];
const FLAGS = [['green', '#1f9d45'], ['yellow', '#f2c200'], ['red', '#d62828'], ['blue', '#2563eb'], ['white', '#ffffff'], ['blackWhite', 'linear-gradient(135deg, #111 50%, #fff 50%)'], ['black', '#111111'], ['chequered', 'repeating-conic-gradient(#111 0 25%, #fff 0 50%) 0 0 / 14px 14px']];
const TYRES = [['soft', '#d62828'], ['medium', '#f2c200'], ['hard', '#ffffff'], ['inter', '#1f9d45'], ['wet', '#2563eb']];
const LINKS = {
  official: [['formula1', 'https://www.formula1.com/'], ['f1tv', 'https://f1tv.formula1.com/'], ['fia', 'https://www.fia.com/events/fia-formula-one-world-championship'], ['rules', 'https://www.fia.com/regulation/category/110'], ['tickets', 'https://tickets.formula1.com/']],
  teams: [['mercedes', 'https://www.mercedesamgf1.com/'], ['ferrari', 'https://www.ferrari.com/en-EN/formula1'], ['mclaren', 'https://www.mclaren.com/racing/formula-1/'], ['red-bull', 'https://www.redbullracing.com/'], ['racing-bulls', 'https://www.visacashapprb.com/'], ['williams', 'https://www.williamsf1.com/'], ['aston-martin', 'https://www.astonmartinf1.com/'], ['alpine', 'https://www.alpinef1.com/'], ['haas', 'https://www.haasf1team.com/'], ['audi', 'https://www.audif1.com/'], ['cadillac', 'https://www.cadillacf1team.com/']],
  more: [['f1db', 'https://github.com/f1db/f1db'], ['statsf1', 'https://www.statsf1.com/'], ['pirelli', 'https://www.pirelli.com/tires/en-us/motorsport/f1'], ['wiki', 'https://www.wikipedia.org/wiki/Formula_One'], ['f1academy', 'https://www.f1academy.com/'], ['f2', 'https://www.fiaformula2.com/'], ['f3', 'https://www.fiaformula3.com/']],
};

/** Guía: cómo funciona un fin de semana, puntos, reglas, banderas, neumáticos, enlaces y fuentes. */
const Guide = () => {
  const { a, t } = usePage();
  const teams = useF1('teams'); const images = useF1('wiki-images'); const drivers = useF1('drivers').data; const circuits = useF1('circuits').data;
  const list = (key) => t(`f1.guide.${key}`, { returnObjects: true });
  const nameOf = (key) => { const [kind, id] = key.split(':'); return [drivers, teams.data, circuits].flatMap((l) => l || []).find((x) => x.id === id && (kind !== 'circuit' || x.full))?.name || id; };
  return (
    <>
      <h2>{a('tabs.guide')}</h2>
      <section className="f1-block" aria-labelledby="g-weekend"><h3 id="g-weekend">{a('guide.weekendTitle')}</h3>
        <ul className="f1-text">{list('weekend').map((x) => <li key={x}>{x}</li>)}</ul></section>
      <section className="f1-block" aria-labelledby="g-points"><h3 id="g-points">{a('guide.pointsTitle')}</h3>
        <div className="f1-scroll" tabIndex={0} role="region" aria-label={a('guide.pointsTitle')}>
          <table className="f1-table is-center"><thead><tr><th scope="col">{a('pos')}</th>{RACE_POINTS.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead>
            <tbody><tr><th scope="row">{a('sessions.race')}</th>{RACE_POINTS.map((p, i) => <td key={i}>{p}</td>)}</tr><tr><th scope="row">{a('sprint')}</th>{RACE_POINTS.map((_, i) => <td key={i}>{SPRINT_POINTS[i] ?? '–'}</td>)}</tr></tbody></table>
        </div>
        <p>{a('guide.pointsText')}</p></section>
      <section className="f1-block" aria-labelledby="g-rules"><h3 id="g-rules">{a('guide.rulesTitle')}</h3>
        <ul className="f1-text">{list('rules').map((x) => <li key={x}>{x}</li>)}</ul></section>
      <div className="f1-two">
        <section className="f1-block" aria-labelledby="g-flags"><h3 id="g-flags">{a('guide.flagsTitle')}</h3>
          <ul className="f1-swatches">{FLAGS.map(([id, bg]) => <li key={id}><i style={{ background: bg }} aria-hidden="true" /><span>{a(`guide.flags.${id}`)}</span></li>)}</ul></section>
        <section className="f1-block" aria-labelledby="g-tyres"><h3 id="g-tyres">{a('guide.tyresTitle')}</h3>
          <ul className="f1-swatches is-tyres">{TYRES.map(([id, color]) => <li key={id}><i style={{ borderColor: color }} aria-hidden="true" /><span>{a(`guide.tyres.${id}`)}</span></li>)}</ul></section>
      </div>
      <section className="f1-block" aria-labelledby="g-terms"><h3 id="g-terms">{a('guide.termsTitle')}</h3>
        <dl className="f1-terms">{list('terms').map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl></section>
      <section className="f1-block" aria-labelledby="g-links"><h3 id="g-links">{a('guide.linksTitle')}</h3>
        {Object.entries(LINKS).map(([group, items]) => (
          <div key={group}><h4>{a(`guide.groups.${group}`)}</h4>
            <ul className="f1-chips">{items.map(([id, url]) => <li key={id}><Out href={url}>{group === 'teams' ? teams.data?.find((x) => x.id === id)?.name || id : a(`guide.links.${id}`)}</Out></li>)}</ul></div>))}
      </section>
      <section className="f1-block" aria-labelledby="g-sources"><h3 id="g-sources">{a('guide.sourcesTitle')}</h3>
        <p>{a('guide.sourcesText')}</p>
        <details><summary>{a('guide.photoCredits')}</summary>
          <Ready files={[images]}>{() => <ul className="f1-credits">{Object.entries(images.data.items).map(([key, i]) => <li key={key}>{nameOf(key)}: <Out href={i.page}>{i.by}</Out>, {i.licUrl ? <Out href={i.licUrl}>{i.lic}</Out> : i.lic}</li>)}</ul>}</Ready>
        </details>
      </section>
    </>
  );
};
export default Guide;
