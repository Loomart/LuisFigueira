/** Lectura de los registros de puntos de recarga (DATEX II v3): funciones puras, comprobadas en scripts/fuel/verify.mjs. */
import { tileOf } from '../../../src/lib/fuel/geo.js';
import { tidy } from '../../../src/lib/fuel/stations.js';

const ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
const decode = (s) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e] ?? all;
  const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});

/** Un trozo de XML → árbol { tag, attrs, text, kids } con nombres sin prefijo. */
export const readXml = (xml) => {
  const root = { tag: '', attrs: '', text: '', kids: [] };
  const stack = [root];
  for (const [, cdata, close, tag, attrs, self, text] of xml.matchAll(/<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)(?:[\w.-]+:)?([\w.-]+)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>|([^<]+)/g)) {
    const top = stack.at(-1);
    if (cdata !== undefined) top.text += cdata;
    else if (text !== undefined) top.text += decode(text);
    else if (tag && close) { if (stack.length > 1) stack.pop(); } else if (tag) {
      const node = { tag, attrs, text: '', kids: [] };
      top.kids.push(node);
      if (!self) stack.push(node);
    }
  }
  return root.kids[0];
};
const kid = (n, tag) => n?.kids.find((k) => k.tag === tag);
const all = (n, tag) => (n ? n.kids.flatMap((k) => [...(k.tag === tag ? [k] : []), ...all(k, tag)]) : []);
/** Texto de un nodo; los multilingües lo llevan en values/value. */
const textOf = (n) => (n ? n.text.trim() || n.kids.map(textOf).find(Boolean) || '' : '');

export const plugOf = (type) => {
  if (/^iec62196T[12]COMBO$/i.test(type)) return 'ccs';
  if (/^iec62196T2$/i.test(type)) return 't2';
  if (/chademo/i.test(type)) return 'chademo';
  if (/^domestic/i.test(type)) return 'schuko';
  return 'other';
};
/** La potencia viene en vatios; los valores pequeños ya son kilovatios. */
const kilowatts = (v) => { const n = Number(v); return n > 0 ? Math.round((n >= 1000 ? n / 1000 : n) * 10) / 10 : 0; };

const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const LETTERS = 'LMXJVSD';
/** «Martes (08:30 - 17:30) Lunes (…)…» → «L-V: 08:30-17:30», como los del Ministerio; todo el día, «24H». */
export const readHours = (label) => {
  const found = {};
  for (const [, day, from, to] of label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().matchAll(/([a-z]+)\s*\((\d\d:\d\d)\s*-\s*(\d\d:\d\d)\)/g)) {
    const i = DAYS.indexOf(day);
    if (i >= 0) (found[i] ||= []).push(from === '00:00' && to === '23:59' ? '24H' : `${from}-${to}`);
  }
  if (!Object.keys(found).length) return label.length <= 40 ? label : '';
  const week = DAYS.map((_, i) => [...new Set(found[i] || [])].sort().join(' y '));
  const empty = '00:00-00:00'; // los siete días así es «siempre»; en días sueltos no se sabe, y se omite
  if (week.every((h) => h === '24H' || h === empty)) return '24H';
  const runs = [];
  week.forEach((h, i) => { const last = runs.at(-1); if (last && last.h === h) last.b = i; else runs.push({ h, a: i, b: i }); });
  return runs.filter((r) => r.h && r.h !== empty).map((r) => `${LETTERS[r.a]}${r.b > r.a ? `-${LETTERS[r.b]}` : ''}: ${r.h}`).join('; ');
};

/** Un <energyInfrastructureSite> → fila compacta (la lee src/lib/fuel/chargers.js), o null si no sirve. */
export const readSiteXml = (xml) => {
  const site = readXml(xml);
  const at = all(site, 'coordinatesForDisplay')[0] || all(site, 'pointCoordinates')[0];
  const lat = Number(textOf(kid(at, 'latitude')).replace(',', '.')); const lon = Number(textOf(kid(at, 'longitude')).replace(',', '.'));
  const id = site?.attrs.match(/(?:^|\s)id\s*=\s*["']([^"']+)/)?.[1];
  if (!id || !(lat > 27 && lat < 44.5 && lon > -31.5 && lon < 4.7)) return null;
  const address = { street: [], town: textOf(kid(all(site, 'address')[0], 'city')) };
  for (const line of all(all(site, 'address')[0], 'addressLine')) {
    const text = textOf(kid(line, 'text') || line);
    const [, label, value] = text.match(/^(direcci[oó]n|municipio|provincia|comunidad aut[oó]noma)\s*:?\s*(.*)$/i) || [null, '', text];
    if (/^municipio/i.test(label)) address.town ||= value;
    else if (!/^(provincia|comunidad)/i.test(label) && value) address.street.push(value);
  }
  const plugs = {};
  for (const c of all(site, 'connector')) {
    const key = `${plugOf(textOf(kid(c, 'connectorType')))}|${kilowatts(textOf(kid(c, 'maxPowerAtSocket')))}`;
    plugs[key] = (plugs[key] || 0) + 1;
  }
  const list = Object.entries(plugs).map(([k, n]) => { const [type, kw] = k.split('|'); return [type, Number(kw), n]; }).sort((a, b) => b[1] - a[1]);
  if (!list.length) return null;
  const round = (v) => Math.round(v * 1e5) / 1e5;
  const operator = tidy(textOf(kid(kid(site, 'operator'), 'name')));
  const own = textOf(kid(site, 'name'));
  const name = /^(?=.*\d{3})[A-Z\d_-]+$/i.test(own) && operator ? `${operator} (${own})` : tidy(own); // a veces solo hay un código
  const hours = kid(site, 'operatingHours');
  return [id, name, tidy(address.street.join(', ')), tidy(address.town), round(lat), round(lon),
    operator, /OpenAllHours/.test(hours?.attrs) ? '24H' : readHours(textOf(kid(hours, 'label'))), list];
};

/** Trozos de texto (el fichero no cabe entero) → cada <energyInfrastructureSite>…</…>. */
export async function* splitSites(chunks) {
  const open = /<(?:[\w.-]+:)?energyInfrastructureSite[\s>]/; const close = /<\/(?:[\w.-]+:)?energyInfrastructureSite\s*>/;
  let rest = '';
  for await (const chunk of chunks) {
    rest += chunk;
    for (let end = close.exec(rest); end; end = close.exec(rest)) {
      const stop = end.index + end[0].length;
      const start = rest.slice(0, stop).search(open);
      if (start >= 0) yield rest.slice(start, stop);
      rest = rest.slice(stop);
    }
  }
}

export const groupTiles = (rows) => {
  const tiles = {};
  for (const r of new Map(rows.map((x) => [x[0], x])).values()) (tiles[tileOf({ lat: r[4], lon: r[5] })] ||= []).push(r);
  return tiles;
};
