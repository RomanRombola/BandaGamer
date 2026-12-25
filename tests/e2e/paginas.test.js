// Recorre todas las páginas y todos los juegos en un celular (390×844):
// ningún error de JavaScript y nada que se salga de la pantalla a lo ancho.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { abrir, prepararBase, esperar } = require('../lib/navegador');
const { RAIZ } = require('../lib/servidor');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const juegos = fs.readdirSync(path.join(RAIZ, 'pages/games')).filter(f => f.endsWith('.html')).map(f => 'pages/games/' + f);
const PAGINAS = [
  'index.html', 'pages/social.html', 'pages/impostor/index.html', 'pages/gartic/index.html', 'pages/gartic-phone/index.html',
  'pages/juego.html?id=game-060', 'pages/juego.html?id=game-060&directo=1', 'pages/juego.html?id=game-071&directo=1', 'pages/juego.html?id=game-051', 'pages/juego.html?id=game-030', 'pages/juego.html?id=game-071',
  ...juegos,
];

test(`${PAGINAS.length} páginas sin errores de JavaScript ni scroll horizontal`, async () => {
  const problemas = [];
  for (const url of PAGINAS) {
    const p = await nav.pagina(url);
    try {
      await p.goto(nav.base + url, { waitUntil: 'load', timeout: 20000 });
      await esperar(1500);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)) problemas.push(`${url}: scroll horizontal`);
    } catch (e) { problemas.push(`${url}: no cargó (${e.message.slice(0, 80)})`); }
    problemas.push(...p.errores);
    await p.context().close();
  }
  assert.deepEqual(problemas, []);
});
