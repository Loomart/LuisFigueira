// Dificultades de "Tornillos". Las usan levels.js y los scripts de scripts/screwJam/.
// Las 4 primeras (24 niveles) no se regeneran: el progreso guardado va por número de nivel.
export const TIER_SPECS = [
  // count: niveles; colors: colores distintos; boxes: cajas en total (3 tornillos cada una); plates: piezas;
  // slots: cajas a la vez; shapes: parte de piezas con forma (L, T, S, cruz…); stack: tornillos que pueden
  // compartir casilla (uno encima de otro, en piezas distintas); minLose..maxLose: franja de dificultad
  // (partidas de un jugador despistado que se atascan, ver model.difficulty).
  { id: 'beginner', color: '#16a34a', count: 6, colors: [2, 3], boxes: [2, 4], plates: [2, 4], slots: 3, minFree: 2, maxFreeShare: 0.9, minLose: 0, maxLose: 0 },
  { id: 'intermediate', color: '#ea580c', count: 6, colors: [4, 4], boxes: [5, 6], plates: [4, 6], slots: 3, minFree: 3, maxFreeShare: 0.7, minLose: 0.01, maxLose: 0.3 },
  { id: 'advanced', color: '#2563eb', count: 6, colors: [5, 5], boxes: [7, 8], plates: [6, 8], slots: 4, minFree: 3, maxFreeShare: 0.6, minLose: 0.3, maxLose: 0.6 },
  { id: 'expert', color: '#dc2626', count: 6, colors: [6, 6], boxes: [9, 10], plates: [8, 10], slots: 4, minFree: 3, maxFreeShare: 0.5, minLose: 0.6, maxLose: 0.9 },
  { id: 'master', color: '#9333ea', count: 25, colors: [6, 6], boxes: [10, 11], plates: [9, 11], slots: 4, shapes: 0.35, stack: 1, minFree: 3, maxFreeShare: 0.5, minLose: 0.9, maxLose: 0.95 },
  { id: 'champion', color: '#0d9488', count: 25, colors: [7, 7], boxes: [11, 12], plates: [10, 12], slots: 4, shapes: 0.45, stack: 2, minFree: 3, maxFreeShare: 0.45, minLose: 0.95, maxLose: 0.975 },
  { id: 'legend', color: '#db2777', count: 25, colors: [7, 8], boxes: [12, 13], plates: [11, 13], slots: 4, shapes: 0.5, stack: 2, minFree: 3, maxFreeShare: 0.4, minLose: 0.975, maxLose: 0.99 },
  { id: 'genius', color: '#b45309', count: 25, colors: [8, 8], boxes: [13, 14], plates: [12, 14], slots: 4, shapes: 0.55, stack: 2, minFree: 3, maxFreeShare: 0.4, minLose: 0.99, maxLose: 1 },
];
