// V40 · Sudoku en el visor: escribir, lápiz, número fijo, pista en dos toques, guardado (también el viejo), hoja del día, Clásico y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const entrar = async quien => {
  const P = await nav.pagina(quien); await P.goto(`${nav.base}pages/juego.html?id=game-049&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-35\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const dedo = (tipo, id, x, y) => f().evaluate(([tipo, id, x, y]) => { const r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', button: 0, clientX: r.left + r.width * x / W, clientY: r.top + r.height * y / H, bubbles: true })); }, [tipo, id, x, y]);
  const casilla = async i => { const [x, y] = await f().evaluate(i => centro(i), i); await dedo('pointerdown', 3, x, y); await dedo('pointerup', 3, x, y); }, baja = async k => { const b = await f().evaluate(k => BOT().find(q => q.k === k), k); await dedo('pointerdown', 4, b.x + b.w / 2, b.y + 30); return b; }, boton = async k => { const b = await baja(k); await dedo('pointerup', 4, b.x + b.w / 2, b.y + 30); };
  const toca = async re => { await esperar(300); await f().evaluate(s => [...document.querySelectorAll('.bg-btn')].find(b => new RegExp(s).test(b.textContent)).click(), re); };
  return { P, f, dedo, casilla, baja, boton, toca, puntajes: () => P.evaluate(() => window.__s), ganar: () => f().evaluate(() => { let n = 0; while (!G.fin && n++ < 400) SK.bot(G); }) };
};

test('el cuaderno: escribir, lápiz, número fijo, pista, seguir donde quedó y un solo puntaje', async () => {
  const { P, f, dedo, casilla, baja, boton, toca, puntajes, ganar } = await entrar('su1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'la segunda empieza cerrada'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().evaluate(() => { BG.save('cuaderno', { 0: 3, 1: 3, 2: 3, 3: 3 }); BG.ui.hide(); start({ z: 0, n: 4 }); }); assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return BOT().length === 14 && BOT().every(b => b.w * k >= 48 && b.h * k >= 48); }), 'botones de 48 px');
  const v = await f().evaluate(() => G.C.map((c, i) => i).filter(i => !G.C[i])), sol = await f().evaluate(() => G.sol); await casilla(v[0]); await boton(sol[v[0]]); assert.equal(await f().evaluate(i => G.C[i], v[0]), sol[v[0]]);
  await boton('lapiz'); await casilla(v[1]); await boton(sol[v[1]]); assert.deepEqual(await f().evaluate(i => [G.C[i], G.M[i]], v[1]), [0, 1 << sol[v[1]]]); await boton('atras'); assert.equal(await f().evaluate(i => G.M[i], v[1]), 0); await boton('lapiz');
  // apretar largo deja fijo el número: después alcanza con tocar las casillas
  const d = await f().evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 9].find(d => G.falta(d) > 2)), L = v.filter(i => sol[i] === d && i !== v[0]); const b = await baja(d); await f().waitForFunction(() => fijo > 0); await dedo('pointerup', 4, b.x + b.w / 2, b.y + 30); assert.equal(await f().evaluate(() => fijo), d); await casilla(L[0]); await casilla(L[1]); assert.deepEqual(await f().evaluate(l => l.map(i => G.C[i]), L.slice(0, 2)), [d, d]); await boton(d); assert.equal(await f().evaluate(() => fijo), 0);
  // la pista explica primero y escribe después
  const n = await f().evaluate(() => G.C.filter(Boolean).length); await boton('pista'); assert.deepEqual(await f().evaluate(() => [G.C.filter(Boolean).length, !!pista, G.pistas, dice.s.length > 10]), [n, true, 1, true]); await boton('pista'); assert.deepEqual(await f().evaluate(() => [G.C.filter(Boolean).length, pista, G.pistas]), [n + 1, null, 1]);
  const antes = await f().evaluate(() => { cerrar(); showMenu(); return G.C.join(); }); await toca('Seguir donde'); assert.deepEqual(await f().evaluate(() => [state, G.C.join(), G.pistas]), ['play', antes, 1]);
  await ganar(); await f().waitForSelector('.nota', { timeout: 8000 }); assert.equal(await f().evaluate(() => document.querySelector('.nota').textContent), '8'); const p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].score, p[0].won, p[0].order], ['cuaderno', 5014, true, 'desc'], 'dos estrellas por la pista'); assert.equal(await f().evaluate(() => curso()), null);
  // en otro celu el avance sale del récord
  assert.deepEqual(await f().evaluate(() => { BG.save('cuaderno', {}); BG.save('best', { cuaderno: 7018 }); return [hechos(), puntaje()]; }), [7, 7018]); assert.deepEqual(P.errores, []); await P.context().close();
});
test('hoja del día: una sola vez, con calendario y racha', async () => {
  const { P, f, toca, puntajes, ganar } = await entrar('su2'); await f().evaluate(() => { const a = new Date(); a.setDate(a.getDate() - 1); BG.save('dias', { [clave2(a)]: 2 }); showMenu(); }); await toca('Hoja del día'); assert.equal(await f().evaluate(() => document.querySelectorAll('.dias .hoy').length), 1); await toca('Hacer la de hoy');
  assert.deepEqual(await f().evaluate(() => [state, modo.dia === hoy(), G.sol.join() === SK.crear({ dia: dow(hoy()), semilla: +hoy().replace(/-/g, '') }).sol.join()]), ['play', true, true]); await ganar(); await f().waitForSelector('.nota', { timeout: 8000 }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /Racha: 2 días/); let p = await puntajes(); assert.deepEqual([p.length, p[0].mode, p[0].score, p[0].order], [1, 'dia', 2, 'desc']);
  await toca('CALENDARIO'); assert.deepEqual(await f().evaluate(() => [document.querySelector('.dias .hoy').textContent, [...document.querySelectorAll('.bg-btn')].some(b => /Hacer la de hoy/.test(b.textContent))]), ['✓', false], 'hoy ya no se repite'); assert.deepEqual(P.errores, []); await P.context().close();
});
test('Clásico: sigue la partida de la versión anterior, guarda el tiempo y a los tres borrones termina', async () => {
  const { P, f, toca, puntajes, ganar } = await entrar('su3'); await f().evaluate(() => { const H = SK.crear({ clasico: 'medio', semilla: 3 }), i = H.dado.indexOf(0), v = H.dado.slice(); v[i] = H.sol[i]; window.__i = i; BG.save('best', { medio: 600 }); BG.save('curso', null); BG.save('game', { lv: 'medio', puzzle: H.dado, solution: H.sol, vals: v, notes: Array(81).fill(0), errors: 1, hints: 2, elapsed: 65 }); showMenu(); });
  assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /Clásico Medio · 1:05/); await toca('Seguir donde'); assert.deepEqual(await f().evaluate(() => [G.C[__i] === G.sol[__i], G.borrones, G.pistas, Math.floor(G.t)]), [true, 1, 1, 65]);
  await f().evaluate(() => { SK.bot(G); guardar(); clasico(); }); assert.match(await f().evaluate(() => document.querySelector('.bg-card').textContent), /10:00/, 'el récord viejo sigue'); await f().evaluate(() => { BG.ui.hide(); start(curso().m); }); await ganar(); await f().waitForFunction(() => /RESUELTO/.test(document.body.textContent), null, { timeout: 8000 }); let p = await puntajes(); assert.equal(p.length, 1); assert.deepEqual([p[0].mode, p[0].order, p[0].won, p[0].score >= 65 && p[0].score < 90], ['medio', 'asc', true, true]);
  await f().evaluate(() => { BG.ui.hide(); start({ clas: 'facil' }); const i = G.dado.indexOf(0); for (let k = 0; k < 3; k++) { G.poner(i, G.sol[i] % 9 + 1); G.borrar(i); } }); await f().waitForFunction(() => /TRES BORRONES/.test(document.body.textContent), null, { timeout: 8000 }); assert.equal((await puntajes()).length, 1, 'perder no manda tiempo'); assert.deepEqual(P.errores, []); await P.context().close();
});
