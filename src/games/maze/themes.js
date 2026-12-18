/**
 * Temáticas de "Laberintos": quién juega, adónde va y los colores del tablero. Solo cambian el aspecto y lo
 * que se dice; los niveles son los mismos. Textos en games.maze.themes.<id>.{name,goal,goalStars,win}.
 */
export const THEMES = [
  { id: 'mouse', hero: '🐭', goal: '🧀', floor: '#fff8db', wall: '#b45309', trail: '#fb923c' },
  { id: 'rabbit', hero: '🐰', goal: '🥕', floor: '#eaf7df', wall: '#3f7d20', trail: '#f97316' },
  { id: 'bee', hero: '🐝', goal: '🌻', floor: '#fff3c4', wall: '#92400e', trail: '#ea580c' },
  { id: 'penguin', hero: '🐧', goal: '🐟', floor: '#e6f4ff', wall: '#1e4f7a', trail: '#38bdf8' },
  { id: 'rocket', hero: '🚀', goal: '🪐', floor: '#1e1b4b', wall: '#c7d2fe', trail: '#f472b6' },
  { id: 'dog', hero: '🐶', goal: '🦴', floor: '#f5ecdc', wall: '#6b4423', trail: '#ef4444' },
];

/** Lo que hay que recoger antes de la meta (igual en todas las temáticas). */
export const STAR = '⭐';

export const themeById = (id) => THEMES.find((th) => th.id === id) || THEMES[0];
