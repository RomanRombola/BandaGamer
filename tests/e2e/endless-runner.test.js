// V51 · Endless Runner en el visor: botones, tocar y deslizar, una página entera, la historieta, récords de siempre y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
async function entrar(n) {
  const P = await nav.pagina(n); await P.setViewportSize({ width: 390, height: 844 }); await P.goto(`${nav.base}pages/juego.html?id=game-015&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-5\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const dedo = (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x / 460, clientY: r.top + r.height * y / 785, bubbles: true })); }, [t, id, x, y]);
  return { P, f, dedo, puntajes: () => P.evaluate(() => window.__s), vacio: () => f().evaluate(() => { for (const c of G.M.col) { c.o = []; c.g = '#'; } }) };
}
const AGA = [98, 718], SAL = [324, 718];
test('botones, tocar y deslizar; una página entera da estrellas y un solo puntaje', async () => {
  const { P, f, dedo, puntajes, vacio } = await entrar('er1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48 || b.scrollWidth > b.clientWidth + 1; }).length), 0);
  await f().click('.nv[data-k="0"]'); await esperar(200); assert.ok(await f().evaluate(() => BOT.every(b => Math.min(b.w, b.h) * view.canvas.getBoundingClientRect().width / W >= 48)), 'botones de 48 px'); await vacio(); const S = k => f().evaluate(k => G.S[k], k), piso = () => f().waitForFunction(() => G.S.suelo, null, { timeout: 4000 });
  await dedo('pointerdown', 1, ...SAL); await esperar(150); assert.ok(await S('h') > 10, 'salta'); await dedo('pointerup', 1, ...SAL); await piso(); await dedo('pointerdown', 1, ...AGA); await esperar(120); assert.equal(await S('agacha'), true); await dedo('pointerup', 1, ...AGA); await esperar(120); assert.equal(await S('agacha'), false);
  await dedo('pointerdown', 2, 300, 300); await esperar(120); assert.ok(await S('h') > 10, 'tocar la escena salta'); await dedo('pointerup', 2, 300, 300); await piso(); await dedo('pointerdown', 3, 300, 300); await dedo('pointermove', 3, 300, 390); await esperar(80); assert.ok(await f().evaluate(() => toca.aga && !toca.sal), 'deslizar agacha'); await dedo('pointerup', 3, 300, 390); assert.equal(await f().evaluate(() => toca.aga), false); await piso();
  await dedo('pointerdown', 4, ...AGA); await dedo('pointerdown', 5, ...SAL); await esperar(60); assert.ok(await f().evaluate(() => toca.aga && toca.sal), 'los dos dedos a la vez'); await dedo('pointerup', 4, ...AGA); await dedo('pointerup', 5, ...SAL);
  await f().evaluate(() => { BG.ui.hide(); start({ k: 0 }); const B = { semilla: 1 }, p = G.paso; G.paso = d => { for (let i = 0; i < 4; i++) p(d, ER.bot(G, B, d)); }; }); await f().waitForSelector('.estrellas', { timeout: 45000 }); const s = await puntajes(); assert.equal(s.length, 1); assert.equal(s[0].mode, 'historia'); assert.ok(s[0].score >= 1001 && s[0].score <= 1003 && s[0].won); assert.match(await f().evaluate(() => document.querySelector('.falta').textContent), /Se escapó/); assert.deepEqual(P.errores, []); await P.context().close();
});
test('la historieta se dibuja, y con teclado se juega y se pausa', async () => {
  const { P, f, vacio } = await entrar('er2'); await f().evaluate(() => { BG.save('best', { historia: 7015 }); showMenu(); }); await esperar(300); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /7 de 20 cuadritos/); for (let z = 0; z < 4; z++) { await f().evaluate(z => verTira(z), z); await esperar(150); } assert.ok(await f().evaluate(() => document.querySelector('.tira').getBoundingClientRect().width > 200)); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /La montaña/);
  await f().evaluate(() => { BG.ui.hide(); start({ k: 6 }); }); await vacio(); await f().focus('body'); await P.keyboard.press('Space', { delay: 120 }); assert.ok(await f().evaluate(() => G.S.h > 5)); await f().waitForFunction(() => G.S.suelo); await P.keyboard.down('ArrowDown'); await esperar(100); assert.equal(await f().evaluate(() => G.S.agacha), true); await P.keyboard.up('ArrowDown');
  await P.keyboard.press('KeyP'); await esperar(200); const t0 = await f().evaluate(() => G.S.t); await esperar(300); assert.equal(await f().evaluate(() => G.S.t), t0, 'en pausa no corre'); assert.deepEqual(P.errores, []); await P.context().close();
});
test('perder sin páginas no manda nada; Clásico, Turbo y Contrarreloj guardan como siempre y pagan', async () => {
  const { P, f, puntajes } = await entrar('er3'), fin = () => f().waitForFunction(() => BG.ui.open && state === 'over', null, { timeout: 15000 }), va = m => f().evaluate(m => { BG.ui.hide(); start(m); }, m), saldo = () => P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0));
  await va({ k: 0 }); await f().evaluate(() => { G.S.vidas = 1; for (const c of G.M.col) c.g = '.'; }); await fin(); assert.equal((await puntajes()).length, 0); await f().evaluate(() => { BG.save('best', { default: 1000, turbo: 2500, sprint: 500 }); showMenu(); }); const m = await f().evaluate(() => document.querySelector('.bg-card').textContent); assert.match(m, /1\.000/); assert.match(m, /2\.500/); const s0 = await saldo();
  const pierde = p => f().evaluate(p => { G.score = p; G.obs.push({ type: 'food', x: 230, w: 46, h: 48, n: 1, s: .2 }); }, p);
  await va({ m: 'default' }); await esperar(100); await pierde(5000); await fin(); let s = await puntajes(); assert.equal(s.length, 1); assert.equal(s[0].mode || 'default', 'default'); assert.ok(s[0].score >= 5000 && s[0].score < 5100); await esperar(600); assert.ok(await saldo() > s0, 'paga la partida');
  await va({ m: 'turbo' }); await esperar(100); await pierde(6000); await fin(); await va({ m: 'sprint' }); await esperar(100); await f().evaluate(() => { G.score = 900; G.timeLeft = .05; }); await fin(); s = await puntajes(); assert.deepEqual(s.map(q => q.mode || 'default'), ['default', 'turbo', 'sprint']); assert.ok(s[2].score >= 900 && s[2].score < 1000); assert.deepEqual(P.errores, []); await P.context().close();
});
