// V48 · Enjambre Estelar en el visor: arrastrar, sapo, un nivel entero, galpón, récords de siempre y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
async function entrar(n) {
  const P = await nav.pagina(n); await P.setViewportSize({ width: 390, height: 844 }); await P.goto(`${nav.base}pages/juego.html?id=game-037&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-23/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  return { P, f, puntajes: () => P.evaluate(() => window.__s), dedo: (t, id, x, y) => f().evaluate(([t, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + r.width * x / 460, clientY: r.top + r.height * y / 785, bubbles: true })); }, [t, id, x, y]) };
}
test('se arrastra desde cualquier lado, el sapo va con otro dedo, y el nivel da estrellas, vales y un solo puntaje', async () => {
  const { P, f, puntajes, dedo } = await entrar('en1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el segundo empieza cerrado');
  assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48 || b.scrollWidth > b.clientWidth + 1; }).length), 0);
  await f().click('.nv[data-k="0"]'); await esperar(300); assert.equal(await f().evaluate(() => state), 'play'); assert.ok(await f().evaluate(() => SAPO.r * 2 * view.canvas.getBoundingClientRect().width / W >= 48), 'sapo de 48 px');
  await f().evaluate(() => { G.inv = 999; }); const x0 = await f().evaluate(() => G.x); await dedo('pointerdown', 5, 120, 300); await esperar(150); assert.ok(Math.abs(await f().evaluate(() => G.x) - x0) < 1, 'apoyar no mueve'); await dedo('pointermove', 5, 200, 300); await esperar(600); assert.ok(Math.abs(await f().evaluate(() => G.x) - x0 - 108) < 2, 'arrastrar mueve');
  await f().waitForFunction(() => G.bichos.some(e => e.espera <= 0 && e.y > 40), null, { timeout: 8000 }); await f().evaluate(() => { G.gana = G.lleno; }); await dedo('pointerdown', 6, 400, 741); await esperar(60); assert.ok(await f().evaluate(() => G.gana < 8 && !!dedo), 'el sapo no suelta la carretilla'); await dedo('pointerup', 6, 400, 741); await dedo('pointerup', 5, 200, 300);
  // termina solo con el piloto
  await f().evaluate(() => { const B = {}; const paso = G.paso; G.paso = dt => { EN.bot(G, B, dt); for (let i = 0; i < 4; i++) paso(dt); G.golpes = 0; G.perdidas = 0; G.vida = 3; }; }); await f().waitForSelector('.estrellas', { timeout: 40000 }); let s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['huerta', 1003, true]);
  await f().evaluate(() => verGalpon()); assert.equal(await f().evaluate(() => document.querySelector('.vales').textContent), 'Vales: 4'); await esperar(300); await f().click('.mej button[data-m="botas"]'); assert.deepEqual(await f().evaluate(() => [galpon().botas, document.querySelector('.vales').textContent]), [1, 'Vales: 2']); await f().evaluate(() => { BG.ui.hide(); start({ z: 0, n: 1 }); }); assert.equal(await f().evaluate(() => G.vidaMax), 4);
  assert.deepEqual(await f().evaluate(() => { BG.save('huerta', {}); BG.save('best', { huerta: 4009 }); const a = [hechos(), puntaje(), vales()]; BG.save('galpon', { chorro: 4, botas: 4 }); return [...a, galpon().chorro]; }), [4, 4009, 13, 0]); assert.deepEqual(P.errores, []); await P.context().close();
});
test('perder sin niveles no manda nada; Plaga, Enjambre e Invasores guardan su récord, y el de antes sigue', async () => {
  const { P, f, puntajes, dedo } = await entrar('en2'); await f().evaluate(() => { BG.ui.hide(); start({ z: 0, n: 0 }); G.huerta.fill(0); }); await f().waitForFunction(() => BG.ui.open && state === 'over', null, { timeout: 8000 }); assert.equal((await puntajes()).length, 0);
  await f().evaluate(() => { BG.save('best', { default: 12340, inv: 2100 }); showMenu(); }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /12\.340[^]*2\.100/);
  await f().evaluate(() => { BG.ui.hide(); start({ inf: true }); }); await esperar(300); await f().evaluate(() => { G.puntos = 740; BG.game.onMenu(); BG.game.onMenu(); }); await esperar(300); let s = await puntajes(); assert.deepEqual(s.map(x => [x.mode, x.score]), [['plaga', 740]], 'salir cuenta una vez');
  const saldo = () => P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0)); await esperar(600);
  for (const [viejo, modo, pts] of [['enjambre', 'default', 13000], ['inv', 'inv', 2500]]) { const m = await saldo(); await f().evaluate(v => { BG.ui.hide(); start({ viejo: v }); }, viejo); await dedo('pointerdown', 9, 200, 740); await esperar(200); assert.ok(await f().evaluate(() => G.tira && G.tiros.length > 0), 'dispara mientras tocás'); await dedo('pointerup', 9, 200, 740); await f().evaluate(p => { G.puntos = p; G.vidas = 0; G.vivo = false; }, pts); await f().waitForFunction(() => BG.ui.open && state === 'over', null, { timeout: 9000 }); await esperar(700); s = await puntajes(); assert.deepEqual([s.at(-1).mode || 'default', s.at(-1).score], [modo, pts]); assert.ok(await saldo() > m, 'paga la partida'); }
  assert.equal(s.length, 3); assert.deepEqual(P.errores, []); await P.context().close();
});
test('pausa, volver al menú y teclado', async () => {
  const { P, f } = await entrar('en3'); await f().evaluate(() => { BG.ui.hide(); start({ z: 0, n: 0 }); G.inv = 999; }); await f().focus('body'); const x = await f().evaluate(() => G.x); await P.keyboard.down('ArrowRight'); await esperar(400); await P.keyboard.up('ArrowRight'); assert.ok(await f().evaluate(() => G.x) > x + 40); await f().evaluate(() => { G.gana = G.lleno; G.bichos[0] ? 0 : G.caen.push({ i: 0, x: 60, y: 100, vy: 0, t: 0 }); }); await f().waitForFunction(() => G.bichos.some(e => e.espera <= 0 && e.y > 40), null, { timeout: 8000 }); await P.keyboard.press('Space'); await esperar(80); assert.ok(await f().evaluate(() => G.gana < 8));
  await P.keyboard.press('KeyP'); await esperar(200); const t0 = await f().evaluate(() => G.t); await esperar(300); assert.equal(await f().evaluate(() => G.t), t0, 'en pausa no corre'); assert.deepEqual(P.errores, []); await P.context().close();
});
