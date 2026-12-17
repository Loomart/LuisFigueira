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
// Los niveles con adivinanza generada (`riddle`) guardan su propio código.
export const puzzleCode = (level) => level.code ?? ['skull', 'bone', 'barrel'].map((k) => (level.decor || []).filter(([f]) => f === k).length).join('');

/**
 * Pergaminos cada 3 niveles (3, 6, 9, 12, 15, 18; índice → adivinanza), cada vez más difíciles:
 * más cifras, más objetos que contar y, desde el 12, sumas y restas. Pistas: ['count', a] = cuántos a;
 * ['sum', a, b] = a + b; ['diff', a, b] = a − b. `max`: tope de cada objeto. Los objetos se reparten por el
 * camino entre el pergamino y la puerta, y en ese nivel no salen en ningún otro sitio.
 */
export const RIDDLES = {
  2: { clues: [['count', 'skull'], ['count', 'bone'], ['count', 'barrel']], max: 3 },
  5: { clues: [['count', 'sword'], ['count', 'campfire'], ['count', 'skull']], max: 5 },
  8: { clues: [['count', 'barrel'], ['count', 'sword'], ['count', 'bone'], ['count', 'skull']], max: 5 },
  11: { clues: [['sum', 'skull', 'bone'], ['count', 'barrel'], ['sum', 'sword', 'campfire']], max: 4 },
  14: { clues: [['sum', 'skull', 'barrel'], ['diff', 'bone', 'sword'], ['count', 'campfire'], ['sum', 'bone', 'skull']], max: 4 },
  17: { clues: [['diff', 'barrel', 'skull'], ['sum', 'bone', 'campfire'], ['sum', 'sword', 'skull'], ['diff', 'bone', 'sword']], max: 5 },
};
const clueValue = (counts, [op, a, b]) => (op === 'count' ? counts[a] : op === 'sum' ? counts[a] + counts[b] : counts[a] - counts[b]);
const riddleThings = (clues) => [...new Set(clues.flatMap(([, a, b]) => (b ? [a, b] : [a])))];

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
      put(6, 32, 'RQR'); put(8, 38, 'SS'); put(8, 34, 'E');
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
const segment = (W, rand, decorPool = DECOR_SAFE) => {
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
    const roll = rand(); // cajas: 35 % a la altura de la cabeza (fila 6, se dan de abajo), el resto a la del puñetazo (fila 7)
    if (roll < 0.32 && solid(x, 1)) { put(8, x, rand() < 0.5 ? 'E' : 'Z'); x += 6; } else if (roll < 0.42 && solid(x, 2)) { put(8, x, 'SS'); x += 5; } else if (roll < 0.55 && solid(x, 4)) { put(7, x, '####'); put(6, x + 1, 'cc'); x += 7; } else if (roll < 0.68 && solid(x, 3)) { put(rand() < 0.35 ? 6 : 7, x, rand() < 0.5 ? 'RQR' : 'BBB'); put(8, x + 1, 'c'); x += 5; } else if (roll < 0.85 && solid(x, 3)) { put(8, x, 'ccc'); x += 4; } else x += 1;
    if (rand() < 0.2) {
      // el adorno solo cae sobre suelo: nunca encima de un hueco (antes flotaba sobre el vacío)
      const dc = x + Math.floor(rand() * 3);
      if (dc < W && !isGap(dc)) decor.push([decorPool[Math.floor(rand() * decorPool.length)], dc]);
    }
  }
  return { rows: g.map((r) => r.join('')), decor };
};

/** Busca una columna donde cabe un objeto de pie (suelo sólido y 3 columnas libres), empezando por `target`. */
const findFree = (rows, target) => {
  const total = rows[0].length;
  const free = (c) => c > 2 && c < total - 3 && rows[9][c] === '#' && [6, 7, 8].every((r) => [c - 1, c, c + 1].every((x) => rows[r][x] === ' '));
  let c = target;
  for (let d = 0; d < total && !free(c); d += 1) c = target + (d % 2 ? -(d + 1) : d + 1);
  return free(c) ? c : -1;
};

