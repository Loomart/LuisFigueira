/** Lectura de los datos de la UE y de AEMET: funciones puras, comprobadas en scripts/agriculture/verify.mjs. */
import { gunzipSync } from 'node:zlib';
import { SERIES } from '../../../src/lib/agriculture/market.js';

/** «€204.12», «€238,40» o «€1.204,50» → número. */
export const readPrice = (text) => {
  const s = String(text ?? '').replace(/[^\d.,-]/g, '');
  const cut = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  const n = cut < 0 ? Number(s) : Number(`${s.slice(0, cut).replace(/[.,]/g, '')}.${s.slice(cut + 1)}`);
  return s && Number.isFinite(n) && n > 0 ? n : null;
};
const isoDate = (dmy) => dmy.split('/').reverse().join('-');
const perKilo = (unit) => (/100\s*kg/i.test(unit) ? 100 : /ton|\/t\b/i.test(unit) ? 1000 : null);

const matches = (serie, row) => {
  if (serie.source === 'fruit') return row.productStage === serie.stage && row.variety?.startsWith(serie.variety) && !/month/i.test(row.periodType || '');
  const text = Object.values(row).filter((v) => typeof v === 'string').join(' ');
  const name = row.productName || row.product || '';
  return name.startsWith(serie.product) && (serie.oleic === undefined || serie.oleic === /oleic/i.test(text));
};

/** Una serie: media de cada mes del año (€/kg, null sin datos), media de los últimos doce meses y última semana publicada. */
export const buildSerie = (serie, rows) => {
  const weeks = new Map();
  for (const row of rows) {
    if (!matches(serie, row)) continue;
    const price = readPrice(row.price); const k = perKilo(row.unit || '');
    if (!price || !k || !row.beginDate) continue;
    const date = isoDate(row.beginDate);
    if (!weeks.has(date)) weeks.set(date, []);
    weeks.get(date).push(price / k);
  }
  if (!weeks.size) return null;
  const list = [...weeks].map(([date, v]) => [date, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => a[0].localeCompare(b[0]));
  const months = Array.from({ length: 12 }, (_, m) => {
    const own = list.filter(([d]) => Number(d.slice(5, 7)) === m + 1).map((x) => x[1]);
    return own.length ? Math.round((own.reduce((a, b) => a + b, 0) / own.length) * 1000) / 1000 : null;
  });
  const [date, price] = list.at(-1);
  const from = new Date(Date.parse(date) - 365 * 864e5).toISOString().slice(0, 10);
  const year = list.filter(([d]) => d > from).map((x) => x[1]);
  return { months, year: Math.round((year.reduce((a, b) => a + b, 0) / year.length) * 1000) / 1000, last: { date, price: Math.round(price * 1000) / 1000 } };
};
export const buildPrices = (bySource) => Object.fromEntries(Object.entries(SERIES)
  .map(([id, s]) => [id, buildSerie(s, bySource[s.source] || [])]).filter(([, s]) => s));

/** Ficheros de un .tar(.gz). Solo lo que usa AEMET: entradas normales, sin nombres largos. */
export const readTar = (buffer) => {
  const tar = buffer[0] === 0x1f && buffer[1] === 0x8b ? gunzipSync(buffer) : buffer;
  const files = [];
  for (let at = 0; at + 512 <= tar.length && tar[at] !== 0;) {
    const size = parseInt(tar.toString('latin1', at + 124, at + 136).replace(/\0/g, '').trim(), 8) || 0;
    const type = String.fromCharCode(tar[at + 156]);
    if (type === '0' || type === '\0') files.push(tar.subarray(at + 512, at + 512 + size));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files.map((b) => (b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b).toString('utf8'));
};

const clean = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
const tags = (xml, name) => [...xml.matchAll(new RegExp(`<(?:\\w+:)?${name}>([\\s\\S]*?)</(?:\\w+:)?${name}>`, 'g'))].map((m) => m[1]);
const tag = (xml, name) => { const [v] = tags(xml, name); return v === undefined ? '' : clean(v); };
const named = (xml, kind, name) => { const x = tags(xml, kind).find((b) => tag(b, 'valueName') === name); return x ? tag(x, 'value') : ''; };

/** Avisos en vigor de los ficheros CAP: los de nivel verde se saltan y los repetidos se juntan. */
export const buildWarnings = (files, now = Date.now()) => {
  const zones = {}; const alerts = new Map();
  for (const xml of files) {
    if (tag(xml, 'status') && tag(xml, 'status') !== 'Actual') continue;
    if (tag(xml, 'msgType') === 'Cancel') continue;
    for (const info of tags(xml, 'info')) {
      if (!tag(info, 'language').toLowerCase().startsWith('es')) continue;
      const level = named(info, 'parameter', 'AEMET-Meteoalerta nivel').toLowerCase();
      if (!['amarillo', 'naranja', 'rojo'].includes(level) || !(Date.parse(tag(info, 'expires')) > now)) continue;
      const [code, name] = named(info, 'eventCode', 'AEMET-Meteoalerta fenomeno').split(';');
      const value = named(info, 'parameter', 'AEMET-Meteoalerta parametro').split(';').slice(1).join(': ');
      for (const area of tags(info, 'area')) {
        const zone = named(area, 'geocode', 'AEMET-Meteoalerta zona');
        const polygons = tags(area, 'polygon').map((p) => clean(p).split(/\s+/).map((pair) => pair.split(',').map((v) => Math.round(Number(v) * 100) / 100)));
        if (!zone || !polygons.length) continue;
        zones[zone] ||= { name: tag(area, 'areaDesc'), polygons };
        const alert = { zone, level, code, name: name || tag(info, 'event'), value, from: tag(info, 'onset') || tag(info, 'effective'), to: tag(info, 'expires') };
        alerts.set(JSON.stringify(alert), alert);
      }
    }
  }
  return { zones, alerts: [...alerts.values()] };
};
