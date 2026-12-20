/**
 * Reglas del Tamagotchi (funciones puras: no tocan React, ni red, ni reloj).
 * El tiempo siempre entra como `now` (ms). Lo que se guarda en la cuenta es el objeto de `newPet()`.
 */

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

export const VERSION = 1;
export const MAX_OFFLINE_MS = 16 * HOUR; // lo que «pasa» como mucho mientras la web está cerrada
export const MAX_POOPS = 4;
export const KINDS = 3; // 3 colores de bicho, al azar al nacer
export const SHELLS = ['gray', 'pink', 'blue', 'green', 'yellow', 'purple', 'black']; // colores de la carcasa del aparato
export const DEFAULT_SHELL = 'gray';
// Nombres fijos (nadie escribe texto libre): se elige uno al nacer y se puede cambiar por otro de la lista.
export const NAMES = ['Pipo', 'Nube', 'Bolita', 'Chispa', 'Mochi', 'Tito', 'Luna', 'Copo', 'Coco', 'Pixel', 'Fresa', 'Trufa'];
export const ROUNDS = 5; // rondas del minijuego «¿Izquierda o derecha?»

// Cuánto sube cada necesidad por hora despierto (dormido, un tercio).
const RATE = { hunger: 9, fun: 7, energy: 6 };
const STARVE_HEALTH = 10; // salud que se pierde por hora con hambre 0
const SLEEP_GAIN = 25; // energía que se recupera por hora dormido
const POOP_EVERY = 100 * MIN; // una caca cada tanto despierto y bien comido
const SICK_CHANCE_PER_POOP_HOUR = 0.35;

export const STAGES = [
  { id: 'egg', until: 2 * MIN },
  { id: 'baby', until: 6 * HOUR },
  { id: 'child', until: 24 * HOUR },
  { id: 'teen', until: 72 * HOUR },
  { id: 'adult', until: Infinity },
];

export const stageOf = (ageMs) => STAGES.find((s) => ageMs < s.until).id;

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const round1 = (n) => Math.round(n * 10) / 10;

/** Un huevo nuevo. `seed` (0..1) elige el color. */
export const newPet = (now, seed = Math.random()) => ({
  v: VERSION,
  born: now,
  at: now, // último instante simulado
  kind: Math.floor(seed * KINDS) % KINDS,
  hunger: 70, // 100 = lleno
  fun: 70,
  energy: 90,
  health: 100,
  poops: 0,
  poopClock: 0, // ms despierto acumulados hacia la próxima caca
  sick: false,
  sleeping: false,
  dead: false,
  diedAt: null,
  meals: 0,
  generation: 1,
  shell: DEFAULT_SHELL,
  name: NAMES[Math.floor(seed * 997) % NAMES.length],
  mute: false,
});

export const ageOf = (pet, now) => Math.max(0, (pet.dead ? pet.diedAt ?? now : now) - pet.born);
export const stage = (pet, now) => stageOf(ageOf(pet, now));

/** Estado de ánimo para dibujar: 'dead' | 'sleep' | 'sick' | 'hungry' | 'sad' | 'tired' | 'happy' | 'ok'. */
export const mood = (pet) => {
  if (pet.dead) return 'dead';
  if (pet.sleeping) return 'sleep';
  if (pet.sick) return 'sick';
  if (pet.hunger < 25) return 'hungry';
  if (pet.poops >= 3 || pet.fun < 25) return 'sad';
  if (pet.energy < 20) return 'tired';
  if (pet.hunger > 60 && pet.fun > 60) return 'happy';
  return 'ok';
};

/** Avanza la simulación de `pet.at` a `now` (hasta MAX_OFFLINE_MS). `online` = la web estuvo abierta. */
export const tick = (pet, now, online = true, rand = Math.random) => {
  if (pet.dead || now <= pet.at) return pet.dead ? pet : { ...pet, at: Math.max(pet.at, now) };
  let dt = Math.min(now - pet.at, online ? MAX_OFFLINE_MS * 4 : MAX_OFFLINE_MS);
  const hours = dt / HOUR;
  const egg = stage(pet, pet.at + dt) === 'egg' && stage(pet, pet.at) === 'egg';
  const next = { ...pet, at: now };
  if (egg) return next; // un huevo no tiene necesidades

  const k = pet.sleeping ? 1 / 3 : 1;
  next.hunger = clamp(pet.hunger - RATE.hunger * k * hours);
  next.fun = clamp(pet.fun - RATE.fun * k * hours);
  next.energy = pet.sleeping ? clamp(pet.energy + SLEEP_GAIN * hours) : clamp(pet.energy - RATE.energy * hours);
  if (pet.sleeping && next.energy >= 100) next.sleeping = false; // se despierta solo, descansado

  if (!pet.sleeping && next.hunger > 15) {
    let clock = pet.poopClock + dt;
    let poops = pet.poops;
    while (clock >= POOP_EVERY && poops < MAX_POOPS) { clock -= POOP_EVERY; poops += 1; }
    next.poops = poops;
    next.poopClock = poops >= MAX_POOPS ? 0 : clock;
  }

  // Cacas sin limpiar o mucho hambre: puede enfermar.
  if (!pet.sick && next.poops >= 2 && rand() < 1 - Math.exp(-SICK_CHANCE_PER_POOP_HOUR * next.poops * hours)) next.sick = true;

  let health = pet.health;
  if (next.hunger <= 0) health -= STARVE_HEALTH * hours;
  if (next.sick) health -= 6 * hours;
  if (next.hunger > 40 && !next.sick && next.poops < 2) health += 8 * hours;
  next.health = clamp(health);
  if (!online) next.health = Math.max(next.health, Math.min(pet.health, 10)); // cerrada la web no se muere
  if (next.health <= 0) { next.dead = true; next.diedAt = now; next.sleeping = false; }
  for (const f of ['hunger', 'fun', 'energy', 'health']) next[f] = round1(next[f]);
  return next;
};