/**
 * Alarga un nivel: el tramo original + (mul - 1) tramos generados con semilla fija.
 * opts: { mul, key (añade una llave en la segunda mitad), arena (acaba en una arena de jefe `X` en vez de cofre) }.
 */
const extendLevel = (level, index, opts = {}) => {
  const mul = opts.mul ?? LENGTH_MUL;
  const W = level.rows[0].length;
  const rand = seeded(1000 + index * 97);
  const pool = opts.decorPool ?? DECOR_SAFE;
  const rows = level.rows.map((r) => r.replace(/G/g, ' ')); // se quita el cofre antiguo (se pondrá al final)
  const decor = [...(level.decor || [])];
  for (let k = 1; k < mul; k += 1) {
    const seg = segment(W, rand, pool);
    seg.rows.forEach((r, i) => { rows[i] += r; });
    seg.decor.forEach(([frame, col]) => decor.push([frame, col + k * W]));
  }
  const total = rows[0].length;
  // Llave (si el nivel la pide) en la segunda mitad, y punto de control a mitad del nivel (ver la leyenda).
  const put = (c, ch) => { if (c >= 0) rows[8] = rows[8].slice(0, c) + ch + rows[8].slice(c + 1); };
  if (opts.key) put(findFree(rows, Math.floor(total * 0.6)), 'K');
  put(findFree(rows, Math.floor(total / 2)), 'F');
  const endCol = total - 8;
  const last = rows.map((r) => r.split(''));
  if (opts.arena) {
    // Arena de jefe: suelo llano en los últimos ARENA columnas, el jefe (X) a mitad y el cofre aparece al vencerlo.
    const from = endCol - ARENA;
    for (let r = 0; r <= 8; r += 1) for (let x = from; x < total; x += 1) last[r][x] = ' ';
    for (let x = from; x < total; x += 1) { last[9][x] = '#'; last[10][x] = '#'; }
    last[8][endCol - ARENA / 2] = 'X';
    // Repisas para subir y saltar sobre el jefe (a 80 px del suelo: alcanzables de un salto).
    [from + 3, endCol - 9].forEach((c) => { for (let i = 0; i < 4; i += 1) last[7][c + i] = '#'; });
  } else {
    // Despeja el aire alrededor del cofre: ni repisas ni cajas encima (un personaje no cabe bajo ellas y no se puede llegar).
    for (let r = 0; r <= 8; r += 1) for (let x = endCol - 8; x < total; x += 1) last[r][x] = ' ';
    last[8][endCol] = 'G';
    // Suelo continuo en la última zona (sin huecos ni adornos flotantes).
    for (let x = endCol - 8; x < total; x += 1) { last[9][x] = '#'; last[10][x] = '#'; }
  }
  const cut = opts.arena ? endCol - ARENA : endCol - 8;
  return {
    ...level,
    rows: last.map((r) => r.join('')),
    decor: decor.filter(([, c]) => c < cut || c > total - 2),
    time: levelTime(total),
    boss: Boolean(opts.arena),
  };
};

const ARENA = 26; // columnas de la arena del jefe

/**
 * Pergamino y puerta en un nivel generado: pergamino al principio, puerta hacia el 45 % del nivel y, entre medias,
 * los objetos de la adivinanza en columnas de suelo libres. Devuelve el nivel con `riddle` y `code`.
 */
