/**
 * Comprueba /construccion: textos de la página y de los tutoriales en los cuatro idiomas, un dibujo por paso, y las
 * cuentas de mezclas, obra y soldadura (también contra valores de las fuentes que se citan en cada fichero).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { GROUPS, GUIDES } from '../../src/data/building/guides.js';
import { INGREDIENTS, MIXES, SAND, UNITS, batchFor, batchFrom, toKg } from '../../src/lib/building/mixes.js';
import { METALS, PROCESSES, weld } from '../../src/lib/building/welding.js';
import { BRICKS, concrete, render, stairs, tiles, wall } from '../../src/lib/building/works.js';

const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
const LANGS = ['es', 'en', 'pt', 'fr'];

// Textos de la página.
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const texts = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(flat(JSON.parse(readFileSync(`src/i18n/locales/${l}/translation.json`, 'utf8')).building))]));
const vars = (s) => JSON.stringify((s?.match(/{{\w+}}/g) || []).sort());
// El bloque `diy` (proyectos) tiene su propia comprobación.
const own = (tree) => Object.keys(tree).filter((k) => !k.startsWith('diy.')).sort();
for (const [lang, tree] of Object.entries(texts)) {
  check(own(tree).join() === own(texts.es).join(), `${lang}: claves distintas del español`);
  for (const k of own(tree)) check(typeof tree[k] === 'string' && tree[k].trim() && vars(tree[k]) === vars(texts.es[k]), `${lang}: texto vacío o variables distintas en ${k}`);
  const need = [
    ...MIXES.flatMap((m) => [`mixes.${m.id}.name`, `mixes.${m.id}.use`]), ...INGREDIENTS.map((id) => `materials.${id}`), ...UNITS.map((u) => `units.${u}`),
    ...Object.keys(SAND).map((id) => `mix.sands.${id}`), ...BRICKS.map((b) => `wall.bricks.${b.id}`), ...METALS.map((id) => `weld.metals.${id}`),
    ...PROCESSES.map((id) => `weld.processes.${id}`), ...GROUPS.map((g) => `groups.${g}`), ...GUIDES.flatMap((g) => [`guides.${g.id}.title`, `guides.${g.id}.summary`, `guide.levels.${g.level}`]),
  ];
  need.forEach((k) => check(tree[k], `${lang}: falta ${k}`));
}

// Tutoriales: un texto y un dibujo por paso.
const art = ['index', 'welding', 'more'].map((n) => readFileSync(`src/pages/Building/art/${n}.jsx`, 'utf8')).join('\n');
const drawn = new Set([...art.matchAll(/^ {2}(\w+): \(\) => /gm)].map((m) => m[1]));
const used = GUIDES.flatMap((g) => g.steps);
check(new Set(used).size === used.length, 'dibujos repetidos entre pasos');
used.forEach((id) => check(drawn.has(id), `falta el dibujo ${id}`));
drawn.forEach((id) => check(used.includes(id), `el dibujo ${id} no se usa`));
check(readdirSync('src/data/building/guides').length === GUIDES.length, 'hay ficheros de tutorial sin catálogo');
for (const g of GUIDES) {
  const path = `src/data/building/guides/${g.id}.json`;
  check(GROUPS.includes(g.group) && g.steps.includes(g.cover), `${g.id}: grupo o portada`);
  if (!existsSync(path)) { errors.push(`${g.id}: falta ${path}`); continue; }
  const file = JSON.parse(readFileSync(path, 'utf8'));
  for (const lang of LANGS) {
    const t = file[lang];
    if (!t) { errors.push(`${g.id}: falta ${lang}`); continue; }
    check(t.steps.length === g.steps.length, `${g.id}/${lang}: ${t.steps.length} textos para ${g.steps.length} dibujos`);
    t.steps.forEach((s, i) => check(s.title?.trim() && s.text?.trim() && Boolean(s.tip) === Boolean(file.es.steps[i]?.tip), `${g.id}/${lang}: paso ${i + 1} incompleto`));
    for (const k of ['tools', 'materials', 'safety', 'mistakes']) check(t[k]?.length && t[k].length === file.es[k].length && t[k].every((x) => x.trim()), `${g.id}/${lang}: lista ${k}`);
    const numbers = (x) => JSON.stringify(x.steps.map((s) => (s.text.replace(/(\d)[.,](\d)/g, '$1.$2').match(/\d+(\.\d+)?/g) || []).sort()));
    check(numbers(t) === numbers(file.es), `${g.id}/${lang}: cifras distintas del español`);
  }
}

// Mezclas: los dos sentidos dicen lo mismo, y el cemento por m³ queda cerca de las tablas.
for (const m of MIXES) for (const sand of Object.keys(SAND)) {
  const b = batchFor({ mix: m.id, litres: 250, sand });
  check(near(b.litres, 250, 1e-9) && b.waterMin < b.water && b.water < b.waterMax && b.water > 0, `${m.id}/${sand}: litros o agua`);
  for (const id of Object.keys(m.parts)) {
    const back = batchFrom({ mix: m.id, have: { [id]: b.materials[id].kg }, sand });
    check(near(back.litres, 250, 1e-9) && back.limit === id, `${m.id}/${sand}: no vuelve desde ${id}`);
  }
}
const sand3 = batchFrom({ mix: 'm4', have: { sand: 3 } });
check(near(sand3.materials.cement.kg, 0.65, 0.01), '3 kg de arena piden 650 g de cemento en 1:4');
const cement3 = batchFrom({ mix: 'm4', have: { cement: 3 } });
check(near(cement3.materials.sand.kg, 13.85, 0.01), '3 kg de cemento piden 13,85 kg de arena en 1:4');
const both = batchFrom({ mix: 'm4', have: { cement: 25, sand: 60 } });
check(both.limit === 'sand' && near(both.left.cement, 12, 0.01) && near(both.materials.sand.kg, 60, 1e-9), 'manda la arena y sobra cemento');
check(batchFrom({ mix: 'm4', have: {} }) === null && batchFrom({ mix: 'm4', have: { gravel: 5 } }) === null, 'sin materiales útiles no hay mezcla');
check(batchFor({ mix: 'm6', litres: 100, sand: 'wet' }).water < batchFor({ mix: 'm6', litres: 100 }).water, 'la arena mojada pide menos agua');
check(toKg('cement', 2, 'bag') === 50 && near(toKg('sand', 1, 'bucket'), 15, 1e-9) && near(toKg('sand', 1, 'bucket', 'damp'), 13.1, 1e-9), 'unidades');
for (const [id, kg] of [['m3', 440], ['m4', 350], ['m6', 250], ['c3', 350]]) check(near(batchFor({ mix: id, litres: 1000 }).materials.cement.kg, kg, 0.1), `${id}: cemento por m³ lejos de ${kg}`);
for (const m of MIXES) { const { kg } = batchFor({ mix: m.id, litres: 1000 }); check(kg > 2000 && kg < 2450, `${m.id}: ${Math.round(kg)} kg/m³`); }

// Obra.
const w = (o) => wall({ length: 1, height: 1, brick: 'perforated', waste: 0, ...o });
check(near(w().perM2, 66.67, 0.001) && near(w({ brick: 'hollow' }).perM2, 32, 0.001) && near(w({ brick: 'block20' }).perM2, 12.5, 0.001), 'piezas por m²');
check(near((w({ joint: 2 }).mortarM2 / 115) * 1.9, 0.611, 0.2), 'mortero lejos del Generador de Precios');
check(wall({ length: 4, height: 2.5, openings: 2, brick: 'hollow', waste: 0 }).bricks === 256, 'descuento de huecos');
for (const bad of [{ length: null }, { openings: 1 }, { brick: { l: 0, h: 5, t: 10 } }]) check(w(bad) === null, `muro imposible: ${JSON.stringify(bad)}`);
const slab = concrete({ shape: 'slab', length: 4, width: 3, depth: 10, base: 15 });
check(near(slab.litres, 1320, 1e-9) && near(slab.baseM3, 2.16, 1e-9) && slab.dryBags === 100, 'solera');
check(near(concrete({ shape: 'posts', count: 6, diameter: 30, depth: 50 }).net, 212.06, 1e-3), 'hoyos redondos');
check(render({ area: 10, thick: 15 }).coats === 2 && near(render({ area: 10, thick: 15 }).litres, 165, 1e-9) && render({ area: 0, thick: 10 }) === null, 'enfoscado');
const t30 = tiles({ area: 10, a: 30, b: 30, thick: 10, joint: 3 });
check(t30.trowel === 6 && !t30.double && t30.pieces === 123 && near(t30.grout / 11, 0.28, 0.01) && near(t30.glue / 11, 3.5, 0.01), 'baldosa de 30');
check(tiles({ area: 1, a: 60, b: 60 }).double && tiles({ area: 1, a: 120, b: 60 }).trowel === 10 && tiles({ area: 1, a: 44, b: 44 }).double === false, 'llana y doble encolado');
const st = stairs({ rise: 280 });
check(st.steps === 16 && st.fit === 'general' && near(st.law, 63, 1e-9), 'escalera de una planta');
check(stairs({ rise: 280, run: 200 }).fit === 'bad' && stairs({ rise: 280, run: 340 }).fit === 'private' && stairs({ rise: 15 }).steps === 1, 'escaleras justas');

// Soldadura.
const s = (o) => weld({ process: 'stick', metal: 'steel', joint: 'fillet', thick: 3, length: 50, ...o });
check(s().size === 2.5 && s().amps[0] === 60 && s().amps[1] === 90 && s().filler === 'E6013' && s().rods >= 1, 'electrodo para 3 mm');
check(s({ metal: 'stainless' }).amps[1] < s().amps[1] && s({ metal: 'mixed' }).filler === 'E309L', 'el inoxidable lleva menos corriente');
const mag = s({ process: 'mag' });
check(near((mag.amps[0] + mag.amps[1]) / 2, 118, 0.01) && mag.size === 0.8 && mag.shade === 11, 'hilo para 3 mm');
check(s({ process: 'mag', metal: 'cast' }).blocked === 'castMag' && s({ thick: 1 }).notes.includes('thinStick') && s({ thick: 12 }).notes.includes('heavy') && s({ thick: 0 }) === null, 'avisos de soldadura');
for (const process of PROCESSES) for (const metal of METALS) {
  let last = 0;
  for (const thick of [1, 2, 3, 5, 8, 12]) {
    const r = s({ process, metal, thick });
    if (r.blocked) continue;
    check(r.grams >= last && r.amps[0] < r.amps[1] && r.amps[1] <= 200 && r.shade >= 10, `${process}/${metal}/${thick} mm`);
    last = r.grams;
    r.notes.forEach((n) => check(texts.es[`weld.notes.${n}`], `falta el aviso ${n}`));
  }
}

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
console.log(`✓ Construcción: ${MIXES.length} mezclas, ${BRICKS.length} piezas, 7 calculadoras, ${GUIDES.length} tutoriales con ${used.length} dibujos y textos en 4 idiomas`);
