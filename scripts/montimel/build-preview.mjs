#!/usr/bin/env node
/**
 * Construye la vista previa estática del sitio Montimel (repo Loomart/montimel,
 * Next.js) y la copia en public/montimel-preview/, que el panel de admin muestra
 * en la pestaña «Montimel».
 *
 * Uso: node scripts/montimel/build-preview.mjs <ruta-al-checkout-de-montimel>
 *
 * Solo exporta las páginas públicas (grupo app/(site)): quita el login, el
 * dashboard y el middleware, que necesitan servidor. Sin variables de Supabase,
 * «Os nossos méis» muestra los méis de ejemplo del propio repo.
 */
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execSync } from 'node:child_process';

const BASE = '/montimel-preview';
const src = process.argv[2] && resolve(process.argv[2]);
if (!src || !existsSync(join(src, 'app'))) {
  console.error('Uso: node scripts/montimel/build-preview.mjs <ruta-al-checkout-de-montimel>');
  process.exit(1);
}

const root = resolve(import.meta.dirname, '../..');
const dest = join(root, 'public', BASE.slice(1));
const work = mkdtempSync(join(tmpdir(), 'montimel-'));

cpSync(src, work, {
  recursive: true,
  filter: (p) => !/[/\\](node_modules|\.next|out|\.git)([/\\]|$)/.test(p.slice(src.length)),
});
for (const p of ['app/dashboard', 'app/login', 'middleware.ts', 'next.config.js', 'next.config.mjs']) {
  rmSync(join(work, p), { recursive: true, force: true });
}
writeFileSync(
  join(work, 'next.config.js'),
  `module.exports = { output: 'export', basePath: '${BASE}', trailingSlash: true, images: { unoptimized: true } }\n`,
);

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
delete env.NEXT_PUBLIC_SUPABASE_URL;
delete env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
execSync('npm install --no-audit --no-fund', { cwd: work, stdio: 'inherit', env });
execSync('npx next build', { cwd: work, stdio: 'inherit', env });

// next/image con `unoptimized` no añade el basePath a las rutas de public/, así que
// se lo ponemos a mano. Y la vista previa no se indexa.
const fixFiles = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) fixFiles(p);
    else if (/\.(html|txt|js)$/.test(name)) {
      let text = readFileSync(p, 'utf8').replaceAll('"/images/', `"${BASE}/images/`);
      if (name.endsWith('.html')) text = text.replace('<head>', '<head><meta name="robots" content="noindex"/>');
      writeFileSync(p, text);
    }
  }
};
fixFiles(join(work, 'out'));

rmSync(dest, { recursive: true, force: true });
cpSync(join(work, 'out'), dest, { recursive: true });
rmSync(work, { recursive: true, force: true });
console.log(`Vista previa de Montimel copiada en ${dest}`);
