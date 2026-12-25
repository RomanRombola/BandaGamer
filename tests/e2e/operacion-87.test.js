// V26 · Operación 87 (game-081): celular de 390 px, controles táctiles, skins, modos separados y sin conexión.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar, espiar, mensajes } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const CELU = { isMobile: true, hasTouch: true };
const juego = p => p.frame({ url: /operacion-87/ });
async function entrar(nombre, opciones = CELU, extra = '') {
  const p = await nav.pagina(nombre, opciones);
  await p.goto(`${nav.base}pages/juego.html?id=game-081&directo=1${extra}`);
  await p.waitForFunction(() => window.AVPortal && document.querySelector('#juego-iframe'), null, { timeout: 15000 });
  await esperar(2000);
  await espiar(juego(p)); await espiar(p.mainFrame());
  return p;
}
const ranked = p => p.evaluate(async () => ((await Storage.getUsuario()).ranked || {}));
const modo = (p, id) => juego(p).locator(`[data-modo="${id}"]`).click();
const sinScroll = async p => {
  for (const f of [p.mainFrame(), juego(p)]) assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'scroll horizontal');
  assert.ok(await juego(p).evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'scroll vertical en el juego');
};
// Medidas de los controles, dentro de la pantalla y sin pisar el juego ni pisarse entre ellos
const controles = p => juego(p).evaluate(() => {
  const r = e => { const b = e.getBoundingClientRect(); return { id: e.dataset.gp || e.id || 'palanca', x: b.x, y: b.y, w: b.width, h: b.height }; };
  const cs = [...document.querySelectorAll('.ctl .avgp-btn, .joy, #auto')].filter(e => e.offsetParent).map(r), l = r(document.getElementById('lienzo'));
  const pisa = (a, b) => a.x + 1 < b.x + b.w && b.x + 1 < a.x + a.w && a.y + 1 < b.y + b.h && b.y + 1 < a.y + a.h;
  const mal = [];
  cs.forEach((a, i) => {
    if (a.w < 48 || a.h < 48) mal.push(`${a.id} mide ${a.w}x${a.h}`);
    if (a.x < 0 || a.y < 0 || a.x + a.w > innerWidth + 1 || a.y + a.h > innerHeight + 1) mal.push(a.id + ' se sale de la pantalla');
    if (pisa(a, l)) mal.push(a.id + ' tapa el juego');
    cs.slice(i + 1).forEach(b => { if (pisa(a, b)) mal.push(`${a.id} pisa ${b.id}`); });
  });
  return { n: cs.length, mal, lienzo: l, tactil: [...document.querySelectorAll('.joy, .avgp, #lienzo')].every(e => getComputedStyle(e).touchAction === 'none') };
});

