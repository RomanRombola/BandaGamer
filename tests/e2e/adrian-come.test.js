// V52 · ¡Adrián Come! en el visor: deslizar, flechas y comer, una noche entera, la carta, récords de siempre y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
async function entrar(n) {
  const P = await nav.pagina(n); await P.setViewportSize({ width: 390, height: 844 }); await P.goto(`${nav.base}pages/juego.html?id=game-020&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-10\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const dedo = (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x / 460, clientY: r.top + r.height * y / 785, bubbles: true })); }, [t, id, x, y]);
  return { P, f, dedo, puntajes: () => P.evaluate(() => window.__s) };
}
const IZQ = [60, 715], DER = [175, 715], COM = [345, 715];
test('deslizar, flechas y Comer a la vez; una noche entera da estrellas y un solo puntaje', async () => {
  const { P, f, dedo, puntajes } = await entrar('ad1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48 || b.scrollWidth > b.clientWidth + 1; }).length), 0);
  await f().click('.nv[data-k="0"]'); await esperar(200); assert.ok(await f().evaluate(() => BOT.every(b => Math.min(b.w, b.h) * view.canvas.getBoundingClientRect().width / W >= 48)), 'botones de 48 px'); await f().evaluate(() => { G.sale = 1e9; G.cosas = []; }); const X = () => f().evaluate(() => G.x);
  let a = await X(); await dedo('pointerdown', 1, 200, 400); await dedo('pointermove', 1, 260, 400); await esperar(900); assert.ok(Math.abs(await X() - a - 78) < 8, 'sigue al dedo'); await dedo('pointerup', 1, 260, 400);
  a = await X(); await dedo('pointerdown', 2, ...IZQ); await esperar(250); assert.ok(await X() < a - 15); await f().evaluate(() => { G.torre = [{ k: 'pg', ok: false }]; }); await dedo('pointerdown', 3, ...COM); await esperar(80); assert.deepEqual(await f().evaluate(() => [G.comidos, G.torre.length, !!toca.izq]), [1, 0, true], 'come mientras camina'); await dedo('pointerup', 3, ...COM);
  await dedo('pointermove', 2, ...DER); assert.deepEqual(await f().evaluate(() => [!!toca.izq, !!toca.der]), [false, true]); await dedo('pointerup', 2, ...DER); assert.equal(await f().evaluate(() => !!toca.der), false);
  await f().evaluate(() => { BG.ui.hide(); start({ k: 0 }); const B = { semilla: 1 }, p = G.paso; G.paso = d => { for (let i = 0; i < 5; i++) p(d, AD.bot(G, B, d)); }; }); await f().waitForSelector('.estrellas', { timeout: 45000 }); const s = await puntajes(); assert.equal(s.length, 1); assert.equal(s[0].mode, 'noches'); assert.ok(s[0].score >= 1001 && s[0].score <= 1003 && s[0].won); assert.match(await f().evaluate(() => document.querySelector('.falta').textContent), /Choripán/); assert.deepEqual(P.errores, []); await P.context().close();
});
test('la carta se dibuja; con teclado y mouse se juega y se pausa; el torneo termina', async () => {
  const { P, f } = await entrar('ad2'); await f().evaluate(() => { BG.save('best', { noches: 7015 }); showMenu(); }); await esperar(300); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /7 de 20/); for (let z = 0; z < 4; z++) { await f().evaluate(z => verCarta(z), z); await esperar(150); } assert.ok(await f().evaluate(() => document.querySelector('.carta').getBoundingClientRect().width > 200)); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /La bailanta/);
  await f().evaluate(() => { BG.ui.hide(); start({ k: 6 }); G.sale = 1e9; G.cosas = []; G.torre = [{ k: 'qu', ok: false }]; }); await f().focus('body'); const a = await f().evaluate(() => G.x); await P.keyboard.down('ArrowRight'); await esperar(250); await P.keyboard.up('ArrowRight'); assert.ok(await f().evaluate(() => G.x) > a + 10); await P.keyboard.press('Space'); await esperar(80); assert.equal(await f().evaluate(() => G.comidos), 1);
  await P.keyboard.press('KeyP'); await esperar(200); const t0 = await f().evaluate(() => G.t); await esperar(300); assert.equal(await f().evaluate(() => G.t), t0, 'en pausa no corre');
  await f().evaluate(() => { BG.ui.hide(); BG.start(); start({ k: 4 }); G.pts = 900; G.t = G.L.s - .2; }); await f().waitForSelector('.estrellas', { timeout: 8000 }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /CAMPEÓN/); assert.deepEqual(P.errores, []); await P.context().close();
});
test('perder sin noches no manda nada; Clásico, Contrarreloj y Picante guardan como siempre y pagan', async () => {
  const { P, f, puntajes } = await entrar('ad3'), fin = () => f().waitForFunction(() => BG.ui.open && state === 'over', null, { timeout: 15000 }), va = m => f().evaluate(m => { BG.ui.hide(); start(m); }, m), saldo = () => P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0));
  await va({ k: 0 }); await f().evaluate(() => { G.vidas = 1; G.cosas.push({ k: 'bas', e: 'lata', x: G.x, y: 400, vx: 0, vy: 200, r: 0, w: 0 }); }); await fin(); assert.equal((await puntajes()).length, 0); await f().evaluate(() => { BG.save('best', { default: 1000, tiempo: 2500, picante: 500 }); showMenu(); }); const m = await f().evaluate(() => document.querySelector('.bg-card').textContent); assert.match(m, /1\.000/); assert.match(m, /2\.500/); const s0 = await saldo();
  const pierde = p => f().evaluate(p => { G.pts = p; G.sube = 1e9; G.sale = 1e9; G.cosas = []; G.vidas = 1; G.hambre = .01; }, p);
  await va({ m: 'default' }); await esperar(100); await pierde(5000); await fin(); let s = await puntajes(); assert.equal(s.length, 1); assert.equal(s[0].mode || 'default', 'default'); assert.equal(s[0].score, 5000); await esperar(600); assert.ok(await saldo() > s0, 'paga la partida');
  await va({ m: 'picante' }); await esperar(100); await pierde(6000); await fin(); await va({ m: 'tiempo' }); await esperar(100); await f().evaluate(() => { G.pts = 900; G.sube = 1e9; G.cosas = []; G.queda = .05; }); await fin(); s = await puntajes(); assert.deepEqual(s.map(q => q.mode || 'default'), ['default', 'picante', 'tiempo']); assert.equal(s[2].score, 900); assert.deepEqual(P.errores, []); await P.context().close();
});
