// V34 · Explota Burbujas en el visor: táctil, estrellas, próxima receta, Barra libre y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('se juega con el dedo, da estrellas, abre la receta siguiente y manda un solo puntaje', async () => {
  const P = await nav.pagina('eb1'); await P.goto(`${nav.base}pages/juego.html?id=game-042&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-28/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); }); const puntajes = () => P.evaluate(() => window.__s);
  await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada');
  assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().click('.nv[data-k="0"]'); await esperar(300); assert.equal(await f().evaluate(() => state), 'play');
  const dedo = (t, x, y) => f().evaluate(([t, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true })); }, [t, x, y]);
  // bajar el dedo cancela; soltar arriba tira
  await dedo('pointerdown', 120, 300); await dedo('pointermove', 120, 660); await dedo('pointerup', 120, 660); assert.equal(await f().evaluate(() => G.usados), 0, 'se canceló');
  await dedo('pointerdown', 120, 300); await dedo('pointermove', 320, 300); await dedo('pointerup', 320, 300); assert.equal(await f().evaluate(() => G.usados), 1); await esperar(1500);
  // tocar la chica cambia; sacudir solo con la barra llena
  assert.ok(await f().evaluate(() => { G.actual = { k: 'n', c: 0 }; G.reserva = { k: 'n', c: 1 }; return true; })); await dedo('pointerdown', 274, 640); await dedo('pointerup', 274, 640); assert.equal(await f().evaluate(() => G.actual.c), 1);
  await dedo('pointerdown', 220, 700); await dedo('pointerup', 220, 700); assert.equal(await f().evaluate(() => G.cargado), false); await f().evaluate(() => { G.gas = GB.GAS; }); await dedo('pointerdown', 220, 700); await dedo('pointerup', 220, 700); assert.equal(await f().evaluate(() => G.cargado), true);
  // cumplir el pedido con el chorro
  await f().evaluate(() => { G.pedido = { 0: 0 }; }); await dedo('pointerdown', 230, 300); await dedo('pointerup', 230, 300); await esperar(3300);
  assert.equal(await f().evaluate(() => document.querySelectorAll('.estrellas').length), 1); let s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['recetas', 1003, true]);
  await f().click('.bg-btn.primary'); await esperar(300); assert.deepEqual(await f().evaluate(() => [state, modo.z, modo.n]), ['play', 0, 1]);
  // en otro celu, sin datos locales, lo hecho sale del récord
  assert.deepEqual(await f().evaluate(() => { BG.save('recetas', {}); BG.save('best', { recetas: 9020 }); return [hechos(), puntajeR()]; }), [9, 9020]);
  // Barra libre: salir con puntos cuenta una sola vez
  await f().evaluate(() => { start({ inf: true }); G.puntos = 640; BG.game.onMenu(); BG.game.onMenu(); }); await esperar(400); s = await puntajes(); assert.equal(s.length, 2); assert.deepEqual([s[1].mode, s[1].score], ['sinfin', 640]);
  assert.deepEqual(P.errores, []); await P.context().close();
});
