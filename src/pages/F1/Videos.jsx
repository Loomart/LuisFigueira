import { useState } from 'react';
import { useF1 } from '../../lib/f1/data';
import { matches } from '../../lib/f1/model';
import { usePage } from './context';
import { useTopics } from './hooks';
import { Choice, Out, Ready, Search, Select } from './ui';

export const VideoGrid = ({ size, filter = (v) => !v.short, more = false }) => {
  const { a, f } = usePage();
  const file = useF1('videos');
  const [pages, setPages] = useState(1);
  return (
    <Ready files={[file]}>{() => {
      const source = Object.fromEntries(file.data.sources.map((s) => [s.id, s]));
      const list = file.data.items.filter(filter);
      if (!list.length) return <p className="f1-note">{a('videos.none')}</p>;
      return (
        <>
          <ul className="f1-videos">
            {list.slice(0, size * pages).map((v) => (
              <li key={v.id}>
                <Out href={v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`} className="f1-video">
                  <span className="f1-thumb"><img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" width="320" height="180" loading="lazy" /><i aria-hidden="true">▶</i></span>
                  <strong lang={source[v.src]?.lang}>{v.title}</strong>
                </Out>
                <small>{source[v.src]?.name} · {f.ago(v.date)}</small>
              </li>
            ))}
          </ul>
          {more && list.length > size * pages && <button type="button" className="f1-btn" onClick={() => setPages(pages + 1)}>{a('more')}</button>}
        </>
      );
    }}</Ready>
  );
};

/** Vídeos: lo último de los canales oficiales y de otros sitios; se abren en YouTube. */
const Videos = () => {
  const { a, nav } = usePage();
  const file = useF1('videos');
  const topics = useTopics();
  const [text, setText] = useState('');
  const { q } = nav;
  const src = q.src || 'all'; const kind = q.kind || 'long'; const driver = q.driver || 'all'; const team = q.team || 'all';
  const sources = file.data?.sources || [];
  const filter = (v) => (kind === 'all' || Boolean(v.short) === (kind === 'short')) && (src === 'all' || v.src === src)
    && (driver === 'all' || v.d.includes(driver)) && (team === 'all' || v.t.includes(team) || v.src === team) && matches(v.title, text);
  return (
    <>
      <h2>{a('tabs.videos')}</h2>
      <p>{a('videos.text')}</p>
      <div className="f1-filters">
        <Choice label={a('videos.kind')} value={kind} onChange={(v) => nav.set({ kind: v })} options={['long', 'short', 'all'].map((k) => [k, k === 'all' ? a('all') : a(`videos.${k}`)])} />
        <Select label={a('videos.channel')} value={src} onChange={(v) => nav.set({ src: v })} options={[['all', a('all')], ...sources.map((s) => [s.id, s.name])]} />
        <Select label={a('driver')} value={driver} onChange={(v) => nav.set({ driver: v })} options={topics.drivers} />
        <Select label={a('team')} value={team} onChange={(v) => nav.set({ team: v })} options={topics.teams} />
        <Search label={a('search')} value={text} onChange={setText} />
      </div>
      <VideoGrid key={[src, kind, driver, team, text].join()} size={24} filter={filter} more />
      {sources.length > 0 && (
        <section className="f1-block" aria-labelledby="f1-channels"><h3 id="f1-channels">{a('videos.channels')}</h3>
          <ul className="f1-chips">{sources.map((s) => <li key={s.id}><Out href={s.page}>{s.name}</Out></li>)}</ul>
        </section>
      )}
    </>
  );
};
export default Videos;
