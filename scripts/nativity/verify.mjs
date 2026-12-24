// npm run verify:nativity
// Comprueba «Monta el belén»: cada figura cabe en su zona, la caja las enseña todas, la figura soltada en su sitio
// encaja y las adivinanzas y textos existen en los cuatro idiomas (y ninguna adivinanza dice su respuesta).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOXES } from '../../src/games/nativity/boxes.js';
import { EXTRAS, LEVEL_IDS, PIECE, PIECES, RIDDLES, ZONES, isAtHome, trayOf } from '../../src/games/nativity/pieces.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };

check(new Set(PIECES.map((p) => p.id)).size === PIECES.length, 'hay figuras repetidas');
[...PIECES, ...EXTRAS].forEach((p) => check(BOXES[p.k]?.length === 4, `falta la caja del dibujo ${p.k}`));
PIECES.forEach((p) => check(ZONES.some((z) => z.id === p.zone), `${p.id}: zona desconocida`));

for (const { id, view } of ZONES) {
  const [vx, vy, vw, vh] = view;
  const list = PIECES.filter((p) => p.zone === id);
  check(list.length >= 4 && new Set(trayOf(id)).size === list.length, `${id}: la caja no enseña todas las figuras`);
  for (const p of list) {
    const [bx, by, bw, bh] = BOXES[p.k];
    const left = p.x + (p.flip ? -(bx + bw) : bx) * p.s;
    const top = p.y + by * p.s;
    check(left >= vx && left + bw * p.s <= vx + vw && top >= vy && top + bh * p.s <= vy + vh, `${id}: ${p.id} se sale de la zona`);
    check(isAtHome(p, p.x, p.y, view), `${id}: ${p.id} no encaja en su sitio`);
  }
}
RIDDLES.forEach((r) => r.pieces.forEach((id) => check(PIECE[id], `${r.id}: no existe ${id}`)));

for (const lang of ['es', 'en', 'pt', 'fr']) {
  const { games, admin } = JSON.parse(fs.readFileSync(path.join(ROOT, `src/i18n/locales/${lang}/translation.json`), 'utf8'));
  const g = games.nativity;
  PIECES.forEach(({ id }) => check(g.names[id] && g.facts[id], `${lang}: falta el nombre o la frase de ${id}`));
  EXTRAS.forEach(({ k }) => check(g.extras[k], `${lang}: falta el nombre de ${k}`));
  [...LEVEL_IDS, 'free'].forEach((id) => check(g.levels[id], `${lang}: falta el nivel ${id}`));
  RIDDLES.forEach((r) => r.pieces.forEach((id) => {
    const noun = g.names[id].toLowerCase().replace(/^(el|la|the|o|a|le) |^l’/, '');
    check(g.riddles[id] && !g.riddles[id].toLowerCase().includes(noun), `${lang}: la adivinanza de ${id} falta o dice la respuesta`);
  }));
  check(games.items.nativity?.title && admin.gameSettings.params.nativity?.hints, `${lang}: falta el título o el ajuste`);
}

if (errors.length) {
  console.error(`✗ ${errors.length} problemas en «Monta el belén»:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ ${PIECES.length} figuras en ${ZONES.length} zonas y ${RIDDLES.reduce((n, r) => n + r.pieces.length, 0)} adivinanzas, en 4 idiomas.`);
