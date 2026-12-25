#!/usr/bin/env node
// Inventario de todo lo que "dice la máquina" en la web, por idioma.
// Escribe:
//  - scripts/voice/phrases.json: lista completa de frases (clave estable + texto + juegos que la usan),
//    lo que lee scripts/voice/generate.py para grabar los audios.
//  - scripts/voice/INVENTARIO.md: resumen legible por juego e idioma.
// Uso:
//   node scripts/voice/inventory.mjs           regenera los dos archivos
//   node scripts/voice/inventory.mjs --check   falla si están desactualizados (p. ej. tras cambiar un texto)
//
// Cada juego de abajo repite cómo construye sus frases en src/pages/Games/<Juego>.jsx.
// Si cambias lo que dice un juego, cámbialo aquí también. En desarrollo (npm run dev),
// la consola avisa de cada frase que suena sin audio: "[voz] sin audio: ...".

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import i18next from 'i18next';
import { voiceKey, normalizeText } from '../../src/lib/voice/key.js';
import { splitSentences, voiceLine, numberParts, numberWord, MAX_SPELLED } from '../../src/lib/voice/text.js';
import { GAME_SETTINGS } from '../../src/data/gameSettings.js';
import { COLORS } from '../../src/data/colors.js';
import { GROUPS } from '../../src/data/oddOneOut.js';
import { PAIRS as CONNECT_PAIRS, PLACES as CONNECT_PLACES } from '../../src/data/connectPaths.js';
import { ITEMS, PLACES } from '../../src/data/positions.js';
import { CATEGORIES as WHAT_IS_IT } from '../../src/data/whatIsIt.js';
import { THEMES as MAZE_THEMES } from '../../src/games/maze/themes.js';
import { LEVELS as CLOCK_LEVELS, timesOf, sayTime } from '../../src/games/clock/time.js';
import { ANIMALS as TWIN_ANIMALS } from '../../src/games/twinAnimals/deck.js';
import { COLORS as TWIN_COLORS, MODES as TWIN_MODES } from '../../src/games/twinAnimals/engine.js';
import { QUESTIONS as QUIZ_QUESTIONS } from '../../src/games/quizRocket/questions.js';
import { COLORS as QUIZ_COLORS, LADDER as QUIZ_LADDER } from '../../src/games/quizRocket/engine.js';
import { VOICE_KEYS as WOLF_VOICE_KEYS } from '../../src/games/wolfVillage/voice.js';
import { PAGES as SEEK_FIND_PAGES } from '../../src/games/seekFind/engine.js';
import { THINGS as SEEK_FIND_THINGS } from '../../src/games/seekFind/things.js';
import { PIECES as NATIVITY_PIECES, RIDDLES as NATIVITY_RIDDLES } from '../../src/games/nativity/pieces.js';
import { DRAWINGS as DOT_DRAWINGS, labelOf as dotLabel } from '../../src/games/dotToDot/drawings.js';
import { CHALLENGES as STORY_CHALLENGES, DICE as STORY_DICE, WHAT_IFS as STORY_WHAT_IFS } from '../../src/games/storyMaker/data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_JSON = path.join(ROOT, 'scripts/voice/phrases.json');
const OUT_MD = path.join(ROOT, 'scripts/voice/INVENTARIO.md');
export const LANGS = ['es', 'en', 'pt', 'fr'];

// Puntuación de "Atrapa la mosca" hasta la que se graba la frase entera; por encima, por trozos.
const TAP_THE_FLY_WHOLE_MAX = 100;

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const resources = Object.fromEntries(
  LANGS.map((l) => [l, { translation: readJson(path.join(ROOT, `src/i18n/locales/${l}/translation.json`)) }]),
);
// Mismas opciones que src/i18n/i18n.js.
const i18n = i18next.createInstance();
await i18n.init({ resources, lng: 'es', fallbackLng: 'en', interpolation: { escapeValue: false } });

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);
const keysOf = (t, key) => Object.keys(t(key, { returnObjects: true }) || {});
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * Frases de cada juego. `say` recibe:
 *  - say(texto): la frase entera se graba tal cual.
 *  - say.sentences(texto): se graban sus oraciones por separado (la web las encadena).
 *  - say.parts({ parts }): se graban los trozos que da voiceLine (la web los encadena).
 */
