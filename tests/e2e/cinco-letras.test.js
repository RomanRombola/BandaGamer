// V42 · Cinco Letras en el visor: teclado, prensa, pista, guardado, afiches, palabra del día, Libre, estadísticas de antes y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const entrar = async quien => {
  const P = await nav.pagina(quien); await P.goto(`${nav.base}pages/juego.html?id=game-019&directo=1`); await esperar(2500); const f = () => P.frame({ url: /juego-local-9\.html/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  const boton = async k => { await f().evaluate(k => { const b = BOT().find(q => q.k === k), r = view.canvas.getBoundingClientRect(); view.canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, pointerType: 'touch', button: 0, clientX: r.left + r.width * (b.x + b.w / 2) / W, clientY: r.top + r.height * (b.y + b.h / 2) / H, bubbles: true })); }, k); };
  const palabra = async w => { await f().waitForFunction(() => !pasa); for (const c of w.toUpperCase()) await boton(c); await boton('enviar'); };
  const toca = async re => { await esperar(300); await f().evaluate(s => [...document.querySelectorAll('.bg-btn')].find(b => new RegExp(s).test(b.textContent)).click(), re); }, texto = () => f().evaluate(() => document.querySelector('.bg-card').textContent);
  return { P, f, boton, palabra, toca, texto, puntajes: () => P.evaluate(() => window.__s), pal: () => f().evaluate(() => G.pal) };
};

