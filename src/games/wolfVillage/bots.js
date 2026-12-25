// Vecinos del ordenador para jugar en solitario. Cada uno solo usa lo que sabe: lo que ha descubierto de
// noche (`mind.know`), lo que se dice en el debate y lo que se vota (`mind.sus`: cuánto sospecha i de j).
// Nunca miran las cartas de los demás; la manada sí conoce a la manada.
import { act, alive, canVote, isWolf, needed, pick, rand, shuffle, targets, gamblerMust, apothecarySees, neighbour } from './engine.js';
import { isPackRole } from './roles.js';

export const VARIANTS = 3; // frases distintas por cada tipo de comentario

export const withBots = (state) => {
  const s = state;
  const n = s.players.length;
  s.mind = {
    sus: Array.from({ length: n }, () => Array.from({ length: n }, () => rand(s) * 0.8)),
    know: Array.from({ length: n }, () => ({})),
    claims: [], said: {}, heat: {}, seen: 0, voted: {},
  };
  s.players.forEach((p, i) => {
    if (p.role === 'trusted') s.players.forEach((_, j) => { if (j !== i) s.mind.know[j][i] = 'good'; });
  });
  return s;
};

const chance = (s, p) => rand(s) < p;
const best = (s, list, score) => {
  let top = -Infinity;
  let out = [];
  list.forEach((i) => {
    const v = score(i);
    if (v > top + 1e-9) { top = v; out = [i]; } else if (Math.abs(v - top) < 1e-9) out.push(i);
  });
  return out.length ? pick(s, out) : null;
};
const learn = (s, i, j, what) => { if (i !== j) s.mind.know[i][j] = what; };
const add = (s, i, j, v) => { if (i !== j) s.mind.sus[i][j] = Math.max(-6, Math.min(9, s.mind.sus[i][j] + v)); };
const trust = (s, i, x) => {
  const k = s.mind.know[i][x];
  if (k === 'wolf') return -0.3;
  if (k === 'good') return 1.4;
  return Math.max(0.1, Math.min(1.2, 1 - s.mind.sus[i][x] / 6));
};
const suspicion = (s, i, j) => {
  const k = s.mind.know[i][j];
  if (s.players[i].lover === j) return -100;
  return s.mind.sus[i][j] + (k === 'wolf' ? 50 : k === 'good' ? -50 : 0);
};
const packmate = (s, i, j) => isWolf(s.players[i]) && isWolf(s.players[j]);

// ---- Aprender de lo que pasa ---------------------------------------------------------------------
/** Cuando se destapa una carta, todos repasan quién la acusó, la defendió o la votó. */
const learnFromDeaths = (s) => {
  const m = s.mind;
  for (; m.seen < s.log.length; m.seen++) {
    const { seat, role, cause } = s.log[m.seen];
    if (!role) continue;
    const wolf = isPackRole(role);
    m.claims.forEach((c) => {
      if (c.seat === seat && c.wolf !== wolf && !['orphan', 'halfWolf'].includes(role)) s.players.forEach((_, i) => learn(s, i, c.by, 'wolf'));
      if (c.by === seat && role === 'seer') s.players.forEach((_, i) => learn(s, i, c.seat, c.wolf ? 'wolf' : 'good'));
      if (c.by !== seat && role === 'seer') s.players.forEach((_, i) => add(s, i, c.by, 5));
    });
    if (cause === 'vote') {
      Object.entries(m.voted).forEach(([v, target]) => {
        if (target !== seat) { if (wolf) s.players.forEach((_, i) => add(s, i, Number(v), 0.4)); return; }
        s.players.forEach((_, i) => add(s, i, Number(v), wolf ? -1.2 : 0.5));
      });
    }
    (m.said[seat] || []).forEach(({ by, kind }) => s.players.forEach((_, i) => {
      if (kind === 'accuse') add(s, i, by, wolf ? -1 : 0.4);
      if (kind === 'vouch') add(s, i, by, wolf ? 1.8 : -0.3);
    }));
  }
};

