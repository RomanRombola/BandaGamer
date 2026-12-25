// V28 · Tienda: dados y mazos compartidos, devolución de repetidos, ofertas, colecciones y buscador.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const INV = 'bandagamer_usuario_v2';
async function con(nombre, datos, ruta = 'index.html', opciones) {
  const p = await nav.pagina(nombre, opciones);
  await p.addInitScript(([k, d]) => { if (!localStorage[k]) localStorage[k] = d; }, [INV, JSON.stringify({ nombre: 'Pepe', xp: 0, nivel: 1, monedas: 0, ...datos })]);
  await p.goto(nav.base + ruta);
  return p;
}
const usuario = p => p.evaluate(() => Storage.getUsuario());
async function tienda(p, cat) {
  await p.locator('#games-grid > *').first().waitFor();           // el inicio ya terminó de armarse
  await p.evaluate(() => mostrarSeccion('tienda'));
  await p.locator('#td-lista .td-sec, #td-lista .td-col').first().waitFor();
  if (cat) await p.locator(`[data-cat="${cat}"]`).click();
}
const carta = (p, clave) => p.locator(`.tienda-card[data-clave="${clave}"]`);
const boton = (p, clave, txt) => carta(p, clave).getByRole('button', { name: txt, exact: true });

test('un dado comprado en Ludo se equipa en Generala y se cobra una sola vez', async () => {
  const p = await con('ludo', { monedas: 1000 }, 'pages/juego.html?id=game-061');
  await p.locator('.hub-tab[data-tab="comprar"]').click();
  const dado = p.locator('#hub .av-cos', { hasText: 'Dados dorados' });
  assert.match(await p.locator('#hub').innerText(), /sirve en Ludo y Generala/);
  const { precio } = await p.evaluate(() => Storage.precioTienda('dice_gold', 300));
  await dado.click(); await dado.click();
  await p.locator('#hub .av-cos.eq', { hasText: 'Dados dorados' }).waitFor();
  assert.equal((await usuario(p)).monedas, 1000 - precio);

  await p.goto(nav.base + 'pages/juego.html?id=game-062');
  await p.locator('.hub-tab[data-tab="comprar"]').click();
  assert.match(await dado.innerText(), /Equipar/);
  await dado.click();
  await p.locator('#hub .av-cos.eq', { hasText: 'Dados dorados' }).waitFor();
  const u = await usuario(p);
  assert.equal(u.monedas, 1000 - precio, 'no se cobra de nuevo');
  assert.equal(u.equipo_juegos['game-062'].dice, 'gold');
  // Ni pidiéndolo directo
  const r = await p.evaluate(() => Storage.comprarItemJuego('game-062', 'dice_gold', 300));
  assert.equal(r.yaLoTenia, true); assert.equal(r.monedas, 1000 - precio);
  await p.locator('.hub-tab[data-tab="jugar"]').click();
  await p.locator('.hub-op', { hasText: 'Todos los modos' }).click();
  assert.match(await p.getAttribute('#juego-iframe', 'src'), /dice=gold/);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('tienda del inicio: un mazo se equipa en Ocho Loco y Blackjack, y Blackjack abre con él', async () => {
  const p = await con('mazo', { monedas: 1000 });
  await tienda(p, 'compartidos');
  await boton(p, 'card_back_gold_vip', 'Comprar').click();
  await boton(p, 'card_back_gold_vip', 'Equipado').waitFor();
  const u = await usuario(p);
  assert.equal(u.equipo_juegos['game-063'].card_back, 'gold_vip');
  assert.equal(u.equipo_juegos['game-044'].card_back, 'gold_vip');
  assert.equal(u.monedas, 1000 - await p.evaluate(() => Storage.precioTienda('card_back_gold_vip', 400).precio));
  await p.goto(nav.base + 'pages/juego.html?id=game-044');
  await p.waitForFunction(() => /juego-local-30/.test(document.getElementById('juego-iframe').src));
  assert.match(await p.getAttribute('#juego-iframe', 'src'), /card_back=gold_vip/);
  const f = await (await p.$('#juego-iframe')).contentFrame();
  assert.deepEqual(await f.waitForFunction(() => typeof DORSO !== 'undefined' && DORSO).then(h => h.jsonValue()), ['#1c1917', '#facc15']);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('quien pagó el mismo dado en los dos juegos recupera una compra, una sola vez', async () => {
  const p = await con('doble', { monedas: 10, items_juegos: { 'game-061': ['skin_neon', 'dice_gold'], 'game-062': ['dice_gold'], 'game-063': ['card_back_gold_vip'] } });
  await p.locator('.toast-notif', { hasText: 'Te devolvimos 300' }).waitFor();
  let u = await usuario(p);
  assert.equal(u.monedas, 310);
  assert.deepEqual(u.items_juegos, { 'game-061': ['skin_neon', 'dice_gold'], 'game-062': [], 'game-063': ['card_back_gold_vip'] });
  assert.equal((await p.evaluate(() => Storage.devolverRepetidos())).monedas, 0);
  await p.reload(); await p.waitForFunction(() => window.renderizarTienda); await esperar(500);
  u = await usuario(p);
  assert.equal(u.monedas, 310);
  assert.ok((await p.evaluate(async () => Storage.itemsDeJuego(await Storage.getUsuario(), 'game-062'))).includes('dice_gold'), 'sigue siendo suyo en Generala');
  await p.context().close();
});

test('ofertas: iguales para todos, cambian cada semana y no repiten tipo', async () => {
  const p = await con('ofertas', {});
  const r = await p.evaluate(() => {
    const s = [];
    for (let i = 0; i < 60; i++) s.push(Storage.semanaTienda(new Date(2027, 0, 4 + 7 * i)));
    return { semanas: s, listas: s.map(x => Storage.ofertas(x)), otra: Storage.ofertas(s[3]),
      lunes: [new Date(2027, 0, 4, 0, 1), new Date(2027, 0, 10, 23, 59), new Date(2027, 0, 11, 0, 1)].map(d => Storage.semanaTienda(d)),
      niveles: s.map(x => Storage.ofertas(x).slice(0, 3).map(o => (Storage.accesorioDelCatalogo(o.clave) || { it: { reqNivel: 1 } }).it.reqNivel)) };
  });
  assert.deepEqual(r.lunes, ['2027-01-04', '2027-01-04', '2027-01-11']);
  assert.deepEqual(r.otra, r.listas[3]);
  assert.equal(new Set(r.semanas).size, 60);
  assert.ok(new Set(r.listas.map(l => l.map(o => o.clave).join())).size > 55, 'se repiten demasiado');
  for (const l of r.listas) {
    assert.equal(l.length, 6);
    assert.equal(new Set(l.map(o => o.tipo)).size, 6);
    for (const o of l) { assert.ok(o.precio < o.base && o.precio >= o.base * .5 && o.precio % 10 === 0, JSON.stringify(o)); }
  }
  assert.ok(r.niveles.every(n => n.every(x => x <= 2)));
  await p.context().close();
});

test('una oferta cobra el precio rebajado; si ya terminó, no cobra', async () => {
  const p = await con('cobro', { monedas: 5000, nivel: 10, xp: 9500 });
  await tienda(p, 'ofertas');
  const o = await p.evaluate(() => Storage.ofertas().find(x => Storage.accesorioDelCatalogo(x.clave)));
  const txt = await carta(p, o.clave).innerText();
  assert.ok(txt.includes(o.precio) && txt.includes(o.base) && txt.includes(`-${o.desc}%`), txt);
  assert.match(await carta(p, o.clave).locator('s').evaluate(e => getComputedStyle(e).textDecorationLine), /line-through/);
  // La pestaña quedó abierta con el precio de una oferta que ya no está
  const vencida = await p.evaluate(async () => {
    const enOferta = new Set(Storage.ofertas().map(x => x.clave)), it = ACCESORIOS.marcos.find(m => m.precio >= 100 && !m.legacy && !enOferta.has(m.id));
    const dado = ['dice_gold', 'card_back_gold_vip'].find(k => !enOferta.has(k));
    return [await Storage.comprarAccesorio(it.id, true, it.precio - 50), await Storage.comprarItemJuego(dado[0] === 'd' ? 'game-061' : 'game-063', dado, 100)].map(r => [r.ok, r.error]);
  });
  for (const [ok, error] of vencida) { assert.equal(ok, false); assert.match(error, /oferta terminó/); }
  assert.equal((await usuario(p)).monedas, 5000);
  await boton(p, o.clave, 'Comprar').click();
  await boton(p, o.clave, 'Equipado').waitFor();
  const u = await usuario(p);
  assert.equal(u.monedas, 5000 - o.precio);
  assert.ok(u.accesorios_comprados.includes(o.clave));
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('un tablero comprado en la tienda queda puesto en su juego', async () => {
  const p = await con('tablero', { monedas: 1000, items_juegos: { 'game-051': ['b_marmol'] } });
  await tienda(p, 'tableros');
  await boton(p, 'game-060:obsidian', 'Comprar').click();
  await boton(p, 'game-060:obsidian', 'Equipado').waitFor();
  await boton(p, 'game-051:b_marmol', 'Equipar').waitFor();           // comprado en la tienda del ajedrez, sin prefijo
  const u = await usuario(p);
  assert.equal(u.monedas, 650);
  assert.deepEqual(u.items_juegos['game-060'], ['skin_obsidian']);
  assert.equal(u.equipo_juegos['game-060'].skin, 'obsidian');
  await p.context().close();
});

test('buscador, colecciones, probar y sin monedas', async () => {
  const p = await con('buscar', { monedas: 60 });
  await tienda(p);
  const busca = async t => { await p.fill('#td-buscar', t); await esperar(300); return p.locator('#td-lista .tienda-avatar-nombre').allInnerTexts(); };
  assert.deepEqual(await busca('NEON ludo'), ['Neón']);
  assert.ok((await busca('corona')).includes('Corona Real'));
  assert.ok((await busca('dados generala')).includes('Dados dorados'));
  assert.deepEqual(await busca('<img src=x>'), []);
  assert.match(await p.locator('#td-lista').innerText(), /No encontramos nada/);
  assert.ok(await p.evaluate(() => document.activeElement.id === 'td-buscar'), 'escribir no pierde el foco');
  await p.locator('[data-cat="colecciones"]').click();
  assert.equal(await p.inputValue('#td-buscar'), '');
  assert.equal(await p.locator('.td-col').count(), 9);
  await p.locator('.td-col summary', { hasText: 'Oro y realeza' }).click();
  await carta(p, 'gold_crown').waitFor();
  assert.match(await p.locator('.td-col', { hasText: 'Oro y realeza' }).locator('summary').innerText(), /0 de 10/);
  assert.match(await carta(p, 'mk_oro_fino').innerText(), /Te faltan 20/);
  await carta(p, 'mk_oro_fino').getByRole('button', { name: 'Probar en mi avatar' }).click();
  await p.locator('[data-accion="soltar"]').click();
  assert.equal(await p.locator('[data-accion="soltar"]').count(), 0);
  assert.equal((await usuario(p)).monedas, 60);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

for (const width of [360, 390]) test(`a ${width} px: sin desborde y botones de 48 px en todas las secciones`, async () => {
  const p = await con('medidas' + width, { monedas: 500 }, 'index.html', { viewport: { width, height: 800 } });
  await tienda(p);
  for (const c of await p.locator('#td-cats [data-cat]').evaluateAll(l => l.map(b => b.dataset.cat))) {
    await p.locator(`[data-cat="${c}"]`).click();
    if (c === 'colecciones') await p.locator('.td-col summary').first().click();
    await p.locator('#td-lista .tienda-card').first().waitFor();
    const r = await p.evaluate(() => ({
      ancho: document.documentElement.scrollWidth, cartas: document.querySelectorAll('#td-lista .tienda-card').length,
      chicos: [...document.querySelectorAll('#tienda-grid button, #tienda-grid summary, #tienda-grid input')].filter(e => e.checkVisibility())
        .filter(e => { const b = e.getBoundingClientRect(); return b.height < 48 || b.width < 48; }).map(e => e.textContent.trim().slice(0, 30)),
      cortados: [...document.querySelectorAll('#td-lista .av-btn, #td-lista .tienda-avatar-nombre')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
    }));
    assert.ok(r.ancho <= width, `${c}: se corre de costado (${r.ancho})`);
    assert.ok(r.cartas > 0, c + ' vacía');
    assert.deepEqual(r.chicos, [], c); assert.deepEqual(r.cortados, [], c);
  }
  assert.deepEqual(p.errores, []);
  await p.context().close();
});
