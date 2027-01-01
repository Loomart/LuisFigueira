/**
 * Titulares (RSS) y vídeos (canales de YouTube) para /formula1. De cada noticia solo se guarda el titular, la fecha y
 * el enlace al medio: nunca el texto ni sus fotos. De cada vídeo, el título y el enlace.
 */
const UA = { 'User-Agent': 'f1-page-data/1.0 (RSS reader)' };
export const getText = async (url, headers = {}) => {
  const res = await fetch(url, { headers: { ...UA, ...headers }, signal: AbortSignal.timeout(30e3) });
  if (!res.ok) throw Object.assign(new Error(`${res.status}`), { wait: Number(res.headers.get('retry-after')) || 0 });
  return res.text();
};

export const NEWS = [
  { id: 'motorsport-es', name: 'Motorsport.com', lang: 'es', url: 'https://es.motorsport.com/rss/f1/news/' },
  { id: 'f1', name: 'Formula1.com', lang: 'en', url: 'https://www.formula1.com/en/latest/all.xml' },
  { id: 'bbc', name: 'BBC Sport', lang: 'en', url: 'https://feeds.bbci.co.uk/sport/formula1/rss.xml', only: /\/sport\/formula1\// }, // mete también programas de la BBC
  { id: 'autosport', name: 'Autosport', lang: 'en', url: 'https://www.autosport.com/rss/f1/news/' },
  { id: 'racefans', name: 'RaceFans', lang: 'en', url: 'https://www.racefans.net/feed/' },
  { id: 'motorsport-pt', name: 'Motorsport.com Brasil', lang: 'pt', url: 'https://motorsport.uol.com.br/rss/f1/news/' },
  { id: 'motorsport-fr', name: 'Motorsport.com France', lang: 'fr', url: 'https://fr.motorsport.com/rss/f1/news/' },
];

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };
const decode = (s) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return code > 31 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
});
/** Texto de una etiqueta: sin CDATA, sin HTML y con las entidades resueltas (a veces vienen dos veces). */
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  if (!m) return '';
  const cdata = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return decode(decode(cdata ? cdata[1] : m[1])).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
};
/** Solo enlaces https, sin las etiquetas de seguimiento de los RSS. */
const safeLink = (raw) => {
  try {
    const u = new URL(raw);
    if (u.protocol === 'http:') u.protocol = 'https:';
    if (u.protocol !== 'https:') return null;
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|at_|CMP$|ns_)/i.test(k)) u.searchParams.delete(k);
    return u.href;
  } catch { return null; }
};
const isoDate = (s, now) => { const d = Date.parse(s); return Number.isFinite(d) ? new Date(Math.min(d, now)).toISOString() : null; };

export const readRss = (xml, source, now = Date.now()) => [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].map(([item]) => {
  const url = safeLink(tag(item, 'link') || item.match(/<link[^>]*href="([^"]+)"/)?.[1]?.replace(/&amp;/g, '&'));
  const title = tag(item, 'title').slice(0, 220);
  const date = isoDate(tag(item, 'pubDate') || tag(item, 'published') || tag(item, 'dc:date') || tag(item, 'updated'), now);
  if (!url || !title || (source.only && !source.only.test(url))) return null;
  // Formula1.com no pone fecha: vale la de la primera vez que se ve, y la página no la enseña.
  return date ? { title, url, date, src: source.id } : { title, url, date: new Date(now).toISOString(), src: source.id, undated: true };
}).filter(Boolean);

const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Pilotos y equipos actuales nombrados en un titular, para poder filtrar. */
export const makeTagger = (drivers, teams) => {
  const word = (w) => new RegExp(`(?<![\\p{L}\\d])${fold(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u');
  const people = drivers.map((d) => [d.id, word(d.name.replace(/ Jr\.?$/, '').split(' ').slice(1).join(' '))]);
  const squads = teams.map((t) => [t.id, word(t.name)]);
  return (title) => {
    const text = fold(title);
    // «Racing Bulls» no es «Red Bull», y «Red Bull Ford» es el motor, pero habla de ellos igualmente.
    return [people, squads].map((list) => list.filter(([, re]) => re.test(text)).map(([id]) => id));
  };
};

/** Une lo nuevo con la copia anterior, sin repetidos, lo más reciente primero. */
export const merge = (fresh, old, { key, days, max, now = Date.now() }) => {
  const seen = new Set();
  const before = new Map(old.map((x) => [x[key], x]));
  return [...fresh.map((x) => (x.undated && before.has(x[key]) ? { ...x, date: before.get(x[key]).date } : x)), ...old]
    .filter((x) => x && now - Date.parse(x.date) < days * 864e5 && !seen.has(x[key]) && seen.add(x[key]))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, max);
};

/** Como mucho `per` de cada fuente, para que una que publica mucho no tape a las demás. */
export const balance = (list, per) => { const n = {}; return list.filter((x) => (n[x.src] = (n[x.src] || 0) + 1) <= per); };

export const readVideos = (xml, channel, now = Date.now()) => [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([e]) => {
  const id = tag(e, 'yt:videoId'); const title = tag(e, 'title').slice(0, 160); const date = isoDate(tag(e, 'published'), now);
  return /^[\w-]{11}$/.test(id) && title && date ? { id, title, date, src: channel.id, ...(/\/shorts\//.test(e) ? { short: true } : {}) } : null;
}).filter(Boolean);
