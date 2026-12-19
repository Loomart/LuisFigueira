// Inventa historias: dados de cuentos y preguntas «¿Y si…?».
// Solo ids y dibujos; los textos (una oración por cara) viven en
// games.storyMaker.dice.<dado>.<id> y games.storyMaker.whatIf.<id> de los cuatro idiomas.
// Cada cara es una oración completa y sin género (vale para cualquier héroe), para que la
// historia se pueda leer en cualquier orden y la voz la diga por oraciones grabadas.

export const DICE = [
  {
    id: 'hero',
    color: '#f97316',
    faces: [
      { id: 'dragon', emoji: '🐉' },
      { id: 'princess', emoji: '👸' },
      { id: 'robot', emoji: '🤖' },
      { id: 'astronaut', emoji: '🧑‍🚀' },
      { id: 'wizard', emoji: '🧙' },
      { id: 'dinosaur', emoji: '🦖' },
      { id: 'unicorn', emoji: '🦄' },
      { id: 'cat', emoji: '🐱' },
      { id: 'ghost', emoji: '👻' },
      { id: 'fairy', emoji: '🧚' },
      { id: 'alien', emoji: '👽' },
      { id: 'superhero', emoji: '🦸' },
    ],
  },
  {
    id: 'place',
    color: '#0ea5e9',
    faces: [
      { id: 'castle', emoji: '🏰' },
      { id: 'forest', emoji: '🌲' },
      { id: 'moon', emoji: '🌙' },
      { id: 'sea', emoji: '🌊' },
      { id: 'desert', emoji: '🏜️' },
      { id: 'volcano', emoji: '🌋' },
      { id: 'island', emoji: '🏝️' },
      { id: 'city', emoji: '🏙️' },
      { id: 'mountain', emoji: '🏔️' },
      { id: 'circus', emoji: '🎪' },
      { id: 'school', emoji: '🏫' },
      { id: 'cloud', emoji: '☁️' },
    ],
  },
  {
    id: 'thing',
    color: '#a855f7',
    faces: [
      { id: 'umbrella', emoji: '☂️' },
      { id: 'key', emoji: '🔑' },
      { id: 'map', emoji: '🗺️' },
      { id: 'gem', emoji: '💎' },
      { id: 'balloon', emoji: '🎈' },
      { id: 'wand', emoji: '🪄' },
      { id: 'egg', emoji: '🥚' },
      { id: 'book', emoji: '📖' },
      { id: 'crown', emoji: '👑' },
      { id: 'telescope', emoji: '🔭' },
      { id: 'cake', emoji: '🎂' },
      { id: 'gift', emoji: '🎁' },
    ],
  },
  {
    id: 'surprise',
    color: '#22c55e',
    faces: [
      { id: 'snow', emoji: '❄️' },
      { id: 'candy', emoji: '🍬' },
      { id: 'storm', emoji: '⛈️' },
      { id: 'upsideDown', emoji: '🙃' },
      { id: 'rainbow', emoji: '🌈' },
      { id: 'door', emoji: '🚪' },
      { id: 'dark', emoji: '🌑' },
      { id: 'talking', emoji: '🦜' },
      { id: 'float', emoji: '🫧' },
      { id: 'sneeze', emoji: '🤧' },
      { id: 'music', emoji: '🎶' },
      { id: 'tiny', emoji: '🐜' },
    ],
  },
];

export const WHAT_IFS = [
  { id: 'animalsTalk', emoji: '🐶' },
  { id: 'fly', emoji: '🕊️' },
  { id: 'ant', emoji: '🐜' },
  { id: 'chocolateHouse', emoji: '🍫' },
  { id: 'invisible', emoji: '🫥' },
  { id: 'candyRain', emoji: '🍭' },
  { id: 'dinoPet', emoji: '🦕' },
  { id: 'moonHome', emoji: '🌙' },
  { id: 'underwater', emoji: '🐠' },
  { id: 'toysAlive', emoji: '🧸' },
  { id: 'greenSky', emoji: '🎨' },
  { id: 'magicDoor', emoji: '🚪' },
  { id: 'dragonVisit', emoji: '🐉' },
  { id: 'noNight', emoji: '🌞' },
  { id: 'treeHouse', emoji: '🌳' },
  { id: 'robotHelper', emoji: '🤖' },
  { id: 'cloudBed', emoji: '☁️' },
  { id: 'newAnimal', emoji: '🦄' },
];

// Cara al azar de un dado, distinta de la actual (si la hay).
export const rollFace = (die, current, random = Math.random) => {
  const pool = die.faces.filter((f) => f.id !== current);
  return pool[Math.floor(random() * pool.length)].id;
};

export const shuffle = (arr, random = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
