/**
 * Reglas de "Sudoku" sin React: tableros de 4×4, 6×6 y 9×9, contar soluciones y un resolutor
 * "humano" que solo usa lógica (sin probar al azar). Lo usan el juego y los scripts de scripts/sudoku/.
 *
 * Un nivel guarda `puzzle` y `solution` como texto de size × size caracteres ('1'..'9', '.' = vacío).
 * En memoria una casilla vacía vale 0 y las demás 1..size.
 */

// Cajas: 4×4 → 2×2; 6×6 → 2 filas × 3 columnas; 9×9 → 3×3.
export const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };

const geoCache = {};
/** Filas, columnas, cajas y vecinos (misma fila, columna o caja) de cada casilla. */
export function geometry(size) {
  if (geoCache[size]) return geoCache[size];
  const [bh, bw] = BOX[size];
  const rows = [];
  const cols = [];
  const boxes = [];
  for (let i = 0; i < size; i += 1) {
    rows.push([]);
    cols.push([]);
    boxes.push([]);
  }
  const boxOf = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const i = r * size + c;
      const b = Math.floor(r / bh) * (size / bw) + Math.floor(c / bw);
      rows[r].push(i);
      cols[c].push(i);
      boxes[b].push(i);
      boxOf[i] = b;
    }
  }
  const units = [...rows, ...cols, ...boxes];
  const peers = [];
  for (let i = 0; i < size * size; i += 1) {
    const r = Math.floor(i / size);
    const c = i % size;
    peers[i] = [...new Set([...rows[r], ...cols[c], ...boxes[boxOf[i]]])].filter((p) => p !== i);
  }
  geoCache[size] = { size, bh, bw, rows, cols, boxes, boxOf, units, peers, all: (1 << (size + 1)) - 2 };
  return geoCache[size];
}

export const parseGrid = (text) => [...text].map((ch) => (ch === '.' ? 0 : Number(ch)));
export const gridToText = (grid) => grid.map((v) => (v ? String(v) : '.')).join('');

const bitCount = (m) => { let n = 0; while (m) { m &= m - 1; n += 1; } return n; };
const lowBit = (m) => 31 - Math.clz32(m & -m); // valor (1..9) del bit más bajo

/** Casillas que repiten valor con otra de su fila, columna o caja (para el resaltado suave). */
export function conflicts(grid, size) {
  const { peers } = geometry(size);
  const out = new Set();
  grid.forEach((v, i) => {
    if (v && peers[i].some((p) => grid[p] === v)) out.add(i);
  });
  return out;
}

/** Cuenta soluciones hasta `limit` (vuelta atrás con la casilla de menos opciones primero). */
export function countSolutions(grid, size, limit = 2) {
  const { peers, all } = geometry(size);
  const g = grid.slice();
  let found = 0;
  const free = (i) => { let m = all; for (const p of peers[i]) if (g[p]) m &= ~(1 << g[p]); return m; };
  const step = () => {
    let best = -1;
    let bestMask = 0;
    let bestN = 99;
    for (let i = 0; i < g.length; i += 1) {
      if (g[i]) continue;
      const m = free(i);
      const n = bitCount(m);
      if (n === 0) return;
      if (n < bestN) { best = i; bestMask = m; bestN = n; if (n === 1) break; }
    }
    if (best < 0) { found += 1; return; }
    for (let m = bestMask; m && found < limit; m &= m - 1) {
      g[best] = lowBit(m);
      step();
    }
    g[best] = 0;
  };
  step();
  return found;
}

/** Tablero lleno al azar (para el generador). `rand` devuelve [0, 1). */
export function randomSolution(size, rand) {
  const { peers, all } = geometry(size);
  const g = new Array(size * size).fill(0);
  const fill = (i) => {
    if (i === g.length) return true;
    let m = all;
    for (const p of peers[i]) if (g[p]) m &= ~(1 << g[p]);
    const vals = [];
    for (let v = 1; v <= size; v += 1) if (m & (1 << v)) vals.push(v);
    for (let k = vals.length - 1; k > 0; k -= 1) { const j = Math.floor(rand() * (k + 1)); [vals[k], vals[j]] = [vals[j], vals[k]]; }
    for (const v of vals) { g[i] = v; if (fill(i + 1)) return true; }
    g[i] = 0;
    return false;
  };
  fill(0);
  return g;
}

/**
 * Técnicas del resolutor lógico, de más fácil a más difícil. `cost` suma a la dificultad cada vez que
 * hace falta usarla (siempre se prueba primero la más fácil).
 */
export const TECHNIQUES = [
  { id: 'lastCell', cost: 1 }, // única casilla vacía de una fila, columna o caja
  { id: 'hiddenSingle', cost: 2 }, // ese símbolo solo cabe en una casilla de la fila, columna o caja
  { id: 'nakedSingle', cost: 3 }, // en esa casilla solo cabe un símbolo
  { id: 'lockedCandidates', cost: 5 }, // en una caja solo cabe en una fila/columna (o al revés)
  { id: 'nakedPair', cost: 7 }, // dos casillas de una zona con las mismas dos opciones
  { id: 'hiddenPair', cost: 9 }, // dos símbolos que solo caben en las mismas dos casillas
];
export const SINGLES = 3; // las tres primeras técnicas ("singles")

/**
 * Resuelve solo con lógica usando las `maxTech` primeras técnicas.
 * Devuelve { solved, grid, score, hardest, steps } (hardest = índice de la técnica más difícil usada).
 */
