/**
 * Contenido del juego "¿Qué es?".
 * - `kind`: cómo se dibuja el elemento ('emoji' | 'color' | 'shape').
 * - `value`: el emoji, el color hex o el id de la forma (ver SHAPES en el juego).
 * Los nombres viven en i18n: games.whatIsIt.items.<categoría>.<id>
 */
const emoji = (id, value) => ({ id, kind: 'emoji', value });

export const CATEGORIES = [
  {
    id: 'animals',
    icon: '🐶',
    items: [
      emoji('dog', '🐶'), emoji('cat', '🐱'), emoji('cow', '🐮'), emoji('pig', '🐷'), emoji('frog', '🐸'),
      emoji('lion', '🦁'), emoji('elephant', '🐘'), emoji('monkey', '🐵'), emoji('horse', '🐴'), emoji('chicken', '🐔'),
    ],
  },
  {
    id: 'shapes',
    icon: '🔷',
    items: ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart', 'diamond', 'oval', 'hexagon', 'pentagon']
      .map((id) => ({ id, kind: 'shape', value: id })),
  },
  {
    id: 'colors',
    icon: '🎨',
    items: [
      ['red', '#e74c3c'], ['blue', '#3498db'], ['yellow', '#f1c40f'], ['green', '#2ecc71'], ['orange', '#e67e22'],
      ['purple', '#9b59b6'], ['pink', '#ff7eb6'], ['brown', '#8d5a2b'], ['black', '#222222'], ['white', '#ffffff'],
    ].map(([id, value]) => ({ id, kind: 'color', value })),
  },
  {
    id: 'vehicles',
    icon: '🚗',
    items: [
      emoji('car', '🚗'), emoji('bus', '🚌'), emoji('bicycle', '🚲'), emoji('motorcycle', '🏍️'), emoji('train', '🚂'),
      emoji('plane', '✈️'), emoji('helicopter', '🚁'), emoji('ship', '🚢'), emoji('firetruck', '🚒'), emoji('ambulance', '🚑'),
    ],
  },
  {
    id: 'places',
    icon: '🏫',
    items: [
      emoji('school', '🏫'), emoji('park', '🏞️'), emoji('beach', '🏖️'), emoji('hospital', '🏥'), emoji('supermarket', '🛒'),
      emoji('library', '📚'), emoji('pool', '🏊'), emoji('zoo', '🦒'), emoji('cinema', '🎬'), emoji('bakery', '🥖'),
    ],
  },
  {
    id: 'fruits',
    icon: '🍎',
    items: [
      emoji('apple', '🍎'), emoji('banana', '🍌'), emoji('grapes', '🍇'), emoji('strawberry', '🍓'), emoji('orange', '🍊'),
      emoji('watermelon', '🍉'), emoji('pear', '🍐'), emoji('cherry', '🍒'), emoji('pineapple', '🍍'), emoji('kiwi', '🥝'),
    ],
  },
];

export const DEFAULT_SETTINGS = { seconds: 5, rounds: 10 };
export const LIMITS = { seconds: [1, 60], rounds: [1, 60] };
