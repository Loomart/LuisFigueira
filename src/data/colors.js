// Colores del juego "Colores", en orden de aprendizaje: el ajuste `colorCount` usa los N primeros.
// Nombres: games.colors.names.<id>; dibujos: games.colors.items.<item>
// Aparte del componente para que el inventario de voces (scripts/voice/) sepa qué color tiene cada dibujo.
export const COLORS = [
  { id: 'red', hex: '#e53935', items: { apple: '🍎', strawberry: '🍓', fireTruck: '🚒', ladybug: '🐞' } },
  { id: 'blue', hex: '#1e88e5', items: { whale: '🐳', blueberries: '🫐', drop: '💧', cap: '🧢' } },
  { id: 'yellow', hex: '#fdd835', items: { banana: '🍌', chick: '🐥', sunflower: '🌻', lemon: '🍋' } },
  { id: 'green', hex: '#43a047', items: { frog: '🐸', broccoli: '🥦', cactus: '🌵', clover: '🍀' } },
  { id: 'orange', hex: '#fb8c00', items: { orange: '🍊', carrot: '🥕', pumpkin: '🎃', fox: '🦊' } },
  { id: 'purple', hex: '#8e24aa', items: { grapes: '🍇', eggplant: '🍆', crystalBall: '🔮', purpleHeart: '💜' } },
  { id: 'pink', hex: '#ec407a', items: { pig: '🐷', blossom: '🌸', flamingo: '🦩', ribbon: '🎀' } },
  { id: 'brown', hex: '#795548', items: { bear: '🐻', chocolate: '🍫', chestnut: '🌰', log: '🪵' } },
  { id: 'black', hex: '#212121', items: { topHat: '🎩', eightBall: '🎱', blackHeart: '🖤', blackCat: '🐈‍⬛' } },
  { id: 'white', hex: '#ffffff', items: { cloud: '☁️', snowman: '⛄', sheep: '🐑', egg: '🥚' } },
];
