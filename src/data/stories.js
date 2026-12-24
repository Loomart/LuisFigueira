// Catálogo de la sección «Cuentos» (/cuentos). El texto y las páginas de cada cuento están en
// src/stories/books/<id>.js (se cargan al abrirlo); título y resumen, en `stories.books.<id>` de los
// cuatro idiomas. Portada: fondo + 1 a 3 dibujos, que se colocan solos. Ver src/stories/STORIES.md.

export const storyCategories = [
  { id: 'christmas', emoji: '🎄', color: '#d9343f', season: 'christmas' },
  { id: 'classics', emoji: '🐺', color: '#e2503f' },
  { id: 'fairy', emoji: '👑', color: '#c04fb8' },
  { id: 'fables', emoji: '🦊', color: '#d9822b' },
  { id: 'touch', emoji: '👆', color: '#1f9d6b' },
  { id: 'bedtime', emoji: '🌙', color: '#5b63d6' },
];

const book = (id, category, bg, ...things) => ({ id, category, cover: { bg, things } });

export const stories = [
  // Navidad y Reyes (solo del 1 de diciembre al 6 de enero)
  book('nutcracker', 'christmas', 'hall night', ['clara', { mood: 'joy' }], ['nutcracker', { mood: 'happy' }]),
  book('scrooge', 'christmas', 'city snow', ['scrooge', { mood: 'grumpy' }], ['spirit', { mood: 'joy' }]),
  book('matchGirl', 'christmas', 'city night', ['matchgirl', { mood: 'happy' }], ['match']),
  book('bethlehem', 'christmas', 'desert night', ['mary'], ['manger', { baby: 1 }], ['joseph']),
  book('nativityLamb', 'christmas', 'belen night', ['shepherdcrook', { mood: 'joy' }], ['sheep', { mood: 'joy' }]),
  book('dizzyReindeer', 'christmas', 'meadow snow', ['reindeer', { mood: 'wow' }], ['santa', { mood: 'joy' }]),
  book('littleFir', 'christmas', 'forest snow', ['rabbit', { mood: 'joy' }], ['xmastree'], ['mouse', { mood: 'joy' }]),
  book('threeKings', 'christmas', 'desert night', ['melchior', { mood: 'joy' }], ['gaspar', { mood: 'joy' }], ['balthazar', { mood: 'joy' }]),
  book('kingsLetter', 'christmas', 'city', ['girl', { mood: 'wow' }], ['letter']),
  book('hungryCamel', 'christmas', 'desert', ['camel', { mood: 'joy' }], ['🥖']),
  book('kingsParade', 'christmas', 'city night', ['wagon', { c: '#d9343f', who: 'melchior' }], ['wagon', { c: '#5b54c4', who: 'balthazar' }]),
  book('kingsNight', 'christmas', 'room night', ['pyjama', { mood: 'joy' }], ['👟'], ['pyjama2', { mood: 'joy' }]),
  book('roscon', 'christmas', 'kitchen', ['granny', { mood: 'joy' }], ['roscon']),
  // Clásicos
  book('redHood', 'classics', 'forest', ['redhood', { mood: 'happy' }], ['wolf', { mood: 'happy' }]),
  book('threePigs', 'classics', 'meadow', ['pig', { mood: 'joy' }], ['pig', { mood: 'happy' }], ['pig', { mood: 'joy' }]),
  book('goldilocks', 'classics', 'forest', ['goldilocks', { mood: 'wow' }], ['bear', { mood: 'happy' }]),
  book('uglyDuckling', 'classics', 'meadow', ['duckling'], ['ugly', { mood: 'sad' }], ['duckling']),
  book('beanstalk', 'classics', 'clouds', ['jack', { mood: 'joy' }], ['giant', { mood: 'happy' }]),
  book('gingerbread', 'classics', 'kitchen', ['ginger', { mood: 'joy', arms: 'up' }]),
  book('pussBoots', 'classics', 'meadow', ['cat', { mood: 'happy' }], ['castle']),
  book('sevenKids', 'classics', 'farm', ['goat', { mood: 'joy' }], ['goat', { mood: 'happy' }], ['goat', { mood: 'joy' }]),
  book('hanselGretel', 'classics', 'forest', ['hansel', { mood: 'happy' }], ['gretel', { mood: 'joy' }]),
  book('bremen', 'classics', 'forest night', ['donkey', { mood: 'joy' }], ['dog', { mood: 'joy' }], ['cat', { mood: 'joy' }]),
  // Princesas y magia
  book('sleepingBeauty', 'fairy', 'hall', ['rose', { mood: 'sleep' }], ['fairy', { mood: 'happy' }]),
  book('cinderella', 'fairy', 'hall night', ['cinderball', { mood: 'joy' }], ['prince', { mood: 'happy' }]),
  book('snowWhite', 'fairy', 'forest', ['snowwhite', { mood: 'happy' }], ['dwarf', { mood: 'joy' }]),
  book('rapunzel', 'fairy', 'meadow', ['tower'], ['rapunzel', { mood: 'happy' }]),
  book('frogPrince', 'fairy', 'meadow', ['princess', { mood: 'wow' }], ['frog', { mood: 'joy' }]),
  book('princessPea', 'fairy', 'hall', ['princess', { mood: 'happy' }], ['pea']),
  book('thumbelina', 'fairy', 'meadow', ['flower', { mood: 'joy' }], ['thumb', { mood: 'joy' }]),
  book('littleMermaid', 'fairy', 'under', ['mermaid', { mood: 'joy' }], ['fish']),
  book('beautyBeast', 'fairy', 'hall', ['beauty', { mood: 'happy' }], ['beast', { mood: 'happy' }]),
  book('elves', 'fairy', 'room night', ['elf', { mood: 'joy' }], ['shoe'], ['elf', { mood: 'joy' }]),
  // Fábulas
  book('boyWolf', 'fables', 'meadow', ['pedro', { mood: 'wow' }], ['sheep', { mood: 'happy' }], ['wolf', { mood: 'happy' }]),
  book('hareTortoise', 'fables', 'meadow', ['hare', { mood: 'joy' }], ['tortoise']),
  book('antGrasshopper', 'fables', 'meadow', ['ant'], ['cricket']),
  book('lionMouse', 'fables', 'forest', ['lion', { mood: 'happy' }], ['mouse', { mood: 'joy' }]),
  book('foxGrapes', 'fables', 'farm', ['fox', { mood: 'grumpy' }], ['🍇']),
  book('townMouse', 'fables', 'city', ['mouse', { mood: 'joy' }], ['mouse', { mood: 'wow' }]),
  book('crowPitcher', 'fables', 'meadow', ['crow'], ['jug', { level: 60 }]),
  book('goldenEggs', 'fables', 'farm', ['hen'], ['egg', { c: '#ffd23f' }]),
  book('foxStork', 'fables', 'meadow', ['fox', { mood: 'happy' }], ['stork']),
  book('northWind', 'fables', 'clouds', ['sun', { mood: 'joy' }], ['cloud', { mood: 'grumpy' }]),
  // Toca y juega
  book('whoHides', 'touch', 'farm', ['barn'], ['cow', { mood: 'joy' }]),
  book('rainbowCloud', 'touch', 'clouds', ['cloud', { mood: 'joy' }], ['sun', { mood: 'joy' }]),
  book('farmWakes', 'touch', 'farm dawn', ['cow', { mood: 'joy' }], ['rooster'], ['pig', { mood: 'joy' }]),
  book('snowFriend', 'touch', 'meadow snow', ['snowman', { mood: 'joy' }]),
  book('littleSeed', 'touch', 'meadow', ['seed', { mood: 'joy' }], ['flower', { mood: 'joy' }]),
  book('moonTrip', 'touch', 'moonland', ['rocket'], ['astronaut', { mood: 'joy' }]),
  book('underSea', 'touch', 'under', ['octopus', { mood: 'joy' }], ['crab', { mood: 'joy' }]),
  book('birthday', 'touch', 'pinkroom', ['teddy', { mood: 'joy', hat: 'party', hc: '#4f8fe8' }], ['cake'], ['gift']),
  book('forestBand', 'touch', 'forest', ['bear', { mood: 'joy' }], ['drum'], ['fox', { mood: 'joy' }]),
  book('colorTrain', 'touch', 'meadow', ['wagon', { c: '#4f8fe8', who: 'girl' }], ['wagon', { engine: 1, c: '#e2503f' }]),
  // Para dormir
  book('sleepyForest', 'bedtime', 'forest night', ['hedgehog', { mood: 'sleep' }], ['bear', { mood: 'sleep' }], ['rabbit', { mood: 'sleep' }]),
  book('sleepyMoon', 'bedtime', 'clouds night', ['moon', { full: 1, mood: 'sleep', hat: 1 }]),
  book('fallenStar', 'bedtime', 'meadow night', ['boy', { mood: 'joy' }], ['star', { mood: 'joy' }]),
  book('countSheep', 'bedtime', 'meadow night', ['sheep', { mood: 'joy' }], ['sheep', { mood: 'happy' }], ['sheep', { mood: 'sleep' }]),
  book('lostTeddy', 'bedtime', 'room night', ['pyjama', { mood: 'happy' }], ['teddy', { mood: 'happy' }]),
  book('lighthouse', 'bedtime', 'sea night', ['lighthouse'], ['boat']),
  book('monsterBed', 'bedtime', 'room night', ['girl', { mood: 'happy' }], ['monster', { mood: 'happy' }]),
  book('dreamBoat', 'bedtime', 'clouds night', ['boat', { who: [['boy', { mood: 'joy' }]] }]),
  book('owlDay', 'bedtime', 'forest', ['owl', { mood: 'wow' }], ['sun', { mood: 'joy' }]),
  book('rainyNight', 'bedtime', 'room night', ['dog', { mood: 'wow' }], ['girl', { mood: 'happy' }], ['cat', { mood: 'wow' }]),
];

