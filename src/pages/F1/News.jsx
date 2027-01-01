import { useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { colorOf, matches } from '../../lib/f1/model';
import { usePage } from './context';
import { useTopics } from './hooks';
import { Choice, Out, Ready, Search, Select } from './ui';

const LANGS = ['es', 'en', 'pt', 'fr'];

const Item = ({ n, source, topics }) => {
  const { f } = usePage();
  const images = useF1('wiki-images').data?.items;
  // La foto es la de Commons de quien se habla en el titular, no la del medio.
  const key = n.d[0] ? `driver:${n.d[0]}` : n.t[0] ? `car:${n.t[0]}` : null;
  const team = n.d[0] ? topics.teamOf(n.d[0]) : n.t[0];
  return (
    <li className="f1-news-item" style={{ '--team': colorOf(team) }}>
      {images?.[key] && <img src={images[key].src} onError={(e) => { e.currentTarget.hidden = true; }} alt="" width="76" height="76" loading="lazy" className={n.d[0] ? 'is-face' : ''} />}
      <div>
        <Out href={n.url}><span lang={source?.lang}>{n.title}</span></Out>
        <small>{source?.name}{!n.undated && <> · <time dateTime={n.date}>{f.ago(n.date)}</time></>}</small>
      </div>
    </li>
  );
};

export const NewsList = ({ size, filter, more = false }) => {
  const { a, lang } = usePage();
  const file = useF1('news');
  const topics = useTopics();
  const [pages, setPages] = useState(1);
  return (
    <Ready files={[file]}>{() => {
      const source = Object.fromEntries(file.data.sources.map((s) => [s.id, s]));
      const pick = filter || ((n) => source[n.src]?.lang === lang);
      const list = file.data.items.filter((n) => pick(n, source));
      if (!list.length) return <p className="f1-note">{a('news.none')}</p>;
      return (
        <>
          <ul className="f1-news">{list.slice(0, size * pages).map((n) => <Item key={n.url} n={n} source={source[n.src]} topics={topics} />)}</ul>
          {more && list.length > size * pages && <button type="button" className="f1-btn" onClick={() => setPages(pages + 1)}>{a('more')}</button>}
        </>
      );
    }}</Ready>
  );
};

/** Noticias: titulares de varios medios, con filtros de idioma, medio, piloto, equipo y texto. */
const News = () => {
  const { a, f, lang, nav } = usePage();
  const file = useF1('news');
  const topics = useTopics();
  const [text, setText] = useState('');
  const { q } = nav;
  const inLang = q.lang || (LANGS.includes(lang) ? lang : 'en'); const src = q.src || 'all'; const driver = q.driver || 'all'; const team = q.team || 'all';
  const sources = (file.data?.sources || []).filter((s) => inLang === 'all' || s.lang === inLang);
  const filter = (n, source) => (inLang === 'all' || source[n.src]?.lang === inLang) && (src === 'all' || n.src === src)
    && (driver === 'all' || n.d.includes(driver)) && (team === 'all' || n.t.includes(team)) && matches(n.title, text);
  return (
    <>
      <h2>{a('tabs.news')}</h2>
      <p>{a('news.text')}</p>
      <div className="f1-filters">
        <Choice label={a('news.language')} value={inLang} onChange={(v) => nav.set({ lang: v, src: null })} options={[['all', a('all')], ...LANGS.map((l) => [l, l.toUpperCase()])]} />
        <Select label={a('news.source')} value={src} onChange={(v) => nav.set({ src: v })} options={[['all', a('all')], ...sources.map((s) => [s.id, s.name])]} />
        <Select label={a('driver')} value={driver} onChange={(v) => nav.set({ driver: v })} options={topics.drivers} />
        <Select label={a('team')} value={team} onChange={(v) => nav.set({ team: v })} options={topics.teams} />
        <Search label={a('search')} value={text} onChange={setText} />
      </div>
      <NewsList key={[inLang, src, driver, team, text].join()} size={30} filter={filter} more />
      {file.data && <p className="f1-note">{a('updated', { when: f.ago(file.data.updated) })}</p>}
    </>
  );
};
export default News;
