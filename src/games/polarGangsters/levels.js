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

// ---------------------------------------------------------------------------
// Niveles 4-12: generados con una semilla fija (siempre salen iguales) a partir
// de "segmentos" probados a mano. Cada segmento empieza y acaba en suelo llano y
// respeta las reglas de diseño de arriba, así que cualquier combinación es válida.
// Niveles 4-12: cada vez más largos y con más peligros (ver `diff` y `count` abajo).
// ---------------------------------------------------------------------------
const mulberry32 = (seed) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// w: ancho en columnas · d: dificultad mínima (0-1) · wt: peso al sortear
// gaps: huecos relativos al segmento · put(put, c): coloca elementos desde la columna c
// Canal cerrado para una sierra vertical: paredes y tapa de bloques sobre el pozo del techo (filas 4-6), así su recorrido
// queda acotado por bloques arriba y a los lados (y por el suelo abajo).
const shaft = (put, col) => { put(6, col - 1, '#'); put(6, col + 1, '#'); put(5, col - 1, '#'); put(5, col + 1, '#'); put(4, col - 1, '###'); };

const SEGMENTS = {
  coins: { w: 6, d: 0, wt: 2, put: (put, c) => put(8, c + 1, 'cccc') },
  saw: { w: 7, d: 0, wt: 3, put: (put, c) => { put(8, c + 3, 'S'); put(7, c + 2, 'ccc'); } },
  bear: { w: 10, d: 0, wt: 3, put: (put, c) => { put(8, c + 6, 'B'); put(8, c + 1, 'cc'); } },
  gap2: { w: 8, d: 0, wt: 2, gaps: [[3, 4]], put: (put, c) => put(7, c + 3, 'cc') },
  gap3: { w: 9, d: 0.25, wt: 2, gaps: [[3, 5]], put: (put, c) => put(7, c + 3, 'ccc') },
  stairs: { w: 14, d: 0, wt: 2, put: (put, c) => { put(7, c + 3, '###'); put(6, c + 3, 'cc'); put(5, c + 7, '###'); put(4, c + 7, 'cc'); } },
  cannon: { w: 12, d: 0.15, wt: 2, put: (put, c) => { put(8, c + 2, 'ccc'); put(8, c + 10, 'C'); } },
  movingSaw: { w: 10, d: 0.25, wt: 2, put: (put, c) => { put(8, c + 4, 'W'); put(7, c + 4, 'ccc'); } },
  tunnel: { w: 12, d: 0.2, wt: 2, put: (put, c) => { put(7, c + 3, '######'); put(6, c + 4, 'cccc'); put(8, c + 10, 'B'); } },
  doubleSaw: { w: 11, d: 0.4, wt: 2, put: (put, c) => { put(8, c + 2, 'S'); put(8, c + 6, 'S'); put(7, c + 1, 'ccc'); put(7, c + 5, 'ccc'); } },
  gapSaw: { w: 13, d: 0.55, wt: 2, gaps: [[3, 5]], put: (put, c) => { put(7, c + 3, 'ccc'); put(8, c + 9, 'S'); put(7, c + 8, 'ccc'); } },
  // Terreno y combinaciones nuevas (el suelo deja de ser plano). Nada de osos sobre bloques elevados salvo en `pen`.
  hill: { w: 10, d: 0, wt: 2, put: (put, c) => { put(8, c + 3, '####'); put(7, c + 3, 'cccc'); } },
  bigHill: { w: 12, d: 0.15, wt: 2, put: (put, c) => { put(8, c + 2, '########'); put(7, c + 4, '####'); put(6, c + 4, 'cccc'); } },
  pillarGap: { w: 12, d: 0.3, wt: 2, gaps: [[2, 9]], put: (put, c) => { put(8, c + 4, '#'); put(8, c + 7, '#'); put(7, c + 4, 'c'); put(7, c + 7, 'c'); } },
  sawTop: { w: 10, d: 0.35, wt: 2, put: (put, c) => { put(7, c + 2, '#####'); put(6, c + 4, 'S'); put(5, c + 3, 'ccc'); } },
  cannonPed: { w: 13, d: 0.3, wt: 2, put: (put, c) => { put(8, c + 2, 'ccc'); put(8, c + 10, '#'); put(7, c + 10, 'C'); } },
  pen: { w: 11, d: 0.3, wt: 2, put: (put, c) => { put(8, c + 2, '##'); put(8, c + 8, '##'); put(8, c + 5, 'B'); put(7, c + 2, 'cc'); } },
  bearPair: { w: 14, d: 0.35, wt: 2, put: (put, c) => { put(8, c + 1, 'cc'); put(8, c + 6, 'B'); put(8, c + 11, 'B'); } },
  skyCoins: { w: 14, d: 0, wt: 1, put: (put, c) => { put(7, c + 2, '##'); put(6, c + 2, 'cc'); put(5, c + 5, '##'); put(4, c + 5, 'cc'); put(3, c + 8, '##'); put(2, c + 8, 'ccc'); } },
  // Túneles apretados con sierras verticales (V empieza abajo, v arriba): el techo (fila 7) deja 1 bloque de alto, no se
  // puede saltar, y cada sierra sube por un pozo de 1 columna del techo. Hay que esperar a que se vaya arriba.
  shaftTunnel: { w: 15, d: 0.45, wt: 1, put: (put, c) => {
    put(7, c + 1, '###'); put(7, c + 5, '##'); put(7, c + 8, '##'); put(7, c + 11, '##'); put(7, c + 14, '#');
    [4, 7, 10].forEach((k, i) => { shaft(put, c + k); put(8, c + k, i === 1 ? 'v' : 'V'); });
    put(8, c + 2, 'c'); put(8, c + 12, 'cc');
  } },
  zipperTunnel: { w: 21, d: 0.65, wt: 1, put: (put, c) => {
    put(7, c + 1, '###'); put(7, c + 5, '##'); put(7, c + 8, '##'); put(7, c + 11, '##'); put(7, c + 14, '##'); put(7, c + 17, '###');
    [4, 7, 10, 13, 16].forEach((k, i) => { shaft(put, c + k); put(8, c + k, i % 2 ? 'v' : 'V'); });
    put(8, c + 19, 'cc');
  } },
  // Túnel alto: techo en la fila 6 (2 bloques de alto libres). Las sierras H/h oscilan 1 bloque entre el suelo y el techo:
  // se pasa por debajo cuando están arriba, o saltando cuando están abajo.
  hallTunnel: { w: 17, d: 0.5, wt: 1, put: (put, c) => {
    put(6, c + 2, '#############');
    [4, 7, 10, 13].forEach((k, i) => put(8, c + k, i % 2 ? 'h' : 'H'));
    put(8, c + 15, 'cc');
  } },
  pistons: { w: 12, d: 0.3, wt: 1, put: (put, c) => { put(8, c + 3, 'V'); put(8, c + 7, 'v'); put(8, c + 5, 'c'); put(8, c + 9, 'cc'); } },
  gapPiston: { w: 11, d: 0.6, wt: 1, gaps: [[3, 5]], put: (put, c) => { put(8, c + 4, 'V'); put(6, c + 4, 'c'); } },
  watchtower: { w: 13, d: 0.4, wt: 2, put: (put, c) => { put(7, c + 5, '###'); put(6, c + 5, 'ccc'); put(8, c + 10, '#'); put(7, c + 10, '#'); put(6, c + 10, 'C'); } },
  gauntlet: { w: 14, d: 0.5, wt: 1, put: (put, c) => { put(8, c + 3, 'V'); put(8, c + 6, 'cc'); put(8, c + 8, 'S'); put(7, c + 7, 'ccc'); put(8, c + 12, 'C'); } },
  // Especiales: se insertan a propósito (una vez por nivel como mucho).
  keyStairs: { w: 16, put: (put, c) => { put(7, c + 3, '###'); put(5, c + 7, '###'); put(3, c + 11, '###'); put(2, c + 12, 'K'); put(6, c + 3, 'cc'); put(4, c + 7, 'cc'); } },
  orbR: { w: 6, put: (put, c) => { put(8, c + 2, 'r'); put(8, c + 4, 'cc'); } },
  orbG: { w: 6, put: (put, c) => { put(8, c + 2, 'g'); put(8, c + 4, 'cc'); } },
  orbB: { w: 6, put: (put, c) => { put(8, c + 2, 'b'); put(8, c + 4, 'cc'); } },
};

