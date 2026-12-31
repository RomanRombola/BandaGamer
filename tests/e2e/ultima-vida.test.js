// V31 · Última Vida (tower defense) en el visor: táctil, oleadas, guardado y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
const cargar = async n => { const P = await nav.pagina(n); await P.goto(`${nav.base}pages/juego.html?id=game-030&directo=1`); await esperar(2500); return [P, () => P.frame({ url: /juego-local-16/ })]; };
// Centro de una casilla del mapa, en coordenadas del iframe
const pos = (x, y) => { const [a, b] = P(x, y), r = view.canvas.getBoundingClientRect(); return { x: (a + .5) / anchoP() * r.width, y: (b + .5) / altoP() * r.height }; };

test('poner torres, adelantar oleadas, velocidad, automático y continuar después de cerrar', async () => {
  const [P, f] = await cargar('uv1');
  await f().click('.mapa[data-m="1"]'); assert.equal(await f().evaluate(() => state), 'menu', 'el mapa 2 empieza cerrado');
  await f().click('.mapa[data-m="0"]'); await esperar(300);
  const en = async (x, y) => f().click('canvas.bg-canvas', { position: await f().evaluate(`(${pos})(${x}, ${y})`) });
  await f().click('#tor [data-k=joystick]'); await en(4, 5); assert.equal(await f().evaluate(() => G.torres.length), 1);
  await f().click('#tor [data-k=router]'); await en(5, 5); assert.equal(await f().evaluate(() => G.torres.length), 1, 'torre todavía bloqueada');
  await f().click('#b-ola'); await esperar(200); await f().click('#b-ola'); assert.deepEqual(await f().evaluate(() => [G.ola, G.adelantos]), [2, 1]);
  await f().click('#b-vel'); await f().click('#b-vel'); await f().click('#b-auto'); assert.deepEqual(await f().evaluate(() => [vel, G.auto]), [3, true]);
  await f().click('#b-heroe'); await en(6, 2); assert.deepEqual(await f().evaluate(() => [Math.round(G.heroe.tx), Math.round(G.heroe.ty)]), [6, 2]);
  await f().click('#b-auto'); await f().evaluate(() => { G.enemigos = []; G.activas.forEach(o => { o.cola = []; o.vivos = 0; }); }); await esperar(400);
  // cerrar la página sin salir del juego
  await P.reload(); await esperar(2500); await f().click('.bg-btn.primary'); await esperar(300);
  assert.deepEqual(await f().evaluate(() => [state, G.m, G.ola, G.torres.length, vel]), ['play', 0, 2, 1, 3]);
  // la hoja de la torre y los botones se pueden tocar
  await en(4, 5); await f().click('#hoja [data-sube]'); assert.equal(await f().evaluate(() => G.torres[0].nv), 2);
  const chicos = await f().evaluate(() => [...document.querySelectorAll('#hoja .b, #barra .b')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.height < 47 || r.width < 40 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).length); assert.equal(chicos, 0);
  assert.deepEqual(P.errores, []); await P.context().close();
});

test('ganar da estrellas, abre el mapa siguiente y paga una sola vez', async () => {
  const [P, f] = await cargar('uv2');
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__s.push(e.data); }); });
  await f().evaluate(() => { BG.ui.hide(); start(0, false); G.ola = 12; G.superadas = 11; G.vidas = 12; G.activas = [{ n: 12, cola: [], t: 0, vivos: 0 }]; }); await esperar(2000);
  const s = await P.evaluate(() => window.__s); assert.equal(s.length, 1); assert.equal(s[0].mode, 'c0'); assert.equal(Math.floor(s[0].score / 10000), 2);
  assert.deepEqual(await f().evaluate(() => [superados(), document.querySelector('.estrellas').textContent, BG.load('partida', null)]), [1, '★★★', null]);
  assert.equal(await f().evaluate(() => document.querySelector('.estrellas i').textContent.length), 1, 'dos de tres');
  // en otro dispositivo: sin datos locales, las estrellas vuelven con el récord de la cuenta
  await f().evaluate(() => localStorage.removeItem('bg_towerdefense_best')); await P.reload(); await esperar(2500);
  assert.equal(await f().evaluate(() => superados()), 1); assert.equal(await f().evaluate(() => document.querySelectorAll('.mapa.cerrado').length), 6);
  assert.deepEqual(P.errores, []); await P.context().close();
});
