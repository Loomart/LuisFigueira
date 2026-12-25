// Reglas puras de «La aldea de los lobos». El estado es JSON (se guarda para «seguir donde lo dejé»).
// La partida es una cola de pasos: `s.step` es el paso actual (de noche, el turno de un personaje; de día,
// amanecer, debate, votación…). `act(s, acción)` lo resuelve y pasa al siguiente. Si el personaje descubre
// algo, queda en `s.step.result` y el siguiente `act(s)` pasa al paso que viene.
// Guía de reglas y decisiones: GAME.md.
import { ACTOR_POOL, ROLES, isPackRole } from './roles.js';

const NIGHT = [
  'thief', 'actor', 'cupid', 'seer', 'fox', 'judge', 'sisters', 'brothers', 'wildChild', 'dogWolf', 'raven',
  'protector', 'wolves', 'littleGirl', 'whiteWolf', 'fatherWolf', 'bigWolf', 'witch', 'piper',
];
/** Solo se llaman una vez (la primera noche, o cuando la Sirvienta hereda la carta). */
const ONCE = ['cupid', 'sisters', 'brothers', 'wildChild', 'dogWolf'];
/** Pasos públicos: no los decide ningún personaje, basta con «Continuar». */
export const PUBLIC_STEPS = ['deal', 'nightfall', 'dawn', 'news', 'look', 'debate', 'voteResult', 'over'];
const GIRL_RISK = 0.25;