export const ACTIONS = ['meal', 'snack', 'play', 'clean', 'medicine', 'sleep'];

/** Aplica una acción. Devuelve { pet, ok, reason } (si no se puede, el bicho no cambia). */
/** Motivo por el que ahora no se puede jugar (o null). */
export const playBlock = (pet, now) => {
  if (pet.dead) return 'dead';
  if (stage(pet, now) === 'egg') return 'egg';
  if (pet.sleeping) return 'sleeping';
  if (pet.energy < 15) return 'tired';
  if (pet.hunger < 10) return 'hungry';
  return null;
};

/** `extra.wins`: aciertos del minijuego (0..ROUNDS). Sin él, un juego rápido de +30 de ánimo. */
export const act = (pet, action, now, extra = {}) => {
  const refuse = (reason) => ({ pet, ok: false, reason });
  if (pet.dead) return refuse('dead');
  if (stage(pet, now) === 'egg') return refuse('egg');
  if (pet.sleeping) {
    if (action === 'sleep') return { pet: { ...pet, sleeping: false }, ok: true, reason: 'wake' };
    return refuse('sleeping');
  }
  const p = { ...pet, meals: pet.meals };
  switch (action) {
    case 'meal':
      if (pet.hunger >= 95) return refuse('full');
      p.hunger = clamp(pet.hunger + 35);
      p.meals += 1;
      return { pet: p, ok: true, reason: 'ate' };
    case 'snack':
      if (pet.hunger >= 95) return refuse('full');
      p.hunger = clamp(pet.hunger + 10);
      p.fun = clamp(pet.fun + 12);
      p.health = clamp(pet.health - 2);
      return { pet: p, ok: true, reason: 'ate' };
    case 'play':
      if (pet.energy < 15) return refuse('tired');
      if (pet.hunger < 10) return refuse('hungry');
      p.fun = clamp(pet.fun + (Number.isInteger(extra.wins) ? 8 + 8 * Math.min(ROUNDS, Math.max(0, extra.wins)) : 30));
      p.energy = clamp(pet.energy - 12);
      p.hunger = clamp(pet.hunger - 6);
      return { pet: p, ok: true, reason: 'played' };
    case 'clean':
      if (!pet.poops) return refuse('nothing');
      p.poops = 0;
      p.poopClock = 0;
      return { pet: p, ok: true, reason: 'cleaned' };
    case 'medicine':
      if (!pet.sick) return refuse('healthy');
      p.sick = false;
      p.health = clamp(pet.health + 15);
      return { pet: p, ok: true, reason: 'healed' };
    case 'sleep':
      if (pet.energy >= 90) return refuse('rested');
      p.sleeping = true;
      return { pet: p, ok: true, reason: 'sleep' };
    default:
      return refuse('unknown');
  }
};

/** Tras morir, un huevo nuevo que cuenta la generación. */
export const reborn = (pet, now, seed) => ({ ...newPet(now, seed), generation: (pet?.generation || 1) + 1, shell: pet?.shell || DEFAULT_SHELL, mute: !!pet?.mute });

/** Otro nombre de la lista (distinto del actual). */
export const nextName = (pet, rand = Math.random) => {
  const others = NAMES.filter((n) => n !== pet.name);
  return { ...pet, name: others[Math.floor(rand() * others.length)] };
};

export const setMute = (pet, mute) => ({ ...pet, mute: !!mute });

/** Cambia el color de la carcasa (no es un cuidado: vale también si duerme o está muerta). */
export const setShell = (pet, shell) => (SHELLS.includes(shell) ? { ...pet, shell } : pet);

/** Valida lo que viene del servidor (datos estropeados → null). */
export const sanitize = (raw) => {
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return null;
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const base = newPet(0, 0);
  const pet = { ...base };
  for (const f of ['born', 'at', 'poopClock', 'meals', 'generation']) pet[f] = num(raw[f], base[f]);
  for (const f of ['hunger', 'fun', 'energy', 'health']) pet[f] = clamp(num(raw[f], base[f]));
  pet.poops = clamp(Math.round(num(raw.poops, 0)), 0, MAX_POOPS);
  pet.kind = Math.abs(Math.round(num(raw.kind, 0))) % KINDS;
  pet.name = NAMES.includes(raw.name) ? raw.name : NAMES[0];
  pet.mute = !!raw.mute;
  pet.shell = SHELLS.includes(raw.shell) ? raw.shell : DEFAULT_SHELL;
  pet.sick = !!raw.sick;
  pet.sleeping = !!raw.sleeping;
  pet.dead = !!raw.dead;
  pet.diedAt = pet.dead ? num(raw.diedAt, pet.at) : null;
  return pet.born > 0 ? pet : null;
};
