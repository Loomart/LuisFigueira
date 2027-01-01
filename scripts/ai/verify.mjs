/**
 * Comprueba los mini proyectos con skills de /ia (src/data/aiSkills): al menos 10 por perfil,
 * nombres únicos, textos completos en los cuatro idiomas, ficheros que existen, cron entendible,
 * y que los scripts de Python que solo leen ficheros funcionan con los datos de ejemplo.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aiProfiles } from '../../src/data/aiProjects.js';
import { parseCron, skillMd, weekdayName } from '../../src/pages/AI/skillFile.js';

const LANGS = ['es', 'en', 'pt', 'fr'];
const MIN_PER_PROFILE = 10;
const SCRIPTS = 'src/pages/AI/projects';
// Necesitan red o un servidor: no se ejecutan aquí.
const NEED_NETWORK = ['jenkins.py', 'check-site.sh'];
// Su ejemplo lleva a propósito una fila sin importe, para enseñar cómo se avisa.
const WITH_BAD_LINES = ['tax-quarter'];

const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };
const filled = (v) => typeof v === 'string' && v.trim() !== '' && v === v.trim();

const locales = Object.fromEntries(LANGS.map((l) => [l,
  JSON.parse(readFileSync(`src/i18n/locales/${l}/translation.json`, 'utf8')).ai.projects]));

check(JSON.stringify(readdirSync('src/data/aiSkills').sort())
  === JSON.stringify(aiProfiles.map((p) => `${p.id}.json`).sort()), 'Los ficheros de aiSkills no coinciden con aiProfiles');

const seen = new Set();
const usedScripts = new Set();
let runs = 0;

/** Ejecuta los comandos de script que aparecen en los pasos, con los datos de ese idioma. */
const runScripts = (item, lang) => {
  const dir = mkdtempSync(join(tmpdir(), 'ai-skill-'));
  try {
    mkdirSync(join(dir, 'data'));
    Object.entries(item[lang].data ?? {}).forEach(([name, text]) => writeFileSync(join(dir, 'data', name), `${text}\n`));
    const commands = item[lang].steps.join('\n').matchAll(/\$\{CLAUDE_SKILL_DIR\}\/scripts\/([\w-]+\.py)"?([^`\n]*)/g);
    let found = 0;
    for (const [, script, rest] of commands) {
      found += 1;
      if (NEED_NETWORK.includes(script)) continue;
      const args = rest.split('. ')[0].trim() // tras el comando puede venir una explicación
       .split(/\s+/).filter(Boolean);
      try {
        const out = execFileSync('python3', [join(process.cwd(), SCRIPTS, script), ...args], { cwd: dir, encoding: 'utf8', stdio: 'pipe' });
        check(!/SKIPPED LINES/.test(out) || WITH_BAD_LINES.includes(item.skill), `${item.skill} (${lang}): ${script} no entiende los datos: ${out}`);
        runs += 1;
      } catch (e) {
        errors.push(`${item.skill} (${lang}): falla ${script}: ${e.stderr || e.message}`);
      }
    }
    return found;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

for (const profile of aiProfiles) {
  LANGS.forEach((l) => check(filled(locales[l].profiles[profile.id]), `Falta el nombre del perfil ${profile.id} en ${l}`));
  const items = JSON.parse(readFileSync(`src/data/aiSkills/${profile.id}.json`, 'utf8'));
  check(items.length >= MIN_PER_PROFILE, `${profile.id}: ${items.length} skills, mínimo ${MIN_PER_PROFILE}`);

  for (const item of items) {
    const at = `${profile.id}/${item.skill}`;
    check(/^[a-z0-9-]{1,64}$/.test(item.skill), `${at}: nombre no válido`);
    check(!seen.has(item.skill), `${at}: nombre repetido`);
    seen.add(item.skill);
    check(filled(item.icon), `${at}: sin icono`);

    const dataNames = item.files.filter((f) => f.startsWith('data/')).map((f) => f.slice(5)).sort();
    const scriptNames = item.files.filter((f) => f.startsWith('scripts/')).map((f) => f.slice(8));
    check(dataNames.length + scriptNames.length === item.files.length, `${at}: fichero fuera de data/ y scripts/`);
    scriptNames.forEach((s) => { usedScripts.add(s); check(existsSync(join(SCRIPTS, s)), `${at}: no existe ${s}`); });

    if (item.cron) {
      check(/^\d+ (\d+|\*) (\d+|\*) \* (\d(-\d)?|\*)$/.test(item.cron), `${at}: cron no previsto «${item.cron}»`);
      const when = parseCron(item.cron);
      LANGS.forEach((l) => {
        check(filled(locales[l].when[when.key]), `${at}: falta when.${when.key} en ${l}`);
        if (when.day !== undefined) check(filled(weekdayName(when.day, l)), `${at}: día sin nombre en ${l}`);
      });
    }
    if (item.needs) LANGS.forEach((l) => check(filled(locales[l].needs[item.needs]), `${at}: falta needs.${item.needs} en ${l}`));

    for (const lang of LANGS) {
      const x = item[lang];
      const where = `${at} (${lang})`;
      if (!x) { errors.push(`${where}: sin textos`); continue; }
      ['title', 'text', 'result'].forEach((k) => check(filled(x[k]), `${where}: falta ${k}`));
      check(Boolean(x.use) === Boolean(item.es.use), `${where}: «use» no está en todos los idiomas`);
      check(Boolean(x.use) || item.front?.includes('disable-model-invocation: true'), `${where}: sin «use» y sin ser manual`);
      check(x.steps?.length === item.es.steps.length && x.steps.every(filled), `${where}: pasos vacíos o distintos`);
      check(JSON.stringify(Object.keys(x.data ?? {}).sort()) === JSON.stringify(dataNames)
        && Object.values(x.data ?? {}).every(filled), `${where}: los datos no coinciden con files`);
      const md = skillMd(item, x);
      check(!/undefined|@(run|n|x|u|i|p|e)\b/.test(md), `${where}: SKILL.md incompleto`);
      check(!md.includes('$ARGUMENTS') || Boolean(x.args ?? item.args ?? item.cron), `${where}: usa $ARGUMENTS y no hay ejemplo`);
      dataNames.forEach((n) => check(md.includes(n), `${where}: SKILL.md no nombra data/${n}`));
      scriptNames.forEach((n) => check(md.includes(n), `${where}: SKILL.md no nombra ${n}`));
      if (scriptNames.some((n) => n.endsWith('.py'))) check(runScripts(item, lang) > 0, `${where}: no se encuentra el comando del script`);
    }
  }
}
readdirSync(SCRIPTS).forEach((s) => check(usedScripts.has(s), `Script sin usar: ${s}`));

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n❌ ${errors.length} errores`);
  process.exit(1);
}
console.log(`✅ ${seen.size} skills en ${aiProfiles.length} perfiles y ${LANGS.length} idiomas; ${runs} ejecuciones de scripts con los datos de ejemplo`);
