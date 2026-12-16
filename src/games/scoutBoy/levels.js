// Niveles como mapas de texto (mismo patrón que polarGangsters). Leyenda de las filas:
//  E serpiente · Z escorpión (enemigos que patrullan el suelo; ver enemies.js) · V corazón que huye del scout sin caer al abismo (lifeRunner.js)
//  P inicio (columna ≥ 5: en móvil el stick virtual tapa las 4 primeras) · # bloque · B cajón / R ladrillo / M ladrillo con musgo / Q bloque «?» (sólidos; R y M se rompen al golpearlos desde abajo o con el puño y dejan una estrella; Q suelta una vida o una estrella) · V corredor de vida (huye del scout sin caer al abismo) · c moneda · L pergamino (puzle) · D puerta de 4 de alto con cerradura de código (se pone en la fila del suelo y crece hacia arriba) · K llave · G cofre de meta (pide la llave) · S pinchos · H escalera (en una plataforma, sustituye al bloque de esa columna) · F punto de control (poste: al pasar junto a él, las muertes vuelven ahí)
// Las dos últimas filas son el suelo (se generan solas, salvo los huecos).
export const TILE = 40;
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

// Código de la puerta del puzle: nº de calaveras, huesos y barriles de la decoración (en ese orden; lo que dice el pergamino).
export const puzzleCode = (level) => ['skull', 'bone', 'barrel'].map((k) => (level.decor || []).filter(([f]) => f === k).length).join('');

// `decor`: [frame, columna, fila de la superficie (por defecto el suelo), escala, espejo] (ver `addDecor` en Level.js).
const BASE_LEVELS = [
  {
    time: 90, // segundos para completar el nivel (cuenta atrás; ver Level.timeOut)
    decor: [
      ['signR', 4], ['barrel', 10], ['tuft', 15], ['rock1', 20], ['signSkull', 22], ['rock2', 30], ['bone', 38],
      ['skull', 46, GROUND_ROW, 0.8], ['campfire', 49], ['fenceL', 51], ['sword', 59, GROUND_ROW, 0.8],
    ],
    rows: build(60, [[24, 26]], (put) => {
      put(8, 5, 'P'); put(8, 6, 'ccccc');
      put(8, 17, 'S'); put(6, 16, 'ccc');
      put(7, 28, '####'); put(6, 28, 'cccc'); put(8, 12, 'B'); put(7, 20, 'RQR'); put(8, 21, 'E'); put(8, 40, 'Z'); put(8, 50, 'E'); put(8, 55, 'BB'); put(7, 55, 'B');
      put(4, 33, '##H#'); put(5, 35, 'H'); put(6, 35, 'H'); put(7, 35, 'H'); put(8, 35, 'H');
      put(3, 37, 'ccc'); put(3, 34, 'K'); put(8, 58, 'G');
      put(8, 44, 'S'); put(8, 45, 'S'); put(6, 43, 'cccc');
      put(8, 52, 'ccc');
    }),
  },
  {
    time: 120,
    // Nivel del pergamino: lee el pergamino (L), cuenta calaveras/huesos/barriles del camino y marca el código en la puerta (D). Código: 243.
    decor: [
      ['signR', 4], ['tuft', 11], ['rock1', 16], ['skull', 26], ['bone', 28], ['barrel', 30], ['rock2', 31], ['bone', 33],
      ['tuft', 36], ['barrel', 37], ['fenceS', 39], ['bone', 41], ['campfire', 43], ['skull', 52], ['bone', 49],
      ['barrel', 56], ['rock1', 59], ['signSkull', 62], ['sword', 66, GROUND_ROW, 0.8],
    ],
    rows: build(76, [[20, 22], [44, 46]], (put) => {
      put(8, 5, 'P'); put(8, 7, 'ccc'); put(8, 13, 'L'); put(8, 18, 'E'); put(8, 23, 'V');
      put(6, 20, 'ccc');
      put(7, 32, 'RQR'); put(8, 38, 'SS'); put(8, 34, 'E');
      put(6, 44, 'ccc'); put(8, 54, 'Z');
      put(8, 64, 'D');
      put(8, 67, 'ccc'); put(8, 71, 'E'); put(8, 74, 'G');
    }),
  },
];

// Los niveles miden LENGTH_MUL veces más: el tramo hecho a mano + tramos generados con semilla fija (siempre iguales).
// El cofre (G) se mueve al final, el tiempo se multiplica por LENGTH_MUL y los adornos generados no usan calaveras,
// huesos ni barriles (así el código del puzle no cambia).
const LENGTH_MUL = 2; // longitud: 2 veces el tramo a mano (unas 6-8 pantallas por nivel)
const DECOR_SAFE = ['tuft', 'rock1', 'rock2', 'fenceS', 'fenceL', 'woodbox', 'signR', 'sword', 'campfire'];

