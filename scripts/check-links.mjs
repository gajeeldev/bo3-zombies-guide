// Comprueba el sitio compilado: enlaces internos, anclas, secciones de cada mapa y búsqueda.
import { existsSync, globSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { search } from '../src/lib/search.ts';

const base = '/bo3-zombies-guide/';
const sections = ['zonas', 'preparación', 'costos', 'bebidas-perks', 'armas-de-pared', 'caja-misteriosa', 'misión-principal', 'armas-especiales', 'artículos', 'secretos-y-canciones', 'curiosidades', 'fuentes'];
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
    if (!/<td><img[^>]+> Mule Kick/.test(text)) errors.push(`${page}: faltan los iconos de las bebidas`);
    for (const id of sections) if (!text.includes(` id="${id}"`)) errors.push(`${page}: falta la sección ${id}`);
  }
}

const index = JSON.parse(readFileSync('dist/buscar.json', 'utf8'));
for (const { url } of index) {
  const [path, hash] = url.split('#');
  const page = html[`dist/${path.slice(base.length)}index.html`];
  if (!page || (hash && !page.includes(`id="${hash}"`))) errors.push(`búsqueda: ${url} no existe`);
}

assert.deepEqual(errors, []);
const first = (query) => search(index, query)[0]?.url.slice(base.length);
assert.equal(first('arco de rayo'), 'mapas/der-eisendrache/#storm-bow-rayo');
assert.equal(first('BASTÓNES origins')?.split('#')[0], 'mapas/origins/');
assert.equal(first('sophia')?.split('#')[0], 'mapas/gorod-krovi/');
assert.equal(first('moon'), 'mapas/moon/');
assert.equal(first('bebidas kino'), 'mapas/kino-der-toten/#bebidas-perks');
// Los alias y las erratas dan lo mismo que el nombre correcto.
for (const [query, name] of [['juggernaut', 'juggernog'], ['jugernog', 'juggernog'], ['ray gun mark 2', 'ray gun mark ii'], ['raygun mk2', 'ray gun mark ii'], ['PaP', 'pack-a-punch'], ['wonderfizz', 'wunderfizz'], ['ice staff', 'bastón de hielo'], ['eisendrahce', 'eisendrache']]) {
  assert.ok(first(name), name);
  assert.deepEqual(search(index, query), search(index, name), query);
}
assert.deepEqual(search(index, '  ¿?'), []);
assert.deepEqual(search(index, 'xyzxyz'), []);
assert.equal(pages.filter((p) => p.includes('mapas')).length, 14, 'deben existir 14 mapas');
console.log(`Enlaces y secciones correctos en ${pages.length} páginas.`);
