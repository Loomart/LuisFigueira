// npm run verify:wolf-village
// Comprueba «La aldea de los lobos»: textos de los personajes y de la voz en los cuatro idiomas, barajas
// preparadas, casos de reglas uno a uno y miles de partidas simuladas (en solitario y en grupo, con barajas al azar).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_PLAYERS, MAX_SOLO, MIN_PLAYERS, PRESET_IDS, ROLES, ROLE_IDS, SIDES, deckProblem, presetDeck, wolvesFor } from '../../src/games/wolfVillage/roles.js';
import { act, alive, canVote, isWolf, needed, newGame, targets, gamblerMust, winnerOf, winnersOf, apothecarySees } from '../../src/games/wolfVillage/engine.js';
import { finish, run, withBots } from '../../src/games/wolfVillage/bots.js';
import { VOICE_KEYS } from '../../src/games/wolfVillage/voice.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const errors = [];
const fail = (msg) => { if (errors.length < 30) errors.push(msg); };
const check = (ok, msg) => { if (!ok) fail(msg); };

// ---- Textos
const read = (l) => JSON.parse(fs.readFileSync(path.join(ROOT, `src/i18n/locales/${l}/translation.json`), 'utf8')).games?.wolfVillage || {};
const paths = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? paths(v, `${pre}${k}.`) : [`${pre}${k}`]));
const vars = (x) => (String(x).match(/{{\w+}}/g) || []).sort().join();
const at = (o, k) => k.split('.').reduce((x, y) => x?.[y], o);
const base = read('es');
for (const lang of ['es', 'en', 'pt', 'fr']) {
  const texts = read(lang);
  ROLE_IDS.forEach((id) => ['name', 'text'].forEach((k) => check(texts.roles?.[id]?.[k]?.trim(), `[${lang}] falta roles.${id}.${k}`)));
  VOICE_KEYS.forEach((k) => check(typeof at(texts, k) === 'string', `[${lang}] falta la frase ${k}`));
  paths(base).forEach((k) => {
    check(at(texts, k) !== undefined, `[${lang}] falta ${k}`);
    check(vars(at(texts, k)) === vars(at(base, k)), `[${lang}] ${k} no usa los mismos datos que en español`);
  });
  paths(texts).forEach((k) => check(at(base, k) !== undefined, `[${lang}] sobra ${k}`));
}

// ---- Barajas
ROLE_IDS.forEach((id) => check(SIDES.includes(ROLES[id].side) && ROLES[id].emoji, `${id}: ficha incompleta`));
for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) PRESET_IDS.forEach((id) => {
  const p = deckProblem(presetDeck(id, n), n);
  check(!p, `La baraja ${id} de ${n} no vale: ${p}`);
});

// ---- Reglas una a una: se reparte a mano y se juega el guion
const table = (roles, extra = {}) => {
  const s = newGame({ mode: 'solo', players: roles.map((_, i) => ({ name: `J${i}` })), deck: ['wolf', ...Array(roles.length - 1).fill('villager')], seed: 7 });
  s.deck = roles;
  roles.forEach((r, i) => { s.players[i].role = r; });
  Object.assign(s, extra);
  return s;
};
/** Avanza con las jugadas dadas ({ paso: acción }); lo no dicho se salta con lo mínimo. */
const until = (s0, moves, stop) => {
  let s = s0;
  for (let g = 0; g < 80; g++) {
    if (s.step.id === stop || s.step.id === 'over') return s;
    const m = moves[s.step.id];
    s = act(s, s.step.result ? {} : m || (s.step.id === 'election' ? { target: alive(s)[0] } : {}));
  }
  fail(`El guion no llega a ${stop}: se queda en ${s.step.id}`);
  return s;
};
const dead = (s) => s.players.map((p, i) => (p.alive ? -1 : i)).filter((i) => i >= 0).join();
const V = 'villager';
const rule = (name, fn) => { try { check(fn(), `Regla: ${name}`); } catch (e) { fail(`Regla: ${name}: ${e.message}`); } };

