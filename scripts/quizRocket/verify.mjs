// npm run verify:quiz-rocket
// Comprueba las preguntas de "Cohete sabio" (cada una con su texto y cuatro respuestas
// distintas en los cuatro idiomas, bastantes por nivel para 4 jugadores) y juega muchas
// partidas simuladas para ver que las reglas (ayudas, estaciones, aterrizar, turnos) cuadran.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUESTIONS, TIERS } from '../../src/games/quizRocket/questions.js';
import {
  HELPS, LADDER, MAX_PLAYERS, OPTIONS, SAFE_STEPS, STEPS, answer, applyHelp, correctSlot, isOver,
  land, makeRng, newGame, nextTurn, ranking, safeStars, tierOf,
} from '../../src/games/quizRocket/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LANGS = ['es', 'en', 'pt', 'fr'];
const errors = [];
const fail = (msg) => errors.push(msg);

// ---- Preguntas
const ids = QUESTIONS.map((q) => q.id);
if (new Set(ids).size !== ids.length) fail('Hay ids de preguntas repetidos.');
const stepsPerTier = STEPS / TIERS;
const needed = MAX_PLAYERS * stepsPerTier + MAX_PLAYERS; // una por peldaño y jugador + un cambio cada uno
for (let t = 1; t <= TIERS; t++) {
  const n = QUESTIONS.filter((q) => q.tier === t).length;
  if (n < needed) fail(`El nivel ${t} tiene ${n} preguntas y hacen falta al menos ${needed}.`);
}
QUESTIONS.forEach((q) => { if (!q.emoji) fail(`${q.id} no tiene dibujo.`); });
for (const lang of LANGS) {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, `src/i18n/locales/${lang}/translation.json`), 'utf8'));
  const texts = all.games?.quizRocket?.questions || {};
  Object.keys(texts).filter((id) => !ids.includes(id)).forEach((id) => fail(`[${lang}] ${id} tiene texto pero no está en questions.js.`));
  QUESTIONS.forEach(({ id }) => {
    const e = texts[id];
    if (!e || typeof e.q !== 'string' || !e.q.trim()) { fail(`[${lang}] falta la pregunta ${id}.`); return; }
    if (!Array.isArray(e.a) || e.a.length !== OPTIONS) { fail(`[${lang}] ${id} no tiene ${OPTIONS} respuestas.`); return; }
    if (e.a.some((x) => typeof x !== 'string' || !x.trim())) fail(`[${lang}] ${id} tiene una respuesta vacía.`);
    if (new Set(e.a.map((x) => x.trim().toLowerCase())).size !== OPTIONS) fail(`[${lang}] ${id} repite una respuesta.`);
  });
}

// ---- Escalera
if (LADDER.length !== STEPS) fail('La escalera no tiene un premio por peldaño.');
LADDER.forEach((v, i) => { if (i && v <= LADDER[i - 1]) fail(`El peldaño ${i + 1} no da más que el anterior.`); });
if (tierOf(1) !== 1 || tierOf(STEPS) !== TIERS) fail('tierOf no va del nivel 1 al último.');
for (let s = 2; s <= STEPS; s++) if (tierOf(s) < tierOf(s - 1)) fail(`La dificultad baja en el peldaño ${s}.`);