test('celular: controles de 48 px o más, sin desbordes, multitouch real y acostado', async () => {
  const p = await entrar('celu');
  await sinScroll(p);
  await modo(p, 'solo'); await esperar(700);
  for (const [w, h] of [[390, 844], [360, 640], [844, 390], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h }); await esperar(500);
    const c = await controles(p);
    assert.equal(c.n, 6, `${w}x${h}: palanca, 4 botones y tiro automático`);
    assert.deepEqual(c.mal, [], `${w}x${h}`);
    if (w > h) assert.ok(c.lienzo.h > (h - 44 - 48) * 0.95, `acostado, el juego usa todo el alto (${c.lienzo.h})`);
    assert.ok(c.tactil, 'touch-action: none en los controles');
    await sinScroll(p);
  }
  // Dos dedos a la vez: palanca a la derecha y Disparar; después se suma Saltar
  const marco = await (await p.$('#juego-iframe')).boundingBox();
  const centro = async sel => { const b = await juego(p).evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }, sel); return { x: b.x + marco.x, y: b.y + marco.y, w: b.w }; };
  const joy = await centro('#aJoy .joy'), tiro = await centro('[data-gp="a_dispara"]'), salto = await centro('[data-gp="a_salta"]');
  const cdp = await p.context().newCDPSession(p);
  const tocar = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const estado = () => juego(p).evaluate(() => ({ x: S.js[0].x, y: S.js[0].y, ang: S.js[0].ang, acost: S.js[0].acost, suelo: S.js[0].suelo, balas: S.balas.length }));
  await juego(p).evaluate(() => { S.cola = []; S.ens = []; S.spawnT = 1e9; });
  const a = await estado(), der = { x: joy.x + joy.w * 0.36, y: joy.y, id: 1 };
  await tocar('touchStart', [der]); await tocar('touchStart', [der, { ...tiro, id: 2 }]); await esperar(500);
  const b = await estado();
  assert.ok(b.x > a.x + 15, `la palanca mueve (${a.x} → ${b.x})`); assert.ok(b.balas > 0, 'Disparar tira mientras se camina');
  await tocar('touchEnd', [der]); await tocar('touchStart', [der, { ...salto, id: 3 }]); await esperar(220);
  assert.equal((await estado()).suelo, false, 'Saltar con la palanca apretada');
  await tocar('touchEnd', []); await esperar(1100);
  await tocar('touchStart', [{ x: joy.x, y: joy.y + joy.w * 0.36, id: 4 }]); await esperar(200);
  assert.equal((await estado()).acost, true, 'palanca abajo: cuerpo a tierra');
  await tocar('touchMove', [{ x: joy.x + joy.w * 0.28, y: joy.y - joy.w * 0.28, id: 4 }]); await esperar(200);
  assert.equal((await estado()).ang, -45, 'palanca en diagonal: apunta en diagonal');
  await tocar('touchEnd', []); await esperar(200);
  const q = await estado(); await esperar(200); assert.equal((await estado()).x, q.x, 'al soltar se queda quieto');
  assert.deepEqual(p.errores, []);
});

