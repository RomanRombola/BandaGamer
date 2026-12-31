// V35 · Curvas Locas en el visor: táctil de a uno y de a dos, estrellas, compras de antes y Recreo largo.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('se dobla y se salta con los dedos, da estrellas y manda un solo puntaje', async () => {
  const P = await nav.pagina('cl1'); await P.goto(`${nav.base}pages/juego.html?id=game-040&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-26/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); }); const puntajes = () => P.evaluate(() => window.__s);
  await f().click('.gr[data-i="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el segundo grado empieza cerrado');
  assert.equal(await f().evaluate(() => [...document.querySelectorAll('.gr, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().click('.gr[data-i="0"]'); await esperar(200); assert.equal(await f().evaluate(() => state), 'play');
  assert.ok(await f().evaluate(() => BOT().every(b => b[2] * view.scale / (window.devicePixelRatio || 1) >= 48 && b[3] * view.scale / (window.devicePixelRatio || 1) >= 48)), 'botones de 48 px');
  const dedo = (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true })); }, [t, id, x, y]);
  const dirs = () => f().evaluate(() => G.chicos.map(p => p.dir));
  await f().evaluate(() => { for (const p of G.chicos.slice(1)) p.R = null; });
  await dedo('pointerdown', 5, .15, .85); await esperar(120); assert.equal((await dirs())[0], -1); await dedo('pointerdown', 6, .85, .85); await dedo('pointerup', 5, .15, .85); await esperar(120); assert.equal((await dirs())[0], 1); await dedo('pointerup', 6, .85, .85); await esperar(120); assert.equal((await dirs())[0], 0);
  await f().waitForFunction(() => G.fase === 'juega', null, { timeout: 5000 }); await dedo('pointerdown', 7, .5, .85); await esperar(60); assert.ok(await f().evaluate(() => G.chicos[0].carga < 1)); assert.equal((await dirs())[0], 0, 'saltar no dobla'); await dedo('pointerup', 7, .5, .85);
  // ganar 6 a 0: tres estrellas y se abre 2.º grado
  await f().evaluate(() => { G.chicos[0].puntos = G.hasta; G.chicos[1].puntos = G.chicos[2].puntos = 0; G.fase = 'pausa'; G.reloj = .05; }); await f().waitForSelector('.estrellas', { timeout: 6000 });
  let s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['grados', 1003, true]); await f().click('.bg-btn.primary'); await esperar(300); assert.deepEqual(await f().evaluate(() => [state, modo.i]), ['play', 1]);
  // en otro celu, sin datos locales, los grados ganados salen del récord
  assert.deepEqual(await f().evaluate(() => { BG.save('grados', {}); BG.save('best', { grados: 4009 }); return [hechos(), puntaje()]; }), [4, 4009]);
  // Recreo largo: salir cuenta una vez
  await f().evaluate(() => { showMenu(); BG.ui.hide(); start({ k: 'recreo', i: 0 }); }); await esperar(300); await f().evaluate(() => { G.puntos = 740; BG.game.onMenu(); BG.game.onMenu(); }); await esperar(300); s = await puntajes(); assert.equal(s.length, 2); assert.deepEqual([s[1].mode, s[1].score], ['recreo', 740]);
  // dos en el mismo celu: cada uno dobla con sus botones (el de arriba, dado vuelta) y no hay puntaje
  await f().evaluate(() => { BG.ui.hide(); start({ k: 'dos', i: 0, b: 0 }); }); await esperar(200); await dedo('pointerdown', 1, .15, .92); await dedo('pointerdown', 2, .15, .08); await esperar(120); assert.deepEqual(await dirs(), [-1, 1]);
  await dedo('pointerup', 1, .15, .92); await dedo('pointerup', 2, .15, .08); await f().evaluate(() => { G.chicos[1].puntos = G.hasta; G.fase = 'pausa'; G.reloj = .05; }); await f().waitForSelector('.tabla', { timeout: 6000 }); assert.equal((await puntajes()).length, 2);
  assert.deepEqual(P.errores, []); await P.context().close();
});

test('lo comprado antes sigue valiendo y la compra nueva se cobra una vez', async () => {
  const P = await nav.pagina('cl2'); await P.goto(`${nav.base}pages/juego.html?id=game-040&directo=1`); await esperar(1200);
  await P.evaluate(() => Storage.actualizarUsuario(u => { u.monedas = 500; u.items_juegos = { ...(u.items_juegos || {}), 'game-040': ['cf_solar'] }; return u; })); await P.reload(); await esperar(2500); const f = () => P.frame({ url: /juego-local-26/ });
  assert.deepEqual(await f().evaluate(() => [tengo('estela', 'cf_solar'), tengo('arena', 'ar_reactor'), COSM.estela.map(q => q.id + q.precio).join(), COSM.arena.map(q => q.id + q.precio).join()]), [true, false, 'cf_cian0,cf_solar100,cf_plasma180,cf_oro250', 'ar_abismo0,ar_reactor140']);
  await f().evaluate(() => tienda()); await f().click('.cos-btn[data-id="cf_solar"]'); assert.equal(await f().evaluate(() => puesto.estela), 'cf_solar');
  const antes = await f().evaluate(() => monedas); await f().click('.cos-btn[data-id="ar_reactor"]'); await f().waitForFunction(() => puesto.arena === 'ar_reactor', null, { timeout: 5000 }); assert.equal(await f().evaluate(() => monedas), antes - 140);
  assert.deepEqual(P.errores, []); await P.context().close();
});
