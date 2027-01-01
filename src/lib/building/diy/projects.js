/**
 * Catálogo de proyectos y cuentas de la compra. Los pasos de cada uno dicen qué se dibuja: un número es la fase
 * del montaje (ver models.js), 'cuts' el plano de corte y 'mortar' / 'concrete' los cubos de la mezcla.
 * Sus textos están en src/data/building/diy/<id>.json, con un paso por cada dibujo.
 * `kind` (madera, palets, obra) es el filtro de la lista y `guides` los tutoriales de la página que le ayudan.
 */
import { MODELS as FIRST } from './models.js';
import { MORE_MODELS } from './models2.js';
import { SHEET, TIMBER, packBars, packSheets } from './stock.js';

const MODELS = { ...FIRST, ...MORE_MODELS };
const cm = (id, min, max, step, def) => ({ id, unit: 'cm', options: Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step), def });
const pick = (id, options, def) => ({ id, options, def });

export const KINDS = ['wood', 'pallet', 'masonry'];
export const PROJECTS = [
  { id: 'birdHouse', kind: 'wood', icon: '🐦', level: 1, hours: [2, 3], people: 1, params: [pick('hole', [28, 32], 32)], steps: ['cuts', 1, 2, 3, 4] },
  { id: 'planter', kind: 'wood', icon: '🌼', level: 1, hours: [2, 3], people: 1, params: [cm('length', 60, 120, 20, 80), pick('rows', [2, 3], 3)], steps: ['cuts', 1, 2, 3, 4, 5] },
  { id: 'palletTable', kind: 'pallet', icon: '🛋️', level: 1, hours: [4, 6], people: 1, params: [pick('layers', [1, 2, 3], 2), pick('glass', [0, 1], 1)], steps: [1, 1, 2, 3, 4, 5] },
  { id: 'palletSofa', kind: 'pallet', icon: '🛋️', level: 1, hours: [5, 8], people: 2, params: [pick('pallets', [1, 2], 2)], steps: [1, 1, 2, 3, 4, 5] },
  { id: 'raisedBed', kind: 'wood', icon: '🥬', level: 1, hours: [3, 5], people: 1, params: [cm('length', 80, 240, 20, 160), cm('width', 60, 120, 10, 80), pick('rows', [2, 3, 4], 3)], steps: ['cuts', 1, 2, 3, 4, 5, 6] },
  { id: 'compostBin', kind: 'wood', icon: '🍂', level: 1, hours: [2, 4], people: 1, params: [cm('size', 80, 120, 20, 100), pick('slats', [4, 5], 5)], steps: ['cuts', 1, 2, 3, 4] },
  { id: 'sandbox', kind: 'wood', icon: '🏖️', level: 1, hours: [3, 5], people: 1, params: [cm('size', 120, 180, 30, 150)], steps: ['cuts', 1, 2, 3, 4, 5] },
  { id: 'bench', kind: 'wood', icon: '🪑', level: 2, hours: [4, 6], people: 1, params: [cm('length', 100, 200, 10, 150)], steps: ['cuts', 1, 2, 3, 4] },
  { id: 'gardenTable', kind: 'wood', icon: '🍽️', level: 2, hours: [5, 8], people: 1, params: [cm('length', 140, 200, 20, 160)], steps: ['cuts', 1, 2, 3, 4, 5] },
  { id: 'shelf', kind: 'wood', icon: '🧰', level: 2, hours: [4, 6], people: 2, params: [cm('length', 80, 180, 10, 120), cm('depth', 40, 60, 10, 50), pick('shelves', [3, 4, 5], 4)], steps: ['cuts', 1, 2, 3, 4] },
  { id: 'workbench', kind: 'wood', icon: '🔨', level: 2, hours: [5, 8], people: 1, params: [cm('length', 120, 200, 20, 160), cm('depth', 60, 80, 10, 70)], steps: ['cuts', 1, 2, 3, 4, 5] },
  { id: 'logStore', kind: 'wood', icon: '🪵', level: 2, hours: [6, 9], people: 2, params: [cm('length', 120, 180, 20, 160)], steps: ['cuts', 1, 2, 3, 4, 5, 6] },
  { id: 'dogHouse', kind: 'wood', icon: '🐶', level: 2, hours: [7, 10], people: 1, params: [pick('dog', ['s', 'm', 'l'], 'm')], steps: ['cuts', 1, 2, 3, 4, 5] },
  { id: 'fence', kind: 'wood', icon: '🚧', level: 2, hours: [8, 14], people: 2, guides: ['post', 'concrete'], params: [pick('bays', [1, 2, 3], 2), cm('height', 90, 150, 30, 120)], steps: ['cuts', 1, 2, 'concrete', 3, 4, 5, 6] },
  { id: 'path', kind: 'masonry', icon: '🪨', level: 2, hours: [10, 20], people: 2, guides: ['concrete'], params: [{ id: 'length', unit: 'm', options: Array.from({ length: 14 }, (_, i) => i + 2), def: 5 }, pick('columns', [2, 3], 2)], steps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'barbecue', kind: 'masonry', icon: '🔥', level: 3, hours: [14, 20], people: 1, guides: ['mortar', 'wall', 'slab'], params: [pick('bricks', [4, 5, 6], 5)], steps: [1, 'mortar', 3, 4, 5, 6] },
  { id: 'brickPlanter', kind: 'masonry', icon: '🌿', level: 3, hours: [12, 18], people: 1, guides: ['concrete', 'mortar', 'wall'], params: [pick('bricks', [4, 5, 6], 5), pick('courses', [5, 7], 5)], steps: [1, 'concrete', 2, 'mortar', 3, 4, 5, 6] },
  { id: 'pergola', kind: 'wood', icon: '⛱️', level: 3, hours: [14, 22], people: 2, guides: ['post', 'concrete', 'anchors'], params: [cm('length', 250, 350, 50, 300), cm('width', 200, 250, 50, 250)], steps: [1, 'concrete', 2, 'cuts', 3, 4, 5, 6] },
  { id: 'woodHouse', kind: 'wood', icon: '🏡', level: 3, hours: [25, 40], people: 2, params: [cm('length', 160, 240, 10, 200), cm('width', 120, 180, 10, 150)], steps: [1, 'cuts', 2, 3, 4, 5, 6, 7] },
  { id: 'brickHouse', kind: 'masonry', icon: '🧱', level: 4, hours: [90, 140], people: 2, guides: ['footing', 'slab', 'concrete', 'mortar', 'wall'], params: [cm('length', 200, 300, 25, 250), cm('width', 150, 200, 25, 200)], steps: [1, 2, 3, 'concrete', 4, 'mortar', 6, 7, 8, 9, 10, 11] },
];
export const projectOf = (id) => PROJECTS.find((p) => p.id === id);
export const defaults = (project) => Object.fromEntries(project.params.map((p) => [p.id, p.def]));

