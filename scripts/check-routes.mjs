import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');
const vercel = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const sitemap = await readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8');

const requiredRoutes = [
  '/', '/about', '/services', '/expertise', '/projects',
  '/hodo', '/insights', '/careers', '/contact', '/books'
];
const pageMap = app.match(/const pages=\{([^;]+)\};/);
assert.ok(pageMap, 'Page component map is registered');
const pageEntries = Object.fromEntries([...pageMap[1].matchAll(/['"]([^'"]+)['"]\s*:\s*([A-Z][A-Za-z0-9]*)/g)].map((match) => [match[1], match[2]]));

for (const route of requiredRoutes) {
  assert.ok(pageEntries[route], `${route} maps to a page component`);
  assert.match(app, new RegExp(`function ${pageEntries[route]}\\(`), `${pageEntries[route]} component exists`);
  if (route !== '/') {
    assert.ok(sitemap.includes(`https://edvansconsultltd.com${route}</loc>`), `${route} appears in sitemap`);
    assert.ok(sitemap.includes(`https://edvansconsultltd.com${route}/</loc>`) === false, `${route} sitemap entry is canonical`);
  }
}

const navMatch = app.match(/const nav = \[(.*?)\];/s);
assert.ok(navMatch, 'Main navigation is registered');
const navRoutes = [...navMatch[1].matchAll(/\[['"][^'"]+['"],\s*['"]([^'"]+)['"]\]/g)].map((match) => match[1]);
for (const route of navRoutes) assert.ok(requiredRoutes.includes(route), `Navigation route ${route} is registered`);
assert.ok(app.includes('to="/contact"'), 'The consultation CTA links to Contact');

const rewrites = vercel.rewrites ?? [];
for (const route of requiredRoutes.filter((route) => route !== '/')) {
  assert.ok(rewrites.some((rewrite) => rewrite.source === route && rewrite.destination === '/index.html'), `${route} has an SPA rewrite`);
  assert.ok(rewrites.some((rewrite) => rewrite.source === `${route}/` && rewrite.destination === '/index.html'), `${route}/ has an SPA rewrite`);
}
assert.ok(rewrites.every((rewrite) => !rewrite.source.includes('.*')), 'Rewrites are explicit and do not match static asset paths');
console.log(`Verified ${requiredRoutes.length} page routes, navigation mappings, sitemap entries, and static-safe Vercel rewrites.`);