test('un enemigo pegado al jugador también recibe el tiro', async () => {
  const p = await nav.pagina('quemarropa', CELU);
  await p.goto(nav.base + 'pages/games/operacion-87.html'); await esperar(400);
  const quedan = await p.evaluate(() => [4, 8, 10, 14].map(d => [1, -1].map(dir => {
    AVJuego._parar(); AVJuego.modo = 'solo'; AVJuego.corriendo = true; nueva('solo', avRandom(1), 0); AVJuego._bucle.parar();
    S.cola = []; S.js[0].x = 100; S.js[0].dir = dir; S.js[0].inv = 999; crear('s', 100 + dir * d, 224);
    for (let i = 0; i < 20; i++) { if (S.t % 8 === 0) disparar(S.js[0]); paso(); }
    return S.ens.length;
  })).flat());
  assert.deepEqual(quedan, [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(p.errores, []);
});

test('Solo: manda score, tiempo y nivel, y no toca el Elo Ranked', async () => {
  const p = await entrar('solo');
  await modo(p, 'solo'); await esperar(400);
  await juego(p).evaluate(() => { S.pts = 1234; S.vidas = 1; S.js[0].inv = 0; morir(S.js[0]); });
  await esperar(3000);
  const [m] = await mensajes(p.mainFrame(), 'AV_MATCH_END');
  assert.equal(m.payload.mode, 'solo'); assert.equal(m.payload.result, 'loss'); assert.equal(m.payload.score, 1234);
  assert.equal(m.payload.nivel, 1); assert.ok(m.payload.tiempo >= 0);
  assert.deepEqual(await ranked(p), {}, 'Solo no crea ni cambia el Elo');
  // Salir vuelve al lobby por el portal
  await juego(p).locator('#avSalir').click(); await esperar(300);
  assert.equal((await mensajes(p.mainFrame(), 'AV_EXIT_GAME').catch(() => [1])).length, 1);
  assert.deepEqual(p.errores, []);
});

test('skins: ?skin= y AV_EQUIP_SKIN', async () => {
  const p = await nav.pagina('skin', CELU);
  await p.goto(nav.base + 'pages/games/operacion-87.html?skin=neon'); await esperar(500);
  const u1 = () => p.evaluate(() => [AltoVicioSDK.skinActual, getComputedStyle(document.documentElement).getPropertyValue('--r-u1').trim()]);
  assert.deepEqual(await u1(), ['neon', '#e0319b']);
  const v = await entrar('skin-visor');
  await v.evaluate(() => document.getElementById('juego-iframe').contentWindow.postMessage({ type: 'AV_EQUIP_SKIN', skinId: 'fosforo' }, '*')); await esperar(300);
  assert.equal(await juego(v).evaluate(() => AltoVicioSDK.skinActual), 'fosforo');
  assert.deepEqual([...p.errores, ...v.errores], []);
});

test('2P Mismo Celu: pide girar el celu y juega acostado con controles para los dos', async () => {
  const p = await entrar('dos');
  await modo(p, 'local'); await esperar(400);
  assert.ok(await juego(p).locator('#aviso.show').isVisible(), 'parado: aviso de girar');
  await p.setViewportSize({ width: 844, height: 390 }); await esperar(500);
  assert.equal(await juego(p).locator('#aviso.show').count(), 0);
  const c = await controles(p);
  assert.equal(c.n, 10); assert.deepEqual(c.mal, []); await sinScroll(p);
  await juego(p).evaluate(() => { S.vidas = 1; S.js[1].fuera = true; morir(S.js[0]); }); await esperar(2500);
  const [m] = await mensajes(p.mainFrame(), 'AV_MATCH_END');
  assert.equal(m.payload.mode, 'local'); assert.equal(m.payload.playersCount, 2);
  assert.deepEqual(await ranked(p), {}); assert.deepEqual(p.errores, []);
});

async function duelo(tipo) {
  const [A, B] = await Promise.all([entrar('A-' + tipo), entrar('B-' + tipo)]);
  for (const p of [A, B]) await juego(p).evaluate(() => { AVJuego.cfg.duelo.segundos = 8; });
  await modo(A, tipo); await esperar(1200); await modo(B, tipo); await esperar(6500);
  const mapas = [];
  for (const p of [A, B]) mapas.push(await juego(p).evaluate(() => S.modo + S.tema + S.alt.join('')));
  await juego(A).evaluate(() => { S.pts += 5000; AVJuego.puntos(S.pts); });
  await esperar(9000);
  const fin = [];
  for (const p of [A, B]) fin.push((await mensajes(p.mainFrame(), 'AV_MATCH_END'))[0].payload);
  assert.equal(mapas[0], mapas[1], 'el mismo recorrido para los dos'); assert.match(mapas[0], /^ranked/);
  assert.deepEqual(fin.map(f => f.result), ['win', 'loss']); assert.ok(fin[0].score >= 5000);
  assert.deepEqual([...A.errores, ...B.errores], []);
  return [await ranked(A), await ranked(B)];
}
test('Online Casual: duelo completo sin tocar el Elo', async () => { assert.deepEqual(await duelo('casual'), [{}, {}]); });
test('Ranked: duelo completo, sube uno y baja el otro', async () => {
  const [a, b] = await duelo('ranked');
  assert.ok(a['game-081'].elo > 1000 && b['game-081'].elo < 1000, JSON.stringify([a, b]));
});

test('sin conexión: el juego, el kit y la portada salen de la caché', async () => {
  const p = await nav.pagina('offline', { ...CELU, serviceWorkers: 'allow' });
  await p.goto(nav.base + 'index.html');
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  await p.waitForFunction(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match('assets/thumbs/cap-game-081.webp?v=29')) return true; return false; }, null, { timeout: 30000 });
  await esperar(1500); await p.context().setOffline(true);
  await p.goto(nav.base + 'pages/games/operacion-87.html'); await esperar(500);
  await p.locator('[data-modo="solo"]').click(); await esperar(700);
  assert.ok(await p.evaluate(() => S && S.t > 10), 'la campaña corre sin internet');
  const url = nav.base + require('../../js/games-data.js').juegos.find(j => j.id === 'game-081').thumbnail;
  assert.equal(await p.evaluate(async u => (await fetch(u)).status, url), 200, 'la portada del catálogo está guardada');
  assert.deepEqual(p.errores, []);
});
