// Ambiente del salón de casino: gente que pasa, el camarero y la carta del bar.
// Solo decoración y un gasto de monedas ficticias: las bebidas no cambian nada del juego.
// Nombres genéricos, sin marcas. Todas sin alcohol.
import { spend } from './wallet';

/** Carta del bar (id → emoji y precio en monedas ficticias). El nombre está en games.casino.lounge.drinks.<id>. */
export const DRINKS = [
  { id: 'cola', emoji: '🥤', price: 10 },
  { id: 'water', emoji: '💧', price: 5 },
  { id: 'orange', emoji: '🍊', price: 10 },
  { id: 'lemonade', emoji: '🍋', price: 12 },
  { id: 'coffee', emoji: '☕', price: 8 },
  { id: 'tea', emoji: '🍵', price: 8 },
  { id: 'shake', emoji: '🍓', price: 15 },
  { id: 'mocktail', emoji: '🍹', price: 20 },
  { id: 'popcorn', emoji: '🍿', price: 12 },
  { id: 'icecream', emoji: '🍨', price: 15 },
];

export const drinkById = (id) => DRINKS.find((d) => d.id === id) || null;

/** Paga la bebida con el monedero común. Devuelve la bebida servida o null si no llegan las monedas. */
export const orderDrink = (id) => {
  const d = drinkById(id);
  if (!d || !spend(d.price)) return null;
  return d;
};

/** Cuánto baja la bebida en cada sorbo y sola con el tiempo (en %). */
export const SIP = 20;
export const EVAPORATE = 4;
export const EVAPORATE_MS = 30_000;

/** Gente del salón: pasan de un lado a otro detrás de las mesas. */
export const WALKERS = ['🧑‍💼', '👩‍🦳', '🕺', '💃', '🧔', '👩‍🦱', '🤠', '👨‍🦲', '👵', '🧑‍🎤', '👴', '👩‍💼', '🧑‍🦰', '👱‍♀️', '🧕', '👨‍🦱'];
/** Lo que algunos llevan en la mano. */
export const CARRIED = ['', '', '', '🛍️', '🎈', '🥤', '🍿', '💐', '🧸'];

/** Primera visita del camarero tras abrir un juego y después cada cuánto vuelve (ms). */
export const WAITER_FIRST_MS = 20_000;
export const WAITER_EVERY_MS = 180_000;
/** Cuánto se queda esperando si nadie le contesta. */
export const WAITER_WAIT_MS = 25_000;

/** Un paseante al azar: emoji, carril (0 = fondo, 2 = delante), sentido y duración del paseo. */
export const randomWalker = (rand = Math.random) => {
  const lane = Math.floor(rand() * 3);
  return {
    who: WALKERS[Math.floor(rand() * WALKERS.length)],
    carry: CARRIED[Math.floor(rand() * CARRIED.length)],
    lane,
    toRight: rand() < 0.5,
    // los del fondo van más despacio (parecen más lejos)
    seconds: Math.round((22 - lane * 4 + rand() * 8) * 10) / 10,
  };
};
