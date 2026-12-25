// V26.4 · Seguridad de Ranked (confirmarVictoria y Ranked sin sala), relojes online (Batalla Naval y Ajedrez),
// Tutti Frutti (ASDFG y modo Solo), privacidad en Ocho Loco y Service Worker (social.html / Sin conexión y portadas).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, leer, esperar, espiar, mensajes, conJuego } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const fr = p => p.frame({ url: /pages\/games\// });
async function cargar(p, id = 'game-060') {
  await p.goto(`${nav.base}pages/juego.html?id=${id}`);
  await p.waitForFunction(() => window.AVPortal && document.querySelector('#juego-iframe'), null, { timeout: 15000 });
  await esperar(1800);
  await espiar(fr(p));
}
async function entrar(nombre, id = 'game-060') {
  const p = await nav.pagina(nombre);
  p.on('dialog', d => d.accept().catch(() => {}));
  await cargar(p, id);
  return p;
}
const boton = (p, txt) => fr(p).getByText(txt).first().click();
async function hasta(fn, ms = 15000, que = 'condición') {
  const t = Date.now();
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) assert.fail('no se cumplió a tiempo: ' + que); await esperar(200); }
}
const llega = (p, tipo, ms) => hasta(async () => { const m = await mensajes(fr(p), tipo); return m.length && m; }, ms, tipo);
const elo = (p, id = 'game-060') => p.evaluate(async j => ((await Storage.getUsuario()).ranked || {})[j] || null, id);
const monedas = p => p.evaluate(async () => (await Storage.getUsuario()).monedas || 0);
const sala = async (estado, id = 'game-060') => Object.entries((await leer('rooms')) || {}).filter(([, r]) => r.status === estado && r.gameId === id);

async function pareja(etiqueta, id = 'game-060') {
  await prepararBase();
  const A = await entrar('A-' + etiqueta, id), B = await entrar('B-' + etiqueta, id);
  await boton(A, '🏆 Ranked');
  await hasta(async () => (await sala('waiting', id)).length, 10000, 'sala en espera');
  await boton(B, '🏆 Ranked');
  await Promise.all([llega(A, 'AV_ROOM_READY'), llega(B, 'AV_ROOM_READY')]);
  return { A, B };
}

test('ALTOS 1: B declara "win" al arrancar y A sigue jugando (incluso en segundo plano); B no cobra ni sube el Elo', async () => {
  const { A, B } = await pareja('prem-win');
  await B.evaluate(() => { AVPortal.rooms.CONFIRMAR_MS = 1200; });
  const [ma, mb] = [await monedas(A), await monedas(B)];

  // B manda AV_MATCH_END "win" apenas arranca la partida
  await fr(B).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: 'win' } }, '*'));

  // A minimiza la app brevemente (< AUSENCIA_MS) y vuelve, sin haber terminado la partida
  await A.evaluate(() => firebase.database().goOffline());
  await esperar(1600);
  assert.equal(await elo(B), null, 'con A desconectado hace poco (segundo plano), B sigue sin cobrar');
  assert.equal(await monedas(B), mb);
  await A.evaluate(() => firebase.database().goOnline());

  // Pasan varios ciclos de CONFIRMAR_MS mientras A sigue jugando conectado
  await esperar(2800);
  assert.equal(await elo(B), null, 'B no sube el Elo por vencimiento del plazo si A sigue conectado');
  assert.equal(await monedas(B), mb, 'B no cobra monedas mientras A sigue jugando');
  assert.equal(await elo(A), null);

  // Cuando después A gana de verdad, hay choque con el "win" falso de B (o si A manda loss, recién ahí se confirma):
  // probamos primero que si A manda win nadie regala victoria a B, y en otra pareja que el ganador real cobra cuando el rival manda loss.
  await fr(A).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: 'win' } }, '*'));
  await esperar(1200);
  assert.equal(await elo(B), null);
  assert.equal(await monedas(B), mb);
  assert.equal(await monedas(A), ma);
  await A.context().close(); await B.context().close();

  // Y en una partida normal donde A gana después y B reporta loss, A cobra y sube su Elo
  const p2 = await pareja('real-win');
  const ma2 = await monedas(p2.A);
  await fr(p2.A).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: 'win' } }, '*'));
  await esperar(600);
  assert.equal(await elo(p2.A), null, 'pendiente hasta que B reporte o abandone');
  await fr(p2.B).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: 'loss' } }, '*'));
  const finA = await hasta(() => elo(p2.A), 8000, 'victoria confirmada de A');
  assert.ok(finA.elo > 1000);
  assert.ok((await monedas(p2.A)) > ma2);
  await p2.A.context().close(); await p2.B.context().close();
});