const GAMES = {
  common: (t, say) => {
    say(t('voice.sample'));
  },
  playTime: (t, say) => {
    say(t('games.playTime.warning'));
    say(`${t('games.playTime.timeUpTitle')} ${t('games.playTime.timeUpText')}`);
  },
  ticTacToe: (t, say) => {
    ['win', 'lose', 'draw'].forEach((k) => say(t(`games.ticTacToe.${k}`)));
  },
  shapeSorter: (t, say) => {
    say(t('games.shapeSorter.hint'));
    say(t('games.shapeSorter.tryAgain'));
    keysOf(t, 'games.shapeSorter.shapes').forEach((id) => {
      const name = t(`games.shapeSorter.shapes.${id}`);
      const said = t('games.shapeSorter.named', { shape: name });
      say(name);
      say(said);
      say(`${said} ${t('games.shapeSorter.wellDone')}`);
    });
  },
  numbers: (t, say) => {
    ['question', 'wellDone', 'tryAgain'].forEach((k) => say(t(`games.numbers.${k}`)));
    keysOf(t, 'games.numbers.words').forEach((n) => {
      const word = t(`games.numbers.words.${n}`);
      say(word);
      say(`${word}! ${t('games.numbers.wellDone')}`);
    });
  },
  drawNumbers: (t, say) => {
    ['tryAgain', 'tryAgainMessy'].forEach((k) => say(t(`games.drawNumbers.${k}`)));
    range(0, 9).forEach((n) => {
      const word = t(`games.numbers.words.${n}`);
      say(t('games.drawNumbers.prompt', { number: word, letter: String(n) }));
      say(`${word}! ${t('games.drawNumbers.wellDone')}`);
    });
    ['A', 'E', 'I', 'O', 'U'].forEach((v) => {
      say(t('games.drawNumbers.promptVowel', { number: v, letter: v }));
      say(`${v}! ${t('games.drawNumbers.wellDone')}`);
    });
  },
  whatIsIt: (t, say) => {
    WHAT_IS_IT.forEach((cat) => {
      say(t(`games.whatIsIt.questions.${cat.id}`));
      cat.items.forEach((it) => say(t(`games.whatIsIt.items.${cat.id}.${it.id}`)));
    });
  },
  chores: (t, say) => {
    say(t('games.chores.tryAgain'));
    keysOf(t, 'games.chores.names').forEach((id) => {
      const chore = t(`games.chores.names.${id}`);
      say(t('games.chores.prompt', { chore }));
      say(t('games.chores.correct', { chore }));
    });
  },
  polarGangsters: (t, say) => {
    ['startSpeech', 'win', 'lose', 'newRecord'].forEach((k) => say(t(`games.polarGangsters.${k}`)));
  },
  polarGangstersAdventure: (t, say) => {
    ['win', 'lose', 'timeUp'].forEach((k) => say(t(`games.polarGangstersAdventure.${k}`)));
  },
  vowels: (t, say) => {
    say(t('games.vowels.wellDone'));
    say(t('games.vowels.tryAgain'));
    (t('games.vowels.items', { returnObjects: true }) || []).forEach((item) => {
      say(t('games.vowels.question', { word: item.word }));
      const vowel = item.word.normalize('NFD').charAt(0).toUpperCase();
      say(t('games.vowels.correct', { vowel, word: item.word }));
    });
  },
  colors: (t, say) => {
    say(t('games.colors.wellDone'));
    COLORS.forEach((c) => {
      const color = t(`games.colors.names.${c.id}`);
      say(t('games.colors.prompt', { color }));
      say(t('games.colors.tryAgain', { color }));
      Object.keys(c.items).forEach((key) => {
        say(t('games.colors.correct', { item: t(`games.colors.items.${key}`), color }));
      });
    });
  },
  animalSounds: (t, say) => {
    say(t('games.animalSounds.wellDone'));
    keysOf(t, 'games.animalSounds.names').forEach((id) => {
      const animal = t(`games.animalSounds.names.${id}`);
      const sound = t(`games.animalSounds.sounds.${id}`);
      say(t('games.animalSounds.prompt', { sound }));
      say(t('games.animalSounds.correct', { animal, sound }));
      say(t('games.animalSounds.tryAgain', { animal, sound }));
    });
  },
  schoolThings: (t, say) => {
    say(t('games.schoolThings.wellDone'));
    keysOf(t, 'games.schoolThings.names').forEach((id) => {
      const item = t(`games.schoolThings.names.${id}`);
      say(t('games.schoolThings.prompt', { item }));
      say(t('games.schoolThings.correct', { item, use: t(`games.schoolThings.uses.${id}`) }));
      say(t('games.schoolThings.tryAgain', { item }));
    });
  },
  connectPaths: (t, say) => {
    say(t('games.connectPaths.wellDone'));
    say(t('games.connectPaths.offPath'));
    CONNECT_PAIRS.forEach(({ id }) => {
      say(t('games.connectPaths.prompt', { item: t(`games.connectPaths.items.${id}`) }));
      say(t('games.connectPaths.correct', { why: t(`games.connectPaths.why.${id}`) }));
    });
    CONNECT_PLACES.forEach(({ id }) => {
      const place = t(`games.connectPaths.places.${id}`);
      say(place); // al tocar un sitio, dice su nombre
      say(t('games.connectPaths.wrongPlace', { place }));
    });
  },
  oddOneOut: (t, say) => {
    say(t('games.oddOneOut.prompt'));
    say(t('games.oddOneOut.wellDone'));
    GROUPS.forEach((g) => g.items.forEach((it) => {
      const item = capitalize(t(`games.oddOneOut.names.${it.id}`));
      say(t('games.oddOneOut.tryAgain', { item, group: t(`games.oddOneOut.groups.${it.group}`) }));
      // Acierto: el intruso es de otra familia que la de la ronda.
      GROUPS.filter((other) => other.id !== it.group).forEach((other) => {
        say(t('games.oddOneOut.correct', { item, group: t(`games.oddOneOut.groups.${other.id}`) }));
      });
    }));
  },
  // Como en Farm.jsx: el objetivo al abrir y el aviso de subir de nivel.
  farm: (t, say) => { say(t('games.farm.goal')); say(t('games.farm.levelUp')); },
  twinAnimals: (t, say) => {
    // Como en TwinAnimals.jsx: el nombre del animal encontrado, ¡Ya!, empate, quién gana y las reglas.
    TWIN_ANIMALS.forEach(({ id }) => say(capitalize(t(`games.twinAnimals.animals.${id}`))));
    say(t('games.twinAnimals.go'));
    say(t('games.twinAnimals.tie'));
    TWIN_COLORS.forEach((c) => {
      const player = t(`games.twinAnimals.colors.${c}`);
      say(t('games.twinAnimals.wins', { player, Player: capitalize(player) }));
    });
    TWIN_MODES.forEach(({ id }) => say(t(`games.twinAnimals.modes.${id}.rule`)));
  },
  // Super sentidos: solo las explicaciones (durante la prueba de oído no habla para no tapar los pitidos).
  senseCheck: (t, say) => {
    ['menu.pick', 'vision.intro', 'vision.coverRight', 'vision.coverLeft', 'vision.question', 'colors.intro',
      'colors.question', 'hearing.intro', 'hearing.practice', 'hearing.swapped', 'result.wellDone',
    ].forEach((k) => say(t(`games.senseCheck.${k}`)));
  },
  quizRocket: (t, say) => {
    // Como en QuizRocket.jsx: reglas, turno de cada cohete, cada pregunta y sus respuestas
    // (el 🔊 las lee una a una), acierto/fallo, aterrizar, llegar arriba y el final.
    say(t('games.quizRocket.rules'));
    QUIZ_COLORS.forEach((c) => {
      const player = t(`games.quizRocket.colors.${c}`);
      say(t('games.quizRocket.turn', { player }));
      say(t('games.quizRocket.wins', { player }));
    });
    QUIZ_QUESTIONS.forEach(({ id }) => {
      const { q, a } = t(`games.quizRocket.questions.${id}`, { returnObjects: true });
      say(q);
      a.forEach((answer) => say(answer));
      say(t('games.quizRocket.wrongWas', { answer: a[0] }));
    });
    say(t('games.quizRocket.correct'));
    say(t('games.quizRocket.top'));
    say(t('games.quizRocket.tie'));
    QUIZ_LADDER.forEach((count) => say(t('games.quizRocket.landed', { count })));
    [0, ...QUIZ_LADDER].forEach((count) => say(t('games.quizRocket.solo', { count })));
  },
  wolfVillage: (t, say) => {
    // Como en src/pages/Games/wolfVillage/: el narrador llama y duerme a cada personaje, los avisos del día y quién gana.
    // Nunca dice nombres de jugadores.
    WOLF_VOICE_KEYS.forEach((key) => say(t(`games.wolfVillage.${key}`)));
  },
  storyMaker: (t, say) => {
    // Como en StoryMaker.jsx: la historia se lee entera y suena por oraciones (cada cara de
    // cada dado es una oración, y al tocar un dado se dice solo la suya), más el «¿Y si…?» y los retos.
    say(t('games.storyMaker.intro'));
    say.sentences(t('games.storyMaker.yourTurn'));
    STORY_DICE.forEach((die) => die.faces.forEach(({ id }) => say(t(`games.storyMaker.dice.${die.id}.${id}`))));
    STORY_WHAT_IFS.forEach(({ id }) => say(t(`games.storyMaker.whatIf.${id}`)));
    STORY_CHALLENGES.forEach(({ id }) => say(t(`games.storyMaker.challenges.${id}`)));
  },
  positions: (t, say) => {
    say(t('games.positions.wellDone'));
    ITEMS.forEach(({ id }) => {
      const item = t(`games.positions.items.${id}`);
      PLACES.forEach((place) => place.positions.forEach((pos) => {
        const where = t(`games.positions.where.${place.id}.${pos}`);
        say(t('games.positions.prompt', { item, where }));
        say(t('games.positions.correct', { Item: capitalize(item), where }));
        say(t('games.positions.tryAgain', { item, where }));
      }));
    });
  },
  sameDifferent: (t, say, lang) => {
    say(t('games.sameDifferent.prompt'));
    say(t('games.sameDifferent.wellDone'));
    // Por trozos: cualquier dibujo con cualquier otro (A sale con mayúscula al empezar la oración).
    const ids = keysOf(t, 'games.sameDifferent.names');
    const keys = ['correctSame', 'correctDifferent', 'lookSame', 'lookDifferent'];
    ids.forEach((a) => ids.forEach((b) => keys.forEach((k) => {
      const pair = { A: capitalize(t(`games.sameDifferent.names.${a}`)), b: t(`games.sameDifferent.names.${b}`) };
      say.parts(voiceLine({ t, lang }, `games.sameDifferent.${k}`, pair, { cut: 'pair' }));
    })));
  },
  spotTheDifference: (t, say) => {
    say(t('games.spotTheDifference.wellDone'));
    say(t('games.spotTheDifference.allFound'));
    const { min, max } = GAME_SETTINGS.spotTheDifference.differences;
    range(min, max).forEach((count) => say(t('games.spotTheDifference.prompt', { count })));
    range(1, max - 1).forEach((n) => say(String(n))); // cuenta las que lleva
  },
  seekFind: (t, say) => {
    say(t('games.seekFind.prompt'));
    say(t('games.seekFind.pageDone'));
    SEEK_FIND_PAGES.filter((p) => p.kind === 'color').forEach((p) => say(t(`games.seekFind.colorPrompt.${p.id}`)));
    SEEK_FIND_THINGS.forEach(({ id }) => {
      const thing = t(`games.seekFind.things.${id}`);
      say(thing); // al encontrarla
      say(t('games.seekFind.find', { thing })); // al tocarla en la lista
    });
  },
  nativity: (t, say) => {
    ['prompt', 'zoneDone', 'riddlesDone', 'freeHello'].forEach((k) => say(t(`games.nativity.${k}`)));
    NATIVITY_PIECES.forEach(({ id }) => {
      say(t(`games.nativity.names.${id}`)); // al cogerla
      say(t(`games.nativity.facts.${id}`)); // al colocarla o tocarla
    });
    NATIVITY_RIDDLES.forEach((r) => r.pieces.forEach((id) => say(t(`games.nativity.riddles.${id}`))));
  },
  alphabet: (t, say) => {
    say(t('games.alphabet.wellDone'));
    const letters = t('games.alphabet.letters', { returnObjects: true }) || [];
    letters.forEach((target) => {
      say(t('games.alphabet.prompt', { name: target.name }));
      say(t('games.alphabet.correct', { name: capitalize(target.name), word: target.word }));
      // "Esa es la be. ¿Dónde está la a?": 27 × 26 combinaciones, se graba por oraciones.
      letters.forEach((tapped) => {
        if (tapped !== target) say.sentences(t('games.alphabet.tryAgain', { name: tapped.name, target: target.name }));
      });
    });
  },
  lettersNumbers: (t, say, lang) => {
    ['missingLetter', 'count', 'orderLetters', 'orderNumbers', 'orderDone', 'tryAgain', 'levelDone']
      .forEach((k) => say(t(`games.lettersNumbers.${k}`)));
    const letters = t('games.alphabet.letters', { returnObjects: true }) || [];
    letters.forEach((l, i) => {
      say(t('games.alphabet.prompt', { name: l.name }));
      say(t('games.alphabet.correct', { name: capitalize(l.name), word: l.word }));
      if (i > 0) say(t('games.lettersNumbers.beforeLetter', { name: l.name }));
      if (i < letters.length - 1) say(t('games.lettersNumbers.afterLetter', { name: l.name }));
      say(l.name); // ordenar: dice cada letra al colocarla
    });
    const max = GAME_SETTINGS.lettersNumbers.maxNumber.max;
    range(1, max).forEach((n) => {
      const number = numberWord(n, lang);
      say(t('games.lettersNumbers.findNumber', { number }));
      say(t('games.lettersNumbers.correctNumber', { number: capitalize(number) }));
      if (n > 1) say(t('games.lettersNumbers.beforeNumber', { number }));
      if (n < max) say(t('games.lettersNumbers.afterNumber', { number }));
      say(number); // ordenar
    });
  },
  // Los cinco usan también frases de «Letras y números» y del abecedario (preguntas, aciertos, letras y números).
  wordTrain: (t, say) => {
    (t('games.wordTrain.words', { returnObjects: true }) || []).forEach(({ word }) => {
      say(t('games.wordTrain.prompt', { word }));
      say.sentences(t('games.wordTrain.done', { word, Word: capitalize(word) }));
    });
    (t('games.alphabet.letters', { returnObjects: true }) || []).forEach((l) => say(l.name));
  },
  hungryMonster: (t, say, lang) => {
    ['tooMuch', 'stillHungry'].forEach((k) => say(t(`games.hungryMonster.${k}`)));
    // «¡Quiero siete!» y «¡Quiero tres más dos!», por trozos: los números ya se graban sueltos.
    say.parts(voiceLine({ t, lang }, 'games.hungryMonster.ask', { n: 1 }, { numbers: ['n'] }));
    ['askPlus', 'askMinus'].forEach((k) => say.parts(voiceLine({ t, lang }, `games.hungryMonster.${k}`, { a: 2, b: 1 }, { numbers: ['a', 'b'] })));
    range(1, 50).forEach((n) => say(numberWord(n, lang))); // va contando lo que come
  },
  bubblePop: (t, say) => { say(t('games.bubblePop.down')); },
  dotToDot: (t, say, lang) => {
    keysOf(t, 'games.dotToDot.prompts').forEach((k) => say(t(`games.dotToDot.prompts.${k}`)));
    DOT_DRAWINGS.forEach((d) => {
      say.sentences(t('games.dotToDot.reveal', { thing: t(`games.dotToDot.things.${d.id}`) }));
      if (d.kind !== 'letters') d.points.forEach((_, i) => say(numberWord(dotLabel(d, i), lang)));
    });
  },
  frogJump: (t, say, lang) => {
    ['skip2', 'skip5'].forEach((k) => say(t(`games.frogJump.${k}`)));
    ['forward', 'back'].forEach((k) => say.parts(voiceLine({ t, lang }, `games.frogJump.${k}`, { n: 2 }, { numbers: ['n'] })));
    range(0, 20).forEach((n) => say(numberWord(n, lang)));
  },
  timesTables: (t, say, lang) => {
    const w = (n) => numberWord(n, lang);
    ['tryAgain', 'wellDone', 'keepGoing'].forEach((k) => say(t(`games.timesTables.${k}`)));
    // Al acertar: "¡Muy bien! Tres por cuatro, doce." → se graba por oraciones.
    (t('games.timesTables.praise', { returnObjects: true }) || []).forEach((p) => say(p));
    const max = GAME_SETTINGS.timesTables.maxFactor.max;
    range(1, 10).forEach((a) => {
      say(t('games.timesTables.newMedal', { n: w(a) }));
      range(1, max).forEach((b) => {
        say(t('games.timesTables.question', { a: w(a), b: w(b) }));
        say(t('games.timesTables.fact', { a: capitalize(w(a)), b: w(b), c: w(a * b) }));
      });
    });
  },
  tapTheFly: (t, say, lang) => {
    ['startSpeech', 'ladybugOops', 'hurry', 'newRecord'].forEach((k) => say(t(`games.tapTheFly.${k}`)));
    [2, 3].forEach((n) => say(t('games.tapTheFly.comboSpeech', { n }))); // multiplicador x2 y x3
    // Fin: "¡Se acabó el tiempo! ¡Has conseguido N puntos!" (+ "¡Nuevo récord!"), por oraciones hasta 100…
    range(0, TAP_THE_FLY_WHOLE_MAX).forEach((count) => say.sentences(t('games.tapTheFly.timeUpSpeech', { count })));
    // …y por trozos para cualquier puntuación (el número, en palabras: unos 120 trozos por idioma).
    [2, 101].forEach((count) => say.parts(voiceLine({ t, lang }, 'games.tapTheFly.timeUpSpeech', { count }, { numbers: ['count'] })));
    // Todas las piezas de 0 a 9999 (se repiten mucho: quedan unas 120 distintas por idioma).
    range(0, MAX_SPELLED).forEach((n) => numberParts(n, lang).forEach((p) => say(p)));
  },
  // Reloj: "¿Qué hora es?" y las frases con la hora, que se graban aparte ("Pon el reloj en esta hora." + "Son las tres y cuarto.").
  clock: (t, say, lang) => {
    ['prompt.read', 'prompt.set', 'prompt.match', 'correct', 'tryAgain', 'tryAgainSet', 'wellDone'].forEach((k) => say(t(`games.clock.${k}`)));
    const all = timesOf(CLOCK_LEVELS[CLOCK_LEVELS.length - 1]); // el último nivel tiene todos los minutos
    all.forEach((time) => say(sayTime(time, lang)));
  },
  trafficJam: (t, say) => { say(t('games.trafficJam.goal')); say(t('games.trafficJam.wellDone')); },
  screwJam: (t, say) => { say(t('games.screwJam.goal')); say(t('games.screwJam.wellDone')); },
  sudoku: (t, say) => { say(t('games.sudoku.goal')); say(t('games.sudoku.wellDone')); },
  // Laberintos: consigna (sin o con estrellas) y victoria de cada temática, y el aviso de que faltan estrellas.
  maze: (t, say) => {
    MAZE_THEMES.forEach(({ id }) => ['goal', 'goalStars', 'win'].forEach((k) => say(t(`games.maze.themes.${id}.${k}`))));
    say(t('games.maze.needStars'));
  },
};

