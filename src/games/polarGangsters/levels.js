// Niveles como mapas de texto. 11 filas x TILE px; las filas 9-10 son el suelo
// (se generan solas, salvo los huecos). Leyenda de las filas 0-8:
//  P inicio · # bloque de hielo · c moneda · r/g/b orbe (escudo / +1 vida / doble salto)
//  S sierra · W sierra que se desliza · B oso · C cañón (dispara a la izquierda)
//  K llave · X cofre (necesita la llave)
// Alcance del salto (jumpPower 480-700): ~2,4 bloques de alto y ~4 de largo, así que
// las plataformas suben de 2 en 2 filas (fila 7 desde el suelo, luego 5, luego 3) y
// los huecos no pasan de 3 columnas. Los personajes miden 38 px (CHAR_H en Level.js)
// y caben bajo una plataforma de la fila 7 (1 fila = 40 px libre): no los hagas mayores.
export const TILE = 40;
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
    rows: build(70, [[33, 35]], (put) => {
      put(8, 2, 'P'); put(8, 6, 'ccccc');
      put(8, 14, 'S'); put(7, 13, 'ccc');
      put(7, 18, '####'); put(6, 18, 'cccc');
      put(8, 28, 'B');
      put(7, 33, 'ccc');
      put(7, 40, '####'); put(5, 46, '####'); put(4, 47, 'r');
      put(7, 52, '####'); put(6, 53, 'K');
      put(8, 60, 'C');
      put(8, 66, 'X');
    }),
  },
  {
    rows: build(90, [[14, 16], [50, 52], [72, 74]], (put) => {
      put(8, 2, 'P'); put(8, 5, 'ccc');
      put(8, 9, 'S'); put(7, 8, 'ccc');
      put(7, 14, 'ccc');
      put(7, 20, '###'); put(6, 20, 'ccc');
      put(5, 24, '###'); put(4, 24, 'ccc');
      put(3, 28, '###'); put(2, 29, 'b');
      put(8, 34, 'B'); put(8, 40, 'B'); put(8, 46, 'W');
      put(7, 50, 'ccc');
      put(7, 56, '###'); put(5, 59, '####'); put(4, 60, 'K');
      put(8, 64, 'C'); put(8, 68, 'C');
      put(8, 78, 'B'); put(8, 82, 'ccc');
      put(8, 86, 'X');
    }),
  },
  {
    rows: build(110, [[10, 12], [24, 26], [40, 42], [56, 58], [74, 76], [92, 94]], (put) => {
      put(8, 2, 'P'); put(8, 5, 'cc');
      put(7, 10, 'ccc');
      put(8, 16, 'S'); put(7, 15, 'ccc');
      put(8, 20, 'B');
      put(7, 24, 'ccc');
      put(8, 29, 'g'); put(8, 32, 'W');
      put(8, 36, 'B');
      put(7, 40, 'ccc');
      put(7, 44, '###'); put(5, 48, '###'); put(3, 52, '###'); put(2, 53, 'K');
      put(8, 48, 'S');
      put(7, 56, 'ccc');
      put(8, 62, 'B'); put(8, 68, 'C');
      put(7, 74, 'ccc');
      put(8, 80, 'B'); put(8, 84, 'S'); put(7, 83, 'ccc');
      put(8, 88, 'C'); put(8, 90, 'r');
      put(7, 92, 'ccc');
      put(8, 98, 'W');
      put(8, 104, 'X');
    }),
  },
];