const generateLevel = (n) => {
  const diff = Math.min(1, (n + 3) / 12); // n = 1..15 → 0,33 … 1 (tope desde n = 9)
  const rand = mulberry32(1000 + n * 77);
  const count = Math.min(18, 4 + Math.ceil(n * 0.9)); // segmentos "normales" (5 → 18, tope desde n = 16: así los niveles no se alargan sin fin)
  // Desde n = 16 (nivel 21+) los segmentos difíciles pesan más; para n <= 15 todo queda igual que antes.
  const hard = Math.min(2, Math.max(0, (n - 15) / 30));
  const weight = (seg, k) => seg.wt * (1 + (seg.d || 0) * hard * 2) * flavor(k);
  const pool = Object.entries(SEGMENTS).filter(([, s]) => s.d !== undefined && s.d <= diff);
  // «Carácter» del nivel: favorece 2 piezas (×4) y evita 1 (×0,25), así cada nivel se juega distinto.
  const names = pool.map(([k]) => k);
  const fav = new Set([names[Math.floor(rand() * names.length)], names[Math.floor(rand() * names.length)]]);
  const shun = names[Math.floor(rand() * names.length)];
  const flavor = (k) => (fav.has(k) ? 4 : k === shun ? 0.25 : 1);
  const list = [];
  let last = '';
  let last2 = '';
  for (let i = 0; i < count; i += 1) {
    let pick;
    do {
      let r = rand() * pool.reduce((a, [k, s]) => a + weight(s, k), 0);
      [pick] = pool.find(([k, s]) => (r -= weight(s, k)) < 0) || pool[0];
    } while ((pick === last || pick === last2) && pool.length > 2);
    list.push(pick);
    last2 = last;
    last = pick;
  }
  // Especiales: orbes repartidos y la llave hacia el 70 %.
  list.splice(Math.floor(count * 0.3), 0, 'orbR');
  list.splice(Math.floor(count * 0.55), 0, n % 2 ? 'orbB' : 'orbG');
  if (n >= 5) list.splice(Math.floor(count * 0.85), 0, 'orbG');
  list.splice(Math.floor(list.length * 0.7), 0, 'keyStairs');

  const START = 8;
  const END = 8;
  const width = START + list.reduce((a, name) => a + SEGMENTS[name].w, 0) + END;
  const gaps = [];
  const ops = [];
  let c = START;
  list.forEach((name) => {
    const seg = SEGMENTS[name];
    (seg.gaps || []).forEach(([a, b]) => gaps.push([c + a, c + b]));
    const col = c;
    ops.push((put) => seg.put(put, col));
    c += seg.w;
  });
  const rows = build(width, gaps, (put) => {
    put(8, 2, 'P');
    put(8, 5, 'cc');
    ops.forEach((op) => op(put));
    put(8, width - 4, 'X');
  });
  // Los niveles largos necesitan más tiempo: 60 s alcanzan para ~110 columnas.
  return { rows, timeScale: Math.max(1, Math.round((width / 110) * 10) / 10) };
};