export const storyIds = stories.map((s) => s.id);

// Sitio de cada dibujo de la portada según cuántos haya: [x, y, escala].
const SPOTS = {
  1: [[400, 480, 2.9]],
  2: [[250, 475, 2.3], [560, 475, 2.3]],
  3: [[160, 470, 1.9], [400, 480, 1.9], [640, 470, 1.9]],
};
// Dibujos con el centro en medio (no en los pies) o que piden otro tamaño.
const ADJUST = {
  camel: [-20, 0, 0.95], xmastree: [0, 0, 0.95], letter: [0, -110, 1], roscon: [0, 0, 0.75], '🥖': [0, -60, 0.9], '👟': [0, -20, 0.8],
  sun: [0, -190, 0.85], cloud: [0, -190, 0.95], moon: [0, -230, 0.95], star: [0, -150, 1.2], seed: [0, -70, 1.3], fish: [0, -170, 1.2],
  castle: [0, 0, 0.75], tower: [0, 0, 0.7], barn: [0, 0, 0.7], lighthouse: [0, 0, 0.75], rocket: [0, 0, 0.8], wagon: [0, 0, 0.9],
  boat: [0, -40, 0.9], pea: [0, -40, 3], shoe: [0, 0, 1], '🍇': [0, -150, 1], ant: [0, 0, 1.3], cricket: [0, 0, 1.3], egg: [0, 0, 1.2],
};

/** La portada como una página de cuento (sin nada que tocar). */
export const coverPage = ({ bg, things }) => ({
  bg,
  i: things.map(([k, opts = {}], n) => {
    const [x, y, s] = SPOTS[things.length][n];
    const [dx, dy, ds] = ADJUST[k] || [0, 0, 1];
    return [k, x + dx, y + dy, s * ds, opts];
  }),
});
