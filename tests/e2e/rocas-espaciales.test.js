// V36 · Rocas Espaciales en el visor: palanca y láser a la vez, taller, estrellas y Turno extra.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('se maneja con los dos pulgares, da estrellas y vales, y manda un solo puntaje', async () => {
  const P = await nav.pagina('re1'); await P.goto(`${nav.base}pages/juego.html?id=game-028&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-14/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); }); const puntajes = () => P.evaluate(() => window.__s);
  await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el segundo turno empieza cerrado');
  assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().click('.nv[data-k="0"]'); await esperar(200); assert.equal(await f().evaluate(() => state), 'play');
  assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return TNT.r * 2 * k >= 48 && FUE.r * 2 * k >= 48; }), 'botones de 48 px');
  const dedo = (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true })); }, [t, id, x, y]);
  await f().evaluate(() => { G.nave.inv = 999; G.aire = 60; }); const x0 = await f().evaluate(() => G.nave.x);
  await dedo('pointerdown', 5, .2, .9); await dedo('pointermove', 5, .4, .9); await dedo('pointerdown', 6, .84, .93); await esperar(500); let s = await f().evaluate(() => [G.nave.ux, G.nave.tira, G.nave.x, G.tiros.length]); assert.ok(s[0] > .9 && s[1] === true && s[2] > x0 + 2 && s[3] > 0, `${s}`);
  await dedo('pointerup', 5, .4, .9); await dedo('pointerup', 6, .84, .93); await esperar(120); assert.deepEqual(await f().evaluate(() => [G.nave.ux, G.nave.tira]), [0, false]); await dedo('pointerdown', 7, 282 / 460, 733 / 785); await esperar(80); assert.equal(await f().evaluate(() => G.tnt), 0); await dedo('pointerup', 7, .6, .93);
  // cumplir el pedido: tres estrellas, cuatro vales y se abre el segundo
  await f().evaluate(() => { G.falta = { c: 1 }; G.carga = ['c']; G.golpes = 0; Object.assign(G.nave, { x: RE.BX, y: RE.BY + 50, vx: 0, vy: 0 }); }); await f().waitForSelector('.estrellas', { timeout: 6000 }); let p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].won], ['turnos', 1003, true]);
  await f().evaluate(() => verTaller()); assert.equal(await f().evaluate(() => document.querySelector('.vales').textContent), 'Vales: 4'); await f().click('.mej button[data-m="casco"]'); assert.deepEqual(await f().evaluate(() => [taller().casco, document.querySelector('.vales').textContent]), [1, 'Vales: 2']); await f().evaluate(() => { BG.ui.hide(); start({ z: 0, n: 1 }); }); assert.equal(await f().evaluate(() => G.vidaMax), 4);
  // en otro celu, sin datos locales, turnos y vales salen del récord; un taller que no se puede pagar vuelve a cero
  assert.deepEqual(await f().evaluate(() => { BG.save('turnos', {}); BG.save('best', { turnos: 4009 }); const a = [hechos(), puntaje(), vales()]; BG.save('taller', { laser: 4, motor: 4 }); return [...a, taller().laser]; }), [4, 4009, 13, 0]);
  // Turno extra: la misma nave para todos, y salir cuenta una vez
  await f().evaluate(() => { showMenu(); BG.ui.hide(); start({ inf: true }); }); await esperar(300); assert.equal(await f().evaluate(() => G.cap), 10); await f().evaluate(() => { G.puntos = 740; BG.game.onMenu(); BG.game.onMenu(); }); await esperar(300); p = await puntajes(); assert.equal(p.length, 2); assert.deepEqual([p[1].mode, p[1].score], ['extra', 740]);
  assert.deepEqual(P.errores, []); await P.context().close();
});
