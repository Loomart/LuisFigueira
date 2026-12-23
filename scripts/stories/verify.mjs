// Comprueba los cuentos de /cuentos: catálogo y ficheros en sintonía, textos en los cuatro idiomas,
// opciones con sentido, y que cada página y portada se dibuja sin errores. Uso: npm run verify:stories
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '../..');
const LANGS = ['es', 'en', 'pt', 'fr'];
const MIN_PER_CATEGORY = 10;
const problems = [];
const check = (ok, text) => { if (!ok) problems.push(text); };

const ids = readdirSync(join(root, 'src/stories/books')).map((f) => f.replace(/\.js$/, ''));

// Un único fichero con el motor, los dibujos y los cuentos, para poder usarlos desde Node.
const tmp = mkdtempSync(join(tmpdir(), 'stories-'));
const outfile = join(tmp, 'stories.cjs');
await build({
  stdin: {
    resolveDir: root,
    loader: 'jsx',
    contents: `
      import { renderToStaticMarkup } from 'react-dom/server';
      import Scene from './src/stories/Scene';
      import { isKnown } from './src/stories/art/registry';
      import * as format from './src/stories/pageFormat';
      import * as catalog from './src/data/stories';
      ${ids.map((id, n) => `import b${n} from './src/stories/books/${id}';`).join('\n')}
      const books = { ${ids.map((id, n) => `${id}: b${n}`).join(', ')} };
      const render = (page, still) => renderToStaticMarkup(<Scene page={page} still={still} />);
      export { books, catalog, format, isKnown, render };`,
  },
  bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', outfile, logLevel: 'error',
  loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' },
});
const { books, catalog, format, isKnown, render } = createRequire(import.meta.url)(outfile);
rmSync(tmp, { recursive: true });

// Un nombre en letras latinas que no existe se escribiría tal cual en el dibujo; los emojis sí valen.
const drawable = (k) => typeof k === 'string' && (isKnown(k) || !/^[a-z0-9]+$/i.test(k));
const safeRender = (page, still, where) => {
  try {
    const html = render(page, still);
    check(!/NaN|undefined|\[object/.test(html), `${where}: el dibujo tiene valores rotos (NaN o undefined)`);
  } catch (e) { problems.push(`${where}: no se puede dibujar (${e.message})`); }
};
const inside = ([x, y]) => x >= 0 && x <= 800 && y >= -100 && y <= 560;

let pages = 0;
for (const [id, { pages: list }] of Object.entries(books)) {
  check(list.length >= 4, `${id}: tiene menos de 4 páginas`);
  list.forEach((page, n) => {
    pages += 1;
    const where = `${id}, página ${n + 1}`;
    const lines = LANGS.map((l) => {
      const text = (page[l] || '').split('|');
      check(text.every((s) => s.trim() && s === s.trim()), `${where}: falta texto en «${l}» o hay líneas vacías`);
      return text.length;
    });
    check(new Set(lines).size === 1, `${where}: los idiomas no tienen las mismas líneas (${lines.join(', ')})`);
    const goals = format.goalsOf(page).length;
    check(goals > 0, `${where}: no hay nada que tocar`);
    check(page.i.filter((it) => it[4]?.slide).length <= 1, `${where}: solo puede haber un «slide» por página`);
    for (const [k, x, y, , o = {}] of page.i) {
      for (const name of [k, o.hide, o.swap?.k].filter((v) => v !== undefined)) check(drawable(name), `${where}: no existe el dibujo «${name}»`);
      check(inside([x, y]), `${where}: «${k}» está fuera de la página`);
      check(format.ACTIONS.filter((a) => o[a] !== undefined).length <= 1, `${where}: «${k}» tiene más de una acción`);
      if (o.drag) check(inside(o.drag), `${where}: el sitio de «${k}» está fuera de la página`);
      // Lo que desaparece antes de tocarlo dejaría la página sin poder terminarse.
      for (const v of [o.when, o.until]) check(v === undefined || v === true || (v >= 1 && v <= goals), `${where}: «${k}» espera ${v} acciones y solo hay ${goals}`);
      if (format.actionOf(o)) check(o.when === undefined && (o.until === undefined || o.until === true || o.until === goals), `${where}: «${k}» es una acción y aparece o se va a mitad`);
    }
    safeRender(page, false, where);
  });
}

const { stories, storyCategories, coverPage } = catalog;
check(new Set(stories.map((s) => s.id)).size === stories.length, 'catálogo: hay cuentos repetidos');
for (const s of stories) {
  check(books[s.id], `catálogo: falta src/stories/books/${s.id}.js`);
  for (const [k] of s.cover.things) check(drawable(k), `portada de ${s.id}: no existe el dibujo «${k}»`);
  safeRender(coverPage(s.cover), true, `portada de ${s.id}`);
}
for (const id of ids) check(stories.some((s) => s.id === id), `catálogo: «${id}» no está en src/data/stories.js`);
for (const c of storyCategories) {
  const count = stories.filter((s) => s.category === c.id).length;
  check(count >= MIN_PER_CATEGORY, `categoría ${c.id}: ${count} cuentos (mínimo ${MIN_PER_CATEGORY})`);
}

for (const l of LANGS) {
  const { stories: s } = JSON.parse(readFileSync(join(root, `src/i18n/locales/${l}/translation.json`), 'utf8'));
  for (const id of ids) check(s.books[id]?.title && s.books[id]?.description, `${l}: falta stories.books.${id}`);
  for (const c of storyCategories) check(s.categories[c.id]?.title && s.categories[c.id]?.description, `${l}: falta stories.categories.${c.id}`);
  for (const h of [...format.ACTIONS, 'tap']) check(s.hints[h], `${l}: falta stories.hints.${h}`);
}

if (problems.length) {
  console.error(`✗ ${problems.length} problemas en los cuentos:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ ${ids.length} cuentos en ${storyCategories.length} categorías, ${pages} páginas en ${LANGS.length} idiomas.`);
