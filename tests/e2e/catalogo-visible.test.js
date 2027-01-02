// V26: los juegos retirados no se listan ni se encuentran, pero el link directo sigue andando.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('retirados: fuera del lobby y del buscador, y se abren por link', async () => {
  const p = await nav.pagina('lobby');
  await p.goto(nav.base + 'index.html'); await esperar(2500);
  const r = await p.evaluate(() => {
    iniciarInterfaz({});
    const ocultos = new Set(juegos.filter(j => !enCatalogo(j)).map(j => j.id));
    return new Promise(ok => setTimeout(() => ok({
      tarjetas: document.querySelectorAll('.game-card').length,
      colados: [...document.querySelectorAll('a[href*="juego.html?id="]')].map(a => a.href.split('id=')[1]).filter(id => ocultos.has(id)),
      flappy: buscar('flappy').length + buscar('piedra papel').length, op: buscar('operacion').map(j => j.id), visibles: buscar('').length, total: juegos.length
    }), 1200));
  });
  assert.ok(r.tarjetas > 40, `solo ${r.tarjetas} tarjetas`);
  assert.deepEqual(r.colados, []); assert.equal(r.flappy, 0); assert.deepEqual(r.op, ['game-081']);
  assert.equal(r.visibles, r.total - 20, '4 archivados y 16 retirados');
  const q = await nav.pagina('link');
  await q.goto(nav.base + 'pages/juego.html?id=game-025'); await esperar(1500);
  assert.ok(await q.locator('#juego-iframe').isVisible());
  assert.deepEqual([...p.errores, ...q.errores], []);
});
