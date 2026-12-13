/**
 * Games registry.
 * - `id`: unique key, also used for i18n: games.items.<id>.{title,description}
 * - `emoji`: icon shown on the list card
 * - `component`: optional React component (e.g. lazy(() => import('../pages/Games/ShapeSorter')))
 *   rendered inside the modal. If omitted, a "coming soon" message is shown.
 */
export const games = [
  { id: 'shapeSorter', emoji: '🔷', component: null },
  { id: 'memory', emoji: '🧠', component: null },
  { id: 'colors', emoji: '🎨', component: null },
];