const addRiddle = (level, index) => {
  const { clues, max } = RIDDLES[index];
  const rand = seeded(9000 + index * 31);
  const things = riddleThings(clues);
  // Cantidades al azar (semilla fija) hasta que todas las cifras queden entre 0 y 9 (y las restas, positivas).
  let counts;
  let digits;
  do {
    counts = Object.fromEntries(things.map((k) => [k, 1 + Math.floor(rand() * max)]));
    digits = clues.map((c) => clueValue(counts, c));
  } while (digits.some((d) => d < 1 || d > 9));
  const rows = level.rows.map((r) => r.split(''));
  const total = rows[0].length;
  const clearCol = (c) => { for (let r = 0; r <= 8; r += 1) rows[r][c] = ' '; rows[9][c] = '#'; rows[10][c] = '#'; };
  const scrollCol = 8;
  const doorCol = Math.floor(total * 0.45);
  for (let c = scrollCol - 1; c <= scrollCol + 1; c += 1) clearCol(c);
  for (let c = doorCol - 4; c <= doorCol + 1; c += 1) clearCol(c);
  // La llave, el punto de control o el inicio no pueden quedar en la zona despejada: si estaban, siguen en su sitio (solo se limpia aire/enemigos).
  rows[8][scrollCol] = 'L';
  rows[8][doorCol] = 'D';
  const occupied = new Set((level.decor || []).map(([, c]) => c));
  const cols = [];
  for (let c = scrollCol + 3; c < doorCol - 4; c += 1) {
    if (rows[9][c] === '#' && ' cEZ'.includes(rows[8][c]) && !occupied.has(c)) cols.push(c); // nada sólido delante que lo tape
  }
  const need = things.reduce((n, k) => n + counts[k], 0);
  // Reparte uniformemente: toma `need` columnas espaciadas de las libres y les asigna los objetos barajados.
  const picked = Array.from({ length: need }, (_, i) => cols[Math.floor((i * cols.length) / need)]);
  const bag = things.flatMap((k) => Array(counts[k]).fill(k));
  for (let i = bag.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const decor = (level.decor || []).filter(([, c]) => c < scrollCol - 1 || c > scrollCol + 1);
  bag.forEach((k, i) => decor.push([k, picked[i], GROUND_ROW, k === 'skull' || k === 'sword' ? 0.8 : 1]));
  return { ...level, rows: rows.map((r) => r.join('')), decor, riddle: clues, code: digits.join(''), time: level.time + RIDDLE_EXTRA_TIME };
};
const RIDDLE_EXTRA_TIME = 60; // segundos extra para leer, contar y abrir la cerradura

/** Nivel generado (3 a 20): tramo de 60–80 columnas con semilla fija, duplicado. Cada 10 niveles, arena de jefe; cada 3, pergamino. */
const generatedLevel = (index) => {
  const boss = (index + 1) % 10 === 0;
  const riddle = RIDDLES[index];
  // En un nivel con pergamino, los objetos que se cuentan no salen como adorno al azar.
  const pool = riddle ? DECOR_SAFE.filter((f) => !riddleThings(riddle.clues).includes(f)) : DECOR_SAFE;
  const W0 = 60 + (index % 3) * 10;
  const seg = segment(W0, seeded(7000 + index * 53), pool);
  const rows = seg.rows.map((r) => r.split(''));
  rows[8][2] = 'P'; // inicio: el tramo empieza con suelo en las primeras columnas
  const level = extendLevel({ rows: rows.map((r) => r.join('')), decor: seg.decor }, index, { mul: 2, key: !boss, arena: boss, decorPool: pool });
  return riddle ? addRiddle(level, index) : level;
};

export const LEVEL_COUNT = 20;
// Tiempo del nivel: lo que tardaría corriendo recto (RUN = 210 px/s) multiplicado por TIME_FACTOR.
// Con 3 → unos 0,57 s por columna (120 columnas ≈ 69 s). Subir o bajar TIME_FACTOR para ajustar a todos los niveles.
export const TIME_FACTOR = 3;
export const levelTime = (cols) => Math.round((cols * TILE * TIME_FACTOR) / 210);
export const LEVELS = [
  ...BASE_LEVELS.map(extendLevel),
  ...Array.from({ length: LEVEL_COUNT - BASE_LEVELS.length }, (_, i) => generatedLevel(i + BASE_LEVELS.length)),
];

