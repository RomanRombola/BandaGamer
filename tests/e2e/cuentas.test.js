// V26.2 · Cuenta de invitado, tienda, premios y service worker.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

const CLAVE = 'bandagamer_usuario_v2';
let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

async function conUsuario(nombre, u, url = 'index.html') {
  const p = await nav.pagina(nombre);
  await p.addInitScript(([k, v]) => { if (v && !sessionStorage.getItem('_sembrado')) { sessionStorage.setItem('_sembrado', '1'); localStorage.setItem(k, JSON.stringify(v)); } }, [CLAVE, u]);
  await p.goto(nav.base + url);
  await esperar(1500);
  return p;
}
const usuario = p => p.evaluate(() => Storage.getUsuario());

test('entrar como invitado conserva el progreso que ya había', async () => {
  const p = await conUsuario('inv', { nombre: '', xp: 2500, nivel: 3, monedas: 777, favoritos: ['game-060'], ranked: { 'game-060': { elo: 1100, partidas: 4 } } });
  await p.evaluate(async () => { document.getElementById('guest-name-input').value = 'Pepe'; await loginComoInvitado(); });
  await esperar(800);
  const u = await usuario(p);
  assert.equal(u.nombre, 'Pepe'); assert.equal(u.monedas, 777); assert.equal(u.xp, 2500);
  assert.deepEqual(u.favoritos, ['game-060']); assert.equal(u.ranked['game-060'].elo, 1100);
  await p.context().close();
});

test('cerrar sesión de invitado pide confirmación y cancelar no borra nada', async () => {
  const p = await conUsuario('cerrar', { nombre: 'Pepe', xp: 100, nivel: 1, monedas: 300 });
  const dialogos = [];
  p.on('dialog', d => { dialogos.push(d.message()); d.dismiss().catch(() => {}); });
  await p.evaluate(() => cerrarSesion());
  await esperar(500);
  assert.equal(dialogos.length, 1); assert.match(dialogos[0], /invitado|progreso|borr/i);
  assert.equal((await usuario(p)).monedas, 300);
  await p.context().close();
});

test('monedas y XP que no son números se sanean', async () => {
  const p = await conUsuario('nan', { nombre: 'Pepe', xp: 'abc', nivel: 1, monedas: '50' });
  let u = await usuario(p);
  assert.equal(u.xp, 0); assert.equal(u.monedas, 50);
  await p.evaluate(() => Storage.sumarMonedas(10)); await p.evaluate(() => Storage.sumarXP(5));
  u = await usuario(p);
  assert.equal(u.monedas, 60, 'suma, no pega textos'); assert.equal(u.xp, 5);
  await p.context().close();
});

test('abrir un juego no cuenta como partida jugada; terminarla sí', async () => {
  const p = await conUsuario('visita', { nombre: 'Pepe', xp: 0, nivel: 1, monedas: 0 }, 'pages/juego.html?id=game-060&directo=1');
  assert.equal(((await usuario(p)).diario || {}).partidas || 0, 0);
  await p.evaluate(() => Storage.premiarPartidaAV('game-060', { mode: 'solo', result: 'win' }));
  assert.equal((await usuario(p)).diario.partidas, 1);
  await p.context().close();
});

test('equipar acepta el ítem con y sin prefijo, y lo que no se tiene muestra el error', async () => {
  const p = await conUsuario('equipar', { nombre: 'Pepe', xp: 0, nivel: 1, monedas: 0, items_juegos: { 'game-060': ['skin_neon'], 'game-051': ['b_marmol'] } }, 'pages/juego.html?id=game-060&directo=1');
  const r = await p.evaluate(async () => ({
    con: await Storage.equiparItemJuego('game-060', 'skin', 'neon').then(x => x.ok !== false, () => false),
    sin: await Storage.equiparItemJuego('game-051', 'skin', 'b_marmol').then(x => x.ok !== false, () => false),
    no: await Storage.equiparItemJuego('game-051', 'skin', 'b_neon').then(x => x.ok !== false, () => false),
  }));
  assert.deepEqual(r, { con: true, sin: true, no: false });
  await p.frame({ url: /cuatro/ }).evaluate(() => parent.postMessage({ type: 'AV_EQUIP_ITEM', tipo: 'skin', id: 'gold' }, '*'));
  await esperar(600);
  assert.match(await p.evaluate(() => (document.getElementById('toast-container') || document.body).innerText), /no|todav|compr/i);
  await p.context().close();
});

test('el texto de premios coincide con lo que se paga', async () => {
  const p = await conUsuario('premios', { nombre: 'Pepe', xp: 0, nivel: 1, monedas: 0 }, 'pages/juego.html?id=game-060&directo=1');
  assert.match(await p.locator('.jp-xpinfo').textContent(), /Ganar: 30 🪙 y 20 XP.*Perder: 10 🪙 y 8 XP.*×1,5/);
  const id = await p.evaluate(() => juegos.find(j => !j.av && j.tipo === 'local' && !j.retirado).id);
  await p.goto(nav.base + 'pages/juego.html?id=' + id + '&directo=1'); await esperar(1200);
  assert.match(await p.locator('.jp-xpinfo').textContent(), /Por partida: \+5 XP y \+5 🪙.*Récord: \+25 XP y \+20 🪙/);
  await p.context().close();
});

test('sin conexión, un juego sin guardar muestra "Sin conexión" adentro del marco y no el portal', async () => {
  const p = await nav.pagina('sw', { serviceWorkers: 'allow' });
  await p.goto(nav.base + 'index.html');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(async () => { const c = (await caches.keys()).find(k => k.startsWith('altovicio-')); return c && navigator.serviceWorker.controller && (await (await caches.open(c)).keys()).length > 60; }, null, { timeout: 30000 });
  const portadas = await p.evaluate(async () => {
    const f = juegos.filter(j => ['game-051', 'game-054', 'game-076', 'game-077', 'game-078', 'game-079', 'game-080'].includes(j.id)).map(j => j.thumbnail);
    return Promise.all(f.map(async t => [t, !!(await caches.match(new URL(t, location.href).href))]));
  });
  assert.deepEqual(portadas.filter(x => !x[1]), []); assert.equal(portadas.length, 7);
  await p.context().setOffline(true);
  await p.evaluate(() => { const f = document.createElement('iframe'); f.id = 'px'; f.src = 'pages/games/juego-local-19.html'; document.body.appendChild(f); });
  await esperar(1500);
  const f = p.frame({ url: /juego-local-19/ });
  assert.match(await f.evaluate(() => document.body.innerText), /Sin conexión/);
  assert.equal(await f.evaluate(() => !!document.getElementById('buscador')), false);
  await p.context().close();
});
