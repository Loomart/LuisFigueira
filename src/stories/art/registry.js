// Qué componente dibuja cada nombre. Si un nombre no está en ninguna lista, es un emoji.
import { BELEN, BELENFOLK, Belen } from './belen';
import { BIRDS, Bird, Bug, CRITTERS, Critter, Owl, Sea, Tortoise } from './critters';
import { PEOPLE, Person } from './people';
import { THINGS, Thing } from './things';

const BUGS = ['butterfly', 'bee', 'ladybug', 'snail', 'ant', 'cricket', 'caterpillar'];
const SEA = ['fish', 'whale', 'octopus', 'crab', 'seahorse'];
export const reg = {};
CRITTERS.forEach((k) => { reg[k] = Critter; });
BIRDS.forEach((k) => { reg[k] = Bird; });
BUGS.forEach((k) => { reg[k] = Bug; });
SEA.forEach((k) => { reg[k] = Sea; });
PEOPLE.forEach((k) => { reg[k] = Person; });
THINGS.forEach((k) => { reg[k] = Thing; });
BELEN.forEach((k) => { reg[k] = Belen; });
reg.owl = Owl;
reg.tortoise = Tortoise;

const LIVE = new Set([...CRITTERS, ...BIRDS, ...BUGS, ...SEA, ...PEOPLE, ...BELENFOLK, 'owl', 'tortoise']);
/** ¿Es un personaje? (se puede tocar siempre) */
export const isAlive = (k) => LIVE.has(k);
export const isKnown = (k) => !!reg[k];
