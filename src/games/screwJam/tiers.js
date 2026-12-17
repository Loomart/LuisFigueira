// Dificultades de "Tornillos": 6 niveles cada una. Los usan levels.js y los scripts de scripts/screwJam/.
export const LEVELS_PER_TIER = 6;
export const TIER_SPECS = [
  // colors: colores distintos; boxes: cajas en total (3 tornillos cada una); plates: piezas; slots: cajas a la vez;
  // minLose..maxLose: franja de dificultad (partidas de un jugador despistado que se atascan, ver model.difficulty).
  { id: 'beginner', color: '#16a34a', colors: [2, 3], boxes: [2, 4], plates: [2, 4], slots: 3, minFree: 2, maxFreeShare: 0.9, minLose: 0, maxLose: 0 },
  { id: 'intermediate', color: '#ea580c', colors: [4, 4], boxes: [5, 6], plates: [4, 6], slots: 3, minFree: 3, maxFreeShare: 0.7, minLose: 0.01, maxLose: 0.3 },
  { id: 'advanced', color: '#2563eb', colors: [5, 5], boxes: [7, 8], plates: [6, 8], slots: 4, minFree: 3, maxFreeShare: 0.6, minLose: 0.3, maxLose: 0.6 },
  { id: 'expert', color: '#dc2626', colors: [6, 6], boxes: [9, 10], plates: [8, 10], slots: 4, minFree: 3, maxFreeShare: 0.5, minLose: 0.6, maxLose: 0.9 },
];