// Orden: 1-3 a mano · el resto generados, con un JEFE cada 10 niveles (10, 20, … 70; el 70 es el JEFE FINAL).
// Cada bloque de 10 niveles tiene su propio fondo y un ciclo de día (ver backgrounds.js).
const bossArena = (width, extra) => ({
  boss: true,
  ...extra,
  rows: build(width, [], (put) => {
    put(8, 2, 'P');
    put(7, 4, '####'); put(6, 4, 'cc');
    put(5, 9, '####'); put(4, 9, 'cc');
    put(3, 14, '###'); put(2, 14, 'cc');
    put(8, width - 5, 'Z');
    put(8, width - 2, 'X');
  }),
});

// Jefes: arena cerrada. `Z` = jefe. El cofre (`X`) no aparece hasta derrotarlo (ver Level.js: se pisa
// `bossHp` veces, cada vez más rápido, y dispara bolas). `bossKey`: sprite; `bossSpeed`: multiplicador de velocidad
// (no pasar de ~1,35: el jugador corre a 210 px/s); `bossVolley`: bolas por ráfaga; `bossSlam`: ondas de choque.
// OJO: el jefe mide 72 px y NO cabe bajo una plataforma de la fila 7 (hueco de 40 px). Las plataformas
// de la fila 7 van solo en la zona del jugador (columnas < 8); sobre su recorrido solo puede haber plataformas
// de la fila 5 o más altas.
const BOSSES = {
  9: { width: 32, timeScale: 1.8, bossKey: 'b2', bossHp: 6, bossSpeed: 1, bossVolley: 1, bossSlam: false },
  19: { width: 36, timeScale: 2, bossKey: 'b3', bossHp: 10, bossSpeed: 1.25, bossVolley: 2, bossSlam: true },
  29: { width: 36, timeScale: 2, bossKey: 'b6', bossHp: 11, bossSpeed: 1.25, bossVolley: 2, bossSlam: true },
  39: { width: 36, timeScale: 2.1, bossKey: 'b1', bossHp: 12, bossSpeed: 1.3, bossVolley: 3, bossSlam: true },
  49: { width: 38, timeScale: 2.2, bossKey: 'b5', bossHp: 13, bossSpeed: 1.3, bossVolley: 3, bossSlam: true },
  59: { width: 38, timeScale: 2.3, bossKey: 'b2', bossHp: 14, bossSpeed: 1.35, bossVolley: 3, bossSlam: true },
  69: { width: 40, timeScale: 2.5, bossKey: 'b4', bossHp: 16, bossSpeed: 1.35, bossVolley: 3, bossSlam: true, final: true },
};
export const TOTAL_LEVELS = 70;

let genN = 0; // nº de nivel generado (1, 2, 3…): da la semilla y la dificultad
for (let idx = LEVELS.length; idx < TOTAL_LEVELS; idx += 1) {
  const speedMul = Math.round((1 + Math.min(0.4, (idx / TOTAL_LEVELS) * 0.4)) * 100) / 100; // los osos y cañones van cada vez más rápido
  if (BOSSES[idx]) {
    const { width, ...cfg } = BOSSES[idx];
    LEVELS.push(bossArena(width, cfg));
  } else {
    genN += 1;
    LEVELS.push({ ...generateLevel(genN), speedMul });
  }
}
