// npm run verify:learning-games
// Comprueba los cinco juegos de letras y números (tren, monstruo, burbujas, puntos y rana): las palabras y textos
// de cada idioma, los dibujos de puntos y miles de rondas al azar (con semilla) de cada nivel.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as train from '../../src/games/wordTrain/engine.js';
import * as monster from '../../src/games/hungryMonster/engine.js';
import * as bubbles from '../../src/games/bubblePop/engine.js';
import * as frog from '../../src/games/frogJump/engine.js';
import { DRAWINGS, dotAt, labelOf, labelPlace } from '../../src/games/dotToDot/drawings.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LANGS = ['es', 'en', 'pt', 'fr'];
const errors = new Set();
const check = (ok, msg) => { if (!ok) errors.add(msg); };

let seed = 20261222;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const TIMES = 500;
let rounds = 0;

for (const lang of LANGS) {
  const { games } = JSON.parse(fs.readFileSync(path.join(ROOT, `src/i18n/locales/${lang}/translation.json`), 'utf8'));
  const alphabet = games.alphabet.letters.map((l) => l.letter);
  const { words } = games.wordTrain;

  for (const [id, { LEVELS }] of Object.entries({ wordTrain: train, hungryMonster: monster, bubblePop: bubbles, frogJump: frog })) {
    LEVELS.forEach((lv) => check(games[id].names[lv.id] && games[id].hints[lv.id], `${lang}: falta el texto del nivel ${id}.${lv.id}`));
  }
  DRAWINGS.forEach((d) => {
    check(games.dotToDot.things[d.id], `${lang}: falta el nombre del dibujo ${d.id}`);
    check(games.dotToDot.prompts[d.kind], `${lang}: falta la consigna ${d.kind}`);
    if (d.kind === 'letters') check(d.points.length <= alphabet.length, `${d.id}: más puntos que letras en ${lang}`);
  });

  // Tren
  check(new Set(words.map((w) => w.word)).size === words.length, `${lang}: palabras repetidas`);
  check(new Set(words.map((w) => w.emoji)).size === words.length, `${lang}: dibujos repetidos en las palabras`);
  words.forEach(({ word }) => {
    check(word.length >= 3 && word.length <= 6, `${lang}: «${word}» no tiene de 3 a 6 letras`);
    [...word.toLocaleUpperCase()].forEach((ch) => check(alphabet.includes(ch), `${lang}: «${word}» lleva ${ch}, que no está en el abecedario`));
  });
  train.LEVELS.forEach((lv) => {
    const pool = words.filter(({ word }) => word.length >= lv.min && word.length <= lv.max).length;
    check(pool >= 10, `${lang}: el nivel ${lv.id} del tren solo tiene ${pool} palabras`);
    let q = null;
    for (let n = 0; n < TIMES; n++, rounds++) {
      const prev = q;
      q = train.makeWord(lv, words, alphabet, 3, prev, rnd);
      check(q.word !== prev?.word, `tren ${lv.id}: repite palabra seguida`);
      let play = q;
      for (let guard = 0; guard < 10 && !train.isComplete(play); guard++) {
        const i = play.tiles.findIndex((_, k) => train.placeTile(play, k));
        if (i < 0) break;
        play = train.placeTile(play, i);
      }
      check(train.isComplete(play), `${lang}: tren ${lv.id}: «${q.word}» no se puede completar`);
    }
  });

  // Burbujas
  bubbles.LEVELS.forEach((lv) => {
    let q = null;
    for (let n = 0; n < TIMES; n++, rounds++) {
      q = bubbles.makeRound(lv, { letters: alphabet, pops: 3 }, q, (n % 2) + 1, rnd);
      const max = lv.group === 'letters' ? alphabet.length - 1 : 50;
      check(q.seq.every((v) => Number.isInteger(v) && v >= 0 && v <= max), `burbujas ${lv.id}: valor fuera de rango`);
      for (let pos = 0; pos < q.seq.length; pos++) {
        const now = { ...q, pos };
        const live = [];
        for (let b = 0; b < 8; b++) live.push(bubbles.nextLabel(now, live, rnd));
        check(live.some((l) => l.v === bubbles.expected(now)), `burbujas ${lv.id}: no sale ninguna buena`);
        check(live.some((l) => l.v !== undefined && l.v !== bubbles.expected(now)) || pos === q.seq.length - 1, `burbujas ${lv.id}: todas son buenas`);
      }
    }
  });
}

// Monstruo
monster.LEVELS.forEach((lv) => {
  let q = null;
  for (let n = 0; n < TIMES; n++, rounds++) {
    q = monster.makeOrder(lv, q, rnd);
    check(q.answer >= 1 && q.answer <= (lv.max || 10), `monstruo ${lv.id}: pide ${q.answer}`);
    let play = q;
    if (lv.packs) for (let k = 0; k < Math.floor(q.answer / 10); k++) play = monster.feed(play, 10);
    while (monster.eatenTotal(play) < q.answer) { check(monster.check(play) === 'less', 'monstruo: check'); play = monster.feed(play, 1); }
    check(monster.check(play) === 'ok', `monstruo ${lv.id}: no llega a ${q.answer}`);
    check(monster.check(monster.feed(play, 1)) === 'more', 'monstruo: no nota que sobra');
  }
});

// Rana
frog.LEVELS.forEach((lv) => {
  let q = null;
  for (let n = 0; n < TIMES; n++, rounds++) {
    q = frog.makeJump(lv, q, (n % 2) + 1, rnd);
    check(q.answer >= 0 && q.answer <= lv.max && q.answer !== q.from, `rana ${lv.id}: de ${q.from} a ${q.answer}`);
    check(frog.hopsOf(lv, q).at(-1) === q.answer, `rana ${lv.id}: los saltos no llegan`);
    check(!q.hidden.includes(q.from), `rana ${lv.id}: tapa la hoja de la rana`);
    if (lv.kind === 'skip') check(lv.max % q.step === 0, `rana: ${q.step} no llega justo a ${lv.max}`);
  }
});

// Puntos
check(new Set(DRAWINGS.map((d) => d.id)).size === DRAWINGS.length, 'dibujos repetidos');
DRAWINGS.forEach((d) => {
  d.points.forEach(([x, y], i) => {
    check(x >= 4 && x <= 97 && y >= 4 && y <= 95, `${d.id}: el punto ${i + 1} se sale`);
    check(dotAt(d, x, y, i) === i, `${d.id}: tocar el punto ${i + 1} no lo elige`);
    check(labelOf(d, i) >= 0 && labelOf(d, i) <= 100, `${d.id}: etiqueta fuera de rango`);
    const [lx, ly] = labelPlace(d, i);
    d.points.forEach(([px, py], j) => {
      if (j > i) check(Math.hypot(px - x, py - y) >= 8, `${d.id}: los puntos ${i + 1} y ${j + 1} están muy juntos`);
      if (j !== i) check(Math.hypot(px - lx, py - ly) >= 4, `${d.id}: la etiqueta ${i + 1} pisa el punto ${j + 1}`);
      const [mx, my] = labelPlace(d, j);
      if (j > i) check(Math.hypot(mx - lx, (my - ly) * 1.2) >= 6, `${d.id}: las etiquetas ${i + 1} y ${j + 1} se pisan`);
    });
  });
});

if (errors.size) {
  console.error([...errors].slice(0, 40).join('\n'));
  console.error(`${errors.size} problemas.`);
  process.exit(1);
}
console.log(`Juegos de letras y números bien: ${DRAWINGS.length} dibujos de puntos y ${rounds} rondas simuladas en 4 idiomas.`);
