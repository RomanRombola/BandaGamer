// V46 · Salta Rana en el visor: tocar, deslizar y botones, un cruce entero, premio único, la orquesta, Sin parar y el Clásico con el récord de antes.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const entrar = async (quien, previo) => {
  const P = await nav.pagina(quien); await P.goto(`${nav.base}pages/juego.html?id=game-057&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-43\.html/ });
  if (previo) { await f().evaluate(previo); await P.reload(); await esperar(2500); }
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  await f().evaluate(() => { window.dedo1 = (n, x, y, id = 5) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true, cancelable: true })); }; window.boton = k => { const b = BOT().find(q => q.k === k); dedo1('pointerdown', b.x + b.w / 2, b.y + b.h / 2); dedo1('pointerup', b.x + b.w / 2, b.y + b.h / 2); }; });
  const toca = async re => { await esperar(300); await f().evaluate(s => [...document.querySelectorAll('.bg-btn')].find(b => new RegExp(s).test(b.textContent)).click(), re); }, texto = () => f().evaluate(() => document.querySelector('.bg-card').textContent);
  return { P, f, toca, texto, puntajes: () => P.evaluate(() => window.__s) };
};

test('un cruce entero con los botones: el músico, tres estrellas y un solo puntaje', async () => {
  const { P, f, toca, texto, puntajes } = await entrar('sr1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el segundo empieza cerrado'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 44 || b.scrollWidth > b.clientWidth + 1; }).length), 0);
  await toca('^A buscar'); await esperar(300); assert.equal(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return BOT().filter(b => b.h * k < 47.5 || b.w * k < 48).length; }), 0);
  // El bot piensa; los saltos salen de los botones del lienzo
  await f().evaluate(() => { const real = G, tapas = ['a', 'd', 'b', 'i'], b = SR.bot.crear(new Proxy(real, { get: (o, k) => k === 'saltar' ? d => { boton(tapas[d]); return o.r.h > 0; } : o[k], set: (o, k, v) => { o[k] = v; return true; } }), { pausa: .2 }); window.tic = setInterval(() => { if (G !== real || real.fin) { clearInterval(window.tic); return; } b(.016); }, 16); });
  await f().waitForFunction(() => G.fin, null, { timeout: 70000 }); await f().waitForFunction(() => BG.ui.open, null, { timeout: 6000 }); const q = await f().evaluate(() => [G.fin, G.tiene, G.estrellas()]); assert.deepEqual(q.slice(0, 2), ['gana', true]); assert.match(await texto(), /sapo común toca el bombo/i); const s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['gira', 1000 + q[2], true]);
  await toca('PRÓXIMO'); assert.equal(await f().evaluate(() => modo.k), 1); await f().evaluate(() => { BG.ui.hide(); BG.game.onMenu(); }); await toca('La orquesta'); assert.deepEqual(await f().evaluate(() => [document.querySelectorAll('.cuadro canvas').length, document.querySelectorAll('.cuadro.no').length]), [1, 19]); assert.deepEqual(P.errores, []); await P.context().close();
});
test('tocar va para adelante, deslizar va para ese lado, mantener apretado repite y el salto largo gasta una mosca', async () => {
  const { P, f, toca, texto, puntajes } = await entrar('sr2'); await f().evaluate(() => { BG.ui.hide(); start({ k: 0 }); }); const donde = () => f().evaluate(() => [G.r.x, G.r.f]), gesto = L => f().evaluate(async L => { dedo1('pointerdown', ...L[0]); for (const p of L.slice(1)) { dedo1('pointermove', ...p); await new Promise(r => setTimeout(r, 20)); } dedo1('pointerup', ...L[L.length - 1]); await new Promise(r => setTimeout(r, 260)); }, L);
  await gesto([[200, 300]]); assert.deepEqual(await donde(), [4.5, 1]); await gesto([[200, 300], [245, 304]]); assert.deepEqual(await donde(), [5.5, 1]); await gesto([[200, 300], [198, 350]]); assert.deepEqual(await donde(), [5.5, 0]); await gesto([[200, 300], [150, 300]]); assert.deepEqual(await donde(), [4.5, 0]);
  await f().evaluate(() => { G.F.slice(0, 5).forEach(l => { l.t = 'p'; l.o = []; l.arb = []; l.it = {}; }); G.F.slice(0, 5).forEach(l => { delete l.v; }); boton('largo'); }); await esperar(400); assert.deepEqual([await donde(), await f().evaluate(() => G.moscas)], [[4.5, 2], 0]); await f().evaluate(() => boton('largo')); await esperar(200); assert.deepEqual(await donde(), [4.5, 2], 'sin moscas no sale');
  await f().evaluate(async () => { const b = BOT()[0]; dedo1('pointerdown', b.x + 9, b.y + 9); await new Promise(r => setTimeout(r, 1100)); dedo1('pointerup', b.x + 9, b.y + 9); }); const x = (await donde())[0]; assert.ok(x <= 1.5); await esperar(500); assert.equal((await donde())[0], x, 'al soltar se queda');
  // Pausa: el tren y los autos frenan, y no queda ningún salto guardado
  await f().evaluate(() => BG.pause()); const a = await f().evaluate(() => G.t); await esperar(400); assert.equal(await f().evaluate(() => G.t), a); await toca('SEGUIR|CONTINUAR'); await esperar(200); assert.ok(await f().evaluate(() => G.t) > a);
  // Perder: no manda nada y deja reintentar
  await f().evaluate(() => { G.vidas = 1; G.quieta = 99; }); await f().waitForFunction(() => BG.ui.open, null, { timeout: 6000 }); assert.match(await texto(), /SE HIZO TARDE/); assert.equal((await puntajes()).length, 0); await toca('OTRA VEZ'); assert.deepEqual(await f().evaluate(() => [state, G.vidas]), ['play', 3]); assert.deepEqual(P.errores, []); await P.context().close();
});
test('el récord de antes sigue en el Clásico, y Sin parar guarda el suyo', async () => {
  const { P, f, toca, texto, puntajes } = await entrar('sr3', () => { BG.save('best', { default: 4200 }); }); assert.match(await texto(), /4\.200 puntos/); await toca('^Clásico'); await esperar(300); assert.deepEqual(await f().evaluate(() => [G.modo, G.C, BOT().length]), ['clasico', 13, 4]); await f().evaluate(() => { G.puntos = 5100; G.vidas = 1; G.reloj = .05; }); await f().waitForFunction(() => BG.ui.open, null, { timeout: 6000 }); assert.match(await texto(), /FIN DEL JUEGO/);
  let s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode || 'default', s[0].score], ['default', 5100]); await f().evaluate(() => { BG.ui.hide(); BG.game.onMenu(); }); await toca('^Sin parar'); await esperar(300); await f().evaluate(() => { G.puntos = 33; G.quieta = 99; }); await f().waitForFunction(() => BG.ui.open, null, { timeout: 6000 }); s = await puntajes(); assert.equal(s.length, 2); assert.deepEqual([s[1].mode, s[1].score], ['lejos', 33]); assert.deepEqual(await f().evaluate(() => BG.load('best')), { default: 5100, lejos: 33 }); assert.deepEqual(P.errores, []); await P.context().close();
});
