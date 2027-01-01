/**
 * Fotos (Wikimedia Commons, con autor y licencia) y textos de presentación (Wikipedia, CC BY-SA, en los cuatro
 * idiomas) de pilotos, equipos y circuitos. Solo imágenes de Commons: las que Wikipedia usa con permisos
 * especiales (logotipos…) no están ahí y se quedan fuera.
 */
import { getText } from './feeds.mjs';

const LANGS = ['en', 'es', 'pt', 'fr'];
const WIDTH = 500; // uno de los tamaños que Wikimedia tiene ya preparados
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
// Wikimedia limita las peticiones por dirección, y las de la nube se comparten: se espera lo que pida (Retry-After)
// y se reintenta hasta que pase el tiempo total.
let deadline = 0;
const api = async (host, params) => {
  const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', maxlag: '5', ...params });
  for (let wait = 300; ;) {
    await pause(wait);
    try {
      const json = JSON.parse(await getText(`https://${host}/w/api.php?${q}`));
      if (json.error) throw new Error(json.error.code);
      return json.query || {};
    } catch (e) {
      wait = Math.min(60, (e.wait || 5) + 1 + Math.random() * 2) * 1000;
      if (Date.now() + wait > deadline) throw new Error(`${host}: ${e.message}`);
    }
  }
};
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

// Artículos que no se llaman como en F1DB (se prueban antes que su nombre). A los pilotos se les busca primero como
// «Nombre (racing driver)», para no dar con otra persona que se llame igual.
const TITLES = {
  'driver:alexander-albon': 'Alex Albon',
  'team:mercedes': 'Mercedes-Benz in Formula One', 'team:ferrari': 'Scuderia Ferrari', 'team:mclaren': 'McLaren', 'team:red-bull': 'Red Bull Racing', 'team:racing-bulls': 'Racing Bulls',
  'team:williams': 'Williams Racing', 'team:aston-martin': 'Aston Martin in Formula One', 'team:alpine': 'Alpine F1 Team', 'team:haas': 'Haas F1 Team', 'team:audi': 'Audi in Formula One', 'team:cadillac': 'Cadillac in Formula One',
  'circuit:avus': 'AVUS', 'circuit:hockenheimring': 'Hockenheimring', 'circuit:imola': 'Imola Circuit', 'circuit:monza': 'Monza Circuit', 'circuit:istanbul': 'Istanbul Park', 'circuit:jarama': 'Circuito del Jarama',
  'circuit:jerez': 'Circuito de Jerez', 'circuit:kyalami': 'Kyalami Grand Prix Circuit', 'circuit:madring': 'Madring', 'circuit:magny-cours': 'Circuit de Nevers Magny-Cours', 'circuit:montjuic': 'Montjuïc circuit',
  'circuit:mugello': 'Mugello Circuit', 'circuit:sepang': 'Sepang International Circuit', 'circuit:suzuka': 'Suzuka Circuit', 'circuit:zandvoort': 'Circuit Zandvoort', 'circuit:zeltweg': 'Zeltweg Air Base',
  'circuit:monsanto': 'Monsanto Park Circuit', 'circuit:porto': 'Circuito da Boavista', 'circuit:aintree': 'Aintree Motor Racing Circuit', 'circuit:dallas': 'Fair Park',
};
/** El coche del equipo: mejor foto que su logotipo. Wikipedia escribe «Mercedes W17» y F1DB «Mercedes F1 W17». */
const carTitle = (chassis) => chassis.replace(/^Mercedes F1 /, 'Mercedes ').replace(/^Cadillac CA01$/, 'Cadillac MAC-26').replace(/^Red Bull RB/, 'Red Bull Racing RB');

/** Qué se busca: parrilla y campeones, equipos actuales (artículo y coche) y los circuitos. */
const subject = (key, ...titles) => ({ key, titles: [...new Set([TITLES[key], ...titles].filter(Boolean))] });
export const subjects = ({ drivers, teams, circuits, lastLineup }) => [
  ...drivers.filter((d) => d.team || d.titles || d.wins >= 5).map((d) => subject(`driver:${d.id}`, `${d.name} (racing driver)`, d.name)),
  ...teams.filter((t) => t.now).map((t) => subject(`team:${t.id}`, t.full)),
  ...teams.filter((t) => t.now).map((t) => subject(`car:${t.id}`, carTitle(lastLineup.find((l) => l.t === t.id)?.chassis || t.chassis || ''))).filter((s) => s.titles.length),
  ...circuits.map((c) => subject(`circuit:${c.id}`, c.full)),
];

