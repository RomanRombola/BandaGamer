// V37 · Snake en el visor: botones, dedo, choque con espera, compras viejas, estrellas y Clásico.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('se maneja con botones y con el dedo, respeta lo comprado y manda un solo puntaje', async () => {
  const P = await nav.pagina('vb1'); await P.goto(`${nav.base}pages/juego.html?id=game-011&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-1\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); }); const puntajes = () => P.evaluate(() => window.__s);
  await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda tarea empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().click('.nv[data-k="0"]'); await esperar(400); assert.deepEqual(await f().evaluate(() => [state, espera, G.t]), ['play', true, 0], 'espera la primera flecha'); assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return PAD.every(p => p[2] * k >= 48 && p[3] * k >= 48); }), 'botones de 48 px');
  const dedo = (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true })); }, [t, id, x, y]);
  await dedo('pointerdown', 5, 230, 630); await esperar(500); await dedo('pointerup', 5, 230, 630); assert.deepEqual(await f().evaluate(() => [espera, G.dir]), [false, 3]);
  await dedo('pointerdown', 6, 200, 300); await dedo('pointermove', 6, 240, 304); await esperar(350); assert.equal(await f().evaluate(() => G.dir), 0, 'deslizando a la derecha'); await dedo('pointermove', 6, 243, 350); await esperar(350); assert.equal(await f().evaluate(() => G.dir), 1, 'sin levantar el dedo'); await dedo('pointerup', 6, 243, 350);
  await f().evaluate(() => { G.falta = { g: 1 }; G.golpes = 0; G.frutas = [0, 1, 2, 3].map(d => G.sigue(G.S[0].x, G.S[0].y, d)).filter(Boolean).map(q => ({ ...q, k: 'g', t: 0, vida: 0 })); }); await f().waitForSelector('.estrellas', { timeout: 6000 }); let p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].won], ['monte', 1003, true]);
  // en otro celu las tareas salen del récord, y las pieles por estrellas también
  assert.deepEqual(await f().evaluate(() => { BG.save('monte', {}); BG.save('best', { monte: 9021 }); return [hechos(), puntaje(), tengo('skins', 'yarara'), tengo('skins', 'coral'), tengo('skins', 'sk_fuego')]; }), [9, 9021, true, false, false]);
  // Clásico: salir cuenta una sola vez
  await f().evaluate(() => { showMenu(); BG.ui.hide(); start({ inf: true }); dobla(3); }); await esperar(200); await f().evaluate(() => { G.puntos = 520; BG.game.onMenu(); BG.game.onMenu(); }); await esperar(300); p = await puntajes(); assert.equal(p.length, 2); assert.deepEqual([p[1].mode, p[1].score], ['clasico', 520]);
  assert.deepEqual(P.errores, []); await P.context().close();
});
test('las pieles y los terrenos de antes se siguen vendiendo igual', async () => {
  const P = await nav.pagina('vb2'); await P.goto(`${nav.base}pages/juego.html?id=game-011&directo=1`); await esperar(2500); await P.evaluate(() => Storage.actualizarUsuario(u => { u.monedas = 500; u.items_juegos = { ...(u.items_juegos || {}), 'game-011': ['wd_glaciar'] }; return u; })); await P.reload(); await esperar(2500); const f = () => P.frame({ url: /juego-local-1\.html/ });
  assert.deepEqual(await f().evaluate(() => Object.values(COSM).flat().filter(q => !q.est).map(q => [q.id, q.precio])), [['sk_esmeralda', 0], ['sk_fuego', 100], ['sk_cyber', 160], ['sk_oro', 260], ['wd_pradera', 0], ['wd_desierto', 120], ['wd_glaciar', 200]]);
  assert.equal(await f().evaluate(() => tengo('mundos', 'wd_glaciar')), true); await f().evaluate(() => tienda()); await f().click('.cos-btn[data-id="wd_glaciar"]'); await f().click('.cos-btn[data-id="coral"]'); assert.equal(await f().evaluate(() => puesto.skins), 'sk_esmeralda'); const antes = await f().evaluate(() => monedas); await f().click('.cos-btn[data-id="sk_fuego"]'); await f().waitForFunction(() => puesto.skins === 'sk_fuego', null, { timeout: 5000 });
  assert.deepEqual(await f().evaluate(() => [puesto.skins, puesto.mundos]), ['sk_fuego', 'wd_glaciar']); assert.equal(await f().evaluate(() => monedas), antes - 100); assert.deepEqual(P.errores, []); await P.context().close();
});
