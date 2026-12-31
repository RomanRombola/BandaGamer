// V39 · Nonograma en el visor: tocar, arrastrar, cruz, deshacer, pista, lupa, seguir donde quedó, pared, Clásico y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const entrar = async quien => {
  const P = await nav.pagina(quien); await P.goto(`${nav.base}pages/juego.html?id=game-041&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-27\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const dedo = (tipo, id, x, y) => f().evaluate(([tipo, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', button: 0, clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true })); }, [tipo, id, x, y]);
  const trazo = async (a, b = a) => { const [p, q] = await f().evaluate(([a, b]) => [centro(a), centro(b)], [a, b]); await dedo('pointerdown', 3, ...p); if (a !== b) await dedo('pointermove', 3, ...q); await dedo('pointerup', 3, ...q); }, boton = async k => { const b = await f().evaluate(k => BOT().find(q => q.k === k), k); await dedo('pointerdown', 4, b.x + b.w / 2, b.y + 30); await dedo('pointerup', 4, b.x + b.w / 2, b.y + 30); };
  return { P, f, dedo, trazo, boton, puntajes: () => P.evaluate(() => window.__s) };
};

test('el taller: arrastrar, cruz, deshacer, pista, seguir donde quedó, pared y un solo puntaje', async () => {
  const { P, f, trazo, boton, puntajes } = await entrar('no1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().evaluate(() => { BG.ui.hide(); start({ z: 1, n: 0 }); }); assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return BOT().length === 6 && BOT().every(b => b.w * k >= 48 && b.h * k >= 48); }), 'botones de 48 px');
  await f().evaluate(() => start({ z: 0, n: 0 })); await trazo(5, 9); assert.deepEqual(await f().evaluate(() => [G.C.slice(5, 10), G.hecho.f1]), [[1, 1, 1, 1, 1], true]); await boton(-1); await trazo(0); assert.equal(await f().evaluate(() => G.C[0]), -1); await boton('des'); assert.equal(await f().evaluate(() => G.C[0]), 0);
  await boton('pista'); assert.ok(await f().evaluate(() => pista && dice.s.length > 10 && G.pistas === 1));
  await f().evaluate(() => { cerrar(); showMenu(); }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /Seguir donde dejé/); await esperar(300); await f().evaluate(() => [...document.querySelectorAll('.bg-btn')].find(b => /Seguir donde/.test(b.textContent)).click()); assert.deepEqual(await f().evaluate(() => [state, G.C.slice(5, 10), G.pistas]), ['play', [1, 1, 1, 1, 1], 1]);
  await f().evaluate(() => { let n = 0; while (!G.fin && n++ < 99) NM.bot(G); }); await f().waitForSelector('.obra', { timeout: 8000 }); assert.match(await f().evaluate(() => document.querySelector('.obra').textContent), /Corazón/); const p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].won, p[0].order], ['taller', 1002, true, 'desc'], 'dos estrellas por la pista'); assert.equal(await f().evaluate(() => curso()), null, 'terminada no queda por la mitad');
  await f().evaluate(() => pared()); assert.deepEqual(await f().evaluate(() => [document.querySelectorAll('.cuadro').length, document.querySelectorAll('.cuadro:not(.no)').length]), [20, 1]); await f().click('.cuadro[data-k="6"]'); assert.doesNotMatch(await f().evaluate(() => document.querySelector('.dato').textContent), /Pez/, 'no cuenta el dibujo antes de tiempo');
  // en otro celu el avance sale del récord
  assert.deepEqual(await f().evaluate(() => { BG.save('taller', {}); BG.save('best', { taller: 7018 }); return [hechos(), puntaje()]; }), [7, 7018]); assert.deepEqual(P.errores, []); await P.context().close();
});
test('mural en partes, y el Clásico con lupa guarda el tiempo como siempre', async () => {
  const { P, f, dedo, trazo, puntajes } = await entrar('no2'); await f().evaluate(() => { BG.save('best', { n10: 90 }); clasico(); }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /1:30/, 'el récord viejo sigue');
  await f().evaluate(() => { BG.ui.hide(); start({ z: 0, n: 4 }); let n = 0; while (!G.espera && n++ < 99) NM.bot(G); }); await f().waitForFunction(() => G.parte === 1 && !G.espera, null, { timeout: 5000 }); assert.equal(await f().evaluate(() => curso().parte), 1, 'el mural se guarda por partes');
  await f().evaluate(() => { BG.ui.hide(); start({ clas: 15 }); }); assert.deepEqual(await f().evaluate(() => [G.w, G.h, curso().m.z]), [15, 15, 0], 'abrir otro no borra lo guardado hasta jugar');
  const [a, b] = await f().evaluate(() => [centro(112), centro(129)]); await dedo('pointerdown', 7, ...a); await f().waitForFunction(() => dedo && dedo.fino); await dedo('pointermove', 7, ...b); await dedo('pointerup', 7, ...b); assert.deepEqual(await f().evaluate(() => [G.C[112], G.C[129]]), [0, 1], 'con la lupa se elige la casilla justa');
  await trazo(0, 4); assert.equal(await f().evaluate(() => G.C.filter(c => c === 1).length), 6);
  await f().evaluate(() => { start({ clas: 5 }); let n = 0; while (!G.fin && n++ < 99) NM.bot(G); G.t = 41.2; }); await f().waitForFunction(() => /0:42/.test(document.body.textContent) && /TERMINADO/.test(document.body.textContent), null, { timeout: 8000 }); const p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].order, p[0].won], ['n5', 42, 'asc', true]); assert.deepEqual(P.errores, []); await P.context().close();
});