rule('los lobos devoran a uno', () => dead(until(table(['wolf', V, V, V, V, V]), { wolves: { target: 3 } }, 'dawn')) === '3');
rule('el Guardián salva', () => dead(until(table(['wolf', 'guardian', V, V, V, V]), { guardian: { target: 3 }, wolves: { target: 3 } }, 'dawn')) === '');
rule('el Guardián no repite', () => {
  const s = until(table(['wolf', 'guardian', V, V, V, V]), { guardian: { target: 3 }, wolves: { target: 3 }, vote: { tie: true } }, 'debate');
  return !targets(until(act(s), { vote: { tie: true } }, 'guardian')).includes(3);
});
rule('la Boticaria cura y envenena la misma noche', () => dead(until(table(['wolf', 'apothecary', V, V, V, V]), { wolves: { target: 3 }, apothecary: { heal: 3, poison: 4 } }, 'dawn')) === '4');
rule('el Decana aguanta el primer ataque', () => {
  const s = until(table(['wolf', 'elder', V, V, V, V]), { wolves: { target: 1 }, vote: { tie: true } }, 'debate');
  return dead(s) === '' && dead(until(act(s), { wolves: { target: 1 }, vote: { tie: true } }, 'dawn')) === '1';
});
rule('echar al Decana deja a la aldea sin poderes', () => {
  const s = until(table(['wolf', 'elder', 'seer', V, V, V]), { seer: { target: 0 }, wolves: { target: 5 }, vote: { target: 1 } }, 'nightfall');
  const day = until(act(s), { seer: { target: 0 }, wolves: { target: 5 }, vote: { target: 1 } }, 'news');
  const seen = [];
  for (let s2 = day; s2.step.id !== 'wolves'; s2 = act(s2)) seen.push(s2.step.id);
  return day.powersLost && seen.includes('nightfall') && !seen.includes('seer');
});
rule('los enamorados mueren juntos', () => dead(until(table(['wolf', 'matchmaker', V, V, V, V, V]), { matchmaker: { targets: [3, 4] }, wolves: { target: 3 } }, 'dawn')) === '3,4');
rule('los enamorados de bandos distintos ganan solos', () => {
  const s = table([V, 'wolf', V]);
  s.players[0].lover = 1; s.players[1].lover = 0; s.players[2].alive = false;
  return winnerOf(s) === 'lovers' && winnersOf(s, 'lovers').join() === '0,1';
});
rule('el Cazador dispara al caer', () => dead(until(table(['wolf', 'hunter', V, V, V, V]), { wolves: { target: 1 }, hunter: { target: 4 } }, 'election')) === '1,4');
rule('envenenado, el Cazador no dispara', () => dead(until(table(['wolf', 'hunter', 'apothecary', V, V, V, V]), { wolves: { target: 5 }, apothecary: { poison: 1 }, hunter: { target: 4 } }, 'election')) === '1,5');
rule('el Bufón se salva y pierde el voto', () => {
  const s = until(table(['wolf', 'jester', V, V, V, V]), { wolves: { target: 5 }, vote: { target: 1 } }, 'news');
  return s.players[1].alive && !canVote(s).includes(1);
});
rule('en un empate paga el Cenizo, que elige quién vota mañana', () => {
  const s = until(table(['wolf', 'unlucky', V, V, V, V, V]), { wolves: { target: 6 }, vote: { tie: true } }, 'unlucky');
  const d = until(act(s, { targets: [2] }), { wolves: { target: 5 } }, 'vote');
  return !s.players[1].alive && canVote(d).join() === '2';
});
rule('el voto del Alcalde vale doble y la Cotilla suma dos', () => {
  const s = until(table(['wolf', 'gossip', V, V, V, V, V]), { gossip: { target: 2 }, wolves: { target: 6 }, election: { target: 3 } }, 'vote');
  return act(s, { votes: { 3: 4, 5: 2 } }).result.count[2] === 3 && act(s, { votes: { 3: 4, 5: 2 } }).result.count[4] === 2;
});
rule('el perro ladra si hay un lobo al lado', () => until(table(['wolf', 'shepherd', V, V, V, V]), { wolves: { target: 4 } }, 'dawn').bark
  && !until(table(['wolf', V, V, 'shepherd', V, V]), { wolves: { target: 1 } }, 'dawn').bark);
