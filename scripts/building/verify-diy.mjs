/**
 * Comprueba los proyectos de /construccion: textos en los cuatro idiomas (un paso por dibujo) y, con todas las
 * medidas posibles, que las piezas no se crucen, que los cortes quepan en lo que se compra y que las cuentas salgan.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { GUIDES } from '../../src/data/building/guides.js';
import { MIX, mixItems } from '../../src/lib/building/diy/mix.js';
import { brickwork } from '../../src/lib/building/diy/models.js';
import { sceneOf } from '../../src/lib/building/diy/paint.js';
import { PROJECTS, SHEET, defaults, letterPieces, plan } from '../../src/lib/building/diy/projects.js';
import { KERF } from '../../src/lib/building/diy/stock.js';

const errors = new Set();
const check = (ok, msg) => { if (!ok) errors.add(msg); };
const LANGS = ['es', 'en', 'pt', 'fr'];
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const vars = (s) => JSON.stringify((String(s).match(/{{\w+}}/g) || []).sort());

// Textos.
const labels = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(flat(JSON.parse(readFileSync(`src/i18n/locales/${l}/translation.json`, 'utf8')).building.diy))]));
LANGS.forEach((l) => {
  check(Object.keys(labels[l]).sort().join() === Object.keys(labels.es).sort().join(), `${l}: claves distintas del español`);
  Object.entries(labels[l]).forEach(([k, v]) => check(String(v).trim() && vars(v) === vars(labels.es[k]), `${l}: texto vacío o variables distintas en ${k}`));
});
const need = (key, who) => check(labels.es[key], `${who}: falta el texto building.diy.${key}`);
check(PROJECTS.length === 20 && new Set(PROJECTS.map((p) => p.id)).size === 20, 'tienen que ser 20 proyectos distintos');
check(readdirSync('src/data/building/diy').length === PROJECTS.length, 'sobran o faltan ficheros de texto');
PROJECTS.forEach((p) => {
  const text = JSON.parse(readFileSync(`src/data/building/diy/${p.id}.json`, 'utf8'));
  LANGS.forEach((l) => {
    const t = text[l]; const who = `${p.id} (${l})`;
    if (!t) { check(false, `${who}: falta el idioma`); return; }
    check(t.steps.length === p.steps.length, `${who}: ${t.steps.length} pasos y ${p.steps.length} dibujos`);
    check(t.steps.every((s) => s.title && s.text), `${who}: paso sin título o texto`);
    check(new Set(t.steps.map((s) => s.title)).size === t.steps.length, `${who}: títulos repetidos`);
    ['tools', 'safety'].forEach((k) => check(t[k].length === text.es[k].length && t[k].every(Boolean), `${who}: ${k} no coincide con el español`));
    t.steps.forEach((s, i) => check(Boolean(s.tip) === Boolean(text.es.steps[i].tip), `${who}: consejo de más o de menos en el paso ${i + 1}`));
  });
  ['title', 'summary'].forEach((k) => need(`items.${p.id}.${k}`, p.id));
  need(`levels.${p.level}`, p.id);
  p.params.forEach((x) => need(`params.${x.id}`, p.id));
  need(`kinds.${p.kind}`, p.id);
  (p.guides || []).forEach((g) => check(GUIDES.some((x) => x.id === g), `${p.id}: no existe el tutorial ${g}`));
});

// Dos piezas convexas que están a la vez no pueden ocupar el mismo sitio (holgura de 1 mm).
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const range = (s, n) => { const v = s.verts.map((p) => dot(p, n)); return [Math.min(...v), Math.max(...v)]; };
const apart = (a, b) => {
  const axes = [...a.faces, ...b.faces].map((f) => f.n);
  const more = a.faces.flatMap((f) => b.faces.map((g) => cross(f.n, g.n))).filter((n) => Math.hypot(...n) > 1e-3).map((n) => n.map((x) => x / Math.hypot(...n)));
  return [...axes, ...more].some((n) => { const [p, q] = range(a, n); const [r, s] = range(b, n); return q <= r + 0.1 || s <= p + 0.1; });
};
const combos = (params) => params.reduce((list, p) => list.flatMap((v) => p.options.map((o) => ({ ...v, [p.id]: o }))), [{}]);
let count = 0;
PROJECTS.forEach((p) => combos(p.params).forEach((values) => {
  count += 1;
  const who = `${p.id} ${JSON.stringify(values)}`;
  const r = plan(p, values); const { parts } = r.model;
  check(parts.every((x) => x.solid.verts.flat().every(Number.isFinite)), `${who}: coordenadas que no son números`);
  parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
    const together = Math.max(a.stage, b.stage) < Math.min(a.until ?? 99, b.until ?? 99);
    if (together) check(apart(a.solid, b.solid), `${p.id}: se cruzan ${a.name || a.mat} (fase ${a.stage}) y ${b.name || b.mat} (fase ${b.stage}) con ${JSON.stringify(values)}`);
  }));
  r.timber.forEach((t) => {
    check(t.bars, `${who}: una pieza no cabe en ninguna barra de ${t.mat}`);
    t.bars?.forEach((b) => check(b.pieces.reduce((s, x) => s + x.len, 0) + KERF * (b.pieces.length - 1) <= t.bar + 1e-6, `${who}: barra con más cortes de los que caben`));
    check(t.bars?.flatMap((b) => b.pieces).length === parts.filter((x) => x.cut && x.mat === t.mat).length, `${who}: se pierden piezas al repartir ${t.mat}`);
    need(`mats.${t.mat}`, p.id);
  });
  const cut = r.sheets.flatMap((s) => s.pieces);
  check(cut.length === parts.filter((x) => x.sheet).length, `${who}: se pierden piezas de tablero`);
  r.sheets.forEach((s) => s.pieces.forEach((a, i) => {
    check(a.x >= 0 && a.y >= 0 && a.x + a.w <= SHEET.w + 1e-6 && a.y + a.h <= SHEET.h + 1e-6, `${who}: ${a.name} se sale del tablero`);
    s.pieces.slice(i + 1).forEach((b) => check(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${who}: dos piezas pisan el mismo trozo de tablero`));
  }));
  letterPieces(r).forEach((x) => { need(`pieces.${x.name}`, p.id); check(x.letter, `${who}: más piezas que letras`); });
  [...r.extras, ...mixItems(r.mix)].forEach(([id, n, unit]) => { need(`materials.${id}`, p.id); need(`units.${unit}`, p.id); check(n > 0 && Number.isFinite(n), `${who}: cantidad rara de ${id}: ${n}`); });
}));

// Cada paso dibuja algo, y si es una fase del montaje cambia respecto a la anterior.
PROJECTS.forEach((p) => {
  const { model } = plan(p, defaults(p));
  const stages = [...new Set(p.steps.filter((s) => typeof s === 'number'))];
  p.steps.filter((s) => typeof s !== 'number').forEach((s) => check(s === 'cuts' || MIX[s], `${p.id}: dibujo desconocido ${s}`));
  const pics = stages.map((stage) => JSON.stringify(sceneOf(model, { stage }).shapes));
  check(pics.every((x) => x.length > 100) && new Set(pics).size === pics.length, `${p.id}: dos fases con el mismo dibujo`);
  check(Math.max(...model.parts.map((x) => x.stage)) <= Math.max(...stages), `${p.id}: hay piezas que no salen en ningún paso`);
});

// Ladrillo: 50 piezas por m² de medio pie (24 × 11,5 × 7 con junta de 1 cm), más las roturas.
check(brickwork(1).bricks === 55 && Math.abs(brickwork(1).mortar - 0.0223) < 0.001, 'las cuentas de ladrillo por m² han cambiado');

if (errors.size) { console.error([...errors].slice(0, 40).join('\n')); console.error(`\n${errors.size} errores`); process.exit(1); }
console.log(`OK: ${PROJECTS.length} proyectos, ${count} combinaciones de medidas, textos en ${LANGS.length} idiomas.`);
