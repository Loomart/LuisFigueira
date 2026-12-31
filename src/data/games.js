import { lazy } from 'react';
import penguin from '../assets/images/polarGangsters/p1.webp';
import polarBear from '../assets/images/polarGangsters/b1.webp';
import coin from '../assets/images/polarGangsters/coin.webp';
import key from '../assets/images/polarGangsters/key.webp';
import chest from '../assets/images/polarGangsters/chest.webp';
import scout from '../assets/images/scoutBoy/run-0003.png';

/**
 * Game sections, shown as accordion panels in this order.
 * - `id`: unique key, also used for i18n: games.categories.<id>.{title,description}
 * - `emoji`: icon shown in the section header
 * - `color`: accent color for the section header
 * All sections start collapsed; the Games page remembers which ones are open (cookie, with preferences consent).
 */
export const gameCategories = [
  { id: 'learn', emoji: '📚', color: '#4f46e5' },
  { id: 'discover', emoji: '🔎', color: '#0891b2' },
  { id: 'adventure', emoji: '🗺️', color: '#ea580c' },
  { id: 'arcade', emoji: '🕹️', color: '#db2777' },
  { id: 'casino', emoji: '🎰', color: '#b8860b' },
];

/**
 * Games registry.
 * - `id`: unique key, also used for i18n: games.items.<id>.{title,description}
 * - `emoji`: small icon used in lists (e.g. the Admin game settings)
 * - `category`: id of a section in `gameCategories`
 * - `audience`: who sees it on /games: 'kid' (Peques), 'adult' (Mayores) or both
 * - `cover`: card picture, drawn by GameCover (no image files needed)
 *     - `colors`: [from, to] background gradient
 *     - `main`: big centered picture, an emoji string or an imported image
 *     - `extras`: up to three smaller pictures around it (emoji or image)
 * - `component`: optional React component rendered inside the modal.
 *   If omitted, a "coming soon" message is shown.
 *
 * To add a game: add an entry here, add games.items.<id> to the four
 * locale files (es, en, pt, fr), pick an existing `category` and an `audience`.
 */