// ---- Debate ----------------------------------------------------------------------------------------
/** Un comentario del debate y cómo cambia lo que piensan los demás. También sirve para los del jugador. */
export const hear = (s, line) => {
  const { seat, kind, target } = line;
  const m = s.mind;
  s.talk.push({ ...line, v: Math.floor(rand(s) * VARIANTS) });
  if (target === undefined) return;
  (m.said[target] ||= []).push({ by: seat, kind });
  if (kind === 'accuse' || kind === 'seerWolf') m.heat[target] = (m.heat[target] || 0) + (kind === 'seerWolf' ? 3 : 1);
  const claim = kind === 'seerWolf' || kind === 'seerGood';
  const rivals = claim ? new Set(m.claims.map((c) => c.by).filter((b) => b !== seat)).size : 0;
  if (claim) m.claims.push({ by: seat, seat: target, wolf: kind === 'seerWolf' });
  s.players.forEach((p, i) => {
    if (i === seat || !p.alive) return;
    const t = trust(s, i, seat);
    if (claim) {
      if (p.role === 'seer') { learn(s, i, seat, 'wolf'); return; }
      if (i === target) {
        if (kind === 'seerWolf' && !isWolf(p)) learn(s, i, seat, 'wolf');
        else if (kind === 'seerGood') add(s, i, seat, -1);
        return;
      }
      add(s, i, target, (kind === 'seerWolf' ? 4.5 : -3) * t * (rivals ? 0.5 : 1));
      add(s, i, seat, rivals ? 1 : -1.5);
      return;
    }
    if (kind === 'accuse') add(s, i, target === i ? seat : target, target === i ? 1 : 0.7 * t);
    if (kind === 'vouch') add(s, i, target, -0.6 * t);
  });
};

const speech = (s, seat) => {
  const p = s.players[seat];
  const m = s.mind;
  const live = alive(s).filter((j) => j !== seat);
  const wolf = isWolf(p);
  if (p.role === 'seer') {
    const told = new Set(m.claims.filter((c) => c.by === seat).map((c) => c.seat));
    const known = Object.keys(m.know[seat]).map(Number).filter((j) => s.players[j].alive && !told.has(j) && (p.looked || []).includes(j));
    const found = known.find((j) => m.know[seat][j] === 'wolf' && p.lover !== j);
    if (found !== undefined && chance(s, 0.85)) return { seat, kind: 'seerWolf', target: found };
    const good = known.find((j) => m.know[seat][j] === 'good');
    if (good !== undefined && (m.claims.length || s.night > 1) && chance(s, 0.4)) return { seat, kind: 'seerGood', target: good };
  }
  const prey = live.filter((j) => !packmate(s, seat, j) && p.lover !== j);
  if (wolf && !m.claims.some((c) => c.by === seat) && prey.length && s.night > 0
    && chance(s, m.claims.length ? 0.12 : 0.05)) return { seat, kind: 'seerWolf', target: pick(s, prey) };
  const top = best(s, wolf ? prey : live, (j) => (wolf ? (m.heat[j] || 0) + rand(s) * 1.5 : suspicion(s, seat, j) + rand(s) * 0.6));
  const accused = m.heat[seat] || 0;
  if (accused && chance(s, 0.5)) return { seat, kind: 'deny' };
  if (top !== null && (wolf ? chance(s, 0.6) : suspicion(s, seat, top) > 1.1 || chance(s, 0.3))) return { seat, kind: 'accuse', target: top };
  const friend = best(s, live, (j) => (packmate(s, seat, j) ? rand(s) * 0.7 : -suspicion(s, seat, j)));
  if (friend !== null && chance(s, 0.35)) return { seat, kind: 'vouch', target: friend };
  return { seat, kind: chance(s, 0.5) ? 'unsure' : 'quiet' };
};

const openDebate = (s) => {
  s.talk = [];
  s.mind.heat = {};
  s.spoke = false;
  if (s.bark) {
    alive(s).filter((i) => s.players[i].role === 'shepherd' || s.players[i].acting === 'shepherd').forEach((b) => [1, -1].forEach((d) => {
      const j = neighbour(s, b, d);
      if (j !== null) s.players.forEach((_, i) => add(s, i, j, s.players[b].role === 'shepherd' && i === b ? 2 : 0.3));
    }));
  }
  const crowd = shuffle(s, alive(s).filter((i) => !s.players[i].human));
  crowd.slice(0, Math.max(3, Math.ceil(crowd.length * 0.7))).forEach((i) => hear(s, speech(s, i)));
};

