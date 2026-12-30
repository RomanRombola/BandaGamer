// V32 · Rompeladrillos en el visor: táctil, estrellas, próxima obra, turno sin fin y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('se juega con el dedo, da estrellas, abre la obra siguiente y manda un solo puntaje', async () => {
  const P = await nav.pagina('rl1'); await P.goto(`${nav.base}pages/juego.html?id=game-038&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-24/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  await f().click('.obra[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la obra 2 empieza cerrada');
  assert.equal(await f().evaluate(() => [...document.querySelectorAll('.obra')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 40; }).length), 0);
  await f().click('.obra[data-k="0"]'); await esperar(300); assert.equal(await f().evaluate(() => state), 'play');
  assert.ok(await f().evaluate(() => { const h = document.getElementById('bg-hud'); BG.hud.set('puntos', 188888); return h.scrollWidth <= h.clientWidth + 1; }), 'el marcador entra en el celu');
  // arrastrar mueve sin lanzar; tocar lanza
  const dedo = (t, x, y) => f().evaluate(([t, x, y]) => view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), [t, x, y]);
  await dedo('pointerdown', 180, 500); await dedo('pointermove', 240, 500); await esperar(250); await dedo('pointerup', 240, 500);
  const a = await f().evaluate(() => [G.pala.x, G.bolas[0].pegada]); assert.ok(a[0] > 290, `se movió a ${a[0]}`); assert.equal(a[1], true);
  await dedo('pointerdown', 180, 500); await dedo('pointerup', 180, 500); await esperar(200); assert.equal(await f().evaluate(() => G.bolas[0].pegada), false);
  // terminar la obra
  await f().evaluate(() => { G.puntos = 900; for (const b of G.lad) if (b.y === 0) G.cola.push([b, 'tnt', 0]); }); await esperar(3500);
  assert.equal(await f().evaluate(() => document.querySelectorAll('.estrellas').length), 1); let s = await P.evaluate(() => window.__s); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['obras', 1003, true]);
  await f().click('.bg-btn.primary'); await esperar(300); assert.deepEqual(await f().evaluate(() => [state, modo.z, modo.n]), ['play', 0, 1]);
  // en otro celu, sin datos locales, las obras hechas salen del récord
  await f().evaluate(() => { BG.save('obras', {}); BG.save('best', { obras: 7015 }); }); assert.equal(await f().evaluate(() => hechas()), 7); assert.equal(await f().evaluate(() => puntajeObras()), 7015);
  // turno sin fin: salir con puntos cuenta una vez
  await f().evaluate(() => { showMenu(); start({ infinito: true }); G.puntos = 640; BG.game.onMenu(); BG.game.onMenu(); }); await esperar(400); s = await P.evaluate(() => window.__s); assert.equal(s.length, 2); assert.deepEqual([s[1].mode, s[1].score], ['turno', 640]);
  assert.deepEqual(P.errores, []); await P.context().close();
});
