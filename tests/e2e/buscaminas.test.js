// V38 · Buscaminas en el visor: tocar, apretar largo, herramientas, arrastrar el tablero grande, museo, Clásico y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const entrar = async quien => {
  const P = await nav.pagina(quien); await P.goto(`${nav.base}pages/juego.html?id=game-018&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-8\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const dedo = (tipo, id, x, y) => f().evaluate(([tipo, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', button: 0, clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true })); }, [tipo, id, x, y]);
  const losa = async (i, ms = 40) => { const [x, y] = await f().evaluate(i => centro(i), i); await dedo('pointerdown', 3, x, y); await esperar(ms); await dedo('pointerup', 3, x, y); }, boton = async k => { const b = await f().evaluate(k => BOT().find(q => q.k === k), k); await dedo('pointerdown', 4, b.x + b.w / 2, b.y + 30); await dedo('pointerup', 4, b.x + b.w / 2, b.y + 30); };
  return { P, f, dedo, losa, boton, puntajes: () => P.evaluate(() => window.__s) };
};

test('la expedición: tocar, bandera, herramientas, reliquia al museo y un solo puntaje', async () => {
  const { P, f, losa, boton, puntajes } = await entrar('bu1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().evaluate(() => { BG.save('exped', { 0: 3, 1: 3 }); BG.ui.hide(); start({ z: 0, n: 2 }); }); await esperar(300); assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return BOT().every(b => b.w * k >= 48 && b.h * k >= 48); }), 'botones de 48 px');
  await losa(44); assert.equal(await f().evaluate(() => G.armado && G.C[44].abierta), true); const T = await f().evaluate(() => G.C.map((c, i) => i).filter(i => G.esTrampa(i)));
  await losa(T[0], 600); assert.deepEqual(await f().evaluate(i => [G.C[i].marca, G.vida], T[0]), [true, 3], 'apretar largo pone bandera'); await losa(T[0]); assert.equal(await f().evaluate(() => G.vida), 3, 'con bandera no se abre');
  await boton('bandera'); await losa(T[1]); assert.equal(await f().evaluate(i => G.C[i].marca, T[1]), true); await boton('pincel'); await losa(T[2]); assert.deepEqual(await f().evaluate(i => [G.pincel, G.C[i].marca, herr, G.vida], T[2]), [0, true, 'bandera', 3], 'el pincel vuelve a la herramienta de antes');
  await boton('pala'); await boton('guia'); assert.ok(await f().evaluate(() => pista && dice.s.length > 10 && G.guias === 1)); await losa(T[3]); assert.deepEqual(await f().evaluate(() => [G.vida, state]), [2, 'play'], 'pisar una trampa no corta');
  await f().evaluate(() => { let n = 0; while (!G.fin && n++ < 300) BM.bot(G); }); await f().waitForSelector('.hallazgo', { timeout: 6000 }); assert.match(await f().evaluate(() => document.querySelector('.hallazgo').textContent), /Ojo de Horus/); const p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].won, p[0].order], ['expedicion', 3008, true, 'desc'], 'dos estrellas por la trampa pisada');
  await f().evaluate(() => museo()); assert.deepEqual(await f().evaluate(() => [document.querySelectorAll('.pieza').length, document.querySelectorAll('.pieza:not(.no)').length]), [20, 3]); await f().click('.pieza[data-k="0"]'); assert.match(await f().evaluate(() => document.querySelector('.dato').textContent), /Escarabajo/);
  // en otro celu el avance sale del récord
  assert.deepEqual(await f().evaluate(() => { BG.save('exped', {}); BG.save('best', { expedicion: 7018 }); return [hechos(), puntaje()]; }), [7, 7018]); assert.deepEqual(P.errores, []); await P.context().close();
});
test('el Clásico: se arrastra, se acerca, y guarda el tiempo como siempre', async () => {
  const { P, f, dedo, losa, boton, puntajes } = await entrar('bu2'); await f().evaluate(() => { BG.save('best', { facil: 90 }); clasico(); }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /1:30/, 'el récord viejo sigue');
  await f().evaluate(() => { BG.ui.hide(); start({ clas: 'dificil' }); }); await esperar(200); assert.deepEqual(await f().evaluate(() => [G.W, G.H, C.zoom]), [16, 30, true]); assert.ok(await f().evaluate(() => C.s * view.canvas.getBoundingClientRect().width / W >= 30), 'losas cómodas');
  const y0 = await f().evaluate(() => C.y); await dedo('pointerdown', 7, 230, 500); for (const y of [460, 400, 340]) await dedo('pointermove', 7, 230, y); await dedo('pointerup', 7, 230, 340); assert.deepEqual(await f().evaluate(y => [Math.round(C.y - y), G.armado], y0), [-160, false], 'arrastrar mueve y no abre'); await boton('lupa'); assert.equal(await f().evaluate(() => Math.abs(C.s - C.min) < .01), true); await boton('lupa');
  await dedo('pointerdown', 8, 200, 400); await dedo('pointerdown', 9, 260, 400); await dedo('pointermove', 9, 300, 400); assert.ok(await f().evaluate(() => C.s > 45), 'dos dedos acercan'); await dedo('pointerup', 9, 300, 400); await dedo('pointerup', 8, 200, 400); assert.equal(await f().evaluate(() => G.armado), false);
  await f().evaluate(() => { start({ clas: 'facil' }); }); await losa(40); await f().evaluate(() => { let n = 0; while (!G.fin && n++ < 300) BM.bot(G); G.t = 41.2; }); await f().waitForFunction(() => /0:42/.test(document.body.textContent), null, { timeout: 6000 }); let p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].order, p[0].won], ['facil', 42, 'asc', true]);
  await f().evaluate(() => { BG.ui.hide(); start({ clas: 'facil' }); G.abrir(40); G.abrir(G.C.findIndex((c, i) => G.esTrampa(i))); }); await f().waitForFunction(() => /CASI, CASI/.test(document.body.textContent), null, { timeout: 6000 }); assert.equal((await puntajes()).length, 1, 'perder no manda tiempo'); assert.deepEqual(P.errores, []); await P.context().close();
});
