// Ruleta europea (un solo cero). Reglas puras, sin React.
// Apuestas: pleno (un número), columnas, docenas, rojo/negro, par/impar, falta (1-18) y pasa (19-36).
// Todas pagan igual de «justo» salvo el cero: lo apostado × 36 / números cubiertos, así la ventaja de la
// casa es siempre 1/37 (2,7 %).

/** Orden de los números en el cilindro europeo, en el sentido de las agujas del reloj. */
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export const colorOf = (n) => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Números que cubre una apuesta. Ids: 'n:17', 'red', 'black', 'even', 'odd', 'low', 'high', 'dozen:1..3', 'column:1..3'. */
export const covers = (id) => {
  const [kind, arg] = id.split(':');
  const k = Number(arg);
  switch (kind) {
    case 'n': return Number.isInteger(k) && k >= 0 && k <= 36 ? [k] : [];
    case 'red': return range(1, 36).filter((n) => RED.has(n));
    case 'black': return range(1, 36).filter((n) => !RED.has(n));
    case 'even': return range(1, 36).filter((n) => n % 2 === 0);
    case 'odd': return range(1, 36).filter((n) => n % 2 === 1);
    case 'low': return range(1, 18);
    case 'high': return range(19, 36);
    case 'dozen': return k >= 1 && k <= 3 ? range(12 * (k - 1) + 1, 12 * k) : [];
    case 'column': return k >= 1 && k <= 3 ? range(1, 36).filter((n) => (n - 1) % 3 === k - 1) : [];
    default: return [];
  }
};

/** Cuántas veces lo apostado se cobra de premio (sin contar lo apostado): pleno 35, docena 2, color 1… */
export const payoutOf = (id) => {
  const c = covers(id).length;
  return c ? 36 / c - 1 : 0;
};

export const totalBet = (bets) => Object.values(bets).reduce((a, b) => a + b, 0);

/** Número ganador al azar. */
export const spinNumber = (rng = Math.random) => WHEEL[Math.floor(rng() * WHEEL.length)];

/**
 * Resultado de una tirada. `bets` = { id: monedas }.
 * Devuelve lo que se devuelve al jugador (apuesta + premio de las ganadoras) y qué apuestas ganan.
 */
export const settle = (bets, n) => {
  let returned = 0;
  const winners = [];
  for (const [id, amount] of Object.entries(bets)) {
    if (amount > 0 && covers(id).includes(n)) {
      returned += amount * (payoutOf(id) + 1);
      winners.push(id);
    }
  }
  return { returned, winners };
};
