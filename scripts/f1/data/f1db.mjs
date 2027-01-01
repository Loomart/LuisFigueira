/**
 * Convierte los ficheros YAML de F1DB (github.com/f1db/f1db, CC BY 4.0) en los JSON que lee /formula1:
 * una temporada por fichero y los resúmenes de pilotos, equipos y circuitos con sus totales.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';

// Sin convertir fechas ni horas: el esquema JSON deja «2027-03-21» y «18:00» como texto.
const read = (file) => (existsSync(file) ? yaml.load(readFileSync(file, 'utf8'), { schema: yaml.JSON_SCHEMA }) : null);
const readAll = (dir) => readdirSync(dir).filter((f) => f.endsWith('.yml')).map((f) => read(join(dir, f)));
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
/** Quita lo vacío para que los ficheros pesen poco. */
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false));

// No tomaron la salida: no cuentan como carrera disputada.
const NOT_STARTED = new Set(['DNS', 'DNQ', 'DNPQ', 'DNP', 'EX']);
const SESSIONS = { fp1: 'freePractice1', fp2: 'freePractice2', fp3: 'freePractice3', sq: 'sprintQualifying', sprint: 'sprintRace', quali: 'qualifying' };
const utc = (date, time) => (date && time ? `${date}T${time}:00Z` : null);

const newTotals = () => ({ starts: 0, wins: 0, podiums: 0, poles: 0, fastest: 0, points: 0, titles: 0, sprintWins: 0, laps: 0, best: null, years: {} });
const round2 = (n) => Math.round(n * 100) / 100;
const addYear = (t, year) => (t.years[year] ||= { y: year, starts: 0, wins: 0, podiums: 0, poles: 0, points: 0, with: new Set() });

const pathOf = (root, layoutId) => {
  const file = join(root, 'src/assets/circuits/black', `${layoutId}.svg`);
  return existsSync(file) ? readFileSync(file, 'utf8').match(/\sd="([^"]+)"/)?.[1] : undefined;
};

