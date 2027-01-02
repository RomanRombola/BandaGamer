// V47.1 · Arreglos del QA de V42: el marco entra entero en el celular, pantalla completa sin salir del portal,
// perder sin haber pasado ningún nivel no es un récord, y los títulos de los menús entran en la tarjeta.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
const entra = P => P.evaluate(() => { const r = document.getElementById('juego-iframe').getBoundingClientRect(); return { arriba: Math.round(r.top), abajo: Math.round(r.bottom), alto: r.height, pantalla: innerHeight, ancho: document.documentElement.scrollWidth - innerWidth }; });

test('el marco entra entero desde que abre, parado y acostado, con y sin SDK', async () => {
  for (const id of ['game-018', 'game-038', 'game-060']) {
    const P = await nav.pagina('marco' + id); await P.goto(`${nav.base}pages/juego.html?id=${id}&directo=1`); await esperar(1500);
    for (const [w, h] of [[390, 844], [360, 640], [844, 390], [640, 360], [768, 1024]]) {
      await P.setViewportSize({ width: w, height: h }); await esperar(250); const m = await entra(P), d = `${id} en ${w}x${h}: ${JSON.stringify(m)}`;
      assert.ok(m.abajo <= m.pantalla && m.arriba >= 0, d); assert.ok(m.alto >= h - 62, d); assert.ok(m.ancho <= 0, d);
      const chicos = await P.evaluate(() => [...document.querySelectorAll('.jp-top .jp-btn')].filter(b => b.offsetWidth && (b.offsetWidth < 48 || b.offsetHeight < 48 || b.getBoundingClientRect().right > innerWidth)).length); assert.equal(chicos, 0, d);
    }
    assert.deepEqual(P.errores, []); await P.context().close();
  }
});
test('los 22 juegos rehechos: el marco no pasa el borde de abajo y los botones del juego quedan a la vista', async () => {
  const cat = fs.readFileSync(path.join(__dirname, '../../js/games-data.js'), 'utf8'), ids = [1, 4, 5, 7, 8, 9, 10, 12, 14, 16, 20, 23, 24, 25, 26, 27, 28, 29, 30, 35, 42, 43].map(n => [n, new RegExp(`id:"(game-\\d+)"[^\\n]*juego-local-${n}\\.html`).exec(cat)[1]]), mal = []; assert.equal(ids.length, 22);
  await Promise.all([0, 1, 2, 3].map(async k => { const P = await nav.pagina('rehechos' + k); for (let i = k; i < ids.length; i += 4) for (const [w, h] of [[360, 640], [390, 844]]) {
    await P.setViewportSize({ width: w, height: h }); await P.goto(`${nav.base}pages/juego.html?id=${ids[i][1]}&directo=1`); await P.waitForFunction(() => { const d = document.getElementById('juego-iframe').contentDocument; return d && d.querySelector('canvas.bg-canvas, .bg-card'); }, null, { timeout: 15000 }); await esperar(300); const m = await entra(P), c = await P.evaluate(() => { const f = document.getElementById('juego-iframe'), q = f.contentDocument.querySelector('canvas.bg-canvas'), a = ['btn-volver', 'btn-fav-juego', 'btn-invitar'].every(x => { const r = document.getElementById(x).getBoundingClientRect(); return r.width >= 48 && r.top >= 0 && r.right <= innerWidth; }); return [q ? Math.round(f.getBoundingClientRect().top + q.getBoundingClientRect().bottom) : 0, a]; });
    if (m.abajo > m.pantalla || c[0] > m.pantalla || !c[1] || m.ancho > 0) mal.push([ids[i][0], w, m, c]);
  } assert.deepEqual(P.errores, []); await P.context().close(); })); assert.deepEqual(mal, []);
});
test('sin SDK el ranking y los amigos siguen a un toque, y la barra queda a mano para volver', async () => {
  const P = await nav.pagina('panel'); await P.setViewportSize({ width: 390, height: 844 }); await P.goto(`${nav.base}pages/juego.html?id=game-038&directo=1`); await esperar(1500);
  await P.click('#btn-invitar'); await esperar(900); const r = await P.evaluate(() => { const p = document.querySelector('.jp-panel').getBoundingClientRect(), b = document.querySelector('.jp-top').getBoundingClientRect(); return [scrollY > 100, p.bottom <= innerHeight + 1 || p.top <= 80, Math.round(b.top)]; }); assert.deepEqual(r, [true, true, 0]); await P.context().close();
});
test('pantalla completa sin la función del navegador, o si falla: mismo iframe, adentro del portal', async () => {
  for (const modo of ['falta', 'rechaza', 'muda']) {
    const P = await nav.pagina('full' + modo); await P.setViewportSize({ width: 390, height: 844 });
    await P.addInitScript(m => { window.open = () => { window.__abrio = true; return null; }; Element.prototype.requestFullscreen = m === 'falta' ? undefined : m === 'muda' ? function () { } : function () { return Promise.reject(new TypeError('no')); }; Element.prototype.webkitRequestFullscreen = undefined; }, modo);
    await P.goto(`${nav.base}pages/juego.html?id=game-038&directo=1`); await esperar(2000); const f = () => P.frame({ url: /juego-local-24/ }); await f().evaluate(() => { window.__marca = 7; }); await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data.score); }); });
    await P.click('#btn-fullscreen'); await esperar(800);
    const ver = () => P.evaluate(() => { const w = document.getElementById('juego-frame-wrap').getBoundingClientRect(), i = document.getElementById('juego-iframe').getBoundingClientRect(), b = document.getElementById('btn-salir-pantalla'), q = b.getBoundingClientRect(); return { lleno: w.top === 0 && w.left === 0 && w.right === innerWidth && w.bottom === innerHeight, iframe: Math.round(i.bottom) <= innerHeight && Math.round(i.right) <= innerWidth, boton: q.width >= 48 && q.height >= 48 && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2).closest('button') === b, pisa: q.bottom > i.top + 1 && q.right > i.left + 1 }; });
    const bien = { lleno: true, iframe: true, boton: true, pisa: false }; assert.deepEqual(await ver(), bien, modo); await P.setViewportSize({ width: 844, height: 390 }); await esperar(300); assert.deepEqual(await ver(), bien, modo + ' acostado');
    assert.deepEqual([await f().evaluate(() => window.__marca), await P.evaluate(() => !!window.__abrio)], [7, false], 'no recarga ni abre otra pestaña'); await f().evaluate(() => BG.submitScore(1002, { mode: 'obras', won: true })); await esperar(600); assert.deepEqual(await P.evaluate(() => Storage.getUsuario().then(u => [window.__s, u.records['game-038'].obras])), [[1002], 1002], 'el puntaje sigue llegando al portal');
    await P.click('#btn-salir-pantalla'); await esperar(300); assert.equal(await P.evaluate(() => document.body.classList.contains('jp-pantalla')), false); assert.equal(await f().evaluate(() => window.__marca), 7); const m = await entra(P); assert.ok(m.abajo <= m.pantalla); assert.deepEqual(P.errores, []); await P.context().close();
  }
});
// [juego, archivo, modo, cómo se pierde el primer nivel]
const PIERDE = [
  ['game-011', 1, 'monte', () => { start({ z: 0, n: 0 }); G.fin = 'pierde'; G.porque = 'pared'; terminar(); }],
  ['game-026', 12, 'copa', () => { start({ k: 'copa', i: 0 }); G.goles[2] = G.hasta; G.fin = 2; terminar(); }],
  ['game-028', 14, 'turnos', () => { start({ z: 0, n: 0 }); G.aire = .01; }],
  ['game-038', 24, 'obras', () => { start({ z: 0, n: 0 }); G.vidas = 1; G.bolas = []; }],
  ['game-040', 26, 'grados', () => { start({ k: 'grado', i: 0 }); G.chicos[1].puntos = G.hasta; G.fase = 'pausa'; G.reloj = .05; }],
  ['game-042', 28, 'recetas', () => { start({ z: 0, n: 0 }); G.tiros = 0; }],
];
test('perder el primer nivel con la cuenta vacía no manda puntaje; al completarlo, sí', async () => {
  await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < PIERDE.length; i += 3) {
    const [id, n, modo, perder] = PIERDE[i], P = await nav.pagina('pierde' + n); await P.goto(`${nav.base}pages/juego.html?id=${id}&directo=1`); await esperar(2500); const f = P.frame({ url: new RegExp(`juego-local-${n}\\.html`) });
    await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); }); const yo = () => P.evaluate(([g, m]) => Storage.getUsuario().then(u => [u.monedas || 0, ((u.records || {})[g] || {})[m] || null]), [id, modo]), a = await yo();
    await f.evaluate(() => BG.ui.hide()); await f.evaluate(perder); await f.waitForFunction(() => state === 'over' && BG.ui.open, null, { timeout: 12000 }); await esperar(500);
    assert.deepEqual(await P.evaluate(() => window.__s), [], id); assert.deepEqual(await yo(), a, id); assert.equal(await f.evaluate(m => BG.getBest(m), modo), null, id);
    await f.evaluate(m => BG.submitScore(1003, { mode: m, won: true }), modo); await esperar(900); assert.equal((await yo())[1], 1003); await f.evaluate(() => BG.ui.hide()); await f.evaluate(perder); await P.waitForFunction(() => window.__s.length === 2, null, { timeout: 12000 }); assert.ok((await P.evaluate(() => window.__s[1].score)) >= 1000, id); assert.deepEqual(P.errores, []); await P.context().close();
  } }));
});
test('un puntaje suelto de antes ("Recién empieza") no da premio', async () => {
  const P = await nav.pagina('cero'); await P.goto(`${nav.base}pages/juego.html?id=game-038&directo=1`); await esperar(2000); const m = () => P.evaluate(() => Storage.getUsuario().then(u => [u.monedas || 0, u.xp || 0])), a = await m(); await P.frame({ url: /juego-local-24/ }).evaluate(() => BG.submitScore(1, { mode: 'obras' })); await esperar(700); assert.deepEqual(await m(), a); await P.context().close();
});
test('los títulos de los menús entran en la tarjeta, hasta en 320 px', async () => {
  const D = path.join(__dirname, '../../pages/games'), L = fs.readdirSync(D).filter(f => f.endsWith('.html') && fs.readFileSync(path.join(D, f), 'utf8').includes('kit/bg-kit.js')), mal = []; assert.ok(L.length > 30);
  await Promise.all([0, 1, 2, 3].map(async k => { const P = await nav.pagina('tit' + k); for (let i = k; i < L.length; i += 4) { await P.goto(`${nav.base}pages/games/${L[i]}`); await esperar(700); for (const w of [360, 320]) { await P.setViewportSize({ width: w, height: 640 }); await esperar(80); const r = await P.evaluate(() => { const c = document.querySelector('.bg-card'), h = c && c.querySelector('h2'); if (!h) return null; const g = document.createRange(); g.selectNodeContents(h); const a = g.getBoundingClientRect(), z = c.getBoundingClientRect(); return [h.textContent, Math.floor(a.left - z.left), Math.floor(z.right - a.right), c.scrollWidth - c.clientWidth]; }); if (r && (r[1] < 8 || r[2] < 8 || r[3] > 0)) mal.push([L[i], w, ...r]); } } await P.context().close(); })); assert.deepEqual(mal, []);
});
