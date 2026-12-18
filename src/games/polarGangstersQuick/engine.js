// Motor de "Polar Gangsters" (juego rápido por carriles). Sin React ni DOM: el componente
// (src/pages/Games/PolarGangsters.jsx) llama a step() en cada frame y pinta el estado.
// Unidades: x en carriles (0, 1, 2; los objetos imantados pueden estar entre medias), y en % de la altura del campo.
// Ver GAME.md en esta carpeta para las reglas y cómo ajustar la dificultad.

export const LANES = 3;
export const HIT_FROM = 76; // % de altura donde empieza la zona del pingüino
export const HIT_TO = 96;
export const BEAR_Y = 9; // el oso lanza las sierras desde aquí

const READY_S = 1.3; // "¿Listo? ¡Ya!" antes de que caiga nada
const CALM_S = 4; // primeros segundos solo con monedas
const INVULN_S = 1.3; // tras un golpe
const MAGNET_S = 5;
const POPUP_S = 0.8;
const BEAR_SPEED = 5; // carriles por segundo
const THROW_S = 0.35; // aviso: el oso se coloca y levanta la sierra antes de soltarla

const rand = (a, b) => a + Math.random() * (b - a);
const pickLane = () => Math.floor(Math.random() * LANES);

/**
 * Nueva partida. `settings` = { goal, lives, speed } (panel de admin; speed en % de altura por segundo).
 */
export const createRun = (settings, { reduced = false } = {}) => ({
  goal: settings.goal,
  maxLives: settings.lives,
  baseSpeed: settings.speed * (reduced ? 0.7 : 1),
  lane: 1,
  heroX: 1, // posición dibujada (se desliza hacia `lane`)
  lean: 0, // -1..1, inclinación al cambiar de carril
  t: 0,
  elapsed: 0, // segundos jugados (sin la cuenta atrás)
  coins: 0,
  lives: settings.lives,
  hits: 0, // golpes que quitaron vida (para las estrellas)
  shield: false,
  magnetUntil: 0,
  invulnUntil: 0,
  items: [],
  popups: [],
  nextId: 0,
  spawnIn: READY_S + 0.2,
  plan: null, // próxima sierra: { lane, at }
  bear: { x: 1, throwUntil: 0 },
  scroll: 0,
  status: 'ready', // ready | play | win | lose
});

/** 0 al empezar, 1 al llegar a la meta. */
export const progressOf = (s) => Math.min(1, s.coins / s.goal);

/** Velocidad de caída actual: +60 % al acercarse a la meta. */
export const speedOf = (s) => s.baseSpeed * (1 + 0.6 * progressOf(s));

export const setLane = (s, lane) => {
  const next = Math.min(LANES - 1, Math.max(0, lane));
  if (next !== s.lane) s.lean = Math.sign(next - s.lane);
  s.lane = next;
};

const popup = (s, x, y, text, kind) => {
  s.popups.push({ id: s.nextId++, x, y, text, kind, until: s.t + POPUP_S });
};

const add = (s, type, lane, y = -10) => {
  s.items.push({ id: s.nextId++, type, x: lane, lane, y, spin: Math.random() * 5 });
};

// Qué cae ahora. Las sierras las lanza el oso (con aviso); el resto cae del cielo.
const spawn = (s, events) => {
  const p = progressOf(s);
  const calm = s.elapsed < CALM_S;
  const sawChance = calm ? 0 : 0.16 + 0.2 * p;
  const r = Math.random();

  if (r < sawChance) {
    // El oso ya se ha movido a ese carril (plan) y ahora la suelta.
    const lane = s.plan?.lane ?? pickLane();
    add(s, Math.random() < 0.5 ? 'saw1' : 'saw2', lane, BEAR_Y + 4);
    s.bear.throwUntil = s.t + THROW_S;
    events.push('throw');
    // A veces, una moneda en otro carril a la vez: hay que elegir.
    if (p > 0.3 && Math.random() < 0.4) add(s, 'coin', (lane + 1 + Math.floor(Math.random() * 2)) % LANES);
  } else if (r < sawChance + 0.05 && s.lives < s.maxLives && !calm) {
    add(s, 'orbG', pickLane());
  } else if (r < sawChance + 0.1 && !s.shield && p > 0.15) {
    add(s, 'orbR', pickLane());
  } else if (r < sawChance + 0.14 && s.magnetUntil < s.t && p > 0.25) {
    add(s, 'orbB', pickLane());
  } else if (r < sawChance + 0.32) {
    // Fila de 3 monedas en el mismo carril.
    const lane = pickLane();
    for (let i = 0; i < 3; i += 1) add(s, 'coin', lane, -10 - i * 12);
  } else {
    add(s, 'coin', pickLane());
  }

  // Intervalo hasta la siguiente: más corto cuanto más cerca de la meta.
  s.spawnIn = rand(0.85, 1.15) * (1.05 - 0.4 * p);
  // ¿La siguiente será sierra? El oso va hacia su carril ya, así se ve venir.
  s.plan = { lane: pickLane() };
};