export function logicSolve(grid, size, maxTech = TECHNIQUES.length) {
  const geo = geometry(size);
  const { units, peers, boxes, rows, cols, boxOf, all } = geo;
  const g = grid.slice();
  const cand = g.map((v, i) => {
    if (v) return 0;
    let m = all;
    for (const p of peers[i]) if (g[p]) m &= ~(1 << g[p]);
    return m;
  });
  let score = 0;
  let hardest = -1;
  let steps = 0;
  const record = (t) => { score += TECHNIQUES[t].cost; hardest = Math.max(hardest, t); steps += 1; };
  const place = (i, v) => {
    g[i] = v;
    cand[i] = 0;
    for (const p of peers[i]) cand[p] &= ~(1 << v);
  };
  const emptyIn = (unit) => unit.filter((i) => !g[i]);

  const tryLastCell = () => {
    for (const u of units) {
      const e = emptyIn(u);
      if (e.length === 1 && bitCount(cand[e[0]]) === 1) { place(e[0], lowBit(cand[e[0]])); return true; }
    }
    return false;
  };
  const tryHiddenSingle = () => {
    for (const u of units) {
      for (let v = 1; v <= size; v += 1) {
        const bit = 1 << v;
        let spot = -1;
        let n = 0;
        for (const i of u) if (cand[i] & bit) { spot = i; n += 1; }
        if (n === 1) { place(spot, v); return true; }
      }
    }
    return false;
  };
  const tryNakedSingle = () => {
    for (let i = 0; i < g.length; i += 1) {
      if (!g[i] && bitCount(cand[i]) === 1) { place(i, lowBit(cand[i])); return true; }
    }
    return false;
  };
  const eliminate = (cells, mask) => {
    let changed = false;
    for (const i of cells) if (cand[i] & mask) { cand[i] &= ~mask; changed = true; }
    return changed;
  };
  const tryLocked = () => {
    const rowOf = (i) => Math.floor(i / size);
    const colOf = (i) => i % size;
    for (let v = 1; v <= size; v += 1) {
      const bit = 1 << v;
      // Apuntar: en una caja, v solo cabe en una fila (o columna) → fuera de la caja, esa fila no lo tiene.
      for (let b = 0; b < boxes.length; b += 1) {
        const spots = boxes[b].filter((i) => cand[i] & bit);
        if (spots.length < 2) continue;
        const r = rowOf(spots[0]);
        if (spots.every((i) => rowOf(i) === r) && eliminate(rows[r].filter((i) => boxOf[i] !== b), bit)) return true;
        const c = colOf(spots[0]);
        if (spots.every((i) => colOf(i) === c) && eliminate(cols[c].filter((i) => boxOf[i] !== b), bit)) return true;
      }
      // Reclamar: en una fila (o columna), v solo cabe en una caja → el resto de la caja no lo tiene.
      for (const line of [...rows, ...cols]) {
        const spots = line.filter((i) => cand[i] & bit);
        if (spots.length < 2) continue;
        const b = boxOf[spots[0]];
        if (spots.every((i) => boxOf[i] === b) && eliminate(boxes[b].filter((i) => !line.includes(i)), bit)) return true;
      }
    }
    return false;
  };
  const tryNakedPair = () => {
    for (const u of units) {
      const e = emptyIn(u).filter((i) => bitCount(cand[i]) === 2);
      for (let a = 0; a < e.length; a += 1) {
        for (let b = a + 1; b < e.length; b += 1) {
          if (cand[e[a]] !== cand[e[b]]) continue;
          if (eliminate(u.filter((i) => i !== e[a] && i !== e[b] && !g[i]), cand[e[a]])) return true;
        }
      }
    }
    return false;
  };
  const tryHiddenPair = () => {
    for (const u of units) {
      const where = {};
      for (let v = 1; v <= size; v += 1) {
        const spots = u.filter((i) => cand[i] & (1 << v));
        if (spots.length === 2) where[v] = spots;
      }
      const vs = Object.keys(where).map(Number);
      for (let a = 0; a < vs.length; a += 1) {
        for (let b = a + 1; b < vs.length; b += 1) {
          const [p, q] = where[vs[a]];
          const [p2, q2] = where[vs[b]];
          if (p !== p2 || q !== q2) continue;
          const keep = (1 << vs[a]) | (1 << vs[b]);
          if ((cand[p] | cand[q]) & ~keep) { cand[p] &= keep; cand[q] &= keep; return true; }
        }
      }
    }
    return false;
  };
  const tries = [tryLastCell, tryHiddenSingle, tryNakedSingle, tryLocked, tryNakedPair, tryHiddenPair];

  for (;;) {
    if (g.every(Boolean)) break;
    if (g.some((v, i) => !v && !cand[i])) break; // contradicción (no pasa en un nivel válido)
    let done = false;
    for (let t = 0; t < Math.min(maxTech, tries.length) && !done; t += 1) {
      if (tries[t]()) { record(t); done = true; }
    }
    if (!done) break;
  }
  return { solved: g.every(Boolean), grid: g, score, hardest, steps };
}

/** Valores y notas de partida de un nivel. */
export function parseLevel(level) {
  const puzzle = parseGrid(level.puzzle);
  const solution = parseGrid(level.solution);
  const size = Math.round(Math.sqrt(puzzle.length));
  if (!BOX[size] || size * size !== puzzle.length || solution.length !== puzzle.length) throw new Error('Bad size');
  return { size, puzzle, solution };
}
