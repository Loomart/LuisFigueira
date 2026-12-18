// Horas del juego "¿Qué hora es?": niveles, horas al azar y cómo se dice cada hora.
// Lo usan el juego (src/pages/Games/Clock.jsx) y el inventario de voces
// (scripts/voice/inventory.mjs), así que las frases grabadas y las que dice el juego coinciden.
// Ver src/games/clock/GAME.md.

/**
 * Niveles, de más fácil a más difícil. `minutes`: los minutos que pueden salir.
 * `step`: cuánto avanza la aguja larga con los botones al poner la hora.
 */
export const LEVELS = [
  { id: 'oclock', minutes: [0], step: 60, example: [3, 0] },
  { id: 'half', minutes: [0, 30], step: 30, example: [3, 30] },
  { id: 'quarter', minutes: [0, 15, 30, 45], step: 15, example: [3, 15] },
  { id: 'five', minutes: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], step: 5, example: [3, 25] },
];

/** Modos de juego: leer el reloj de agujas, poner las agujas, buscar el reloj de agujas de una hora digital. */
export const MODES = ['read', 'set', 'match'];

export const levelById = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];

const rand = (n) => Math.floor(Math.random() * n);

export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Una hora es { h: 1..12, m: 0..55 }. En minutos desde las 12:00 (0..719) es más fácil sumar. */
export const toTotal = ({ h, m }) => (h % 12) * 60 + m;
export const fromTotal = (total) => {
  const t = ((total % 720) + 720) % 720;
  return { h: Math.floor(t / 60) || 12, m: t % 60 };
};
export const sameTime = (a, b) => a.h === b.h && a.m === b.m;
export const timeId = ({ h, m }) => `${h}:${String(m).padStart(2, '0')}`;

/** Todas las horas de un nivel (12 × sus minutos). */
export const timesOf = (level) =>
  Array.from({ length: 12 }, (_, i) => i + 1).flatMap((h) => level.minutes.map((m) => ({ h, m })));

/** Hora al azar del nivel. En los niveles con más de un minuto, casi nunca "en punto" (ya se practica en el primero). */
export const randomTime = (level, avoid = []) => {
  let pool = timesOf(level).filter((t) => !avoid.some((a) => sameTime(a, t)));
  if (level.minutes.length > 1 && Math.random() < 0.8) {
    const notOclock = pool.filter((t) => t.m !== 0);
    if (notOclock.length) pool = notOclock;
  }
  if (!pool.length) pool = timesOf(level);
  return pool[rand(pool.length)];
};

/**
 * Opciones de respuesta: la hora buena y otras `count - 1` del mismo nivel, primero
 * las que se confunden de verdad (una hora más o menos con los mismos minutos, las
 * agujas cambiadas) y luego al azar. Todas distintas.
 */
export const optionsFor = (target, level, count) => {
  const valid = (t) => level.minutes.includes(t.m) && !sameTime(t, target);
  const tricky = [
    { h: (target.h % 12) + 1, m: target.m },
    { h: ((target.h + 10) % 12) + 1, m: target.m },
    // Agujas cambiadas: la larga leída como horas y la corta como minutos.
    { h: target.m / 5 || 12, m: (target.h % 12) * 5 },
    { h: target.h, m: (target.m + 30) % 60 },
  ].filter(valid);
  const picked = [];
  shuffle(tricky).forEach((t) => {
    if (picked.length < count - 1 && !picked.some((p) => sameTime(p, t))) picked.push(t);
  });
  while (picked.length < count - 1) {
    const t = randomTime(level, [target, ...picked]);
    if (sameTime(t, target) || picked.some((p) => sameTime(p, t))) break;
    picked.push(t);
  }
  return shuffle([target, ...picked]);
};

/* ------------------------------------------------------------------ la hora dicha */

const HOURS = {
  es: ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'],
  en: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  pt: ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'],
  fr: ['', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'midi'],
};

// Minutos "y …" (pasada la hora) y "menos …" (antes de la siguiente), de 5 en 5.
const PAST = {
  es: { 5: 'cinco', 10: 'diez', 15: 'cuarto', 20: 'veinte', 25: 'veinticinco', 30: 'media' },
  en: { 5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' },
  pt: { 5: 'cinco', 10: 'dez', 15: 'um quarto', 20: 'vinte', 25: 'vinte e cinco', 30: 'meia' },
  fr: { 5: 'cinq', 10: 'dix', 15: 'et quart', 20: 'vingt', 25: 'vingt-cinq', 30: 'et demie' },
};
const TO = {
  es: { 25: 'veinticinco', 20: 'veinte', 15: 'cuarto', 10: 'diez', 5: 'cinco' },
  en: { 25: 'twenty-five', 20: 'twenty', 15: 'quarter', 10: 'ten', 5: 'five' },
  pt: { 25: 'vinte e cinco', 20: 'vinte', 15: 'um quarto', 10: 'dez', 5: 'cinco' },
  fr: { 25: 'vingt-cinq', 20: 'vingt', 15: 'le quart', 10: 'dix', 5: 'cinq' },
};

// "Son las tres", "It's three", "São três", "Il est trois heures": la hora con su verbo.
const hourPhrase = {
  es: (h) => (h === 1 ? 'Es la una' : `Son las ${HOURS.es[h]}`),
  en: (h) => `It's ${HOURS.en[h]}`,
  pt: (h) => (h === 1 ? 'É uma' : `São ${HOURS.pt[h]}`),
  fr: (h) => (h === 12 ? 'Il est midi' : `Il est ${HOURS.fr[h]} ${h === 1 ? 'heure' : 'heures'}`),
};

/**
 * La hora como se la dice a un niño, en una oración completa:
 * "Son las tres y cuarto.", "It's quarter to four.", "São quatro menos dez.", "Il est midi et demi."
 * Solo minutos de 5 en 5 (los del juego). Hasta y media se dice "y …"; después, "menos …" la siguiente hora.
 */
export const sayTime = ({ h, m }, lang = 'en') => {
  const L = HOURS[lang] ? lang : 'en';
  const next = (h % 12) + 1;
  const past = m <= 30;
  const mins = past ? m : 60 - m;
  const hour = past ? h : next;
  let s;
  switch (L) {
    case 'es':
      if (m === 0) s = `${hourPhrase.es(h)} en punto`;
      else s = `${hourPhrase.es(hour)} ${past ? 'y' : 'menos'} ${(past ? PAST : TO).es[mins]}`;
      break;
    case 'en':
      if (m === 0) s = `It's ${HOURS.en[h]} o'clock`;
      else s = `It's ${(past ? PAST : TO).en[mins]} ${past ? 'past' : 'to'} ${HOURS.en[hour]}`;
      break;
    case 'pt':
      if (m === 0) s = h === 1 ? 'É uma hora' : `São ${HOURS.pt[h]} horas`;
      else s = `${hourPhrase.pt(hour)} ${past ? 'e' : 'menos'} ${(past ? PAST : TO).pt[mins]}`;
      break;
    default: {
      // Francés: "midi et demi" (sin e), "trois heures et demie".
      if (m === 0) s = hourPhrase.fr(h);
      else if (past) s = `${hourPhrase.fr(hour)} ${m === 30 && hour === 12 ? 'et demi' : PAST.fr[mins]}`;
      else s = `${hourPhrase.fr(hour)} moins ${TO.fr[mins]}`;
    }
  }
  return `${s}.`;
};

/** Hora digital de 12 horas, como en el reloj: "3:05". */
export const digital = ({ h, m }) => ({ hh: String(h), mm: String(m).padStart(2, '0') });
