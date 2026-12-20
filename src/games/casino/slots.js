// Tragaperras: un motor común y tres máquinas. Reglas puras, sin React.
// Cada casilla del rodillo sale al azar según los pesos de cada símbolo en ese rodillo.
//  - 'lines': se paga por líneas, de izquierda a derecha, desde el primer rodillo.
//  - 'ways': «243 maneras»: un símbolo cuenta si sale en cualquier fila de rodillos seguidos desde la izquierda.
// El comodín (`wild`) sustituye a cualquier símbolo menos al bono (`scatter`); 3 o más bonos en cualquier
// sitio pagan sobre la apuesta total y dan tiradas gratis con multiplicador.
// `npm run verify:casino` comprueba el retorno al jugador (RTP) de cada máquina con millones de tiradas.

/** Las 10 líneas de las máquinas de 5 rodillos × 3 filas (fila de cada rodillo, 0 = arriba). */
const LINES_10 = [
  [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1],
];

const w = (...perReel) => perReel;

export const MACHINES = {
  // Clásica de frutas: 3 rodillos, 5 líneas, sin comodín. La cereza paga ya desde dos.
  slotFruits: {
    id: 'slotFruits',
    reels: 3,
    rows: 3,
    mode: 'lines',
    lines: [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]],
    betUnits: 5,
    symbols: {
      cherry: { art: '🍒', weights: w(7, 7, 7), pays: { 2: 3, 3: 12 } },
      lemon: { art: '🍋', weights: w(8, 8, 8), pays: { 3: 16 } },
      orange: { art: '🍊', weights: w(7, 7, 7), pays: { 3: 22 } },
      grapes: { art: '🍇', weights: w(5, 5, 5), pays: { 3: 40 } },
      bell: { art: '🔔', weights: w(3, 3, 3), pays: { 3: 100 } },
      star: { art: '⭐', weights: w(2, 2, 2), pays: { 3: 250 } },
      seven: { art: '7️⃣', weights: w(1, 1, 1), pays: { 3: 800 } },
    },
    wild: null,
    scatter: null,
  },
  // Tesoro pirata: 5 rodillos, 10 líneas, comodín y mapas que dan tiradas gratis con premios dobles.
  slotPirate: {
    id: 'slotPirate',
    reels: 5,
    rows: 3,
    mode: 'lines',
    lines: LINES_10,
    betUnits: 10,
    symbols: {
      shell: { art: '🐚', weights: w(9, 9, 9, 9, 9), pays: { 3: 6, 4: 18, 5: 60 } },
      anchor: { art: '⚓', weights: w(9, 9, 9, 9, 9), pays: { 3: 6, 4: 18, 5: 60 } },
      compass: { art: '🧭', weights: w(7, 7, 7, 7, 7), pays: { 3: 12, 4: 36, 5: 120 } },
      key: { art: '🗝️', weights: w(6, 6, 6, 6, 6), pays: { 3: 18, 4: 60, 5: 180 } },
      parrot: { art: '🦜', weights: w(4, 4, 4, 4, 4), pays: { 3: 30, 4: 120, 5: 360 } },
      gold: { art: '💰', weights: w(3, 3, 3, 3, 3), pays: { 3: 50, 4: 240, 5: 900 } },
      crown: { art: '👑', weights: w(2, 2, 2, 2, 2), pays: { 3: 90, 4: 500, 5: 2500 } },
      flag: { art: '🏴‍☠️', weights: w(0, 2, 2, 2, 2), pays: {} },
      map: { art: '🗺️', weights: w(1, 1, 1, 1, 1), pays: {} },
    },
    wild: 'flag',
    scatter: { id: 'map', pays: { 3: 2, 4: 10, 5: 50 }, spins: { 3: 8, 4: 12, 5: 20 }, multiplier: 2 },
  },
  // Viaje cósmico: 5 rodillos, 243 maneras, comodín en los rodillos 2-4 y galaxias que dan tiradas
  // gratis con premios triples.
  slotCosmic: {
    id: 'slotCosmic',
    reels: 5,
    rows: 3,
    mode: 'ways',
    lines: [],
    betUnits: 25,
    symbols: {
      moon: { art: '🌙', weights: w(10, 10, 10, 10, 10), pays: { 3: 2, 4: 5, 5: 12 } },
      comet: { art: '☄️', weights: w(10, 10, 10, 10, 10), pays: { 3: 2, 4: 5, 5: 12 } },
      planet: { art: '🪐', weights: w(8, 8, 8, 8, 8), pays: { 3: 4, 4: 9, 5: 24 } },
      ufo: { art: '🛸', weights: w(6, 6, 6, 6, 6), pays: { 3: 5, 4: 14, 5: 35 } },
      alien: { art: '👽', weights: w(4, 4, 4, 4, 4), pays: { 3: 7, 4: 24, 5: 70 } },
      rocket: { art: '🚀', weights: w(3, 3, 3, 3, 3), pays: { 3: 12, 4: 45, 5: 190 } },
      star: { art: '🌟', weights: w(0, 3, 3, 3, 0), pays: {} },
      galaxy: { art: '🌌', weights: w(1, 1, 1, 1, 1), pays: {} },
    },
    wild: 'star',
    scatter: { id: 'galaxy', pays: { 3: 2, 4: 10, 5: 50 }, spins: { 3: 10, 4: 15, 5: 20 }, multiplier: 3 },
  },
};

