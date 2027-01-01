/**
 * Prepara los datos de /formula1 en la carpeta indicada (.github/workflows/f1-data.yml los publica en la rama
 * `f1-data`):
 *   node scripts/f1/data/fetch.mjs <carpeta> [--all]
 * Con la copia anterior en la carpeta: las noticias y los vídeos se añaden a los que había, y los datos de las
 * carreras, las fotos y los textos solo se rehacen cada 6 horas (o con --all). Si una fuente falla se queda lo
 * anterior, se sigue con las demás y al final sale con error.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildF1db } from './f1db.mjs';
import { NEWS, balance, getText, makeTagger, merge, readRss, readVideos } from './feeds.mjs';
import { CHANNELS } from './channels.mjs';
import { buildWiki } from './wiki.mjs';

const dir = process.argv[2] || 'f1-data';
const all = process.argv.includes('--all');
mkdirSync(join(dir, 'seasons'), { recursive: true });
const old = (name) => { try { return JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')); } catch { return null; } };
const save = (name, data) => writeFileSync(join(dir, `${name}.json`), JSON.stringify(data));
const errors = [];
const step = async (name, run) => { try { await run(); } catch (e) { errors.push(name); console.error(`✗ ${name}: ${e.message}`); } };
const stale = (iso) => all || !iso || Date.now() - Date.parse(iso) > 5.5 * 36e5;
const now = () => new Date().toISOString();

await step('F1DB', async () => {
  if (!stale(old('index')?.updated)) return;
  const tmp = mkdtempSync(join(tmpdir(), 'f1db-'));
  const res = await fetch('https://codeload.github.com/f1db/f1db/tar.gz/refs/heads/main', { signal: AbortSignal.timeout(120e3) });
  if (!res.ok) throw new Error(`${res.status}`);
  writeFileSync(join(tmp, 'f1db.tgz'), Buffer.from(await res.arrayBuffer()));
  execFileSync('tar', ['-xzf', join(tmp, 'f1db.tgz'), '-C', tmp, '--strip-components=1']);
  const o = buildF1db(tmp);
  // Si faltase algo, mejor quedarse con la copia anterior.
  if (o.index.years.length < 78 || o.drivers.length < 750 || o.circuits.length < 75 || o.drivers.filter((d) => d.team).length < 18) throw new Error('datos incompletos');
  for (const [year, season] of Object.entries(o.seasons)) save(`seasons/${year}`, season);
  for (const k of ['drivers', 'teams', 'circuits', 'careers']) save(k, o[k]);
  save('index', { ...o.index, updated: now() });
  console.log(`✓ F1DB ${o.index.version}: ${o.index.years.length} temporadas, ${o.drivers.length} pilotos`);
});

const drivers = old('drivers') || []; const teams = old('teams') || [];

await step('Wikipedia', async () => {
  if (!drivers.length || !stale(old('wiki-images')?.updated)) return;
  const index = old('index');
  const w = await buildWiki({ drivers, teams, circuits: old('circuits'), lastLineup: old(`seasons/${index.latest}`).lineup || [] });
  // Lo que no haya llegado se queda como estaba; sin fecha nueva, se vuelve a intentar en la próxima hora.
  const before = old('wiki-images'); const count = Object.keys(w.images).length;
  const whole = !w.failed.length && count >= 60;
  for (const [lang, items] of Object.entries(w.texts)) save(`wiki-${lang}`, { items: { ...old(`wiki-${lang}`)?.items, ...items } });
  save('wiki-images', { updated: whole ? now() : before?.updated, items: { ...before?.items, ...w.images } });
  if (!whole) throw new Error(`a medias, ${count} fotos; falta ${w.failed.join(', ') || 'casi todo'}`);
  console.log(`✓ Wikipedia: ${count} fotos de ${w.asked}; textos ${Object.entries(w.texts).map(([l, t]) => `${l} ${Object.keys(t).length}`).join(', ')}`);
  if (w.missing.length) console.log(`  sin artículo: ${w.missing.join(', ')}`);
  if (w.noImage.length) console.log(`  sin foto libre: ${w.noImage.join(', ')}`);
});

const tagger = makeTagger(drivers.filter((d) => d.team), teams.filter((t) => t.now));
const collect = async (name, sources, read, opts) => step(name, async () => {
  const before = old(name); const failed = [];
  const lists = await Promise.all(sources.map(async (s) => {
    try {
      const list = read(await getText(s.url), s);
      if (!list.length) throw new Error('vacío');
      return list;
    } catch (e) { failed.push(s.id); console.error(`  ${name} · ${s.id}: ${e.message}`); return []; }
  }));
  const fresh = lists.flat();
  if (!fresh.length) throw new Error('ninguna fuente responde');
  const known = new Set(sources.map((s) => s.id));
  const items = balance(merge(fresh, (before?.items || []).filter((x) => known.has(x.src)), opts), opts.per).map((x) => { const [d, t] = tagger(x.title); return { ...x, d, t }; });
  save(name, { updated: now(), sources: sources.map(({ id, name: label, lang, page }) => ({ id, name: label, lang, page })), items });
  console.log(`✓ ${name}: ${fresh.length} leídos, ${items.length} guardados${failed.length ? `; sin respuesta: ${failed.join(', ')}` : ''}`);
});
await collect('news', NEWS, readRss, { key: 'url', days: 21, per: 60, max: 450 });
await collect('videos', CHANNELS, readVideos, { key: 'id', days: 120, per: 40, max: 450 });

if (!existsSync(join(dir, 'index.json'))) process.exit(1);
if (errors.length) { console.error(`Con errores: ${errors.join(', ')}`); process.exit(1); }