/** Modelo, lista de corte y compra de un proyecto con esas medidas. */
export const plan = (project, values) => {
  const model = MODELS[project.id](values);
  const bySection = {};
  model.parts.filter((p) => p.cut).forEach((p) => { (bySection[p.mat] ||= []).push({ name: p.name, len: Math.round(p.cut * 10) / 10 }); });
  const timber = Object.entries(bySection).map(([mat, pieces]) => {
    const groups = [];
    pieces.forEach((p) => { const g = groups.find((x) => x.name === p.name && x.len === p.len); if (g) g.n += 1; else groups.push({ ...p, n: 1 }); });
    return { mat, ...TIMBER[mat], groups, ...packBars(pieces, TIMBER[mat].lengths) };
  });
  const flats = model.parts.filter((p) => p.sheet).map((p) => ({ name: p.name, w: p.sheet[0], h: p.sheet[1] }));
  const sheets = flats.length ? packSheets(flats) : [];
  return { model, timber, sheets, extras: model.extras.filter(Boolean), mix: model.mix || [] };
};
export { SHEET, TIMBER };

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Una letra por cada pieza distinta del proyecto: la misma en la tabla y en los dibujos. */
export const letterPieces = ({ timber, sheets }) => {
  const rows = [];
  timber.forEach((t) => t.groups.forEach((g) => rows.push({ key: `${t.mat}|${g.name}|${g.len}`, mat: t.mat, ...g })));
  sheets.flatMap((s) => s.pieces).forEach((p) => {
    const key = `sheet|${p.name}|${p.w}|${p.h}`;
    const row = rows.find((r) => r.key === key);
    if (row) row.n += 1; else rows.push({ key, mat: 'sheet', name: p.name, w: p.w, h: p.h, n: 1 });
  });
  return rows.map((r, i) => ({ ...r, letter: LETTERS[i] }));
};
