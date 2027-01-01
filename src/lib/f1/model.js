/** Cálculos de /formula1 (funciones puras; scripts/f1/verify.mjs las comprueba). */

/** Orden y duración aproximada (minutos) de cada sesión, para saber cuál es la siguiente y cuál está en marcha. */
const MINUTES = { fp1: 60, fp2: 60, fp3: 60, sq: 45, sprint: 60, quali: 60, race: 120 };

export const sessionsOf = (race) => Object.entries({ ...race.sessions, ...(race.start ? { race: race.start } : {}) })
  .map(([id, iso]) => ({ id, start: new Date(iso), end: new Date(new Date(iso).getTime() + MINUTES[id] * 60e3) }))
  .sort((a, b) => a.start - b.start);

const endOf = (race) => (race.start ? new Date(race.start).getTime() + MINUTES.race * 60e3 : Date.parse(`${race.date}T23:59:59Z`));
export const isPast = (race, now = Date.now()) => Boolean(race.results) || endOf(race) < now;

/** El próximo gran premio y su próxima sesión (o la que se está disputando). */
export const nextEvent = (season, now = Date.now()) => {
  const race = season?.races.find((r) => !isPast(r, now));
  if (!race) return null;
  const session = sessionsOf(race).find((s) => s.end > now) || null;
  return { race, session, live: Boolean(session && session.start <= now) };
};
export const lastRace = (season) => season?.races.filter((r) => r.results).at(-1) || null;

export const timeLeft = (date, now = Date.now()) => {
  const min = Math.max(0, Math.floor((date - now) / 60e3));
  return { days: Math.floor(min / 1440), hours: Math.floor((min % 1440) / 60), minutes: min % 60 };
};

const fold = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Busca sin distinguir tildes ni mayúsculas; todas las palabras tienen que aparecer. */
export const matches = (text, query) => { const t = fold(text); return fold(query).split(/\s+/).filter(Boolean).every((w) => t.includes(w)); };

export const ageOn = (born, date = new Date()) => {
  const [y, m, d] = born.split('-').map(Number);
  const to = typeof date === 'string' ? date.split('-').map(Number) : [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return to[0] - y - (to[1] < m || (to[1] === m && to[2] < d) ? 1 : 0);
};

/** Victorias, podios y poles de cada piloto (`d`) o equipo (`t`) en una temporada. */
export const seasonTally = (season, key) => {
  const out = {};
  const add = (id, k) => { (out[id] ||= { wins: 0, podiums: 0, poles: 0 })[k] += 1; };
  for (const race of season.races) {
    for (const r of race.results || []) {
      if (r.p === 1) add(r[key], 'wins');
      if (typeof r.p === 'number' && r.p <= 3) add(r[key], 'podiums');
    }
    const pole = race.pole && (key === 'd' ? race.pole : (race.results || []).find((r) => r.d === race.pole)?.t);
    if (pole) add(pole, 'poles');
  }
  return out;
};

/** Puntos acumulados carrera a carrera: [{ round, race, points }] de cada id pedido. */
export const progression = (season, key, ids) => {
  const races = season.races.filter((r) => r.after?.[key]);
  return ids.map((id) => ({ id, points: races.map((race) => ({ round: race.round, race, points: race.after[key][id] ?? 0 })) }));
};

/** Cara a cara de dos pilotos en las carreras y clasificaciones en que ambos acabaron con puesto. */
export const headToHead = (season, a, b) => {
  const out = { race: [0, 0], quali: [0, 0] };
  const score = (rows, k) => {
    const pa = rows?.find((r) => r.d === a)?.p; const pb = rows?.find((r) => r.d === b)?.p;
    if (typeof pa === 'number' && typeof pb === 'number' && pa !== pb) out[k][pa < pb ? 0 : 1] += 1;
  };
  for (const race of season.races) { score(race.results, 'race'); score(race.quali, 'quali'); }
  return out;
};

export const RECORDS = ['titles', 'wins', 'podiums', 'poles', 'fastest', 'starts', 'points', 'sprintWins', 'laps', 'winRate'];
/** Mejores en un total; `winRate` = % de victorias, con un mínimo de carreras para que signifique algo. */
export const ranking = (list, stat, size = 20) => list
  .map((x) => ({ x, value: stat === 'winRate' ? (x.starts >= 20 ? (100 * x.wins) / x.starts : 0) : x[stat] || 0 }))
  .filter((r) => r.value > 0)
  .sort((a, b) => b.value - a.value || a.x.name.localeCompare(b.x.name))
  .slice(0, size)
  .map((r, i, all) => ({ ...r, pos: all.findIndex((o) => o.value === r.value) + 1 || i + 1 }));

/** Calendario para el móvil (iCalendar, RFC 5545): una cita por sesión. */
export const toIcs = (races, nameOf) => {
  const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const esc = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  // Las líneas no pueden pasar de 75 octetos: se parten y las siguientes empiezan con un espacio.
  const foldLine = (line) => {
    const out = []; let cur = ''; let size = 0;
    for (const ch of line) {
      const n = new TextEncoder().encode(ch).length;
      if (size + n > 74) { out.push(cur); cur = ' '; size = 1; }
      cur += ch; size += n;
    }
    return [...out, cur].join('\r\n');
  };
  const events = races.flatMap((race) => sessionsOf(race).flatMap((s) => [
    'BEGIN:VEVENT', `UID:f1-${race.date.slice(0, 4)}-${race.round}-${s.id}@formula1-page`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(s.start)}`, `DTEND:${stamp(s.end)}`, `SUMMARY:${esc(nameOf(race, s.id))}`, `LOCATION:${esc(`${race.circuitName}, ${race.place}`)}`, 'END:VEVENT',
  ]));
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Formula 1 calendar//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].map(foldLine).join('\r\n')}\r\n`;
};

export const flagOf = (cc) => (/^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '🏁');

/** Enlaces de un gran premio a otros sitios. */
export const raceLinks = (race, year) => {
  const q = encodeURIComponent(`${year} ${race.gp} Grand Prix race highlights`);
  return { video: `https://www.youtube.com/@Formula1/search?query=${q}`, map: null };
};
export const mapLink = ({ lat, lon }) => `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;

/** Color de cada equipo actual (solo adorno: el nombre va siempre al lado). */
const COLORS = {
  mclaren: '#ff8000', ferrari: '#e8002d', mercedes: '#00c2a8', 'red-bull': '#3671c6', 'racing-bulls': '#6c98ff', williams: '#1868db', 'aston-martin': '#229971',
  alpine: '#00a1e8', haas: '#8f9498', audi: '#bb0a30', cadillac: '#b59a57', 'kick-sauber': '#3fc92f', sauber: '#9b0000', rb: '#6c98ff', alphatauri: '#20394c', 'toro-rosso': '#1e41ff',
  'alfa-romeo': '#900000', 'racing-point': '#f596c8', 'force-india': '#f596c8', renault: '#f2c500', 'lotus-f1': '#b8943b', lotus: '#1c5c3a', brawn: '#b7d433', benetton: '#00a651', jordan: '#e8c100',
  brabham: '#0b5d3b', tyrrell: '#1f4fa3', bar: '#c8102e', honda: '#c8102e', toyota: '#d6001c', jaguar: '#0b5d3b', minardi: '#5a5a5a', ligier: '#1d5cc9', cooper: '#0b5d3b', maserati: '#9b1b30', vanwall: '#0b5d3b', brm: '#3a5a40', matra: '#1d5cc9',
};
export const colorOf = (team) => COLORS[team] || '#8a93a6';
