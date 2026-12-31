// V33 · Duelo de Paletas en el visor: táctil de a uno y de a dos, estrellas, tiros aprendidos y Rey de la mesa.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('se juega con el dedo, da estrellas, enseña el tiro y manda un solo puntaje', async () => {
  const P = await nav.pagina('dp1'); await P.goto(`${nav.base}pages/juego.html?id=game-026&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-12/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); }); const puntajes = () => P.evaluate(() => window.__s);
  await f().click('.riv[data-i="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el segundo empieza cerrado');
  assert.equal(await f().evaluate(() => [...document.querySelectorAll('.riv, .tiro')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().click('.riv[data-i="0"]'); await esperar(300); assert.equal(await f().evaluate(() => state), 'play');
  const dedo = (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true })); }, [t, id, x, y]);
  // el primer toque no hace saltar la paleta; arrastrar la mueve
  const x0 = await f().evaluate(() => G.pal[0].x); await dedo('pointerdown', 5, .2, .9); await esperar(150); assert.ok(Math.abs(await f().evaluate(() => G.pal[0].x) - x0) < 2);
  await dedo('pointermove', 5, .4, .9); await esperar(300); assert.ok(await f().evaluate(() => G.pal[0].x) > x0 + 60); await dedo('pointerup', 5, .4, .9);
  // ganar 5 a 0: tres estrellas y se abre la Nona
  const gol = () => f().evaluate(() => { G.goles[1] = G.hasta - 1; for (const p of G.pal) if (p.lado === 2) p.x = p.tx = 50; G.discos.length = 1; Object.assign(G.discos[0], { x: 220, y: 30, vx: 0, vy: -900 }); });
  await esperar(900); await gol(); await esperar(2300); assert.equal(await f().evaluate(() => document.querySelectorAll('.estrellas').length), 1); let s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['copa', 1003, true]);
  await f().click('.bg-btn.primary'); await esperar(300); assert.deepEqual(await f().evaluate(() => [state, modo.i]), ['play', 1]);
  // en otro celu, sin datos locales, los vecinos ganados y los tiros salen del récord
  assert.deepEqual(await f().evaluate(() => { BG.save('copa', {}); BG.save('best', { copa: 4009 }); return [ganados(), puntajeCopa(), misTiros()]; }), [4, 4009, ['canon', 'rebote', 'doble']]);
  // Rey de la mesa: ganar trae al siguiente (también si se pausa en el medio) y salir cuenta una vez
  await f().evaluate(() => { showMenu(); BG.ui.hide(); start({ k: 'rey' }); }); await esperar(1400); await gol(); await esperar(700); assert.equal(await f().evaluate(() => state), 'pasa'); await esperar(2600); assert.deepEqual(await f().evaluate(() => [state, modo.i, G.goles[1]]), ['play', 1, 0]);
  await f().evaluate(() => { BG.game.onMenu(); BG.game.onMenu(); }); await esperar(300); s = await puntajes(); assert.equal(s.length, 2); assert.equal(s[1].mode, 'rey'); assert.ok(s[1].score >= 250);
  // dos en el mismo celu: dos dedos a la vez, cada uno su paleta, sin puntaje
  await f().evaluate(() => { BG.ui.hide(); start({ k: '2p' }); }); await esperar(300); await dedo('pointerdown', 1, .5, .8); await dedo('pointerdown', 2, .5, .2); await dedo('pointermove', 1, .3, .8); await dedo('pointermove', 2, .7, .2); await esperar(350);
  const q = await f().evaluate(() => G.pal.map(p => p.x)); assert.ok(q[0] < 180 && q[1] > 260, `paletas en ${q}`); await esperar(900); await gol(); await esperar(2300); assert.equal((await puntajes()).length, 2); assert.equal(await f().evaluate(() => BG.ui.open), true);
  assert.deepEqual(P.errores, []); await P.context().close();
});