export const SLOT_IDS = Object.keys(MACHINES);
/** Monedas por línea (o por unidad de apuesta) que se pueden elegir. */
export const COIN_STEPS = [1, 2, 5, 10, 20, 50];

export const totalBetOf = (m, coin) => m.betUnits * coin;

const pick = (m, reel, rng) => {
  let total = 0;
  for (const s of Object.values(m.symbols)) total += s.weights[reel];
  let r = rng() * total;
  for (const [id, s] of Object.entries(m.symbols)) {
    r -= s.weights[reel];
    if (r < 0) return id;
  }
  return Object.keys(m.symbols)[0];
};

/** Rodillos al azar: grid[rodillo][fila] = id del símbolo. */
export const spinGrid = (m, rng = Math.random) =>
  Array.from({ length: m.reels }, (_, r) => Array.from({ length: m.rows }, () => pick(m, r, rng)));

/** Símbolo al azar del rodillo `reel`, para la animación de giro. */
export const randomSymbol = (m, reel, rng = Math.random) => pick(m, reel, rng);

const lineWins = (m, grid, coin) => {
  const wins = [];
  m.lines.forEach((line, li) => {
    const cells = line.map((row, reel) => grid[reel][row]);
    const target = cells.find((s) => s !== m.wild);
    if (!target || target === m.scatter?.id) return;
    let count = 0;
    while (count < cells.length && (cells[count] === target || cells[count] === m.wild)) count++;
    const pay = m.symbols[target].pays[count];
    if (pay) wins.push({ line: li, symbol: target, count, amount: pay * coin, cells: line.slice(0, count).map((row, reel) => [reel, row]) });
  });
  return wins;
};

const waysWins = (m, grid, coin) => {
  const wins = [];
  for (const [id, sym] of Object.entries(m.symbols)) {
    if (id === m.wild || id === m.scatter?.id) continue;
    let ways = 1;
    let count = 0;
    const cells = [];
    for (let reel = 0; reel < m.reels; reel++) {
      const rows = grid[reel].map((s, row) => (s === id || s === m.wild ? row : -1)).filter((row) => row >= 0);
      if (!rows.length) break;
      ways *= rows.length;
      count++;
      rows.forEach((row) => cells.push([reel, row]));
    }
    const pay = sym.pays[count];
    if (pay) wins.push({ symbol: id, count, ways, amount: pay * ways * coin, cells: cells.filter(([reel]) => reel < count) });
  }
  return wins;
};

/**
 * Premios de una tirada con `coin` monedas por línea. `multiplier` multiplica los premios (tiradas gratis).
 * Devuelve { wins, scatter: { count, cells, amount, spins }, total }.
 */
export const evaluateSpin = (m, grid, coin, multiplier = 1) => {
  const wins = (m.mode === 'ways' ? waysWins : lineWins)(m, grid, coin).map((x) => ({ ...x, amount: x.amount * multiplier }));
  let scatter = { count: 0, cells: [], amount: 0, spins: 0 };
  if (m.scatter) {
    const cells = [];
    grid.forEach((col, reel) => col.forEach((s, row) => { if (s === m.scatter.id) cells.push([reel, row]); }));
    const n = Math.min(5, cells.length);
    const pays = m.scatter.pays[n] || 0;
    scatter = { count: cells.length, cells: pays ? cells : [], amount: pays * totalBetOf(m, coin) * multiplier, spins: m.scatter.spins[n] || 0 };
  }
  const total = wins.reduce((a, x) => a + x.amount, 0) + scatter.amount;
  return { wins, scatter, total };
};