test('la imprenta: teclado, palabra que no existe, pista, seguir donde quedó, afiche y un solo puntaje', async () => {
  const { P, f, boton, palabra, toca, puntajes, pal } = await entrar('cl1'); await f().click('.nv[data-k="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el segundo empieza cerrado'); assert.equal(await f().evaluate(() => [...document.querySelectorAll('.nv, .bg-card .bg-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length), 0);
  await f().evaluate(() => { BG.save('taller', { 0: 3, 1: 3, 2: 3, 3: 3, 4: 3 }); BG.ui.hide(); start({ z: 1, n: 0 }); }); assert.ok(await f().evaluate(() => { const k = view.canvas.getBoundingClientRect().width / W; return BOT().length === 30 && BOT().every(b => b.h * k >= 44 && (b.k.length > 1 ? b.w * k >= 48 : b.w * k >= 32)); }), 'teclas del tamaño de un teclado de celu');
  const w = await pal(); await palabra('qqqqq'); assert.deepEqual(await f().evaluate(() => [G.usadas, G.cur, tiembla > 0]), [0, 'qqqqq', true]); for (let i = 0; i < 5; i++) await boton('borrar'); await palabra('mundo'); assert.deepEqual(await f().evaluate(() => [G.usadas, !!pasa]), [1, true]); await f().waitForFunction(() => !pasa); assert.ok(await f().evaluate(() => Object.keys(sabe).length >= 5), 'pinta el teclado');
  await boton('pista'); assert.deepEqual(await f().evaluate(() => [G.ayudas, G.dadas[0].filter(Boolean).length]), [1, 1]); await palabra(w[0]); assert.equal(await f().evaluate(() => G.k), 1); await f().waitForFunction(() => !pasa); await boton('M');
  await f().evaluate(() => { cerrar(); start({ libre: 1 }); cerrar(); BG.save('ultimo', { z: 1, n: 0 }); showMenu(); }); await toca('Próximo encargo'); assert.deepEqual(await f().evaluate(() => [state, G.k, G.cur, G.ayudas, G.pal]), ['play', 1, 'm', 1, w]); await boton('borrar'); await palabra(w[1]); await palabra(w[2]);
  await f().waitForSelector('.tapa canvas', { timeout: 9000 }); const s = await puntajes(); assert.equal(s.length, 1); assert.deepEqual([s[0].mode, s[0].score, s[0].won], ['taller', 6017, true], 'dos estrellas por la pista'); assert.equal(await f().evaluate(() => curso('p5')), null);
  await f().evaluate(() => showMenu()); await toca('Tus afiches'); await f().click('.cuadro[data-k="5"]'); assert.ok((await f().evaluate(() => document.querySelector('.dato').textContent)).includes(w[0].toUpperCase())); await f().click('.cuadro[data-k="9"]'); assert.match(await f().evaluate(() => document.querySelector('.dato').textContent), /Todavía no/);
  assert.deepEqual(await f().evaluate(() => { BG.save('taller', {}); BG.save('best', { taller: 7018 }); return [hechos(), puntaje()]; }), [7, 7018], 'en otro celu el avance sale del récord'); assert.deepEqual(P.errores, []); await P.context().close();
});
test('palabra del día: suma a la racha de antes, una sola vez, y sobrevive a cerrar', async () => {
  const { P, f, palabra, toca, texto, puntajes, pal } = await entrar('cl2'); await f().evaluate(() => { BG.save('stats', { played: 9, wins: 8, streak: 3, best: 5, dist: [0, 1, 2, 3, 1, 1], lastDaily: 100 }); showMenu(); }); assert.match(await texto(), /Racha: 3 · Mejor: 5/); await toca('Palabra del día'); await toca('Jugar la de hoy');
  assert.ok(await f().evaluate(() => G.pal[0] === IM.delDia(nDia(hoy())) && !BOT().some(b => b.k === 'pista')), 'sin pistas'); const w = (await pal())[0]; const otra = w === 'mundo' ? 'cielo' : 'mundo'; await palabra(otra); await f().evaluate(() => { cerrar(); showMenu(); start({ dia: hoy() }); }); assert.deepEqual(await f().evaluate(() => G.log), [otra]); await palabra(w); await f().waitForSelector('.dist', { timeout: 9000 }); assert.match(await texto(), /MAGNÍFICO/); let s = await puntajes(); assert.deepEqual([s.length, s[0].score, !s[0].mode || s[0].mode === 'default'], [1, 4, true]);
  assert.deepEqual(await f().evaluate(() => { const s = stats(); return [s.played, s.wins, s.streak, s.best, s.dist, dias()[hoy()]]; }), [10, 9, 4, 5, [0, 2, 2, 3, 1, 1], 1]); await f().evaluate(() => { showMenu(); start({ dia: hoy() }); }); await f().waitForSelector('.dist'); assert.match(await texto(), /Ya jugaste/); assert.equal((await puntajes()).length, 1, 'no se cobra dos veces'); assert.deepEqual(P.errores, []); await P.context().close();
});
test('Libre: teclado de la compu, la partida queda guardada y perder corta la racha', async () => {
  const { P, f, texto, puntajes, pal } = await entrar('cl3'); const escribe = w => f().evaluate(w => { for (const k of [...w, 'Enter']) window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k === 'Enter' ? k : 'Key' + k.toUpperCase(), bubbles: true, cancelable: true })); }, w);
  await f().evaluate(() => { BG.save('stats', { played: 2, wins: 2, streak: 2, best: 2, dist: [0, 0, 2, 0, 0, 0] }); BG.ui.hide(); start({ libre: 1 }); }); const w = await pal(), mal = await f().evaluate(() => IM.SOL.filter(q => q !== G.pal[0] && !/[ñ]/.test(q)).slice(0, 6)); await escribe(mal[0]); assert.equal(await f().evaluate(() => G.usadas), 1); await f().evaluate(() => { cerrar(); start({ libre: 1 }); }); assert.deepEqual([await pal(), await f().evaluate(() => G.usadas)], [w, 1], 'salir no cambia la palabra');
  for (const m of mal.slice(1)) { await f().waitForFunction(() => !pasa); await escribe(m); } await f().waitForSelector('.dist', { timeout: 9000 }); assert.ok((await texto()).includes('ERA ' + w[0].toUpperCase())); assert.deepEqual(await f().evaluate(() => [stats().streak, stats().best, curso('libre')]), [0, 2, null]); assert.equal((await puntajes()).length, 0, 'perder no manda puntaje'); assert.deepEqual(P.errores, []); await P.context().close();
});