rule('el hierro oxidado enferma al lobo de la izquierda', () => {
  const s = until(table(['wolf', V, V, 'blacksmith', V, 'wolf', V]), { wolves: { target: 3 }, vote: { tie: true } }, 'debate');
  return s.sick === 5 && dead(until(act(s), { wolves: { target: 1 }, vote: { tie: true } }, 'dawn')) === '1,3,5';
});
rule('el Alfa recluta en vez de devorar', () => {
  const s = until(table(['alphaWolf', V, V, V, V, V]), { wolves: { target: 3 }, alphaWolf: { infect: true } }, 'dawn');
  return dead(s) === '' && isWolf(s.players[3]);
});
rule('el Lobo Glotón ataca dos veces hasta que cae un lobo', () => {
  const s = until(table(['greedyWolf', 'wolf', V, V, V, V, V, V]), { wolves: { target: 3 }, greedyWolf: { target: 4 }, vote: { target: 1 } }, 'nightfall');
  const d = until(act(s), { wolves: { target: 3 }, greedyWolf: { target: 4 }, vote: { target: 1 } }, 'nightfall');
  return dead(d) === '1,3,4' && dead(until(act(d), { wolves: { target: 5 } }, 'dawn')) === '1,3,4,5';
});
rule('el Huérfano se vuelve lobo si cae su modelo', () => isWolf(until(table(['wolf', 'orphan', V, V, V, V]), { orphan: { target: 3 }, wolves: { target: 3 } }, 'dawn').players[1]));
rule('la Rastreadora pierde la pista si no hay lobos', () => {
  const s = until(table(['wolf', V, V, 'tracker', V, V, V]), { tracker: { target: 3 }, wolves: { target: 1 } }, 'dawn');
  return s.players[3].trailLost;
});
rule('el Pregonero hace votar dos veces', () => {
  const s = until(table(['wolf', 'crier', V, V, V, V, V]), { crier: { use: true }, wolves: { target: 6 }, vote: { target: 2 } }, 'news');
  return until(s, {}, 'vote').step.second === true;
});
rule('la Heredera se queda con la carta del expulsado', () => {
  const s = until(table(['wolf', 'heiress', 'seer', V, V, V, V]), { seer: { target: 0 }, wolves: { target: 6 }, vote: { target: 2 }, heiress: { take: true } }, 'news');
  return s.players[1].role === 'seer' && dead(s) === '2,6' && s.log.at(-1).role === null;
});
rule('el Mártir gana si lo echan antes de la primera noche', () => {
  const s = table(['wolf', 'martyr', V, V, V, V], { queue: ['debate', 'vote'] });
  return until(s, { vote: { target: 1 } }, 'over').winner === 'martyr';
});
rule('el Violinista gana con todos encantados', () => {
  const s = table(['wolf', 'fiddler', V, V]);
  [0, 2, 3].forEach((i) => { s.players[i].charmed = true; });
  return winnerOf(s) === 'fiddler';
});
rule('el Rencoroso gana sin nadie del la otra orilla', () => {
  const s = table(['wolf', 'grudge', V, V]);
  s.players.forEach((p, i) => { p.group = i === 2 ? 2 : 1; });
  s.players[2].alive = false;
  return winnerOf(s) === 'grudge';
});
rule('el Lobo Solitario gana si queda solo', () => {
  const s = table(['loneWolf', 'wolf', V]);
  s.players[2].alive = false;
  if (winnerOf(s) !== null) return false;
  s.players[1].alive = false;
  return winnerOf(s) === 'loneWolf';
});
rule('la Boticaria no ve a nadie si la víctima estaba protegida', () => !apothecarySees(until(table(['wolf', 'guardian', 'apothecary', V, V, V]), { guardian: { target: 3 }, wolves: { target: 3 } }, 'apothecary')).length);