/** Primeras frases completas, hasta unos 600 caracteres. */
export const shorten = (text, max = 600) => {
  const t = text.replace(/\s*\((?:[^()]*(?:\/|IPA|pronunci|escuchar|ouça|listen|ⓘ)[^()]*)\)/gi, '').replace(/\[\d+\]/g, '').replace(/\(\s*[,;]?\s*\)/g, '').replace(/\s+/g, ' ').replace(/ ([,.;])/g, '$1').trim();
  if (t.length <= max) return t;
  const end = [...t.slice(0, max).matchAll(/[.!?](?=\s+[\p{Lu}«"])/gu)].filter((m) => !/(?:\b\p{Lu}|\b(?:Jr|Sr|St|Dr|Mr|No|vs))$/u.test(t.slice(0, m.index))).at(-1);
  return end && end.index > 80 ? t.slice(0, end.index + 1) : `${t.slice(0, max).replace(/\s+\S*$/, '')}…`;
};
const plain = (html) => String(html || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const https = (u) => (/^https:\/\//.test(u || '') ? u : /^http:\/\//.test(u || '') ? u.replace('http:', 'https:') : undefined);

/** Si Wikimedia corta a medias, devuelve lo que haya dado tiempo a leer, con `failed`. */
export const buildWiki = async (input, minutes = 12) => {
  deadline = Date.now() + minutes * 60e3;
  const list = subjects(input);
  // 1. Artículo en inglés: título definitivo y fichero de su foto.
  const pages = new Map();
  for (const group of chunks([...new Set(list.flatMap((s) => s.titles))], 40)) {
    const q = await api('en.wikipedia.org', { titles: group.join('|'), redirects: '1', prop: 'pageimages|pageprops', piprop: 'name', pilimit: '50', ppprop: 'disambiguation' });
    const step = (map, t) => map?.find((m) => m.from === t)?.to ?? t;
    for (const title of group) {
      const page = q.pages?.find((p) => p.title === step(q.redirects, step(q.normalized, title)));
      if (page && !page.missing && !page.pageprops) pages.set(title, { title: page.title, file: page.pageimage });
    }
  }
  const found = list.map((s) => ({ ...s, page: s.titles.map((t) => pages.get(t)).find(Boolean) })).filter((s) => s.page);

  const failed = [];
  const part = async (name, run) => { try { await run(); } catch (e) { failed.push(`${name} (${e.message})`); } };

  // 2. Fotos: dirección, autor y licencia según Commons.
  const images = {};
  const files = [...new Set(found.map((s) => s.page.file).filter((f) => f && !/\.(svg|gif)$/i.test(f)))];
  const info = new Map();
  await part('fotos', async () => { for (const group of chunks(files, 40)) {
    const q = await api('commons.wikimedia.org', { titles: group.map((f) => `File:${f}`).join('|'), prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: String(WIDTH), iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl' });
    for (const p of q.pages || []) {
      const i = p.imageinfo?.[0]; const meta = i?.extmetadata;
      if (i?.thumburl && meta?.LicenseShortName) {
        info.set(p.title.slice(5).replace(/ /g, '_'), { src: https(i.thumburl)?.split('?')[0], w: i.thumbwidth, h: i.thumbheight, by: plain(meta.Artist?.value).slice(0, 90) || 'Wikimedia Commons', lic: plain(meta.LicenseShortName.value), licUrl: https(meta.LicenseUrl?.value), page: https(i.descriptionurl) });
      }
    }
  } });
  for (const s of found) { const i = s.page.file && info.get(s.page.file.replace(/ /g, '_')); if (i) images[s.key] = i; }

  // 3. Texto de presentación en cada idioma.
  const texts = {};
  const readable = found.filter((s) => !s.key.startsWith('car:'));
  for (const lang of LANGS) await part(lang, async () => {
    const titles = new Map(); // título inglés → título en este idioma
    const english = [...new Set(readable.map((s) => s.page.title))];
    if (lang === 'en') english.forEach((t) => titles.set(t, t));
    else {
      for (const group of chunks(english, 40)) {
        const q = await api('en.wikipedia.org', { titles: group.join('|'), prop: 'langlinks', lllang: lang, lllimit: 'max' });
        for (const p of q.pages || []) if (p.langlinks?.[0]) titles.set(p.title, p.langlinks[0].title);
      }
    }
    const intro = new Map();
    for (const group of chunks([...new Set(titles.values())], 20)) {
      const q = await api(`${lang}.wikipedia.org`, { titles: group.join('|'), prop: 'extracts|info', exintro: '1', explaintext: '1', exlimit: '20', inprop: 'url', redirects: '1' });
      for (const p of q.pages || []) {
        if (!p.extract) continue;
        const entry = { t: shorten(p.extract), url: https(p.fullurl) };
        intro.set(p.title, entry);
        (q.redirects || []).filter((r) => r.to === p.title).forEach((r) => intro.set(r.from, entry));
      }
    }
    texts[lang] = {};
    for (const s of readable) { const e = intro.get(titles.get(s.page.title)); if (e?.t && e.url) texts[lang][s.key] = e; }
  });
  return { images, texts, asked: list.length, failed, missing: list.filter((s) => !s.titles.some((t) => pages.get(t))).map((s) => `${s.key} (${s.titles[0]})`), noImage: found.filter((s) => !images[s.key]).map((s) => s.key) };
};
