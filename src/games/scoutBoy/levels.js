// Niveles como mapas de texto (mismo patrón que polarGangsters). Leyenda de las filas:
//  P inicio · # bloque · B cajón (sólido) · c moneda · S pinchos · H escalera (en una plataforma, sustituye al bloque de esa columna)
// Las dos últimas filas son el suelo (se generan solas, salvo los huecos).
export const TILE = 40;
export const TILE_PX = 80; // lado de cada celda de la hoja `tiles` (= TILE * RES: se ve 1:1 en el lienzo)
export const VIEW_W = 800; // tamaño LÓGICO de la vista (las escenas dibujan en estas unidades)
export const VIEW_H = 440;
export const RES = 2; // el lienzo mide VIEW * RES px y la cámara hace zoom RES: texto y sprites salen nítidos
export const ROWS = 11;
export const GROUND_ROW = 9;

const build = (width, gaps, place) => {
  const g = Array.from({ length: ROWS }, () => Array(width).fill(' '));
  for (let c = 0; c < width; c += 1) {
    if (!gaps.some(([a, b]) => c >= a && c <= b)) {
      g[GROUND_ROW][c] = '#';
      g[GROUND_ROW + 1][c] = '#';
    }
  }
  const put = (r, c, s) => [...s].forEach((ch, i) => { g[r][c + i] = ch; });
  place(put);
  return g.map((r) => r.join(''));
};

export const LEVELS = [
  {
    rows: build(60, [[24, 26]], (put) => {
      put(8, 2, 'P'); put(8, 6, 'ccccc');
      put(8, 17, 'S'); put(6, 16, 'ccc');
      put(7, 28, '####'); put(6, 28, 'cccc'); put(8, 12, 'B'); put(8, 55, 'BB'); put(7, 55, 'B');
      put(4, 33, '##H#'); put(5, 35, 'H'); put(6, 35, 'H'); put(7, 35, 'H'); put(8, 35, 'H');
      put(3, 37, 'ccc');
      put(8, 44, 'S'); put(8, 45, 'S'); put(6, 43, 'cccc');
      put(8, 52, 'ccc');
    }),
  },
];