// ---- Partidas simuladas
let seed = 1;
const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const any = (l) => l[Math.floor(rnd() * l.length)];
const randomDeck = (n) => {
  const deck = Array(wolvesFor(n)).fill('wolf');
  ['greedyWolf', 'alphaWolf'].forEach((r, i) => { if (i + 1 < deck.length && rnd() < 0.5) deck[i + 1] = r; });
  if (deck.length > 1 && rnd() < 0.4) deck[deck.length - 1] = 'loneWolf';
  ROLE_IDS.filter((r) => ROLES[r].side !== 'wolves' && !['villager', 'loneWolf'].includes(r)).sort(() => rnd() - 0.5).forEach((r) => {
    const k = ROLES[r].copies || 1;
    if (deck.length + k <= n) deck.push(...Array(k).fill(r));
  });
  while (deck.length < n) deck.push('villager');
  return deck;
};
const wins = {};
const nights = {};
const SOLO = 2400;
for (let g = 0; g < SOLO; g++) {
  const n = MIN_PLAYERS + (g % (MAX_SOLO - MIN_PLAYERS + 1));
  const kind = [...PRESET_IDS, 'random'][Math.floor(g / 9) % 4];
  const deck = kind === 'random' ? randomDeck(n) : presetDeck(kind, n);
  check(!deckProblem(deck, n), `Baraja al azar mala: ${deck}`);
  try {
    const s = finish(run(withBots(newGame({ mode: 'solo', deck, players: deck.map((_, i) => ({ name: `J${i}` })), seed: g + 1 }))));
    if (s.step.id !== 'over') fail(`Partida ${g} (${kind}, ${n}) no termina: noche ${s.night}, vivos ${alive(s).map((i) => s.players[i].role)}`);
    if (s.winner !== 'nobody' && !winnersOf(s).length) fail(`Partida ${g}: gana ${s.winner} pero nadie`);
    (wins[kind] ||= {})[s.winner] = (wins[kind][s.winner] || 0) + 1;
    (nights[kind] ||= []).push(s.night);
  } catch (e) { fail(`Partida ${g} (${kind}, ${n}): ${e.stack.split('\n').slice(0, 3).join(' ')}`); }
}

/** En grupo, jugadas al azar (todas las que ofrece cada paso). */
const randomMove = (s) => {
  const { id } = s.step;
  if (s.step.result || s.step.ghost || s.step.spent) return {};
  const ok = targets(s);
  const maybe = (x) => (rnd() < 0.5 ? x : null);
  switch (id) {
    case 'gambler': return { card: gamblerMust(s) ? 0 : any([null, 0, 1]) };
    case 'puppeteer': return { role: maybe(any(s.stage)) };
    case 'matchmaker': case 'fiddler': return { targets: [...ok].sort(() => rnd() - 0.5).slice(0, needed(s)) };
    case 'unlucky': return { targets: [any(ok)] };
    case 'crier': return { use: rnd() < 0.5 };
    case 'halfWolf': return { wolf: rnd() < 0.5 };
    case 'watchman': return { peek: rnd() < 0.5 };
    case 'alphaWolf': return { infect: rnd() < 0.5 };
    case 'heiress': return { take: rnd() < 0.5 };
    case 'tracker': case 'gossip': case 'loneWolf': return { target: maybe(any(ok)) };
    case 'apothecary': return { heal: s.players[s.step.seats[0]].heal && apothecarySees(s).length ? maybe(any(apothecarySees(s))) : null, poison: s.players[s.step.seats[0]].poison ? maybe(any(ok)) : null };
    case 'vote': return rnd() < 0.2 ? { tie: true } : { target: any(ok) };
    default: return ok.length ? { target: any(ok) } : {};
  }
};
const GROUP = 3000;
for (let g = 0; g < GROUP; g++) {
  const n = MIN_PLAYERS + (g % (MAX_PLAYERS - MIN_PLAYERS + 1));
  const deck = randomDeck(n);
  let s = newGame({ mode: 'group', deck, players: deck.map((_, i) => ({ name: `J${i}` })), seed: g + 1 });
  try {
    let guard = 0;
    while (s.step.id !== 'over' && guard++ < 3000) s = act(s, randomMove(s));
    if (s.step.id !== 'over') fail(`Partida de grupo ${g} no termina: vivos ${alive(s).map((i) => s.players[i].role)}`);
  } catch (e) { fail(`Partida de grupo ${g} (${deck}): ${e.stack.split('\n').slice(0, 3).join(' ')}`); }
}

for (const [kind, w] of Object.entries(wins)) {
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  const pct = Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((v / total) * 100)} %`).join(', ');
  const avg = nights[kind].reduce((a, b) => a + b, 0) / nights[kind].length;
  console.log(`  ${kind}: ${pct}; ${avg.toFixed(1)} noches de media`);
  if (kind !== 'random') ['village', 'wolves'].forEach((k) => { const v = (w[k] || 0) / total; if (v < 0.2 || v > 0.7) fail(`Baraja ${kind}: ${k} gana el ${Math.round(v * 100)} % de las veces.`); });
}
if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
console.log(`✓ La aldea de los lobos: ${ROLE_IDS.length} personajes, ${SOLO} partidas en solitario y ${GROUP} de grupo simuladas.`);