// ---- Partidas simuladas
const GAMES = 3000;
const rng = makeRng(2024);
let finished = 0;
for (let g = 0; g < GAMES && errors.length < 20; g++) {
  const players = 1 + (g % MAX_PLAYERS);
  let game = newGame({ players, seed: g + 1 });
  const seen = new Set();
  let guard = 0;
  while (game.phase !== 'over' && guard++ < 500) {
    const q = game.question;
    if (q.tier !== tierOf(game.players[game.turn].step + 1)) fail(`Partida ${g}: pregunta de nivel ${q.tier} en el peldaño ${game.players[game.turn].step + 1}.`);
    if (seen.has(q.id)) fail(`Partida ${g}: la pregunta ${q.id} sale dos veces.`);
    seen.add(q.id);
    // Ayudas al azar.
    for (const h of HELPS) {
      if (rng() < 0.15 && game.players[game.turn].helps[h]) {
        const before = game;
        game = applyHelp(game, h);
        if (game.players[game.turn].helps[h]) fail(`Partida ${g}: la ayuda ${h} no se gasta.`);
        if (applyHelp(game, h) !== game) fail(`Partida ${g}: la ayuda ${h} se puede usar dos veces.`);
        const nq = game.question;
        if (h === 'half') {
          const open = [0, 1, 2, 3].filter((s) => !nq.hidden.includes(s));
          if (open.length !== 2 || !open.includes(correctSlot(nq))) fail(`Partida ${g}: «quitar dos» deja ${open.length} respuestas o quita la buena.`);
        }
        if (h === 'martians') {
          const sum = nq.poll.reduce((a, b) => a + b, 0);
          if (sum !== 100 || nq.poll.some((v) => v < 0)) fail(`Partida ${g}: los votos suman ${sum}.`);
          if (nq.hidden.some((s) => nq.poll[s] !== 0)) fail(`Partida ${g}: hay votos en una respuesta quitada.`);
        }
        if (h === 'swap') {
          if (nq.id === before.question.id) fail(`Partida ${g}: «otra pregunta» no cambia la pregunta.`);
          if (seen.has(nq.id)) fail(`Partida ${g}: «otra pregunta» trae una ya vista.`);
          seen.add(nq.id);
        }
      }
    }
    const p = game.players[game.turn];
    if (p.step > 0 && rng() < 0.08) {
      game = land(game);
      const after = game.players[game.last.seat];
      if (after.done !== 'landed' || after.stars !== LADDER[after.step - 1]) fail(`Partida ${g}: aterrizar no guarda las estrellas.`);
    } else {
      const good = correctSlot(game.question);
      const ok = rng() < 0.85;
      const slot = ok ? good : [0, 1, 2, 3].find((s) => s !== good && !game.question.hidden.includes(s));
      const stepBefore = p.step;
      game = answer(game, slot);
      const after = game.players[game.last.seat];
      if (ok && after.step !== stepBefore + 1) fail(`Partida ${g}: acertar no sube un peldaño.`);
      if (!ok && (after.done !== 'fell' || after.stars !== safeStars(stepBefore))) fail(`Partida ${g}: fallar no devuelve a la estación.`);
      if (after.step === STEPS && after.done !== 'top') fail(`Partida ${g}: llegar arriba no acaba el viaje.`);
    }
    game = nextTurn(game);
  }
  if (game.phase !== 'over' || !isOver(game)) fail(`Partida ${g} no acaba.`);
  else finished += 1;
  game.players.forEach((pl) => {
    if (pl.stars !== 0 && !LADDER.includes(pl.stars)) fail(`Partida ${g}: ${pl.stars} estrellas no es un premio de la escalera.`);
  });
  const { order, winners } = ranking(game);
  if (order.length !== players || !winners.length) fail(`Partida ${g}: la clasificación está mal.`);
}
if (SAFE_STEPS.some((s) => s < 1 || s > STEPS)) fail('Una estación está fuera de la escalera.');

if (errors.length) {
  console.error(`✗ Cohete sabio: ${errors.length} problema(s)`);
  errors.slice(0, 30).forEach((e) => console.error('  -', e));
  process.exit(1);
}
const perTier = Array.from({ length: TIERS }, (_, i) => QUESTIONS.filter((q) => q.tier === i + 1).length).join('/');
console.log(`✓ Cohete sabio: ${QUESTIONS.length} preguntas (${perTier} por nivel) en ${LANGS.length} idiomas; ${finished} partidas simuladas de 1 a ${MAX_PLAYERS} jugadores.`);
