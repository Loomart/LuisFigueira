/**
 * Tablero 6×6 de "Atasco" y solucionador por búsqueda en anchura (BFS).
 * Sin dependencias de Phaser: lo usan el juego y los scripts de scripts/trafficJam/.
 *
 * Formato de un nivel: cadena de 36 caracteres, fila a fila (de arriba abajo).
 *   '.' = casilla vacía, 'A' = coche rojo (siempre horizontal, en la fila EXIT_ROW),
 *   cualquier otra letra = un vehículo (2 casillas = coche, 3 = camión).
 * La salida está en el borde derecho de la fila EXIT_ROW.
 */
export const SIZE = 6;
export const EXIT_ROW = 2;
export const HERO = 'A';

/** Convierte la cadena en vehículos: { id, row, col, len, horiz }. Lanza un error si el tablero no es válido. */
export function parseBoard(board) {
  if (typeof board !== 'string' || board.length !== SIZE * SIZE) throw new Error(`Board must have ${SIZE * SIZE} cells`);
  const cells = {};
  for (let i = 0; i < board.length; i += 1) {
    const ch = board[i];
    if (ch === '.') continue;
    if (!/[A-Z]/.test(ch)) throw new Error(`Bad cell "${ch}"`);
    (cells[ch] ||= []).push(i);
  }
  const vehicles = Object.entries(cells).map(([id, idx]) => {
    const rows = idx.map((i) => Math.floor(i / SIZE));
    const cols = idx.map((i) => i % SIZE);
    const horiz = rows.every((r) => r === rows[0]);
    const vert = cols.every((c) => c === cols[0]);
    const len = idx.length;
    if (len < 2 || len > 3 || (!horiz && !vert)) throw new Error(`Vehicle ${id} has a bad shape`);
    const row = Math.min(...rows);
    const col = Math.min(...cols);
    // Casillas contiguas.
    idx.forEach((i, k) => {
      const expect = horiz ? row * SIZE + col + k : (row + k) * SIZE + col;
      if (i !== expect) throw new Error(`Vehicle ${id} is not contiguous`);
    });
    return { id, row, col, len, horiz };
  });
  vehicles.sort((a, b) => (a.id === HERO ? -1 : b.id === HERO ? 1 : a.id.localeCompare(b.id)));
  const hero = vehicles[0];
  if (!hero || hero.id !== HERO || !hero.horiz || hero.row !== EXIT_ROW || hero.len !== 2) {
    throw new Error(`The red car (${HERO}) must be a horizontal car on row ${EXIT_ROW}`);
  }
  return vehicles;
}

/** Posición variable de cada vehículo (columna si es horizontal, fila si es vertical). */
const posOf = (v) => (v.horiz ? v.col : v.row);

function occupancy(vehicles, pos) {
  const grid = new Int8Array(SIZE * SIZE).fill(-1);
  vehicles.forEach((v, i) => {
    for (let k = 0; k < v.len; k += 1) {
      const r = v.horiz ? v.row : pos[i] + k;
      const c = v.horiz ? pos[i] + k : v.col;
      grid[r * SIZE + c] = i;
    }
  });
  return grid;
}

/**
 * Rango [min, max] al que puede llegar el vehículo i deslizándose sin atravesar a nadie.
 * `grid` es la ocupación actual.
 */
export function slideRange(vehicles, pos, i, grid = occupancy(vehicles, pos)) {
  const v = vehicles[i];
  const at = (p) => (v.horiz ? grid[v.row * SIZE + p] : grid[p * SIZE + v.col]);
  let min = pos[i];
  while (min - 1 >= 0 && at(min - 1) === -1) min -= 1;
  let max = pos[i];
  while (max + v.len < SIZE && at(max + v.len) === -1) max += 1;
  return [min, max];
}

/**
 * Resuelve el tablero con BFS. Un movimiento = deslizar un vehículo cualquier distancia (como en el juego de mesa).
 * Devuelve { moves, path } (path: lista de [indiceVehiculo, nuevaPos]) o null si no tiene solución.
 * Ganar = el coche rojo llega a la última columna libre (SIZE - 2): desde ahí sale solo.
 */
export function solve(board, { maxStates = 2_000_000 } = {}) {
  const vehicles = parseBoard(board);
  const start = vehicles.map(posOf);
  const key = (p) => String.fromCharCode(...p.map((x) => 48 + x));
  const startKey = key(start);
  const prev = new Map([[startKey, null]]);
  let frontier = [start];
  let depth = 0;
  const goal = SIZE - 2;
  if (start[0] === goal) return { moves: 0, path: [] };
  while (frontier.length) {
    depth += 1;
    const next = [];
    for (const pos of frontier) {
      const grid = occupancy(vehicles, pos);
      const pk = key(pos);
      for (let i = 0; i < vehicles.length; i += 1) {
        const [min, max] = slideRange(vehicles, pos, i, grid);
        for (let p = min; p <= max; p += 1) {
          if (p === pos[i]) continue;
          const np = pos.slice();
          np[i] = p;
          const nk = key(np);
          if (prev.has(nk)) continue;
          prev.set(nk, [pk, i, p]);
          if (i === 0 && p === goal) {
            const path = [];
            let k = nk;
            while (prev.get(k)) {
              const [pkk, vi, vp] = prev.get(k);
              path.unshift([vi, vp]);
              k = pkk;
            }
            return { moves: depth, path, states: prev.size };
          }
          next.push(np);
        }
      }
      if (prev.size > maxStates) return null;
    }
    frontier = next;
  }
  return null;
}

/** Aplica la posición de cada vehículo a una cadena de tablero (para scripts y pruebas). */
export function boardFrom(vehicles, pos) {
  const cells = Array(SIZE * SIZE).fill('.');
  vehicles.forEach((v, i) => {
    for (let k = 0; k < v.len; k += 1) {
      const r = v.horiz ? v.row : pos[i] + k;
      const c = v.horiz ? pos[i] + k : v.col;
      cells[r * SIZE + c] = v.id;
    }
  });
  return cells.join('');
}
