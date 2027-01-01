/**
 * Comprueba /formula1: textos en los cuatro idiomas, lectura de F1DB (una copia mínima inventada), de los RSS y de
 * YouTube, y los cálculos de la página. No usa la red.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { RECORDS, ageOn, colorOf, flagOf, headToHead, isPast, lastRace, matches, nextEvent, progression, ranking, seasonTally, sessionsOf, timeLeft, toIcs } from '../../src/lib/f1/model.js';
import { CHANNELS } from './data/channels.mjs';
import { buildF1db, seconds } from './data/f1db.mjs';
import { NEWS, balance, makeTagger, merge, readRss, readVideos } from './data/feeds.mjs';
import { shorten } from './data/wiki.mjs';

const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const same = (a, b, msg) => check(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)}`);

// Textos: mismas claves, mismas variables y nada vacío.
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const texts = Object.fromEntries(['es', 'en', 'pt', 'fr'].map((l) => [l, Object.fromEntries(flat(JSON.parse(readFileSync(new URL(`../../src/i18n/locales/${l}/translation.json`, import.meta.url), 'utf8')).f1))]));
const vars = (s) => [...String(s).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort().join();
for (const [lang, t] of Object.entries(texts)) {
  for (const k of new Set([...Object.keys(texts.es), ...Object.keys(t)])) {
    check(t[k] && texts.es[k], `${lang}: falta f1.${k}`);
    check(vars(t[k]) === vars(texts.es[k]), `${lang}: variables distintas en f1.${k}`);
  }
}
for (const k of RECORDS) check(texts.es[`stats.${k}`], `récord sin nombre: ${k}`);

// F1DB en pequeño: una temporada terminada con dos carreras y la actual sin empezar.
const root = mkdtempSync(join(tmpdir(), 'f1-verify-'));
const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
const D = 'src/data';
put('gradle.properties', 'version=2001.0.0\ncurrentSeason=2001\ncurrentSeasonFinished=false\n');
put(`${D}/countries/aland.yml`, 'id: aland\nalpha2Code: ES\nname: Aland\n');
for (const [id, name] of [['ana-uno', 'Ana Uno'], ['bea-dos', 'Bea Dos'], ['eva-tres', 'Eva Tres']]) put(`${D}/drivers/${id}.yml`, `id: ${id}\nname: ${name}\nabbreviation: ${id.slice(0, 3).toUpperCase()}\npermanentNumber: 7\ndateOfBirth: 1980-05-06\ndateOfDeath:\nplaceOfBirth: Ejemplo\ncountryOfBirthCountryId: aland\nnationalityCountryId: aland\n`);
for (const id of ['rojo', 'azul']) put(`${D}/constructors/${id}.yml`, `id: ${id}\nname: ${id}\nfullName: Equipo ${id}\ncountryId: aland\n`);
put(`${D}/circuits/pista.yml`, 'id: pista\nname: Pista\nfullName: Circuito Pista\ntype: RACE\ndirection: CLOCKWISE\nplaceName: Ejemplo\ncountryId: aland\nlatitude: 1\nlongitude: 2\nlength: 5\nturns: 10\nlayouts:\n  - id: pista-1\n    length: 5.1\n    turns: 11\n');
put(`${D}/grands-prix/aland.yml`, 'id: aland\nname: Aland\ncountryId: aland\n');
put(`${D}/engine-manufacturers/motor.yml`, 'id: motor\nname: Motor\n');
put(`${D}/chassis/c1.yml`, 'id: c1\nfullName: Rojo C1\n'); put(`${D}/engines/m1.yml`, 'id: m1\nfullName: Motor M1\n'); put(`${D}/entrants/e1.yml`, 'id: e1\nname: Equipo Rojo Ejemplo\n');
put('src/assets/circuits/black/pista-1.svg', '<svg><path style="fill:none" d="M0 0L9 9"/></svg>');
const row = (p, d, t, extra = '') => `- position: ${p}\n  driverNumber: 1\n  driverId: ${d}\n  constructorId: ${t}\n  engineManufacturerId: motor\n  laps: 50\n${extra}`;
const race = (n, date, more = '') => `round: ${n}\ndate: ${date}\ntime: 13:00\ngrandPrixId: aland\nofficialName: Ejemplo\ncircuitId: pista\ncircuitLayoutId: pista-1\ncourseLength: 5.1\nturns: 11\nlaps: 50\ndistance: 255\n${more}`;
const R = (y, n) => `${D}/seasons/${y}/races/0${n}-aland${n > 1 ? n : ''}`;
put(`${R(2000, 1)}/race.yml`, race(1, '2000-03-01'));
put(`${R(2000, 1)}/race-results.yml`, row(1, 'ana-uno', 'rojo', '  time: "1:30:00.000"\n  points: 10\n  gridPosition: 2\n') + row(2, 'bea-dos', 'azul', '  gap: "+1 lap"\n  points: 6\n  gridPosition: 1\n') + row('DNF', 'eva-tres', 'rojo', '  reasonRetired: Engine\n  points:\n'));
put(`${R(2000, 1)}/starting-grid-positions.yml`, row(1, 'bea-dos', 'azul') + row(2, 'ana-uno', 'rojo'));
put(`${R(2000, 1)}/qualifying-results.yml`, row(1, 'bea-dos', 'azul', '  q1: "1:20.5"\n') + row(2, 'ana-uno', 'rojo'));
put(`${R(2000, 1)}/fastest-laps.yml`, row(1, 'ana-uno', 'rojo', '  lap: 30\n  time: "1:21.000"\n'));
put(`${R(2000, 1)}/pit-stops.yml`, row(1, 'ana-uno', 'rojo', '  time: "1:02.5"\n') + row(2, 'bea-dos', 'azul', '  time: "23.5"\n'));
put(`${R(2000, 1)}/driver-standings.yml`, '- position: 1\n  driverId: ana-uno\n  points: 10\n- position: 2\n  driverId: bea-dos\n  points: 6\n');
put(`${R(2000, 2)}/race.yml`, race(2, '2000-04-01'));
put(`${R(2000, 2)}/race-results.yml`, row(1, 'bea-dos', 'azul', '  points: 10\n') + row('DNS', 'ana-uno', 'rojo'));
put(`${R(2000, 2)}/driver-standings.yml`, '- position: 1\n  driverId: bea-dos\n  points: 16\n- position: 2\n  driverId: ana-uno\n  points: 10\n');
put(`${D}/seasons/2000/driver-standings.yml`, '- position: 1\n  driverId: bea-dos\n  points: 16\n- position: 2\n  driverId: ana-uno\n  points: 10\n');
put(`${D}/seasons/2000/constructor-standings.yml`, '- position: 1\n  constructorId: azul\n  engineManufacturerId: motor\n  points: 16\n');
put(`${R(2001, 1)}/race.yml`, race(1, '2001-03-04', 'freePractice1Date: 2001-03-02\nfreePractice1Time: 10:00\nsprintQualifyingFormat: SPRINT_SHOOTOUT\nsprintRaceDate: 2001-03-03\nsprintRaceTime: 11:00\nqualifyingDate: 2001-03-03\nqualifyingTime: 15:00\n'));
put(`${D}/seasons/2001/driver-standings.yml`, '[]\n'); put(`${D}/seasons/2001/constructor-standings.yml`, '[]\n');
put(`${D}/seasons/2001/entrants.yml`, '- entrantId: e1\n  constructorId: rojo\n  chassisId: c1\n  engineId: m1\n  drivers:\n    - driverId: ana-uno\n      rounds:\n    - driverId: eva-tres\n      testDriver: true\n');
// La parrilla de la temporada no se lee antes de 2010: aquí importa que no falle.
const db = buildF1db(root);
rmSync(root, { recursive: true });
const person = (id) => db.drivers.find((d) => d.id === id);
same([db.index.current, db.index.latest, db.index.years], [2001, 2000, [2000, 2001]], 'índice');
same(['starts', 'wins', 'podiums', 'poles', 'fastest', 'titles', 'points', 'best'].map((k) => person('ana-uno')[k]), [1, 1, 1, 0, 1, 0, 10, 1], 'totales de Ana (un DNS no es carrera)');
same(['starts', 'wins', 'podiums', 'poles', 'titles'].map((k) => person('bea-dos')[k]), [2, 1, 2, 1, 1], 'totales de Bea');
check(db.teams.find((t) => t.id === 'rojo').starts === 1 && db.teams.find((t) => t.id === 'azul').titles === 1, 'totales de equipos');
same(db.careers.drivers['bea-dos'], [{ y: 2000, starts: 2, wins: 1, podiums: 2, poles: 1, points: 16, with: ['azul'], pos: 1, champion: true }], 'año a año');
const [s2000, s2001] = [db.seasons[2000], db.seasons[2001]];
same(s2000.races[0].results.map((r) => [r.p, r.out || r.gap || r.time]), [[1, '1:30:00.000'], [2, '+1 lap'], ['DNF', 'Engine']], 'resultados');
same([s2000.races[0].pit, s2000.races[0].pole, s2000.races[0].start], [{ d: 'bea-dos', time: '23.5' }, 'bea-dos', '2000-03-01T13:00:00Z'], 'parada más rápida, pole y hora');
same([db.circuits[0].path, db.circuits[0].length, db.circuits[0].turns, db.circuits[0].winners.length], ['M0 0L9 9', 5.1, 11, 2], 'circuito');
check(seconds('1:02.5') === 62.5 && seconds('23.062') === 23.062, 'segundos');

// Cálculos de la página.
const next = s2001.races[0]; const at = (iso) => Date.parse(iso);
check(next.sprint && !s2000.races[0].sprint, 'sprint');
same(sessionsOf(next).map((s) => s.id), ['fp1', 'sprint', 'quali', 'race'], 'orden de las sesiones');
same([nextEvent(s2001, at('2001-01-01')).session.id, nextEvent(s2001, at('2001-03-03T11:10:00Z')).live, nextEvent(s2001, at('2001-03-03T13:00:00Z')).session.id, nextEvent(s2001, at('2001-03-05'))], ['fp1', true, 'quali', null], 'siguiente sesión');
check(isPast(next, at('2001-03-04T15:01:00Z')) && !isPast(next, at('2001-03-04T14:00:00Z')) && lastRace(s2000).round === 2 && lastRace(s2001) === null, 'carreras disputadas');
same(timeLeft(at('2001-01-03T01:05:30Z'), at('2001-01-01')), { days: 2, hours: 1, minutes: 5 }, 'cuenta atrás');
same(seasonTally(s2000, 't'), { rojo: { wins: 1, podiums: 1, poles: 0 }, azul: { wins: 1, podiums: 2, poles: 1 } }, 'victorias por equipo');
same(progression(s2000, 'd', ['ana-uno'])[0].points.map((p) => p.points), [10, 10], 'evolución');
same(headToHead(s2000, 'ana-uno', 'bea-dos'), { race: [1, 0], quali: [0, 1] }, 'cara a cara');
same(ranking([{ name: 'a', wins: 3, starts: 10 }, { name: 'c', wins: 3, starts: 30 }, { name: 'b', wins: 5, starts: 40 }, { name: 'z', wins: 0, starts: 50 }], 'wins').map((r) => [r.x.name, r.pos]), [['b', 1], ['a', 2], ['c', 2]], 'récords con empate');
same(ranking([{ name: 'a', wins: 9, starts: 10 }, { name: 'b', wins: 5, starts: 40 }], 'winRate').map((r) => [r.x.name, r.value]), [['b', 12.5]], '% de victorias');
check(ageOn('1980-05-06', '2000-05-05') === 19 && ageOn('1980-05-06', '2000-05-06') === 20, 'edad');
check(matches('Sergio Pérez', 'perez ser') && !matches('Sergio Pérez', 'peres'), 'búsqueda sin tildes');
check(flagOf('ES') === '🇪🇸' && flagOf(undefined) === '🏁' && /^#/.test(colorOf('nadie')), 'banderas y colores');
const ics = toIcs([next], (r, s) => `F1, ${s}; ${'ñ'.repeat(60)}`);
check(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75) && (ics.match(/BEGIN:VEVENT/g) || []).length === 4 && ics.includes('DTSTART:20010304T130000Z') && ics.includes('SUMMARY:F1\\, fp1\\;'), 'calendario iCal');

// RSS y vídeos.
const now = at('2001-02-01');
const item = (title, link, date) => `<item><title>${title}</title><link>${link}</link>${date ? `<pubDate>${date}</pubDate>` : ''}</item>`;
const rss = readRss(`<rss><channel><link>https://no.example</link>${item('<![CDATA[Uno &amp; <b>dos</b>]]>', 'https://a.example/1?utm_source=rss&amp;id=3', 'Wed, 31 Jan 2001 10:00:00 GMT')}${item('Truco', 'javascript:alert(1)', 'Wed, 31 Jan 2001 10:00:00 GMT')}${item('Futuro &#8217;', 'http://a.example/2', 'Wed, 31 Jan 2035 10:00:00 GMT')}${item('Sin fecha', 'https://a.example/3')}</channel></rss>`, { id: 'x' }, now);
same(rss.map((r) => [r.title, r.url, r.date.slice(0, 10), Boolean(r.undated)]), [['Uno & dos', 'https://a.example/1?id=3', '2001-01-31', false], ['Futuro ’', 'https://a.example/2', '2001-02-01', false], ['Sin fecha', 'https://a.example/3', '2001-02-01', true]], 'RSS');
const merged = merge(rss, [{ url: 'https://a.example/3', date: '2001-01-20T00:00:00.000Z', src: 'x' }, { url: 'https://a.example/9', date: '2000-01-01T00:00:00.000Z', src: 'x' }], { key: 'url', days: 21, max: 10, now });
same(merged.map((r) => [r.url.at(-1), r.date.slice(0, 10)]), [['2', '2001-02-01'], ['3', '2001-01-31'], ['3', '2001-01-20']], 'unir con la copia anterior');
check(balance(merged, 2).length === 2, 'máximo por medio');
const tag = makeTagger([{ id: 'perez', name: 'Sergio Pérez' }, { id: 'sainz', name: 'Carlos Sainz Jr.' }], [{ id: 'red-bull', name: 'Red Bull' }, { id: 'haas', name: 'Haas' }]);
same(tag('Perez y SAINZ, con Red Bull'), [['perez', 'sainz'], ['red-bull']], 'etiquetas'); same(tag('Perezoso Haaso'), [[], []], 'etiquetas de más');
const entry = (id, kind) => `<entry><yt:videoId>${id}</yt:videoId><title>Vídeo</title><link rel="alternate" href="https://www.youtube.com/${kind}${id}"/><published>2001-01-31T10:00:00+00:00</published></entry>`;
same(readVideos(`<feed><title>Canal</title>${entry('abcdefghij1', 'watch?v=')}${entry('abcdefghij2', 'shorts/')}${entry('"><script>', 'watch?v=')}</feed>`, { id: 'c' }, now).map((v) => [v.id, Boolean(v.short)]), [['abcdefghij1', false], ['abcdefghij2', true]], 'vídeos');
for (const s of [...NEWS, ...CHANNELS]) check(new URL(s.url).protocol === 'https:' && ['es', 'en', 'pt', 'fr'].includes(s.lang), `fuente mal escrita: ${s.id}`);
check(new Set([...NEWS, ...CHANNELS].map((s) => s.id)).size >= NEWS.length + CHANNELS.length - 1 && CHANNELS.every((c) => /channel_id=UC[\w-]{22}$/.test(c.url)), 'canales');
check(shorten(`Carlos Sainz Jr. es piloto. ${'Frase larga de relleno. '.repeat(50)}`).length <= 600 && shorten('Corta ( ; ) [1].') === 'Corta.', 'resumen de Wikipedia');

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
console.log(`✓ Fórmula 1: lectura de F1DB, ${NEWS.length} medios, ${CHANNELS.length} canales, cálculos, calendario y ${Object.keys(texts.es).length} textos en 4 idiomas`);
