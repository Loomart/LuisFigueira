// Familias del juego "¿Cuál sobra?", en orden de familiaridad: el ajuste `groupCount` usa las N primeras.
// Nombres: games.oddOneOut.names.<id>; familias: games.oddOneOut.groups.<grupo>
// Aparte del componente para que el inventario de voces (scripts/voice/) sepa de qué familia es cada cosa.
export const GROUPS = [
  { id: 'fruits', items: [['apple', '🍎'], ['banana', '🍌'], ['watermelon', '🍉'], ['strawberry', '🍓'], ['pear', '🍐'], ['orange', '🍊']] },
  { id: 'animals', items: [['dog', '🐶'], ['cat', '🐱'], ['cow', '🐮'], ['pig', '🐷'], ['rabbit', '🐰'], ['frog', '🐸']] },
  { id: 'vehicles', items: [['car', '🚗'], ['bus', '🚌'], ['bike', '🚲'], ['train', '🚂'], ['plane', '✈️'], ['boat', '⛵']] },
  { id: 'toys', items: [['teddy', '🧸'], ['ball', '⚽'], ['kite', '🪁'], ['balloon', '🎈'], ['robot', '🤖'], ['puzzle', '🧩']] },
  { id: 'clothes', items: [['shirt', '👕'], ['coat', '🧥'], ['sock', '🧦'], ['shoe', '👟'], ['cap', '🧢'], ['dress', '👗']] },
].map((g) => ({ id: g.id, items: g.items.map(([id, emoji]) => ({ id, emoji, group: g.id })) }));
