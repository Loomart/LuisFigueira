// Valores y colores de las fichas de los juegos de casino.
export const CHIP_VALUES = [1, 5, 25, 100, 500];
export const CHIP_COLORS = { 1: '#e5e7eb', 5: '#ef4444', 25: '#22c55e', 100: '#1f2937', 500: '#a855f7' };
export const chipColor = (v) => {
  const k = [...CHIP_VALUES].reverse().find((c) => v >= c) || 1;
  return CHIP_COLORS[k];
};