export const buildF1db = (root) => {
  const data = join(root, 'src/data');
  const props = readFileSync(join(root, 'gradle.properties'), 'utf8');
  const prop = (k) => props.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1].trim();
  const currentSeason = Number(prop('currentSeason'));
  const finished = (year) => year < currentSeason || (year === currentSeason && prop('currentSeasonFinished') === 'true');

  const load = (name) => byId(readAll(join(data, name)));
  const countries = load('countries');
  const drivers = load('drivers');
  const teams = load('constructors');
  const circuits = load('circuits');
  const gps = load('grands-prix');
  const engines = load('engine-manufacturers');
  const chassis = load('chassis');
  const power = load('engines');
  const entrants = load('entrants');
  const cc = (id) => countries[id]?.alpha2Code;

  const dTotals = {}; const tTotals = {}; const cTotals = {};
  const D = (id) => (dTotals[id] ||= newTotals());
  const T = (id) => (tTotals[id] ||= newTotals());
  const seasons = {};
  const years = readdirSync(join(data, 'seasons')).map(Number).filter(Boolean).sort((a, b) => a - b);

  for (const year of years) {
    const dir = join(data, 'seasons', String(year));
    const people = new Set(); const squads = new Set();
    const who = (r) => { people.add(r.driverId); squads.add(r.constructorId); return { p: r.position, d: r.driverId, t: r.constructorId }; };

    const races = readdirSync(join(dir, 'races')).sort().map((folder) => {
      const at = (name) => read(join(dir, 'races', folder, `${name}.yml`)) || [];
      const race = read(join(dir, 'races', folder, 'race.yml'));
      const gp = gps[race.grandPrixId];
      const circuit = circuits[race.circuitId];
      const results = at('race-results'); const quali = at('qualifying-results'); const grid = at('starting-grid-positions');
      const sprint = at('sprint-race-results'); const fast = at('fastest-laps'); const pits = at('pit-stops'); const dotd = at('driver-of-the-day-results');

      // Totales: un mismo piloto o equipo solo cuenta una salida por carrera (coches compartidos, varios coches).
      const started = { d: new Set(), t: new Set() };
      for (const r of results) {
        if (NOT_STARTED.has(r.position)) continue;
        for (const [kind, id, t, other] of [['d', r.driverId, D(r.driverId), r.constructorId], ['t', r.constructorId, T(r.constructorId), r.driverId]]) {
          const y = addYear(t, year);
          y.with.add(other);
          if (!started[kind].has(id)) { started[kind].add(id); t.starts += 1; y.starts += 1; }
          t.laps += r.laps || 0;
          if (typeof r.position === 'number') {
            if (!t.best || r.position < t.best) t.best = r.position;
            if (r.position === 1) { t.wins += 1; y.wins += 1; }
            if (r.position <= 3) { t.podiums += 1; y.podiums += 1; }
          }
        }
      }
      for (const r of grid.filter((g) => g.position === 1)) {
        for (const t of [D(r.driverId), T(r.constructorId)]) { t.poles += 1; addYear(t, year).poles += 1; }
      }
      for (const r of fast.filter((f) => f.position === 1)) { D(r.driverId).fastest += 1; T(r.constructorId).fastest += 1; }
      for (const r of sprint.filter((s) => s.position === 1)) { D(r.driverId).sprintWins += 1; T(r.constructorId).sprintWins += 1; }

      const winner = results.find((r) => r.position === 1);
      const c = (cTotals[race.circuitId] ||= { races: 0, first: year, last: year, layout: race.circuitLayoutId, winners: [] });
      if (results.length) {
        c.races += 1; c.last = year;
        if (winner) c.winners.push([year, race.grandPrixId, winner.driverId, winner.constructorId]);
      }
      c.layout = race.circuitLayoutId;
      c.next = { year, round: race.round, laps: race.laps, distance: race.distance };

      const line = (r) => clean({ ...who(r), n: r.driverNumber, laps: r.laps, time: r.time, gap: r.gap, pen: r.timePenalty, out: r.reasonRetired, pts: r.points, grid: r.gridPosition });
      const stop = pits.filter((s) => s.time).sort((a, b) => seconds(a.time) - seconds(b.time))[0];
      return clean({
        id: folder.replace(/^\d+-/, ''), round: race.round, date: race.date, start: utc(race.date, race.time),
        gp: gp.name, cc: cc(gp.countryId), gpCountry: gp.countryId === race.grandPrixId, official: race.officialName,
        circuit: race.circuitId, circuitName: circuit.fullName, place: circuit.placeName, circuitCc: cc(circuit.countryId),
        laps: race.scheduledLaps || race.laps, distance: race.scheduledDistance || race.distance, length: race.courseLength, turns: race.turns,
        sprint: Boolean(race.sprintQualifyingFormat || race.sprintRaceDate || sprint.length),
        sessions: year >= currentSeason - 1 ? clean(Object.fromEntries(Object.entries(SESSIONS).map(([k, f]) => [k, utc(race[`${f}Date`], race[`${f}Time`])]))) : null,
        decider: race.driversChampionshipDecider, teamDecider: race.constructorsChampionshipDecider,
        results: results.length ? results.map(line) : null,
        quali: quali.length ? quali.map((r) => clean({ ...who(r), q1: r.q1, q2: r.q2, q3: r.q3, time: r.time, gap: r.gap })) : null,
        sprintResults: sprint.length ? sprint.map(line) : null,
        fastest: fast[0] ? clean({ d: fast[0].driverId, time: fast[0].time, lap: fast[0].lap }) : null,
        pole: grid[0] ? grid[0].driverId : null,
        dotd: dotd[0] ? clean({ d: dotd[0].driverId, pct: dotd[0].percentage }) : null,
        pit: stop ? clean({ d: stop.driverId, time: stop.time, lap: stop.lap }) : null,
        // Puntos acumulados tras la carrera (para la gráfica de evolución).
        after: year >= 1958 || results.length ? clean({
          d: pointsOf(at('driver-standings'), 'driverId'), t: pointsOf(at('constructor-standings'), 'constructorId'),
        }) : null,
      });
    });

    const table = (file, key) => (read(join(dir, `${file}.yml`)) || []).map((r) => {
      (key === 'driverId' ? people : squads).add(r[key]);
      return clean({ p: r.position, id: r[key], pts: r.points, e: key === 'constructorId' && r.engineManufacturerId !== r[key] ? engines[r.engineManufacturerId]?.name : null });
    });
    const driverTable = table('driver-standings', 'driverId');
    const teamTable = table('constructor-standings', 'constructorId');
    for (const r of driverTable) { const y = addYear(D(r.id), year); y.pos = r.p; y.points = r.pts; D(r.id).points += r.pts || 0; if (r.p === 1 && finished(year)) { D(r.id).titles += 1; y.champion = true; } }
    for (const r of teamTable) { const y = addYear(T(r.id), year); y.pos = y.pos ? Math.min(y.pos, r.p) : r.p; y.points += r.pts || 0; T(r.id).points += r.pts || 0; if (r.p === 1 && finished(year)) { T(r.id).titles += 1; y.champion = true; } }

    // Equipos inscritos con sus pilotos titulares, coche y motor.
    const entries = (read(join(dir, 'entrants.yml')) || []).flatMap((e) => (e.constructorId ? [e] : e.constructors || e.entries || []).map((x) => ({ ...x, entrantId: e.entrantId })));
    const lineup = year >= 2010 ? entries.map((e) => {
      const list = (e.drivers || []).filter((d) => !d.testDriver).map((d) => d.driverId);
      list.forEach((d) => people.add(d)); squads.add(e.constructorId);
      return clean({ t: e.constructorId, name: entrants[e.entrantId]?.name, chassis: chassis[e.chassisId]?.fullName, engine: power[e.engineId]?.fullName, d: list });
    }) : null;

    seasons[year] = clean({
      year, finished: finished(year), races, drivers: driverTable, teams: teamTable, lineup,
      people: Object.fromEntries([...people].filter(Boolean).map((id) => [id, clean({ n: drivers[id].name, a: drivers[id].abbreviation, c: cc(drivers[id].nationalityCountryId) })])),
      squads: Object.fromEntries([...squads].filter(Boolean).map((id) => [id, teams[id].name])),
    });
  }

  const totals = (t) => {
    const ys = Object.keys(t.years).map(Number).sort((a, b) => a - b);
    return { starts: t.starts, wins: t.wins, podiums: t.podiums, poles: t.poles, fastest: t.fastest, points: round2(t.points), titles: t.titles, sprintWins: t.sprintWins, laps: t.laps, best: t.best, first: ys[0], last: ys.at(-1) };
  };
  const career = (t) => Object.values(t.years).map((y) => clean({ ...y, points: round2(y.points), with: [...y.with] }));
  const current = seasons[currentSeason];
  const grid = new Map((current.lineup || []).flatMap((l) => l.d.map((d) => [d, l.t])));

  const driverList = Object.values(drivers).filter((d) => dTotals[d.id] || grid.has(d.id)).map((d) => {
    const t = totals(D(d.id));
    return clean({ id: d.id, name: d.name, abbr: d.abbreviation, num: d.permanentNumber, cc: cc(d.nationalityCountryId), born: d.dateOfBirth, died: d.dateOfDeath, place: d.placeOfBirth, placeCc: cc(d.countryOfBirthCountryId), team: grid.get(d.id), ...t });
  });
  const teamList = Object.values(teams).filter((c) => tTotals[c.id] || (current.lineup || []).some((l) => l.t === c.id)).map((c) => {
    const l = (current.lineup || []).find((x) => x.t === c.id);
    const line = (c.chronology || []).filter((x) => x.constructorId !== c.id).map((x) => clean({ id: x.constructorId, name: teams[x.constructorId].name, from: x.yearFrom, to: x.yearTo }));
    return clean({ id: c.id, name: c.name, full: c.fullName, cc: cc(c.countryId), now: Boolean(l), entrant: l?.name, chassis: l?.chassis, engine: l?.engine, drivers: l?.d, line: line.length ? line : null, ...totals(T(c.id)) });
  });
  const circuitList = Object.values(circuits).filter((c) => cTotals[c.id]).map((c) => {
    const t = cTotals[c.id];
    const layout = (c.layouts || []).find((l) => l.id === t.layout);
    return clean({
      id: c.id, name: c.name, full: c.fullName, place: c.placeName, cc: cc(c.countryId), type: c.type, dir: c.direction, lat: c.latitude, lon: c.longitude,
      length: layout?.length || c.length, turns: layout?.turns || c.turns, layouts: c.layouts?.length, path: pathOf(root, t.layout),
      races: t.races, first: t.first, last: t.races ? t.last : null, now: current.races.find((r) => r.circuit === c.id)?.id, laps: t.next.laps, distance: t.next.distance, winners: t.winners,
    });
  });

  const withResults = years.filter((y) => seasons[y].races.some((r) => r.results));
  return {
    index: { version: prop('version'), years, current: currentSeason, latest: withResults.at(-1) },
    seasons, drivers: driverList, teams: teamList, circuits: circuitList,
    careers: { drivers: Object.fromEntries(driverList.map((d) => [d.id, career(D(d.id))])), teams: Object.fromEntries(teamList.map((c) => [c.id, career(T(c.id))])) },
  };
};

const pointsOf = (rows, key) => {
  if (!rows.length) return null;
  const out = {};
  for (const r of rows) out[r[key]] = round2((out[r[key]] || 0) + (r.points || 0));
  return out;
};
/** «1:02.345» o «23.062» en segundos. */
export const seconds = (time) => String(time).split(':').reduce((total, part) => total * 60 + Number(part), 0);
