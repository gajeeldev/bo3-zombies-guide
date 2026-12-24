// Comprueba el sitio compilado: enlaces internos, anclas y secciones de cada mapa.
import { existsSync, globSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const base = '/bo3-zombies-guide/';
const sections = ['preparación', 'misión-principal', 'armas-especiales', 'artículos', 'secretos-y-canciones', 'curiosidades', 'fuentes'];
const pages = globSync('dist/**/*.html');
const html = Object.fromEntries(pages.map((p) => [p.replaceAll('\\', '/'), readFileSync(p, 'utf8')]));
const errors = [];

for (const [page, text] of Object.entries(html)) {
  for (const [, url] of text.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^https?:/.test(url)) continue;
    const [path, hash] = url.split('#');
    if (path && !path.startsWith(base)) {
      errors.push(`${page}: ${url} no lleva la base`);
      continue;
    }
    const target = path ? `dist/${path.slice(base.length)}${path.endsWith('/') ? 'index.html' : ''}` : page;
    if (!existsSync(target)) errors.push(`${page}: ${url} no existe`);
    else if (hash && !html[target].includes(`id="${decodeURIComponent(hash)}"`)) errors.push(`${page}: falta el ancla ${url}`);
  }
  if (page.includes('/mapas/')) {
    for (const id of sections) if (!text.includes(`<h2 id="${id}"`)) errors.push(`${page}: falta la sección ${id}`);
  }
}

assert.deepEqual(errors, []);
assert.equal(pages.filter((p) => p.includes('mapas')).length, 14, 'deben existir 14 mapas');
console.log(`Enlaces y secciones correctos en ${pages.length} páginas.`);
