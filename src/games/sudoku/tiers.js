// Dificultades de "Sudoku": 6 niveles cada una. Las usan levels.js y los scripts de scripts/sudoku/.
export const LEVELS_PER_TIER = 6;
export const TIER_SPECS = [
  // size: lado del tablero; givens: [más, menos] pistas de partida (el generador reparte entre ambas);
  // maxTech: técnicas permitidas (3 = solo "singles", 6 = también candidatos bloqueados y parejas; ver model.TECHNIQUES);
  // needTech: técnica más difícil que tiene que hacer falta al menos una vez (-1 = ninguna); symmetric: huecos simétricos.
  // pictures: los símbolos son dibujos (frutas, animales) en vez de números; notes: se pueden apuntar notas.
  { id: 'beginner', color: '#16a34a', size: 4, givens: [11, 6], maxTech: 3, needTech: -1, symmetric: false, pictures: 'fruit', notes: false },
  { id: 'intermediate', color: '#ea580c', size: 6, givens: [22, 13], maxTech: 3, needTech: -1, symmetric: false, pictures: 'animals', notes: false },
  { id: 'advanced', color: '#2563eb', size: 9, givens: [40, 31], maxTech: 3, needTech: -1, symmetric: true, pictures: null, notes: true },
  { id: 'expert', color: '#7c3aed', size: 9, givens: [30, 24], maxTech: 6, needTech: 3, symmetric: true, pictures: null, notes: true },
];