test('ALTOS 2: mode "ranked" sin sala activa no paga, pero el bot del Ranked y la sala con código del ajedrez siguen funcionando', async () => {
  await prepararBase();
  const P = await entrar('sin-sala');
  const m0 = await monedas(P);
  await fr(P).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: 'win' } }, '*'));
  await esperar(1200);
  assert.equal(await monedas(P), m0, 'ranked sin sala activa no paga');
  assert.equal(await elo(P), null, 'ranked sin sala activa no toca el Elo');
  await P.context().close();

  // Sala con código del ajedrez (chessRooms): sigue funcionando y reporta fin local sin romperse
  const A = await entrar('aj-cod-A', 'game-051'), B = await entrar('aj-cod-B', 'game-051');
  await fr(A).evaluate(() => crearSalaOnline());
  const code = await hasta(() => fr(A).evaluate(() => Net.code || null), 8000, 'código de sala ajedrez');
  await fr(B).evaluate(c => unirseSalaOnline(c), code);
  await hasta(() => fr(A).evaluate(() => Net.rivalConectado && relojCorriendo()), 8000, 'rival conectado en sala con código');
  await A.context().close(); await B.context().close();
});

test('MEDIOS 3a: Batalla Naval online tiene reloj al ubicar la flota y durante los disparos', async () => {
  const [j0, j1] = [await conJuego(nav, 'batalla-naval.html'), await conJuego(nav, 'batalla-naval.html')];
  for (const s of [0, 1]) {
    await [j0, j1][s].f.evaluate(() => initMatch('ranked'));
    await [j0, j1][s].esperarMensaje('AV_FIND_MATCH');
    await [j0, j1][s].mandar({ type: 'AV_ROOM_READY', seat: s, playersCount: 2, names: ['A', 'B'], seed: 77, privada: false, casual: false, ranked: true });
    await [j0, j1][s].f.waitForFunction(() => document.getElementById('setupScreen').classList.contains('active'));
  }
  assert.match(await j0.f.evaluate(() => document.getElementById('avReloj').textContent), /^\d{1,2}s$/, 'muestra reloj al ubicar flota');
  // Si a j0 se le acaba el tiempo ubicando la flota, completa sus barcos automáticamente y envía el hash
  await j0.f.evaluate(() => { AVReloj.desde = Date.now() - AVReloj.SEG * 1000 - 100; });
  const fl0 = await j0.esperarMensaje('AV_SEND_FLEET');
  assert.match(fl0[0].hash, /^[0-9a-f]{64}$/);

  // j1 también termina su flota por reloj y ambos pasan a batalla con reloj de disparo
  await j1.f.evaluate(() => { AVReloj.desde = Date.now() - AVReloj.SEG * 1000 - 100; });
  const fl1 = await j1.esperarMensaje('AV_SEND_FLEET');
  await j0.mandar({ type: 'AV_REMOTE_FLEET', seat: 1, hash: fl1[0].hash });
  await j1.mandar({ type: 'AV_REMOTE_FLEET', seat: 0, hash: fl0[0].hash });
  await j0.f.waitForFunction(() => document.getElementById('battleScreen').classList.contains('active'));
  assert.match(await j0.f.evaluate(() => document.getElementById('avReloj').textContent), /^\d{1,2}s$/, 'muestra reloj de turno en batalla');
  await j0.f.evaluate(() => { AVReloj.desde = Date.now() - AVReloj.SEG * 1000 - 100; });
  const disp = await j0.esperarMensaje('AV_SEND_SHOT');
  assert.equal(typeof disp[0].r, 'number');
  await j0.p.context().close(); await j1.p.context().close();
});

test('MEDIOS 3b: Ajedrez online tiene reloj por jugador sin jugada automática (pierde por tiempo o tablas si rival solo tiene el rey)', async () => {
  const j = await conJuego(nav, 'juego-local-37.html');
  await j.f.evaluate(() => buscarRanked(false));
  await j.mandar({ type: 'AV_ROOM_READY', seat: 0, playersCount: 2, names: ['Vos', 'Rival'], seed: 1, privada: false, casual: false, ranked: true });
  await j.f.waitForFunction(() => cfg.modo === 'online' && Net.listo);
  const txtReloj = await j.f.evaluate(() => document.getElementById('clock-bot').textContent);
  assert.notEqual(txtReloj, '∞', 'el reloj online está activo');

  // Cae el reloj de las blancas con material en el tablero -> pierde sin hacer jugada automática
  await j.f.evaluate(() => { baseClocks.w = 0.05; turnDesde = Date.now() - 200; });
  const fin1 = await j.esperarMensaje('AV_MATCH_END');
  assert.equal(fin1[0].payload.result, 'loss');
  assert.equal(await j.f.evaluate(() => history.length), 0, 'no hace jugada automática');
  assert.equal((await j.recibidos('AV_SEND_MOVE')).length, 0);
  await j.p.context().close();

  // Si el rival solo tiene el rey cuando se agota mi tiempo -> tablas
  const j2 = await conJuego(nav, 'juego-local-37.html');
  await j2.f.evaluate(() => buscarRanked(false));
  await j2.mandar({ type: 'AV_ROOM_READY', seat: 0, playersCount: 2, names: ['Vos', 'Rival'], seed: 1, privada: false, casual: false, ranked: true });
  await j2.f.waitForFunction(() => cfg.modo === 'online' && Net.listo);
  await j2.f.evaluate(() => {
    board = board.map(r => r.map(() => null));
    board[7][4] = 'K'; board[6][0] = 'Q'; board[0][4] = 'k';
    turn = 'w'; baseClocks.w = 0.05; turnDesde = Date.now() - 200;
  });
  const fin2 = await j2.esperarMensaje('AV_MATCH_END');
  assert.equal(fin2[0].payload.result, 'draw');
  await j2.p.context().close();
});

