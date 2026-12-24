/**
 * Registro de parámetros de los juegos. Es la única fuente de verdad:
 *  - los juegos leen sus valores (con estos límites) vía useGameSettings(id)
 *  - el panel admin genera el formulario a partir de este registro
 * Etiquetas: admin.gameSettings.params.<juego>.<parámetro>
 * Para añadir un parámetro basta con declararlo aquí y usarlo en el juego.
 * Un parámetro con `toggle: true` vale 0 (no) o 1 (sí) y el panel lo muestra como casilla.
 */

// Pistas que salen tras fallar (p. ej. la respuesta buena late o se ve en gris).
// Apagadas por defecto: los peques fallaban a propósito para verlas. Se encienden en el panel.
const HINTS = { default: 0, min: 0, max: 1, step: 1, toggle: true };
export const GAME_SETTINGS = {
  ticTacToe: {
    blockChance: { default: 40, min: 0, max: 100, step: 5, unit: '%' },
    computerDelay: { default: 700, min: 200, max: 3000, step: 100, unit: 'ms' },
  },
  shapeSorter: {
    shapesPerRound: { default: 6, min: 2, max: 10, step: 1 },
    shapeCount: { default: 8, min: 4, max: 12, step: 1 },
  },
  numbers: {
    rounds: { default: 5, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 },
    maxNumber: { default: 10, min: 1, max: 10, step: 1 },
  },
  drawNumbers: {
    rounds: { default: 5, min: 1, max: 20, step: 1 },
    minCoverage: { default: 50, min: 20, max: 100, step: 5, unit: '%' }, // % de puntos de cada trazo que hay que repasar
    brushSize: { default: 26, min: 10, max: 50, step: 2, unit: 'px' },
  },
  whatIsIt: {
    seconds: { default: 5, min: 1, max: 60, step: 1, unit: 's' },
    rounds: { default: 10, min: 1, max: 60, step: 1 },
  },
  seekFind: {
    hints: HINTS, // tras 3 fallos seguidos, una cosa de la lista late en la lámina
    colorBoard: { default: 0, min: 0, max: 1, step: 1, toggle: true }, // 1 = láminas temáticas en color (más fácil)
  },
  nativity: {
    hints: HINTS, // adivinanzas: tras 2 fallos, la figura buena late
  },
  chores: {
    rounds: { default: 5, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 5, step: 1 },
  },
  polarGangsters: {
    goal: { default: 15, min: 5, max: 50, step: 5 },
    lives: { default: 3, min: 1, max: 5, step: 1 },
    speed: { default: 32, min: 15, max: 70, step: 1, unit: '%/s' },
  },
  polarGangstersAdventure: {
    lives: { default: 3, min: 1, max: 5, step: 1 },
    jumpPower: { default: 520, min: 480, max: 700, step: 10 },
    enemySpeed: { default: 60, min: 30, max: 120, step: 5, unit: 'px/s' },
    timeLimit: { default: 60, min: 20, max: 180, step: 5, unit: 's' },
  },
  scoutBoy: {
    jumpPower: { default: 520, min: 480, max: 700, step: 10 },
    enemySpeed: { default: 60, min: 30, max: 120, step: 5, unit: 'px/s' },
  },
  vowels: {
    rounds: { default: 5, min: 1, max: 20, step: 1 },
  },
  colors: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 },
    colorCount: { default: 6, min: 4, max: 10, step: 1 },
  },
  animalSounds: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 },
    animalCount: { default: 6, min: 4, max: 10, step: 1 },
  },
  schoolThings: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 },
    itemCount: { default: 6, min: 4, max: 12, step: 1 },
  },
  connectPaths: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 }, // caminos (sitios) por ronda
    curves: { default: 3, min: 0, max: 5, step: 1 }, // curvas del camino en la última ronda (la primera es recta)
    pathWidth: { default: 28, min: 16, max: 44, step: 2 }, // cuánto se puede separar el dedo del centro del camino
  },
  farm: {
    speed: { default: 1, min: 1, max: 10, step: 1, unit: '×' }, // las plantas y los animales van tantas veces más rápido
  },
  twinAnimals: {
    handSize: { default: 4, min: 2, max: 6, step: 1 }, // cartas de cada niño en "Dales la vuelta" y "Suelta tus cartas"
    // Pausa tras tocar un animal que no es. 0 por defecto: con 1,5 s los peques se quedaban
    // bloqueados (tocaban dos veces o con varios dedos) y parecía que el juego no respondía.
    penaltyMs: { default: 0, min: 0, max: 5000, step: 250, unit: 'ms' },
  },
  oddOneOut: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 4, min: 3, max: 5, step: 1 },
    groupCount: { default: 4, min: 2, max: 5, step: 1 },
  },
  positions: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 }, // si el sitio tiene menos posiciones compatibles, salen menos
    hints: HINTS, // tras 2 fallos, la escena buena late
  },
  sameDifferent: {
    rounds: { default: 8, min: 1, max: 20, step: 1 },
    // % de las parejas diferentes que se parecen mucho (manzana roja y verde, oso y panda...).
    similarChance: { default: 50, min: 0, max: 100, step: 10, unit: '%' },
  },
  spotTheDifference: {
    rounds: { default: 4, min: 1, max: 12, step: 1 },
    differences: { default: 3, min: 2, max: 6, step: 1 }, // las escenas tienen al menos 10 cosas
  },
  alphabet: {
    rounds: { default: 5, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 },
    // Las N primeras letras del abecedario del idioma (27 = todas, también con Ñ).
    letterCount: { default: 27, min: 3, max: 27, step: 1 },
  },
  clock: {
    rounds: { default: 6, min: 1, max: 20, step: 1 },
    options: { default: 3, min: 2, max: 4, step: 1 },
    // 1 = los minutos (00, 05, 10…) alrededor del reloj de agujas, de ayuda; 0 = sin ellos.
    minuteLabels: { default: 1, min: 0, max: 1, step: 1, toggle: true },
    hints: HINTS, // tras 2 fallos al poner la hora, se ven las agujas buenas en gris
  },
  lettersNumbers: {
    rounds: { default: 6, min: 2, max: 20, step: 1 }, // en "ordenar", la mitad (cada ronda son varios toques)
    options: { default: 4, min: 2, max: 6, step: 1 },
    maxNumber: { default: 50, min: 20, max: 50, step: 5 }, // números del 1 a este
    orderCount: { default: 5, min: 3, max: 7, step: 1 }, // fichas que hay que ordenar
  },
  wordTrain: {
    rounds: { default: 4, min: 1, max: 10, step: 1 }, // palabras por nivel
    extraTiles: { default: 3, min: 1, max: 5, step: 1 }, // letras que sobran en el nivel «extra»
  },
  hungryMonster: {
    rounds: { default: 5, min: 1, max: 15, step: 1 },
    showCount: { default: 1, min: 0, max: 1, step: 1, toggle: true }, // número de lo que lleva comido
  },
  bubblePop: {
    rounds: { default: 4, min: 1, max: 10, step: 1 }, // los niveles de orden son siempre dos filas
    pops: { default: 3, min: 1, max: 6, step: 1 }, // burbujas iguales que hay que explotar por ronda
    speed: { default: 100, min: 40, max: 200, step: 10, unit: '%' },
  },
  dotToDot: {
    hints: HINTS, // tras 2 fallos, el punto siguiente late (el primero late siempre)
  },
  frogJump: {
    rounds: { default: 5, min: 1, max: 15, step: 1 },
    hints: HINTS, // tras 2 fallos, la hoja buena se ilumina
  },
  timesTables: {
    rounds: { default: 10, min: 3, max: 30, step: 1 }, // preguntas por partida
    options: { default: 4, min: 2, max: 6, step: 1 }, // respuestas para elegir
    maxFactor: { default: 10, min: 5, max: 10, step: 1 }, // cada tabla llega hasta × este número
  },
  tapTheFly: {
    seconds: { default: 45, min: 15, max: 120, step: 5, unit: 's' },
    bonusSeconds: { default: 5, min: 1, max: 15, step: 1, unit: 's' }, // segundos de la mosca del reloj
    ladybugPenalty: { default: 15, min: 0, max: 50, step: 5 },
    maxFlies: { default: 8, min: 3, max: 15, step: 1 }, // moscas a la vez (se llega poco a poco)
    startSpeed: { default: 100, min: 50, max: 200, step: 10, unit: '%' }, // luego acelera sola
  },
  maze: {
    hints: HINTS, // botón 💡 que enseña unos pasos del camino
  },
};

const clamp = (value, { default: def, min, max }) => {
  const v = Math.round(Number(value));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
};

export const defaultsFor = (gameId) =>
  Object.fromEntries(Object.entries(GAME_SETTINGS[gameId] || {}).map(([k, spec]) => [k, spec.default]));

/** Valida/recorta un objeto de ajustes: claves desconocidas fuera, valores dentro de límites. */
export const sanitizeSettings = (gameId, raw) =>
  Object.fromEntries(
    Object.entries(GAME_SETTINGS[gameId] || {}).map(([k, spec]) => [k, clamp(raw?.[k], spec)])
  );
