// Preguntas de "Cohete sabio". Aquí solo van el id, el nivel y un dibujo; los textos están en
// los cuatro translation.json, en games.quizRocket.questions.<id> = { q, a: [buena, mala, mala, mala] }.
// Nivel 1: peldaños 1-4 (unos 6 años), nivel 2: 5-8, nivel 3: 9-12 (unos 9-10 años).
// Solo preguntas que valen igual en los cuatro idiomas (nada de letras ni de rimas) y sin nombres de personas.
// npm run verify:quiz-rocket comprueba que cada una tiene sus textos y cuatro respuestas distintas.
export const TIERS = 3;

const E = (id, emoji) => ({ id, tier: 1, emoji });
const M = (id, emoji) => ({ id, tier: 2, emoji });
const H = (id, emoji) => ({ id, tier: 3, emoji });

export const QUESTIONS = [
  E('catLegs', '🐱'), E('skyColor', '☀️'), E('cowSound', '🐄'), E('twoPlusTwo', '➕'),
  E('fruit', '🍌'), E('beesMake', '🐝'), E('weekDays', '📅'), E('fins', '🌊'),
  E('weSee', '👀'), E('bananaColor', '🍌'), E('biggest', '📏'), E('coldSeason', '❄️'),
  E('fiveMinusOne', '➖'), E('nest', '🪺'), E('threeSides', '🔺'), E('feet', '🦶'),
  E('rain', '🌧️'), E('canFly', '🪽'), E('bikeWheels', '🚲'), E('teeth', '🦷'),
  E('afterNine', '🔢'), E('stars', '🌙'), E('longNeck', '🦒'), E('handFingers', '✋'),

  M('blueYellow', '🎨'), M('ourPlanet', '🌍'), M('yearMonths', '🗓️'), M('threeTimesTwo', '✖️'),
  M('caterpillar', '🐛'), M('mammal', '🌊'), M('freeze', '🧊'), M('spiderLegs', '🕷️'),
  M('biggestOcean', '🌊'), M('plantsNeed', '🌱'), M('hourMinutes', '⏰'), M('tenMinusFour', '➖'),
  M('chameleon', '🎨'), M('squareSides', '🟥'), M('snailHouse', '🏠'), M('babyFrog', '🐸'),
  M('dayHours', '🕛'), M('piano', '🎹'), M('upsideDown', '🙃'), M('halfOfTen', '➗'),
  M('emerald', '💎'), M('astronaut', '🚀'), M('rainbow', '🌈'), M('heart', '❤️'),

  H('biggestPlanet', '🪐'), H('sevenTimesEight', '✖️'), H('hexagon', '⬡'), H('plantsGive', '🌳'),
  H('biggestAnimal', '🐋'), H('pyramids', '🏜️'), H('closestStar', '⭐'), H('boiling', '🌡️'),
  H('bones', '🦴'), H('redPlanet', '🔴'), H('herbivore', '🥬'), H('insectLegs', '🐞'),
  H('quarter', '🥧'), H('highestMountain', '🏔️'), H('atlantic', '🚢'), H('football', '⚽'),
  H('octagon', '🛑'), H('pouch', '🦘'), H('planets', '☀️'), H('hardest', '💎'),
  H('kilometre', '📏'), H('reptile', '🐊'), H('nineTimesNine', '✖️'), H('thermometer', '🌡️'),
];