test('MEDIOS 4: Tutti Frutti rechaza ASDFG en pareceValida y contra el bot lo que no está en LISTADO vale 0', async () => {
  const j = await conJuego(nav, 'tutti-frutti.html');
  const r = await j.f.evaluate(() => {
    const asdfg = pareceValida('ASDFG', 'A');
    const asdfa = pareceValida('ASDFA', 'A');
    const abstracto = pareceValida('ABSTRACTO', 'A');
    beginMatch('solo', 2, 1);
    matchId++;
    activeLetter = 'A';
    // "Araña" está en el listado (100 pts); "Aotilaneso" parece palabra pero NO está en LISTADO (0 pts contra el bot)
    roundAnswers = [
      { nombre: 'Aotilaneso', animal: 'Araña', pais: 'Areliano', color: 'Amarillo', comida: 'Asdfg' },
      { nombre: 'Ana', animal: 'Alce', pais: 'Argentina', color: 'Azul', comida: 'Arroz' }
    ];
    evaluateRound();
    return { asdfg, asdfa, abstracto, pts: puntosRonda(1)[0] };
  });
  assert.equal(r.asdfg, false, 'pareceValida("ASDFG", "A") tiene que dar false');
  assert.equal(r.asdfa, false);
  assert.equal(r.abstracto, true);
  assert.deepEqual(r.pts, { nombre: 0, animal: 100, pais: 0, color: 100, comida: 0 });
  await j.p.context().close();
});

test('MEDIOS 6: Ocho Loco online no manda las manos ajenas ni el mazo en claro', async () => {
  const j = await conJuego(nav, 'ocho-loco.html');
  await j.f.evaluate(() => startGame('ranked'));
  await j.esperarMensaje('AV_FIND_MATCH');
  await j.mandar({ type: 'AV_ROOM_READY', seat: 0, playersCount: 2, names: ['Vos', 'Rival'], seed: 42, privada: false, casual: false, ranked: true });
  await j.f.waitForFunction(() => document.getElementById('gameScreen').classList.contains('active'));

  const mem = await j.f.evaluate(() => ({
    manoRivalOculta: players[1].hand.every(c => c.hidden === true && c.value === '?'),
    mazoOculto: deck.every(c => c.hidden === true && c.value === '?'),
    manoPropiaReal: players[0].hand.every(c => !c.hidden && c.value !== '?'),
  }));
  assert.deepEqual(mem, { manoRivalOculta: true, mazoOculto: true, manoPropiaReal: true });

  await j.f.evaluate(() => syncOnlineState());
  const env = (await j.esperarMensaje('AV_SEND_STATE'))[0].state;
  assert.equal(env.deck, undefined, 'no viaja el mazo en claro');
  assert.equal(env.hands, undefined, 'no viajan las manos en claro');
  assert.deepEqual(env.counts, [7, 7]);
  assert.equal(typeof env.deckLen, 'number');
  await j.p.context().close();
});

test('MEDIOS 5 y BAJOS 7: Service Worker guarda pages/social.html y portadas sin SDK, y muestra "Sin conexión" en subpáginas no cacheadas', async () => {
  const p = await nav.pagina('sw-test', { serviceWorkers: 'allow' });
  await p.goto(nav.base + 'index.html');
  await hasta(() => p.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return !!(reg && reg.active && navigator.serviceWorker.controller);
  }), 12000, 'service worker activo');

  // Espera a que termine la precarga y las portadas en segundo plano
  await hasta(() => p.evaluate(async () => {
    const c = await caches.open('altovicio-v32');
    const s = await c.match(new URL('pages/social.html', location.href).href);
    const t = await c.match(new URL('assets/thumbs/cap-game-011.webp?v=23', location.href).href);
    return !!(s && t);
  }), 15000, 'social.html y portadas sin SDK en caché');

  // Sin conexión: pages/social.html abre desde caché con sus estilos propios
  await p.context().setOffline(true);
  await p.goto(nav.base + 'pages/social.html');
  assert.match(await p.title(), /Social/i);

  // Si social.html (o cualquier otra subpágina bajo pages/) no estuviera en caché, muestra "Sin conexión" en vez de index.html
  await p.evaluate(async () => {
    const c = await caches.open('altovicio-v32');
    await c.delete(new URL('social.html', location.href).href, { ignoreSearch: true });
  });
  await p.reload();
  const body = await p.evaluate(() => ({ title: document.title, text: document.body.innerText }));
  assert.equal(body.title, 'Sin conexión');
  assert.match(body.text, /Sin conexión/);
  await p.context().setOffline(false);
  await p.context().close();
});