// Devuelve true si el objeto desaparece al tocarlo.
const collect = (s, it, events) => {
  const x = it.x;
  if (it.type === 'coin') {
    s.coins += 1;
    popup(s, x, HIT_FROM, '+1', 'good');
    events.push('coin');
  } else if (it.type === 'orbR') {
    s.shield = true;
    popup(s, x, HIT_FROM, '🛡️', 'good');
    events.push('shield');
  } else if (it.type === 'orbG') {
    if (s.lives < s.maxLives) {
      s.lives += 1;
      popup(s, x, HIT_FROM, '+❤️', 'good');
      events.push('life');
    } else {
      s.coins += 3;
      popup(s, x, HIT_FROM, '+3', 'good');
      events.push('orb');
    }
  } else if (it.type === 'orbB') {
    s.magnetUntil = s.t + MAGNET_S;
    popup(s, x, HIT_FROM, '🧲', 'good');
    events.push('magnet');
  } else if (it.type.startsWith('saw')) {
    if (s.t < s.invulnUntil) return false; // parpadeando: la sierra pasa de largo
    if (s.shield) {
      s.shield = false;
      s.invulnUntil = s.t + 0.5;
      popup(s, x, HIT_FROM, '🛡️', 'block');
      events.push('block');
    } else {
      s.lives -= 1;
      s.hits += 1;
      s.invulnUntil = s.t + INVULN_S;
      popup(s, x, HIT_FROM, '💥', 'bad');
      events.push('hurt');
    }
  }
  return true;
};

/**
 * Avanza `dt` segundos. Devuelve la lista de eventos (para sonidos y voz):
 * ready-tick, go, coin, orb, life, shield, magnet, block, hurt, throw, win, lose.
 */
export const step = (s, dt) => {
  const events = [];
  if (s.status === 'win' || s.status === 'lose') return events;
  s.t += dt;

  // Movimiento del pingüino (suave) y de la inclinación.
  s.heroX += (s.lane - s.heroX) * Math.min(1, dt * 18);
  s.lean *= Math.max(0, 1 - dt * 6);

  if (s.status === 'ready') {
    if (s.t >= READY_S) {
      s.status = 'play';
      events.push('go');
    }
    return events;
  }

  s.elapsed += dt;
  const speed = speedOf(s);
  s.scroll = (s.scroll + speed * dt) % 1000;

  // El oso camina hacia el carril de la próxima sierra.
  if (s.plan) {
    const d = s.plan.lane - s.bear.x;
    s.bear.x += Math.sign(d) * Math.min(Math.abs(d), BEAR_SPEED * dt);
  }

  s.spawnIn -= dt;
  if (s.spawnIn <= 0) spawn(s, events);

  const magnet = s.magnetUntil > s.t;
  const kept = [];
  for (const it of s.items) {
    it.y += speed * dt;
    // Imán: las monedas del carril de al lado que ya van por la mitad se desvían hacia el pingüino.
    if (magnet && it.type === 'coin' && it.y > 35 && Math.abs(it.lane - s.lane) <= 1) {
      const d = s.lane - it.x;
      it.x += Math.sign(d) * Math.min(Math.abs(d), 4 * dt);
    }
    const near = Math.abs(it.x - s.lane) < 0.5;
    // Una sierra que no hizo daño (pingüino parpadeando) sigue cayendo.
    if (near && it.y > HIT_FROM && it.y < HIT_TO && collect(s, it, events)) continue;
    if (it.y < 110) kept.push(it);
  }
  s.items = kept;
  s.popups = s.popups.filter((p) => p.until > s.t);

  if (s.lives <= 0) {
    s.status = 'lose';
    events.push('lose');
  } else if (s.coins >= s.goal) {
    s.status = 'win';
    events.push('win');
  }
  return events;
};

/** Estrellas del final: 3 sin perder ninguna vida, 2 con un golpe, 1 con más. */
export const starsFor = (s) => (s.hits === 0 ? 3 : s.hits === 1 ? 2 : 1);