/** El jugador habla y algún vecino responde. Devuelve un estado nuevo. */
export const humanSpeaks = (state, line) => {
  const s = JSON.parse(JSON.stringify(state));
  hear(s, line);
  s.spoke = true;
  const crowd = alive(s).filter((i) => !s.players[i].human);
  const first = line.target !== undefined && crowd.includes(line.target) ? [line.target] : [];
  if (first.length && line.kind !== 'vouch' && line.kind !== 'seerGood') hear(s, { seat: first[0], kind: 'deny' });
  shuffle(s, crowd.filter((i) => !first.includes(i))).slice(0, 2).forEach((i) => hear(s, speech(s, i)));
  return s;
};

// ---- Votar -------------------------------------------------------------------------------------------
const voteOf = (s, i) => {
  const p = s.players[i];
  const list = alive(s).filter((j) => j !== i && p.lover !== j);
  if (!list.length) return null;
  const heat = s.mind.heat;
  if (isWolf(p)) {
    const bus = list.filter((j) => packmate(s, i, j) && (heat[j] || 0) >= 3);
    if (bus.length && chance(s, 0.4)) return pick(s, bus);
    const prey = list.filter((j) => !packmate(s, i, j));
    if (prey.length) return best(s, prey, (j) => (heat[j] || 0) + rand(s));
  }
  return best(s, list, (j) => suspicion(s, i, j) + (heat[j] || 0) * 0.35 + rand(s) * 0.5);
};
/** Votos de todos; `mine` es el del jugador (undefined si no vota). */
const ballots = (s, mine) => {
  const votes = {};
  const election = s.step.id === 'election';
  canVote(s).forEach((i) => {
    const p = s.players[i];
    if (p.human) votes[i] = mine ?? null;
    else if (election) votes[i] = best(s, alive(s), (j) => (packmate(s, i, j) ? 0.6 : 0) - suspicion(s, i, j) + (i === j ? 0.2 : 0) + rand(s) * 1.5);
    else votes[i] = voteOf(s, i);
  });
  return votes;
};

// ---- De noche ----------------------------------------------------------------------------------------
const decide = (s) => {
  const { id, seats = [] } = s.step;
  const me = seats[0];
  const p = s.players[me];
  const ok = targets(s);
  const m = s.mind;
  const hot = (list) => best(s, list, (j) => suspicion(s, me, j) + rand(s) * 0.3);
  const unknown = ok.filter((j) => !m.know[me]?.[j]);
  const bite = () => best(s, ok, (j) => {
    const q = s.players[j];
    let v = rand(s) * 2;
    if (q.human && s.night === 1) v -= 3; // que nadie se quede sin jugar la primera noche
    if (m.claims.some((c) => c.by === j)) v += 2.5;
    if (m.know[me][j] === 'good') v += 0.5;
    if (s.mayor === j) v += 0.6;
    if (seats.some((w) => s.players[w].lover === j)) v -= 50;
    return v - (m.heat[j] || 0) * 0.3;
  });
  switch (id) {
    case 'gambler': {
      const i = s.extras.findIndex((r) => r !== 'villager');
      return { card: i >= 0 ? i : gamblerMust(s) ? 0 : null };
    }
    case 'puppeteer': return { role: pick(s, s.stage) };
    case 'matchmaker': { const [a, b] = shuffle(s, ok); return { targets: [a, b] }; }
    case 'seer': return { target: hot(unknown.length ? unknown : ok) };
    case 'tracker': return { target: pick(s, ok) };
    case 'crier': return { use: s.night > 1 && chance(s, 0.35) };
    case 'orphan': return { target: pick(s, ok) };
    case 'halfWolf': return { wolf: chance(s, 0.5) };
    case 'gossip': return { target: hot(ok) };
    case 'guardian': return { target: best(s, ok, (j) => (m.claims.some((c) => c.by === j) ? 1.5 : 0) - suspicion(s, me, j) * 0.2 + rand(s) * 1.5) };
    case 'wolves': case 'greedyWolf': return { target: bite() };
    case 'watchman': return { peek: chance(s, 0.35) };
    case 'loneWolf': return { target: chance(s, 0.6) ? pick(s, ok) : null };
    case 'alphaWolf': return { infect: chance(s, 0.5) };
    case 'apothecary': {
      const seen = apothecarySees(s);
      const save = p.heal && seen.length ? (seen.includes(me) ? me : pick(s, seen)) : null;
      const heal = save !== null && (save === me || chance(s, 0.6)) ? save : null;
      const foe = hot(ok);
      const sure = foe !== null && suspicion(s, me, foe) > 4;
      return { heal, poison: p.poison && sure && chance(s, 0.7) ? foe : null };
    }
    case 'fiddler': return { targets: shuffle(s, ok).slice(0, needed(s)) };
    case 'heiress': return { take: chance(s, 0.3) };
    case 'hunter': return { target: isWolf(p) && ok.some((j) => !isWolf(s.players[j])) ? pick(s, ok.filter((j) => !isWolf(s.players[j]))) : hot(ok) };
    case 'heir': return { target: best(s, ok, (j) => (packmate(s, me, j) ? 3 : 0) - suspicion(s, me, j)) };
    case 'unlucky': { const calm = ok.filter((j) => suspicion(s, me, j) < 2); return { targets: calm.length ? calm : ok }; }
    default: return {};
  }
};