export const rand = (s) => {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const pick = (s, list) => list[Math.floor(rand(s) * list.length)];
export const shuffle = (s, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const isWolf = (p) => isPackRole(p.role) || p.infected || p.turned;
export const alive = (s) => s.players.map((p, i) => (p.alive ? i : -1)).filter((i) => i >= 0);
const others = (s, seat) => alive(s).filter((i) => i !== seat);
const wolves = (s) => alive(s).filter((i) => isWolf(s.players[i]));
const lambs = (s) => alive(s).filter((i) => !isWolf(s.players[i]));
/** Si la aldea mata al Anciano, los personajes de la aldea se quedan sin poderes. */
export const hasPower = (s, p) => !(s.powersLost && ROLES[p.role].side === 'village');
const holder = (s, role) => s.players.findIndex((p) => p.alive && hasPower(s, p) && p.role === role);
/** Quien tiene el poder pasivo de `role`, sea por su carta o porque lo interpreta el Comediante. */
const passive = (s, p, role) => (p.role === role && hasPower(s, p)) || (p.role === 'actor' && p.acting === role);

/** Vecino vivo más cercano: dir 1 = a la izquierda (siguiente asiento), -1 = a la derecha. */
export const neighbour = (s, seat, dir, ok = () => true) => {
  const n = s.players.length;
  for (let k = 1; k < n; k++) {
    const i = (((seat + dir * k) % n) + n) % n;
    if (s.players[i].alive && ok(s.players[i])) return i;
  }
  return null;
};

const freshPowers = () => ({ model: null, turned: false, foxLost: false, infectUsed: false, judgeUsed: false, heal: 1, poison: 1, guarded: null, elderHit: false, revealed: false, acting: null, done: false });

export const newGame = ({ mode, players, deck, seed = Date.now() }) => {
  const s = {
    mode, deck: [...deck], rng: seed >>> 0, night: 0, players: [], extras: [], stage: [], queue: [], step: null, uid: 0,
    sheriff: null, sheriffChosen: false, powersLost: false, wolfDied: false, sick: null, angelWin: false,
    ravenOn: null, voters: null, votersNext: null, judgeCall: false, tonight: {}, fresh: [], pending: [], log: [],
    result: null, winner: null, bear: false, loversMade: false, secondVote: false,
  };
  const cards = deck.includes('thief') ? [...deck, 'villager', 'villager'] : [...deck];
  const n = players.length;
  let dealt;
  do {
    dealt = shuffle(s, cards);
    // El Ladrón y al menos un lobo tienen que estar en juego, y las familias, completas.
  } while (!dealt.slice(0, n).some(isPackRole) || dealt.slice(n).some((r) => r === 'thief' || ROLES[r].copies));
  s.players = players.map((p, i) => ({
    ...p, role: dealt[i], first: dealt[i], alive: true, infected: false, lover: null, charmed: false, group: 0, news: false, ...freshPowers(),
  }));
  s.extras = dealt.slice(n);
  if (deck.includes('sectarian')) shuffle(s, s.players.map((_, i) => i)).forEach((seat, k) => { s.players[seat].group = 1 + (k % 2); });
  if (deck.includes('actor')) s.stage = shuffle(s, ACTOR_POOL.filter((r) => !deck.includes(r))).slice(0, 3);
  // Con el Ángel, la partida empieza con un debate y una votación antes de la primera noche.
  s.queue = ['deal', ...(deck.includes('angel') ? ['debate', 'vote'] : ['night'])];
  return next(s);
};

const giveRole = (p, role) => { Object.assign(p, freshPowers(), { role }); };

// ---- Muertes -----------------------------------------------------------------------------------
const kill = (s, seat, cause, hidden = false) => {
  const p = s.players[seat];
  if (!p.alive) return;
  p.alive = false;
  p.cause = cause;
  const entry = { seat, role: hidden ? null : p.role, cause, night: s.night };
  s.fresh.push(entry);
  s.log.push(entry);
  if (isWolf(p)) s.wolfDied = true;
  if (p.role === 'angel' && !hidden && ((s.night === 0 && cause === 'vote') || (s.night === 1 && cause === 'wolves'))) s.angelWin = true;
  if (!hidden) {
    if (cause !== 'poison' && passive(s, p, 'hunter')) s.pending.push({ id: 'hunter', seats: [seat] });
    if (p.role === 'knight' && cause === 'wolves' && hasPower(s, p)) s.sick = neighbour(s, seat, 1, isWolf);
    if (p.role === 'elder' && ['vote', 'poison', 'hunter'].includes(cause)) s.powersLost = true;
  }
  if (s.sheriff === seat) s.pending.push({ id: 'heir', seats: [seat] });
  s.players.forEach((q) => { if (q.alive && q.role === 'wildChild' && q.model === seat && !q.turned) { q.turned = true; q.news = true; } });
  if (p.lover !== null) kill(s, p.lover, 'grief');
};

const resolveNight = (s) => {
  const t = s.tonight;
  const sick = s.sick;
  s.sick = null;
  const bite = (seat, second) => {
    if (seat === null || seat === undefined) return;
    const p = s.players[seat];
    if (!p.alive) return;
    const caught = !second && t.girlCaught;
    if (!caught && t.guarded === seat) { if (!t.infect || second) return; }
    if (t.infect && !second && !(p.role === 'elder' && !p.elderHit && hasPower(s, p))) { p.infected = true; p.news = true; return; }
    if (t.healed === seat) return;
    if (p.role === 'elder' && !p.elderHit && hasPower(s, p)) { p.elderHit = true; return; }
    kill(s, seat, 'wolves');
  };
  bite(t.victim, false);
  bite(t.second, true);
  if (t.white !== undefined && t.white !== null) kill(s, t.white, 'white');
  if (t.poisoned !== undefined && t.poisoned !== null) kill(s, t.poisoned, 'poison');
  if (sick !== null) kill(s, sick, 'sick');
  const bears = alive(s).filter((i) => passive(s, s.players[i], 'bearTamer'));
  s.bear = bears.some((i) => s.players[i].infected || [1, -1].some((d) => { const k = neighbour(s, i, d); return k !== null && isWolf(s.players[k]); }));
};

// ---- Quién gana --------------------------------------------------------------------------------
export const winnerOf = (s) => {
  const live = alive(s);
  if (s.angelWin) return 'angel';
  if (!live.length) return 'nobody';
  const P = s.players;
  if (live.length === 2 && P[live[0]].lover === live[1] && isWolf(P[live[0]]) !== isWolf(P[live[1]])) return 'lovers';
  const piper = live.find((i) => P[i].role === 'piper' && !P[i].infected);
  if (piper !== undefined && live.every((i) => i === piper || P[i].charmed)) return 'piper';
  const sect = live.find((i) => P[i].role === 'sectarian' && !P[i].infected);
  if (sect !== undefined && live.every((i) => P[i].group === P[sect].group)) return 'sectarian';
  if (live.length === 1 && P[live[0]].role === 'whiteWolf') return 'whiteWolf';
  const pack = live.filter((i) => isWolf(P[i]));
  if (!pack.length) return 'village';
  if (pack.length === live.length && !live.some((i) => P[i].role === 'whiteWolf')) return 'wolves';
  return null;
};

/** Asientos que ganan con el resultado `w`. */
export const winnersOf = (s, w = s.winner) => s.players.map((p, i) => i).filter((i) => {
  const p = s.players[i];
  const split = p.lover !== null && isWolf(p) !== isWolf(s.players[p.lover]);
  if (w === 'lovers') return p.alive;
  if (['angel', 'piper', 'sectarian', 'whiteWolf'].includes(w)) return p.role === w && (p.alive || w === 'angel') && (!p.infected || w === 'whiteWolf');
  if (w === 'nobody' || split) return false;
  if (w === 'wolves') return isWolf(p) && p.role !== 'whiteWolf';
  return !isWolf(p) && !['piper', 'sectarian'].includes(p.role);
});

// ---- Cola de pasos -----------------------------------------------------------------------------
const nightStep = (s, id) => {
  const group = s.mode === 'group';
  if (id === 'wolves') return lambs(s).length ? { id, seats: wolves(s) } : null;
  if (id === 'thief' && s.night !== 1) return null;
  const seat = holder(s, id);
  if (seat < 0) {
    // Carta que se quedó en el centro: en grupo se llama igual, para que nadie sepa que no la tiene nadie.
    const silent = s.extras.includes(id) && !(s.powersLost && ROLES[id].side === 'village')
      && (!ONCE.includes(id) || s.night === 1) && (id !== 'whiteWolf' || s.night % 2 === 0);
    return group && silent ? { id, seats: [], ghost: true } : null;
  }
  const p = s.players[seat];
  if (ONCE.includes(id)) {
    if (p.done || (id === 'cupid' && s.loversMade)) return null;
    p.done = true;
    if (id === 'sisters' || id === 'brothers') {
      const kin = alive(s).filter((i) => s.players[i].role === id);
      kin.forEach((i) => { s.players[i].done = true; });
      return { id, seats: kin };
    }
    return { id, seats: [seat] };
  }
  if (id === 'whiteWolf' && s.night % 2) return null;
  const nothing = {
    actor: !s.stage.length,
    fox: p.foxLost,
    judge: p.judgeUsed,
    whiteWolf: wolves(s).length < 2,
    fatherWolf: p.infectUsed || s.tonight.victim === undefined || s.tonight.girlCaught,
    bigWolf: s.wolfDied || lambs(s).filter((i) => i !== s.tonight.victim).length === 0,
    witch: !p.heal && !p.poison,
    piper: !others(s, seat).some((i) => !s.players[i].charmed),
  }[id];
  if (nothing) return group ? { id, seats: [seat], spent: true } : null;
  return { id, seats: [seat] };
};

const lookNeeded = (s) => (s.mode === 'solo'
  ? s.players.some((p) => p.human && p.alive && p.news)
  : (s.night === 1 && s.deck.includes('cupid')) || s.deck.includes('fatherWolf') || s.deck.includes('piper'));

/** Asientos que pueden votar hoy. */
export const canVote = (s) => alive(s).filter((i) => !s.players[i].revealed && (!s.voters || s.voters.includes(i)));

const dayQueue = ['pending', 'check', 'look', 'election', 'debate', 'vote'];

const next = (s) => {
  s.step = null;
  while (!s.step) {
    const id = s.queue.shift();
    let step = null;
    if (id === 'night') {
      s.night++;
      s.tonight = {};
      s.ravenOn = null;
      s.judgeCall = false;
      s.bear = false;
      s.players.forEach((p) => { p.acting = null; });
      s.queue = ['nightfall', ...NIGHT, 'resolve'];
    } else if (id === 'resolve') {
      resolveNight(s);
      s.voters = s.votersNext;
      s.votersNext = null;
      s.queue = ['dawn', ...dayQueue];
    } else if (id === 'dawn') {
      step = { id, deaths: s.fresh, bear: s.bear };
      s.fresh = [];
    } else if (id === 'pending') {
      if (s.fresh.length) {
        step = { id: 'news', deaths: s.fresh };
        s.fresh = [];
      } else if (s.pending.length) step = s.pending.shift();
      // Nadie a quien disparar o a quien dejar la insignia.
      if (step?.id === 'heir' || step?.id === 'hunter') {
        if (!alive(s).length) { if (step.id === 'heir') s.sheriff = null; step = null; }
      }
      if (step || s.pending.length || s.fresh.length) s.queue.unshift('pending');
    } else if (id === 'check') {
      s.winner = winnerOf(s);
      if (s.winner) step = { id: 'over' };
    } else if (id === 'look') {
      if (lookNeeded(s)) step = { id };
    } else if (id === 'election') {
      if (!s.sheriffChosen) { s.sheriffChosen = true; step = { id }; }
    } else if (id === 'vote') {
      if (canVote(s).length) step = { id, second: s.secondVote };
      else s.queue = ['night'];
    } else if (id === 'execute') {
      const seat = s.result.seat;
      const servant = holder(s, 'servant');
      if (!s.result.asked && servant >= 0 && servant !== seat && s.players[servant].lover === null) {
        s.result.asked = true;
        s.queue.unshift('execute');
        step = { id: 'servant', seats: [servant], target: seat };
      } else execute(s, seat);
    } else if (id === 'afterVote') {
      if (s.judgeCall) {
        s.judgeCall = false;
        s.secondVote = true;
        s.queue = ['vote'];
      } else { s.secondVote = false; s.queue = ['night']; }
    } else if (NIGHT.includes(id)) step = nightStep(s, id);
    else step = { id };
    if (step) { s.uid++; s.step = { ...step, uid: s.uid }; }
  }
  return s;
};

const execute = (s, seat) => {
  const p = s.players[seat];
  if (p.role === 'fool' && !p.revealed && hasPower(s, p)) {
    p.revealed = true;
    if (s.sheriff === seat) s.sheriff = null;
    s.fresh.push({ seat, role: 'fool', spared: true });
    return;
  }
  kill(s, seat, 'vote');
};

const settleVote = (s, seat) => {
  // Empate: paga el Chivo expiatorio, si está; si no, no se expulsa a nadie.
  const tie = seat === null;
  const goat = tie ? holder(s, 'scapegoat') : -1;
  s.queue = ['voteResult', ...(tie ? [] : ['execute']), 'pending', 'check', 'afterVote'];
  if (goat >= 0) {
    kill(s, goat, 'scapegoat');
    s.pending.push({ id: 'scapegoat', seats: [goat] });
  }
  s.result = { ...s.result, seat, tie, goat: goat >= 0 ? goat : null, asked: false };
};

// ---- A quién se puede elegir ---------------------------------------------------------------------
/** Asientos entre los que elige el paso actual. */
export const targets = (s) => {
  const { id, seats = [] } = s.step;
  const me = seats[0];
  const P = s.players;
  switch (id) {
    case 'cupid': case 'fox': case 'election': case 'debate': case 'heir': case 'hunter': case 'scapegoat': return alive(s);
    case 'vote': return alive(s);
    case 'seer': case 'wildChild': case 'raven': return others(s, me);
    case 'protector': return alive(s).filter((i) => i !== P[me]?.guarded);
    case 'wolves': return lambs(s);
    case 'bigWolf': return lambs(s).filter((i) => i !== s.tonight.victim);
    case 'whiteWolf': return wolves(s).filter((i) => i !== me);
    case 'witch': return others(s, me);
    case 'piper': return others(s, me).filter((i) => !P[i].charmed);
    default: return [];
  }
};
/** Cuántos hay que elegir en el paso actual. */
export const needed = (s) => (s.step.id === 'cupid' ? 2 : s.step.id === 'piper' ? Math.min(2, targets(s).length) : 1);

/** Víctimas que ve la Bruja (nadie si estaba protegida o la han infectado). */
export const witchSees = (s) => {
  const t = s.tonight;
  const list = [];
  if (t.victim !== undefined && !t.infect && (t.girlCaught || t.guarded !== t.victim)) list.push(t.victim);
  if (t.second !== undefined && t.second !== null && t.guarded !== t.second) list.push(t.second);
  return list;
};

/** El Ladrón está obligado a cambiar si las dos cartas del centro son lobos. */
export const thiefMust = (s) => s.extras.length === 2 && s.extras.every(isPackRole);

export const foxGroup = (s, center) => [...new Set([neighbour(s, center, -1), center, neighbour(s, center, 1)].filter((i) => i !== null))];

/** Recuento de una votación con votos { asiento: elegido|null }. */
export const tally = (s, votes) => {
  const count = {};
  canVote(s).forEach((i) => {
    const v = votes[i];
    if (v === null || v === undefined || !s.players[v]?.alive) return;
    count[v] = (count[v] || 0) + (s.sheriff === i ? 2 : 1);
  });
  if (s.ravenOn !== null && s.players[s.ravenOn].alive && !s.secondVote) count[s.ravenOn] = (count[s.ravenOn] || 0) + 2;
  const top = Math.max(0, ...Object.values(count));
  const first = Object.keys(count).filter((k) => count[k] === top).map(Number);
  return { count, first };
};

const clone = (s) => JSON.parse(JSON.stringify(s));
const bad = (msg) => { throw new Error(`wolfVillage: ${msg}`); };

/** Resuelve el paso actual. Lanza un error si la acción no vale. */
export const act = (state, a = {}) => {
  const s = clone(state);
  const st = s.step;
  if (st.result) return next(s);
  if (st.ghost || st.spent || PUBLIC_STEPS.includes(st.id)) {
    if (st.id === 'over') return s;
    if (st.id === 'look') s.players.forEach((p) => { p.news = false; });
    return next(s);
  }
  const seat = st.seats?.[0];
  const me = s.players[seat];
  const ok = targets(s);
  const need = (t) => { if (!ok.includes(t)) bad(`${st.id} no puede elegir ${t}`); return t; };
  const show = (result) => { st.result = result; return s; };
  const t = s.tonight;
  switch (st.id) {
    case 'thief': {
      if (a.card === null || a.card === undefined) { if (thiefMust(s)) bad('el Ladrón tiene que cambiar'); return next(s); }
      const role = s.extras[a.card] ?? bad('no hay esa carta');
      s.extras[a.card] = 'thief';
      giveRole(me, role);
      return next(s);
    }
    case 'actor': {
      if (!a.role) return next(s);
      if (!s.stage.includes(a.role)) bad('ese papel no está en escena');
      s.stage = s.stage.filter((r) => r !== a.role);
      me.acting = a.role;
      if (['hunter', 'bearTamer'].includes(a.role)) return next(s);
      // Interpreta el papel ahora mismo, en su propio turno.
      me.guarded = null;
      s.uid++;
      s.step = { id: a.role, seats: [seat], sub: true, uid: s.uid };
      return s;
    }
    case 'cupid': {
      const [x, y] = a.targets || [];
      if (need(x) === need(y)) bad('Cupido elige a dos');
      s.players[x].lover = y;
      s.players[y].lover = x;
      s.players[x].news = true;
      s.players[y].news = true;
      s.loversMade = true;
      return next(s);
    }
    case 'seer': return show({ target: need(a.target), role: s.players[a.target].role });
    case 'fox': {
      if (a.target === null || a.target === undefined) return next(s);
      const group = foxGroup(s, need(a.target));
      const yes = group.some((i) => isWolf(s.players[i]));
      if (!yes && !st.sub) me.foxLost = true;
      return show({ group, yes });
    }
    case 'judge': if (a.use) { me.judgeUsed = true; s.judgeCall = true; } return next(s);
    case 'sisters': case 'brothers': return next(s);
    case 'wildChild': me.model = need(a.target); return next(s);
    case 'dogWolf': me.turned = !!a.wolf; return next(s);
    case 'raven': s.ravenOn = a.target === null || a.target === undefined ? s.ravenOn : need(a.target); return next(s);
    case 'protector': t.guarded = need(a.target); me.guarded = a.target; return next(s);
    case 'wolves': t.victim = need(a.target); return next(s);
    case 'littleGirl': {
      if (!a.peek) return next(s);
      if (t.victim !== undefined && !st.sub && rand(s) < GIRL_RISK) {
        t.girlCaught = true;
        t.victim = seat;
        return show({ caught: true });
      }
      const pack = wolves(s).filter((i) => i !== seat);
      const calm = lambs(s).filter((i) => i !== seat);
      return show({ pair: shuffle(s, [...(pack.length ? [pick(s, pack)] : []), ...(calm.length ? [pick(s, calm)] : [])]) });
    }
    case 'whiteWolf': t.white = a.target === null || a.target === undefined ? null : need(a.target); return next(s);
    case 'fatherWolf': if (a.infect) { t.infect = true; me.infectUsed = true; } return next(s);
    case 'bigWolf': t.second = need(a.target); return next(s);
    case 'witch': {
      if (a.heal !== null && a.heal !== undefined) {
        if (!me.heal || !witchSees(s).includes(a.heal)) bad('no puede curar');
        me.heal = 0;
        t.healed = a.heal;
      }
      if (a.poison !== null && a.poison !== undefined) {
        if (!me.poison) bad('no le queda veneno');
        me.poison = 0;
        t.poisoned = need(a.poison);
      }
      return next(s);
    }
    case 'piper': {
      const list = [...new Set(a.targets || [])];
      if (list.length !== needed(s)) bad('el Flautista elige a dos');
      list.forEach((i) => { s.players[need(i)].charmed = true; });
      s.players.forEach((p) => { if (p.charmed && p.alive) p.news = true; });
      return next(s);
    }
    case 'election': {
      if (a.votes) {
        const { first } = tally({ ...s, ravenOn: null }, a.votes);
        s.sheriff = first.length ? pick(s, first) : pick(s, alive(s));
      } else s.sheriff = need(a.target);
      return next(s);
    }
    case 'vote': {
      if (a.votes) {
        const { count, first } = tally(s, a.votes);
        s.result = { votes: a.votes, count };
        settleVote(s, first.length === 1 ? first[0] : null);
      } else {
        s.result = {};
        settleVote(s, a.tie ? null : need(a.target));
      }
      return next(s);
    }
    case 'servant': {
      if (a.take) {
        const victim = s.players[st.target];
        const role = victim.role;
        const turned = isWolf(victim);
        // Intercambian las cartas sin enseñar la del expulsado.
        me.charmed = false;
        if (s.sheriff === seat) s.sheriff = null;
        giveRole(me, role);
        victim.role = 'servant';
        victim.turned = false;
        kill(s, st.target, 'vote', true);
        if (turned) s.wolfDied = true;
        me.news = true;
        s.queue = s.queue.filter((q) => q !== 'execute');
      }
      return next(s);
    }
    case 'hunter': kill(s, need(a.target), 'hunter'); return next(s);
    case 'heir': s.sheriff = need(a.target); return next(s);
    case 'scapegoat': {
      const list = (a.targets || []).filter((i) => ok.includes(i));
      if (!list.length) bad('alguien tiene que poder votar');
      s.votersNext = list;
      return next(s);
    }
    default: return bad(`paso desconocido ${st.id}`);
  }
};

/** Lo que un jugador ve al mirar su carta en secreto. */
export const secretOf = (s, seat) => {
  const p = s.players[seat];
  return {
    role: p.role, infected: p.infected, turned: p.turned, lover: p.lover, model: p.model, group: p.group,
    charmed: p.charmed ? alive(s).filter((i) => i !== seat && s.players[i].charmed) : null,
  };
};