export const games = [
  // Aprender: números, letras, colores y formas
  {
    id: 'numbers',
    emoji: '🔢',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fde68a', '#fb923c'], main: '🔢', extras: ['🍎', '🍎'] },
    component: lazy(() => import('../pages/Games/Numbers')),
  },
  {
    id: 'drawNumbers',
    emoji: '✏️',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#bfdbfe', '#818cf8'], main: '✏️', extras: ['3', 'A'] },
    component: lazy(() => import('../pages/Games/DrawNumbers')),
  },
  {
    id: 'vowels',
    emoji: '🔤',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fbcfe8', '#c084fc'], main: '🔤', extras: ['🐝', '🦉'] },
    component: lazy(() => import('../pages/Games/Vowels')),
  },
  {
    id: 'alphabet',
    emoji: '🔠',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fef9c3', '#34d399'], main: '🔠', extras: ['B', '⚽'] },
    component: lazy(() => import('../pages/Games/Alphabet')),
  },
  {
    id: 'lettersNumbers',
    emoji: '🔡',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#c7d2fe', '#f59e0b'], main: '🔡', extras: ['Z', '50'] },
    component: lazy(() => import('../pages/Games/LettersNumbers')),
  },
  {
    id: 'wordTrain',
    emoji: '🚂',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fecaca', '#38bdf8'], main: '🚂', extras: ['A', '🐱', 'B'] },
    component: lazy(() => import('../pages/Games/WordTrain')),
  },
  {
    id: 'hungryMonster',
    emoji: '👾',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#ddd6fe', '#f97316'], main: '👾', extras: ['🍪', '7', '🍪'] },
    component: lazy(() => import('../pages/Games/HungryMonster')),
  },
  {
    id: 'bubblePop',
    emoji: '🫧',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#a5f3fc', '#2563eb'], main: '🫧', extras: ['b', '🐡', '3'] },
    component: lazy(() => import('../pages/Games/BubblePop')),
  },
  {
    id: 'dotToDot',
    emoji: '✏️',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fef9c3', '#a78bfa'], main: '⭐', extras: ['1', '2', '3'] },
    component: lazy(() => import('../pages/Games/DotToDot')),
  },
  {
    id: 'frogJump',
    emoji: '🐸',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#a5f3fc', '#22c55e'], main: '🐸', extras: ['🪰', '5', '🪷'] },
    component: lazy(() => import('../pages/Games/FrogJump')),
  },
  {
    id: 'timesTables',
    emoji: '✖️',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fde68a', '#38bdf8'], main: '✖️', extras: ['3', '12', '🏅'] },
    component: lazy(() => import('../pages/Games/TimesTables')),
  },
  {
    id: 'colors',
    emoji: '🎨',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fecaca', '#facc15'], main: '🎨', extras: ['🍓', '🐳'] },
    component: lazy(() => import('../pages/Games/Colors')),
  },
  {
    id: 'shapeSorter',
    emoji: '🔷',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#a7f3d0', '#38bdf8'], main: '🔷', extras: ['🔺', '🟡'] },
    component: lazy(() => import('../pages/Games/ShapeSorter')),
  },
  {
    id: 'clock',
    emoji: '🕒',
    category: 'learn',
    audience: ['kid'],
    cover: { colors: ['#fef3c7', '#60a5fa'], main: '🕒', extras: ['⏰', '🌞', '🌙'] },
    component: lazy(() => import('../pages/Games/Clock')),
  },
  {
    id: 'trafficJam',
    emoji: '🚗',
    category: 'learn',
    audience: ['kid', 'adult'],
    cover: { colors: ['#fecaca', '#3b82f6'], main: '🚗', extras: ['🚚', '🏁'] },
    component: lazy(() => import('../pages/Games/TrafficJam')),
  },
  {
    id: 'screwJam',
    emoji: '🔩',
    category: 'learn',
    audience: ['kid', 'adult'],
    cover: { colors: ['#fed7aa', '#64748b'], main: '🔩', extras: ['🧰', '🪛'] },
    component: lazy(() => import('../pages/Games/ScrewJam')),
  },
  {
    id: 'sudoku',
    emoji: '🧩',
    category: 'learn',
    audience: ['kid', 'adult'],
    cover: { colors: ['#ddd6fe', '#22c55e'], main: '🧩', extras: ['🍎', '9'] },
    component: lazy(() => import('../pages/Games/Sudoku')),
  },
  {
    id: 'maze',
    emoji: '🐭',
    category: 'learn',
    audience: ['kid', 'adult'],
    cover: { colors: ['#fef3c7', '#84cc16'], main: '🐭', extras: ['🧀', '⭐'] },
    component: lazy(() => import('../pages/Games/Maze')),
  },
  {
    id: 'jigsaw',
    emoji: '🧩',
    category: 'learn',
    audience: ['kid', 'adult'],
    cover: { colors: ['#fbcfe8', '#7c3aed'], main: '🧩', extras: ['📷', '🦕'] },
    // Tiene su propio botón ⛶ en la barra de herramientas (el modelo del botón común): sin el de la ventana.
    ownMaximize: true,
    component: lazy(() => import('../pages/Games/Jigsaw')),
  },

  // Descubrir: el mundo que les rodea
  {
    id: 'animalSounds',
    emoji: '🐮',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#bbf7d0', '#4ade80'], main: '🐮', extras: ['🐶', '🦆'] },
    component: lazy(() => import('../pages/Games/AnimalSounds')),
  },
  {
    id: 'schoolThings',
    emoji: '🎒',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#fef08a', '#f97316'], main: '🎒', extras: ['✏️', '📏'] },
    component: lazy(() => import('../pages/Games/SchoolThings')),
  },
  {
    id: 'connectPaths',
    emoji: '🛤️',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#fde68a', '#38bdf8'], main: '🛤️', extras: ['🧸', '📦'] },
    component: lazy(() => import('../pages/Games/ConnectPaths')),
  },
  {
    id: 'chores',
    emoji: '🧹',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#e0f2fe', '#60a5fa'], main: '🧹', extras: ['🧺', '🍽️'] },
    component: lazy(() => import('../pages/Games/Chores')),
  },
  {
    id: 'positions',
    emoji: '📍',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#fde68a', '#a78bfa'], main: '⚽', extras: ['🧺', '📦'] },
    component: lazy(() => import('../pages/Games/Positions')),
  },
  {
    id: 'oddOneOut',
    emoji: '🧐',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#ddd6fe', '#f472b6'], main: '🧐', extras: ['🎈', '🐷'] },
    component: lazy(() => import('../pages/Games/OddOneOut')),
  },
  {
    id: 'sameDifferent',
    emoji: '👀',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#d9f99d', '#2dd4bf'], main: '👀', extras: ['🍎', '🍏'] },
    component: lazy(() => import('../pages/Games/SameDifferent')),
  },
  {
    id: 'twinAnimals',
    emoji: '🐾',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#fef08a', '#4ade80'], main: '🦁', extras: ['🐸', '🦁', '🐙'] },
    component: lazy(() => import('../pages/Games/TwinAnimals')),
  },
  {
    id: 'farm',
    emoji: '🌾',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#bbf7d0', '#facc15'], main: '🐔', extras: ['🥕', '🌻', '🐄'] },
    component: lazy(() => import('../pages/Games/Farm')),
  },
  {
    id: 'quizRocket',
    emoji: '🚀',
    category: 'discover',
    audience: ['kid', 'adult'],
    cover: { colors: ['#312e81', '#0e7490'], main: '🚀', extras: ['⭐', '👽', '❓'] },
    component: lazy(() => import('../pages/Games/QuizRocket')),
  },
  {
    id: 'senseCheck',
    emoji: '🦅',
    category: 'discover',
    audience: ['kid', 'adult'],
    cover: { colors: ['#bae6fd', '#f9a8d4'], main: '🦅', extras: ['🌈', '🐰', '👂'] },
    component: lazy(() => import('../pages/Games/SenseCheck')),
  },
  {
    id: 'storyMaker',
    emoji: '📖',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#fde68a', '#c084fc'], main: '🎲', extras: ['🐉', '🏰', '💭'] },
    component: lazy(() => import('../pages/Games/StoryMaker')),
  },
  {
    id: 'spotTheDifference',
    emoji: '🔍',
    category: 'discover',
    audience: ['kid', 'adult'],
    cover: { colors: ['#bae6fd', '#a3e635'], main: '🔍', extras: ['🐶', '🐱'] },
    component: lazy(() => import('../pages/Games/SpotTheDifference')),
  },
  {
    id: 'whatIsIt',
    emoji: '❓',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#fed7aa', '#f43f5e'], main: '❓', extras: ['🦒', '🚀'] },
    component: lazy(() => import('../pages/Games/WhatIsIt')),
  },
  {
    id: 'seekFind',
    emoji: '🔍',
    category: 'discover',
    audience: ['kid', 'adult'],
    cover: { colors: ['#e0f2fe', '#0ea5e9'], main: '🔍', extras: ['🐞', '🎈', '🚀'] },
    component: lazy(() => import('../pages/Games/SeekFind')),
  },
  {
    id: 'nativity',
    emoji: '⭐',
    category: 'discover',
    audience: ['kid'],
    cover: { colors: ['#312e81', '#d9a45b'], main: '🐑', extras: ['⭐', '🐫', '🏰'] },
    component: lazy(() => import('../pages/Games/Nativity')),
  },

  // Aventura: plataformas con mundos para explorar
  {
    id: 'polarGangstersAdventure',
    emoji: '🐧🏔️',
    category: 'adventure',
    audience: ['adult'],
    cover: { colors: ['#e0f2fe', '#38bdf8'], main: penguin, extras: [polarBear, key, chest] },
    component: lazy(() => import('../pages/Games/PolarGangstersAdventure')),
  },
  {
    id: 'scoutBoy',
    emoji: '🏕️',
    category: 'adventure',
    audience: ['adult'],
    cover: { colors: ['#fef3c7', '#65a30d'], main: scout, extras: ['⭐', '🏕️'] },
    component: lazy(() => import('../pages/Games/ScoutBoyAdventure')),
  },

  // Juego rápido: partidas cortas, solo o con un amigo
  {
    id: 'polarGangsters',
    emoji: '🐧',
    category: 'arcade',
    audience: ['adult'],
    cover: { colors: ['#cffafe', '#6366f1'], main: penguin, extras: [coin, coin] },
    component: lazy(() => import('../pages/Games/PolarGangsters')),
  },
  {
    id: 'ticTacToe',
    emoji: '❌⭕',
    category: 'arcade',
    audience: ['kid', 'adult'],
    cover: { colors: ['#fce7f3', '#a855f7'], main: '❌', extras: ['⭕', '⭕'] },
    component: lazy(() => import('../pages/Games/TicTacToe')),
  },
  {
    id: 'tapTheFly',
    emoji: '🪰',
    category: 'arcade',
    audience: ['kid', 'adult'],
    cover: { colors: ['#d9f99d', '#f59e0b'], main: '🪰', extras: ['🐞', '⏱️', '⭐'] },
    component: lazy(() => import('../pages/Games/TapTheFly')),
  },
  {
    id: 'wolfVillage',
    emoji: '🐺',
    category: 'arcade',
    audience: ['adult'],
    cover: { colors: ['#1e2456', '#7c2d3a'], main: '🐺', extras: ['🌕', '🔮', '🏡'] },
    component: lazy(() => import('../pages/Games/WolfVillage')),
  },

  // Casino: monedas ficticias en un monedero común (src/games/casino/), nunca dinero real
  {
    id: 'roulette',
    emoji: '🎡',
    category: 'casino',
    audience: ['adult'],
    cover: { colors: ['#166534', '#052e16'], main: '🎡', extras: ['🔴', '⚫', '🪙'] },
    component: lazy(() => import('../pages/Games/casino/Roulette')),
  },
  {
    id: 'blackjack',
    emoji: '🃏',
    category: 'casino',
    audience: ['adult'],
    cover: { colors: ['#15803d', '#14532d'], main: '🃏', extras: ['♠️', '♥️', '🪙'] },
    component: lazy(() => import('../pages/Games/casino/Blackjack')),
  },
  {
    id: 'holdem',
    emoji: '♠️',
    category: 'casino',
    audience: ['adult'],
    cover: { colors: ['#1e3a8a', '#0f172a'], main: '♠️', extras: ['🦊', '🦉', '🪙'] },
    component: lazy(() => import('../pages/Games/casino/Holdem')),
  },
  {
    id: 'slotFruits',
    emoji: '🍒',
    category: 'casino',
    audience: ['adult'],
    cover: { colors: ['#f97316', '#7c2d12'], main: '🍒', extras: ['7️⃣', '🔔', '🍋'] },
    component: lazy(() => import('../pages/Games/casino/Slots').then((m) => ({ default: m.SlotFruits }))),
  },
  {
    id: 'slotPirate',
    emoji: '🏴‍☠️',
    category: 'casino',
    audience: ['adult'],
    cover: { colors: ['#0ea5e9', '#082f49'], main: '🏴‍☠️', extras: ['👑', '🗺️', '🦜'] },
    component: lazy(() => import('../pages/Games/casino/Slots').then((m) => ({ default: m.SlotPirate }))),
  },
  {
    id: 'slotCosmic',
    emoji: '🚀',
    category: 'casino',
    audience: ['adult'],
    cover: { colors: ['#7c3aed', '#1e1b4b'], main: '🚀', extras: ['🪐', '👽', '🌟'] },
    component: lazy(() => import('../pages/Games/casino/Slots').then((m) => ({ default: m.SlotCosmic }))),
  },
];

/** Juegos que el admin puede ocultar al público (interruptor `build_<id>` de site_flags; ocultos por defecto, ver siteFlags.js). */
export const HIDEABLE_GAMES = [
  { id: 'penguins', icon: '🐧', games: ['polarGangstersAdventure', 'polarGangsters'] },
];
