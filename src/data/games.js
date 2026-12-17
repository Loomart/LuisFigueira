import { lazy } from 'react';

/**
 * Games registry.
 * - `id`: unique key, also used for i18n: games.items.<id>.{title,description}
 * - `emoji`: icon shown on the list card
 * - `component`: optional React component rendered inside the modal.
 *   If omitted, a "coming soon" message is shown.
 */
export const games = [
  { id: 'ticTacToe', emoji: '❌⭕', component: lazy(() => import('../pages/Games/TicTacToe')) },
  { id: 'shapeSorter', emoji: '🔷', component: lazy(() => import('../pages/Games/ShapeSorter')) },
  { id: 'numbers', emoji: '🔢', component: lazy(() => import('../pages/Games/Numbers')) },
  { id: 'drawNumbers', emoji: '✏️', component: lazy(() => import('../pages/Games/DrawNumbers')) },
  { id: 'whatIsIt', emoji: '❓', component: lazy(() => import('../pages/Games/WhatIsIt')) },
  { id: 'chores', emoji: '🧹', component: lazy(() => import('../pages/Games/Chores')) },
  { id: 'vowels', emoji: '🔤', component: lazy(() => import('../pages/Games/Vowels')) },
  { id: 'colors', emoji: '🎨', component: lazy(() => import('../pages/Games/Colors')) },
  { id: 'animalSounds', emoji: '🐮', component: lazy(() => import('../pages/Games/AnimalSounds')) },
  { id: 'schoolThings', emoji: '🎒', component: lazy(() => import('../pages/Games/SchoolThings')) },
  { id: 'oddOneOut', emoji: '🧐', component: lazy(() => import('../pages/Games/OddOneOut')) },
  { id: 'alphabet', emoji: '🔠', component: lazy(() => import('../pages/Games/Alphabet')) },
  { id: 'polarGangsters', emoji: '🐧', component: lazy(() => import('../pages/Games/PolarGangsters')) },
  { id: 'polarGangstersAdventure', emoji: '🐧🏔️', component: lazy(() => import('../pages/Games/PolarGangstersAdventure')) },
  { id: 'scoutBoy', emoji: '🏕️', component: lazy(() => import('../pages/Games/ScoutBoyAdventure')) },
];
