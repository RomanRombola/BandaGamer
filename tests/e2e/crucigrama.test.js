// V41 · Crucigrama en el visor: teclado propio, cambio de sentido, ayudas, guardado, titular, tapas, edición del día, Clásico y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const entrar = async quien => {
  const P = await nav.pagina(quien); await P.goto(`${nav.base}pages/juego.html?id=game-043&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-29\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const dedo = (x, y) => f().evaluate(([x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, pointerType: 'touch', button: 0, clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true })); }, [x, y]);
  const casilla = async i => { const [x, y] = await f().evaluate(i => xy(i).map(v => v + Q.cs / 2), i); await dedo(x, y); }, boton = async k => { const b = await f().evaluate(k => BOT().find(q => q.k === k), k); await dedo(b.x + b.w / 2, b.y + b.h / 2); };
  const toca = async re => { await esperar(300); await f().evaluate(s => [...document.querySelectorAll('.bg-btn')].find(b => new RegExp(s).test(b.textContent)).click(), re); };
  return { P, f, casilla, boton, toca, puntajes: () => P.evaluate(() => window.__s), ganar: () => f().evaluate(() => { let n = 0; while (!G.fin && n++ < 900) CR.bot(G); }) };
};

test('el diario: escribir con el teclado, ayudas, seguir donde quedó, titular y un solo puntaje', async () => {
  const { P, f, casilla, boton, toca, puntajes, ganar } = await entrar('cr1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().evaluate(() => { BG.save('diario', { 0: 3, 1: 3, 2: 3, 3: 3 }); BG.ui.hide(); start({ z: 0, n: 4 }); }); assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return BOT().length === 32 && BOT().every(b => b.h * k >= 44 && (b.k.length > 1 ? b.w * k >= 48 : b.w * k >= 32)); }), 'teclas del tamaño de un teclado de celu');
  const p = await f().evaluate(() => { const i = G.sol.findIndex((c, i) => c && G.en(i).length > 1); return { i, a: G.en(i) }; }); await casilla(p.i); const k = await f().evaluate(() => G.k); await casilla(p.i); assert.notEqual(await f().evaluate(() => G.k), k, 'otro toque cambia de sentido');
  await boton('sig'); const w = await f().evaluate(() => ({ k: G.k, ...G.P[G.k] })); await boton(w.w[0]); assert.deepEqual(await f().evaluate(() => [G.C[G.P[G.k].cel[0]], G.sel === G.P[G.k].cel[1]]), [w.w[0], true]); await boton('borrar'); assert.equal(await f().evaluate(i => G.C[i], w.cel[0]), ''); for (const c of w.w) await boton(c); assert.equal(await f().evaluate(k => G.lista[k], w.k), true, 'queda impresa');
  // ayudas
  await boton('ayuda'); await boton('letra'); assert.deepEqual(await f().evaluate(() => [G.ayudas, ayuda, G.t >= 20, G.dada.filter(Boolean).length]), [1, false, true, 1]); const mal = await f().evaluate(() => G.sol[G.sel] === 'X' ? 'Z' : 'X'); await boton(mal); await boton('ayuda'); await boton('revisar'); assert.equal(await f().evaluate(() => G.rev.filter(Boolean).length), 1);
  await boton('lista'); await f().waitForSelector('.pistas button.aca'); assert.deepEqual(await f().evaluate(() => [document.querySelectorAll('.pistas button').length === G.P.length, document.querySelectorAll('.pistas .ok').length > 0]), [true, true]); await f().evaluate(() => document.querySelectorAll('.pistas button')[2].click()); assert.deepEqual(await f().evaluate(() => [G.k, BG.ui.open]), [2, false]);
  const antes = await f().evaluate(() => { cerrar(); showMenu(); return G.C.join(); }); await toca('Seguir donde'); assert.deepEqual(await f().evaluate(() => [state, G.C.join(), G.ayudas]), ['play', antes, 1]);
  await ganar(); await f().waitForSelector('.tapa canvas', { timeout: 9000 }); const s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won, s[0].order], ['diario', 5014, true, 'desc'], 'dos estrellas por pedir una letra'); assert.equal(await f().evaluate(() => curso()), null);
  await f().evaluate(() => showMenu()); await toca('Tus tapas'); await f().click('.cuadro[data-k="4"]'); assert.match(await f().evaluate(() => document.querySelector('.dato').textContent), /La MILANESA más grande/); await f().click('.cuadro[data-k="9"]'); assert.match(await f().evaluate(() => document.querySelector('.dato').textContent), /sorpresa/);
  assert.deepEqual(await f().evaluate(() => { BG.save('diario', {}); BG.save('best', { diario: 7018 }); return [hechos(), puntaje()]; }), [7, 7018], 'en otro celu el avance sale del récord'); assert.deepEqual(P.errores, []); await P.context().close();
});
test('edición del día: una sola vez, con calendario y racha', async () => {
  const { P, f, toca, puntajes, ganar } = await entrar('cr2'); await f().evaluate(() => { const a = new Date(); a.setDate(a.getDate() - 1); BG.save('dias', { [clave2(a)]: 2 }); showMenu(); }); await toca('Edición del día'); assert.equal(await f().evaluate(() => document.querySelectorAll('.dias .hoy').length), 1); await toca('Abrir la de hoy');
  assert.deepEqual(await f().evaluate(() => [state, modo.dia === hoy(), G.sol.join() === CR.crear({ dia: 1, semilla: +hoy().replace(/-/g, '') }).sol.join()]), ['play', true, true]); await ganar(); await f().waitForSelector('.tapa canvas', { timeout: 9000 }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /Racha: 2 días/); const p = await puntajes(); assert.deepEqual([p.length, p[0].mode, p[0].score, p[0].order], [1, 'dia', 2, 'desc']);
  await toca('CALENDARIO'); assert.deepEqual(await f().evaluate(() => [document.querySelector('.dias .hoy').textContent, [...document.querySelectorAll('.bg-btn')].some(b => /Abrir la de hoy/.test(b.textContent))]), ['✓', false], 'hoy ya no se repite'); assert.deepEqual(P.errores, []); await P.context().close();
});
test('Clásico: teclado de la compu, récord de antes y tiempo', async () => {
  const { P, f, toca, puntajes, ganar } = await entrar('cr3'); await f().evaluate(() => { BG.save('best', { default: 300 }); showMenu(); }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /Récord 5:00/, 'el récord viejo sigue'); await toca('Clásico');
  const w = await f().evaluate(() => G.P[G.k].w); await f().evaluate(w => { const t = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k, bubbles: true, cancelable: true })); for (const c of w) t(c.toLowerCase()); }, w); assert.deepEqual(await f().evaluate(() => [G.lista[0], BG.paused]), [true, false], 'la P escribe, no pausa');
  await ganar(); await f().waitForSelector('.tapa canvas', { timeout: 9000 }); const p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].order, p[0].won, p[0].score < 60, !p[0].mode || p[0].mode === 'default'], ['asc', true, true, true]); assert.deepEqual(P.errores, []); await P.context().close();
});