/** Lo que aprende quien acaba de descubrir algo de noche (también el jugador, sin efecto en los demás). */
const remember = (s) => {
  const { id, seats, result } = s.step;
  const me = seats?.[0];
  if (id === 'seer' && result) {
    learn(s, me, result.target, isPackRole(result.role) ? 'wolf' : 'good');
    (s.players[me].looked ||= []).push(result.target);
  }
  if (id === 'tracker' && result) result.group.forEach((j) => (result.yes ? add(s, me, j, 1.5) : learn(s, me, j, 'good')));
  if (id === 'watchman' && result?.pair) result.pair.forEach((j) => add(s, me, j, 1.6));
  if (id === 'twins' || id === 'triplets') seats.forEach((i) => seats.forEach((j) => learn(s, i, j, 'good')));
};

const PAUSES = ['deal', 'nightfall', 'dawn', 'news', 'look', 'debate', 'voteResult', 'over'];
const mine = (s) => (s.step.seats || []).some((i) => s.players[i].human);

/** Juega por los vecinos hasta que haga falta el jugador o haya algo que enseñar. */
export const run = (state) => {
  let s = state;
  for (let guard = 0; guard < 400; guard++) {
    const { id } = s.step;
    if (s.log.length > s.mind.seen) learnFromDeaths(s);
    if (id === 'debate' && s.debated !== s.step.uid) { openDebate(s); s.debated = s.step.uid; return s; }
    if (PAUSES.includes(id) || mine(s)) return s;
    if (id === 'vote' || id === 'election') {
      if (canVote(s).some((i) => s.players[i].human)) return s;
      s = cast(s);
    } else {
      const move = decide(s);
      if (id === 'twins' || id === 'triplets') remember(s);
      s = act(s, move);
      if (s.step.result) { remember(s); s = act(s); }
    }
  }
  return s;
};

const cast = (state, vote) => {
  const s = JSON.parse(JSON.stringify(state));
  const votes = ballots(s, vote);
  if (s.step.id === 'vote') s.mind.voted = votes;
  return act(s, { votes });
};

/** Acción del jugador (o «Continuar») y, después, todo lo que hagan los vecinos. */
export const play = (state, action = {}) => {
  const { id } = state.step;
  let s;
  if (id === 'vote' || id === 'election') s = cast(state, action.target);
  else {
    s = act(state, action);
    if (s.step.result && !state.step.result) { // que el jugador lo lea
      const { target, role } = s.step.result;
      if (role) (s.notes ||= {})[target] = role; // cartas que ya conoce: se marcan en el corro
      return s;
    }
  }
  return run(s);
};

/** Pista de la manada para un jugador lobo: a quién mordería cada compañero. */
export const packAdvice = (state) => {
  const s = JSON.parse(JSON.stringify(state));
  return s.step.seats.filter((i) => !s.players[i].human).map((i) => ({ seat: i, target: decide({ ...s, step: { ...s.step, seats: [i] } }).target }));
};

/** Termina la partida sola (cuando el jugador ya no está). */
export const finish = (state) => {
  let s = state;
  for (let guard = 0; guard < 2000 && s.step.id !== 'over'; guard++) s = play(s);
  return s;
};