const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Tramo generado de `W` columnas: suelo con algún hueco de 2, y enemigos, pinchos, plataformas, cajas y monedas. */
const segment = (W, rand) => {
  const g = Array.from({ length: ROWS }, () => Array(W).fill(' '));
  const gaps = [];
  for (let c = 4; c < W - 8;) {
    if (rand() < 0.12 && c < W - 16) { gaps.push([c, c + 1]); c += 7; } else c += 1; // sin huecos cerca de la meta
  }
  const isGap = (x) => gaps.some(([a, b]) => x >= a && x <= b);
  for (let x = 0; x < W; x += 1) {
    if (!isGap(x)) { g[GROUND_ROW][x] = '#'; g[GROUND_ROW + 1][x] = '#'; }
  }
  const put = (r, x, s) => [...s].forEach((ch, i) => { if (x + i >= 0 && x + i < W) g[r][x + i] = ch; });
  const solid = (x, w) => { for (let i = 0; i < w; i += 1) if (isGap(x + i) || x + i >= W - 6) return false; return true; };
  const decor = [];
  for (let x = 4; x < W - 8;) {
    const roll = rand();
    if (roll < 0.32 && solid(x, 1)) { put(8, x, rand() < 0.5 ? 'E' : 'Z'); x += 6; } else if (roll < 0.42 && solid(x, 2)) { put(8, x, 'SS'); x += 5; } else if (roll < 0.55 && solid(x, 4)) { put(7, x, '####'); put(6, x + 1, 'cc'); x += 7; } else if (roll < 0.68 && solid(x, 3)) { put(7, x, rand() < 0.5 ? 'RQR' : 'BBB'); put(8, x + 1, 'c'); x += 5; } else if (roll < 0.85 && solid(x, 3)) { put(8, x, 'ccc'); x += 4; } else x += 1;
    if (rand() < 0.2) {
      // el adorno solo cae sobre suelo: nunca encima de un hueco (antes flotaba sobre el vacío)
      const dc = x + Math.floor(rand() * 3);
      if (dc < W && !isGap(dc)) decor.push([DECOR_SAFE[Math.floor(rand() * DECOR_SAFE.length)], dc]);
    }
  }
  return { rows: g.map((r) => r.join('')), decor };
};

const extendLevel = (level, index) => {
  const W = level.rows[0].length;
  const rand = seeded(1000 + index * 97);
  const rows = level.rows.map((r) => r.replace(/G/g, ' ')); // se quita el cofre antiguo (se pondrá al final)
  const decor = [...(level.decor || [])];
  for (let k = 1; k < LENGTH_MUL; k += 1) {
    const seg = segment(W, rand);
    seg.rows.forEach((r, i) => { rows[i] += r; });
    seg.decor.forEach(([frame, col]) => decor.push([frame, col + k * W]));
  }
  // Punto de control a mitad del nivel: en el suelo, con 3 columnas libres (ver `F` en la leyenda).
  const total = rows[0].length;
  let cp = Math.floor(total / 2);
  const free = (c) => rows[9][c] === '#' && [6, 7, 8].every((r) => [c - 1, c, c + 1].every((x) => rows[r][x] === ' '));
  for (let d = 0; d < total && !free(cp); d += 1) cp = cp + (d % 2 ? -(d + 1) : d + 1);
  if (free(cp)) rows[8] = rows[8].slice(0, cp) + 'F' + rows[8].slice(cp + 1);
  const endCol = rows[0].length - 8;
  const last = rows.map((r) => r.split(''));
  // Despeja el aire alrededor del cofre: ni repisas ni cajas encima (un personaje no cabe bajo ellas y no se puede llegar).
  for (let r = 0; r <= 8; r += 1) for (let x = endCol - 8; x < rows[0].length; x += 1) last[r][x] = ' ';
  last[8][endCol] = 'G';
  // Suelo continuo en la última zona (sin huecos ni adornos flotantes).
  for (let x = endCol - 8; x < rows[0].length; x += 1) { last[9][x] = '#'; last[10][x] = '#'; }
  return {
    ...level,
    rows: last.map((r) => r.join('')),
    decor: decor.filter(([, c]) => c < endCol - 8 || c > rows[0].length - 2),
    time: (level.time ?? 90) * LENGTH_MUL,
  };
};

export const LEVELS = BASE_LEVELS.map(extendLevel);