/** { lang: Map(key → { key, text, games:Set }) } y recuento por juego. */
export const buildInventory = () => {
  const byLang = {};
  const perGame = {};
  LANGS.forEach((lang) => {
    const t = i18n.getFixedT(lang);
    const map = new Map();
    byLang[lang] = map;
    Object.entries(GAMES).forEach(([game, fn]) => {
      const mine = new Set();
      const add = (text) => {
        const clean = normalizeText(text);
        if (!clean) return;
        if (/^(games|voice)\.[\w.]+$/.test(clean)) throw new Error(`Falta traducción (${lang}): ${clean}`);
        const key = voiceKey(clean);
        const prev = map.get(key);
        if (prev && prev.text !== clean) throw new Error(`Colisión de clave ${key}: "${prev.text}" / "${clean}"`);
        if (!prev) map.set(key, { key, text: clean, games: new Set() });
        map.get(key).games.add(game);
        mine.add(key);
      };
      const say = (text) => add(text);
      say.sentences = (text) => splitSentences(text).forEach(add);
      say.parts = ({ parts }) => parts.forEach(add);
      fn(t, say, lang);
      perGame[game] = perGame[game] || {};
      perGame[game][lang] = mine.size;
    });
  });
  return { byLang, perGame };
};

const render = ({ byLang, perGame }) => {
  const languages = Object.fromEntries(LANGS.map((lang) => [lang, {
    count: byLang[lang].size,
    phrases: [...byLang[lang].values()]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(({ key, text, games }) => ({ key, text, games: [...games].sort() })),
  }]));
  const json = `${JSON.stringify({
    about: 'Frases habladas de la web. Generado por scripts/voice/inventory.mjs; no editar a mano.',
    keyFormula: 'voiceKey(texto) de src/lib/voice/key.js',
    languages,
  }, null, 1)}\n`;

  const lines = [];
  lines.push('# Inventario de voces');
  lines.push('');
  lines.push('Generado por `node scripts/voice/inventory.mjs`; no editar a mano. La lista completa, con la clave de cada audio, está en `phrases.json`.');
  lines.push('');
  lines.push('Las frases con muchas combinaciones se graban por trozos y la web las encadena:');
  lines.push('');
  lines.push('- **Abecedario**, "Esa es la be. ¿Dónde está la a?": cada oración por separado (27 × 26 combinaciones → 54 audios).');
  lines.push('- **¿Igual o diferente?**, "¡Sí, son diferentes! Manzana roja y manzana verde.": "¡Sí, son diferentes!" + "Manzana roja" + "y manzana verde." (cada dibujo con cualquier otro).');
  lines.push('- **¿Qué hora es?**, "Pon el reloj en esta hora. Son las tres y cuarto.": la pregunta y la hora por separado (144 horas, de 5 en 5 minutos).');
  lines.push(`- **Atrapa la mosca**, puntuación final: frase entera por oraciones hasta ${TAP_THE_FLY_WHOLE_MAX} puntos; por encima, "¡Has conseguido" + número en palabras por trozos ("trescientos" + "cincuenta y siete") + "puntos!".`);
  lines.push('');
  lines.push('## Audios por juego e idioma');
  lines.push('');
  lines.push(`| Juego | ${LANGS.join(' | ')} |`);
  lines.push(`| --- | ${LANGS.map(() => '---:').join(' | ')} |`);
  Object.entries(perGame).forEach(([game, counts]) => {
    lines.push(`| ${game} | ${LANGS.map((l) => counts[l]).join(' | ')} |`);
  });
  lines.push(`| **Total sin repetir** | ${LANGS.map((l) => `**${byLang[l].size}**`).join(' | ')} |`);
  lines.push('');
  lines.push('Cada idioma se graba con dos voces (femenina y masculina).');
  lines.push('');
  LANGS.forEach((lang) => {
    lines.push(`## ${lang}`);
    lines.push('');
    Object.keys(perGame).forEach((game) => {
      const texts = [...byLang[lang].values()].filter((p) => p.games.has(game)).map((p) => p.text);
      lines.push(`<details><summary>${game} (${texts.length})</summary>`);
      lines.push('');
      texts.sort((a, b) => a.localeCompare(b, lang)).forEach((x) => lines.push(`- ${x}`));
      lines.push('');
      lines.push('</details>');
      lines.push('');
    });
  });
  return { json, md: `${lines.join('\n')}\n` };
};

const main = () => {
  const { json, md } = render(buildInventory());
  if (process.argv.includes('--check')) {
    const same = (p, s) => fs.existsSync(p) && fs.readFileSync(p, 'utf8') === s;
    if (same(OUT_JSON, json) && same(OUT_MD, md)) {
      console.log('Inventario de voces al día.');
      return;
    }
    console.error('El inventario de voces está desactualizado: ejecuta "npm run voice:inventory" y genera los audios que falten.');
    process.exit(1);
  }
  fs.writeFileSync(OUT_JSON, json);
  fs.writeFileSync(OUT_MD, md);
  const data = JSON.parse(json);
  console.log(`Inventario escrito: ${LANGS.map((l) => `${l} ${data.languages[l].count}`).join(', ')} frases.`);
};

main();
