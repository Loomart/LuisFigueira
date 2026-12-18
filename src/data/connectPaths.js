// Parejas del juego "Cada cosa a su sitio": el niño arrastra una cosa por un camino
// hasta lo que va con ella (los juguetes a la caja, la rueda a la bici...).
// Aparte del componente para que el inventario de voces (scripts/voice/) las conozca.
//
// Textos: games.connectPaths.items.<id> (la cosa), .places.<to> (su sitio)
// y .why.<id> (la frase que explica la relación al acertar).
// `avoid`: sitios que no se ofrecen como caminos falsos para esa cosa porque
// también podrían valer (el balón es un juguete, así que no se ofrece la caja).

export const PLACES = [
  { id: 'box', emoji: '📦' },
  { id: 'fruitBowl', emoji: '🥣', fruit: true }, // se dibuja como un frutero: cuenco con fruta encima
  { id: 'bike', emoji: '🚲' },
  { id: 'mouth', emoji: '👄' },
  { id: 'school', emoji: '🏫' },
  { id: 'foot', emoji: '🦶' },
  { id: 'dog', emoji: '🐶' },
  { id: 'mailbox', emoji: '📮' },
  { id: 'door', emoji: '🚪' },
  { id: 'rabbit', emoji: '🐰' },
  { id: 'eyes', emoji: '👀' },
  { id: 'water', emoji: '🌊' },
  { id: 'flower', emoji: '🌻' },
  { id: 'hands', emoji: '👐' },
  { id: 'baby', emoji: '👶' },
  { id: 'rain', emoji: '🌧️' },
  { id: 'goal', emoji: '🥅' },
  { id: 'hen', emoji: '🐔' },
];

export const PAIRS = [
  { id: 'toys', emoji: '🧸', to: 'box' },
  { id: 'fruit', emoji: '🍎', to: 'fruitBowl', avoid: ['rabbit'] },
  { id: 'wheel', emoji: '🛞', to: 'bike' },
  { id: 'helmet', emoji: '⛑️', to: 'bike' },
  { id: 'teeth', emoji: '🦷', to: 'mouth', avoid: ['dog', 'baby', 'rabbit'] },
  { id: 'backpack', emoji: '🎒', to: 'school' },
  { id: 'sock', emoji: '🧦', to: 'foot', avoid: ['box'] },
  { id: 'bone', emoji: '🦴', to: 'dog' },
  { id: 'letter', emoji: '✉️', to: 'mailbox', avoid: ['box'] },
  { id: 'key', emoji: '🔑', to: 'door', avoid: ['mailbox', 'box'] },
  { id: 'carrot', emoji: '🥕', to: 'rabbit', avoid: ['fruitBowl', 'mouth'] },
  { id: 'glasses', emoji: '👓', to: 'eyes' },
  { id: 'fish', emoji: '🐟', to: 'water' },
  { id: 'bee', emoji: '🐝', to: 'flower' },
  { id: 'soap', emoji: '🧼', to: 'hands', avoid: ['water'] },
  { id: 'bottle', emoji: '🍼', to: 'baby', avoid: ['mouth'] },
  { id: 'umbrella', emoji: '☂️', to: 'rain' },
  { id: 'ball', emoji: '⚽', to: 'goal', avoid: ['box', 'dog', 'school'] },
  { id: 'egg', emoji: '🥚', to: 'hen', avoid: ['box'] },
];
