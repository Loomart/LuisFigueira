// Runs after `vite build`. GitHub Pages has no SPA rewrites: a deep link such as
// /cv used to be answered by 404.html with HTTP status 404, so search engines
// skipped every page but the home page. Writing a copy of index.html at
// dist/<route>.html makes GitHub Pages answer /<route> with 200 (it serves
// <route>.html for an extensionless path, with no redirect to /<route>/).
// Each copy gets its own canonical and og:url. 404.html stays as the fallback
// for any other path (the React router shows the "not found" page).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Keep in step with the public routes in src/App.jsx and public/sitemap.xml.
const ROUTES = ['portfolio', 'cv', 'certificaciones', 'ia', 'musica', 'agricultura', 'gasolineras', 'construccion', 'formula1', 'contacto', 'games', 'cuentos', 'crypto', 'genealogia', 'privacidad'];
// Routes that only show a "sign in" notice to visitors (and search engines): still
// answered with 200, but marked noindex and left out of the sitemap.
const NOINDEX = new Set(['crypto', 'genealogia']);
const ORIGIN = 'https://luis-figueira.net';

const dist = 'dist';
const html = readFileSync(join(dist, 'index.html'), 'utf8');

const forRoute = (route) => {
  const url = `${ORIGIN}/${route}`;
  const page = html
    .replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${url}"`)
    .replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${url}"`);
  return NOINDEX.has(route) ? page.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>') : page;
};

for (const route of ROUTES) {
  writeFileSync(join(dist, `${route}.html`), forRoute(route));
}
writeFileSync(join(dist, '404.html'), html.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, ''));
console.log(`spa-pages: wrote ${ROUTES.length} route pages and 404.html`);
