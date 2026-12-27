// V26.2 · Salir, cerrar la app y emparejar: lo que hace el visor (js/av-portal.js) con dos y tres navegadores reales.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, leer, escribir, esperar, espiar, mensajes } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const fr = p => p.frame({ url: /pages\/games\// });
async function cargar(p, id) {
  await p.goto(`${nav.base}pages/juego.html?id=${id}&directo=1`);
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
const buscar = (p, n = 2, casual = false) => fr(p).evaluate(([k, c]) => { window.selectedPlayers = k; parent.postMessage({ type: 'AV_FIND_MATCH', gameId: AltoVicioSDK.gameId, playersCount: k, casual: c }, '*'); }, [n, casual]);
const boton = (p, txt) => fr(p).getByText(txt).first().click();
async function hasta(fn, ms = 15000, que = 'condición') {
  const t = Date.now();
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) assert.fail('no se cumplió a tiempo: ' + que); await esperar(200); }
}
const llega = (p, tipo, ms) => hasta(async () => { const m = await mensajes(fr(p), tipo); return m.length && m; }, ms, tipo);
const elo = (p, id = 'game-060') => p.evaluate(async j => ((await Storage.getUsuario()).ranked || {})[j] || null, id);
const monedas = p => p.evaluate(async () => (await Storage.getUsuario()).monedas || 0);
const sala = async (estado, id = 'game-060') => Object.entries((await leer('rooms')) || {}).filter(([, r]) => r.status === estado && r.gameId === id);
async function pareja(etiqueta, texto = '🏆 Ranked') {
  await prepararBase();
  const A = await entrar('A-' + etiqueta), B = await entrar('B-' + etiqueta);
  await boton(A, texto);
  await hasta(async () => (await sala('waiting')).length, 10000, 'sala en espera');
  await boton(B, texto);
  await Promise.all([llega(A, 'AV_ROOM_READY'), llega(B, 'AV_ROOM_READY')]);
  return { A, B };
}

test('Salir de un Ranked: gana el que queda y el que salió pierde Elo una sola vez', async () => {
  const { A, B } = await pareja('salir');
  await B.evaluate(() => { document.getElementById('juego-iframe').contentWindow.eval('window.confirm = () => true'); });
  await fr(B).locator('#btnBack').click();
  const fin = await hasta(async () => { const r = await elo(A); return r && r.partidas === 1 && r; }, 15000, 'Elo del que queda');
  assert.ok(fin.elo > 1000, 'el que queda suma');
  assert.match(await fr(A).evaluate(() => document.body.innerText), /abandon/i);
  // El que salió vuelve al lobby (o a cualquier página): la derrota ya está, y no se repite al volver a entrar
  await esperar(1500);
  await cargar(B, 'game-060');
  const p1 = await hasta(() => elo(B), 8000, 'derrota registrada');
  assert.equal(p1.partidas, 1); assert.ok(p1.elo < 1000);
  await cargar(B, 'game-060'); await esperar(1000);
  const p2 = await elo(B);
  assert.equal(p2.partidas, 1, 'una sola vez'); assert.equal(p2.elo, p1.elo);
  await A.context().close(); await B.context().close();
});

test('Cerrar la pestaña: una reconexión corta se tolera; pasado el plazo gana el que queda y la derrota se aplica al volver', async () => {
  const { A, B } = await pareja('cerrar');
  await A.evaluate(() => { AVPortal.rooms.AUSENCIA_MS = 6000; });
  const ctx = B.context();
  // Corte corto
  await B.evaluate(() => firebase.database().goOffline());
  await llega(A, 'AV_PEER_STATUS');
  await esperar(1500);
  await B.evaluate(() => firebase.database().goOnline());
  await hasta(async () => (await mensajes(fr(A), 'AV_PEER_STATUS')).some(m => m.online), 8000, 'volvió');
  await esperar(7000);
  assert.ok(!(await mensajes(fr(A), 'AV_PEER_STATUS')).some(m => m.left), 'una reconexión corta no es abandono');
  assert.equal((await mensajes(A.mainFrame(), 'x').catch(() => [])).length, 0);

  await B.close();                                        // cierra la app de golpe
  await hasta(async () => (await mensajes(fr(A), 'AV_PEER_STATUS')).some(m => m.left), 15000, 'abandono por ausencia');
  await hasta(async () => { const r = await elo(A); return r && r.partidas === 1 && r.elo > 1000; }, 15000, 'victoria del que queda');

  // Vuelve a abrir el sitio (otro juego cualquiera) más tarde: ahí se le aplica la derrota, una vez
  const B2 = await ctx.newPage();
  await B2.goto(nav.base + 'pages/juego.html?id=game-060&directo=1');
  await B2.evaluate(() => { const k = 'altovicio_ranked_pendiente', p = JSON.parse(localStorage.getItem(k) || 'null'); if (p) { p.vivo = Date.now() - 200000; localStorage.setItem(k, JSON.stringify(p)); } });
  await B2.goto(nav.base + 'pages/juego.html?id=game-061&directo=1');
  const r = await hasta(() => elo(B2).catch(() => null), 10000, 'derrota pendiente');
  assert.equal(r.partidas, 1); assert.ok(r.elo < 1000);
  await B2.reload(); await esperar(2000);
  assert.equal((await elo(B2)).partidas, 1);
  await A.context().close(); await ctx.close();
});

test('Casual: salir no toca el Elo', async () => {
  const { A, B } = await pareja('casual', '🌐 Online Casual');
  await B.evaluate(() => AVPortal.rooms.salir());
  await hasta(async () => (await mensajes(fr(A), 'AV_PEER_STATUS')).some(m => m.left), 8000, 'abandono');
  await esperar(2500);
  assert.equal(await elo(A), null); assert.equal(await elo(B), null);
  await A.context().close(); await B.context().close();
});

test('Si los dos dicen que ganaron, no se paga ni se mueve el Elo', async () => {
  const { A, B } = await pareja('doble');
  const [ma, mb] = [await monedas(A), await monedas(B)];
  for (const p of [A, B]) await fr(p).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: 'win' } }, '*'));
  await esperar(4000);
  assert.deepEqual([await elo(A), await elo(B)], [null, null]);
  assert.deepEqual([await monedas(A), await monedas(B)], [ma, mb]);
  await A.context().close(); await B.context().close();
});

// El anfitrión intenta borrar la sala con su propia sesión, como desde la consola del navegador
const borrarSala = p => p.evaluate(() => { const k = AVPortal.rooms.ref.key; return firebase.database().ref('rooms/' + k).remove().then(() => 'borrada', () => 'rechazada'); });
const anfitrion = async (A, B) => (await A.evaluate(() => AVPortal.rooms.seat)) === 0 ? [A, B] : [B, A];

test('V30.1 · El anfitrión no puede borrar la sala: ni a mitad de partida ni después de que ganó el rival', async () => {
  const { A, B } = await pareja('borrar'), [H, I] = await anfitrion(A, B);
  await hasta(async () => (await sala('playing')).length, 5000, 'sala en juego');
  assert.equal(await borrarSala(H), 'rechazada');
  await esperar(1500);
  assert.deepEqual([await elo(H), await elo(I)], [null, null]);
  await dice(I, 'win'); await esperar(1000);
  assert.equal(await borrarSala(H), 'rechazada', 'después de que ganó el rival');
  await dice(H, 'loss');
  const [h, i] = [await hasta(() => elo(H), 8000, 'derrota'), await hasta(() => elo(I), 8000, 'victoria')];
  assert.ok(h.elo < 1000 && i.elo > 1000);
  await A.context().close(); await B.context().close();
});

test('V30.1 · Si la sala desaparece entera, no gana nadie: sin Elo, sin premio y sin Ranked pendiente', async () => {
  const { A, B } = await pareja('sin-sala');
  const antes = [await monedas(A), await monedas(B)], [[id]] = await hasta(async () => { const s = await sala('playing'); return s.length && s; }, 5000, 'sala en juego');
  await fr(A).evaluate(() => { window.__viejo = true; });
  await escribir('rooms/' + id, null);                     // con permisos de administrador: como si las reglas nuevas no estuvieran
  await hasta(async () => (await Promise.all([A, B].map(p => p.evaluate(() => !AVPortal.rooms.ref)))).every(Boolean), 8000, 'los dos salen');
  // El visor recarga el juego para volver al menú: se espera a que esté de nuevo en pie
  await hasta(() => fr(A).evaluate(() => document.readyState === 'complete' && typeof AltoVicioSDK === 'object' && !window.__viejo).catch(() => false), 10000, 'juego recargado');
  await dice(A, 'win'); await esperar(2500);               // y el que la borró dice que ganó
  assert.deepEqual([await elo(A), await elo(B)], [null, null]);
  assert.deepEqual([await monedas(A), await monedas(B)], antes);
  for (const p of [A, B]) assert.deepEqual(await p.evaluate(() => [Storage.rankedPendiente() || null, Storage.victoriasPendientes()]), [null, []]);
  await A.context().close(); await B.context().close();
});

test('V30.1 · Sala borrada después de avisar que ganó: el aviso propio no alcanza para cobrar', async () => {
  const { A, B } = await pareja('aviso-solo');
  const [[id]] = await hasta(async () => { const s = await sala('playing'); return s.length && s; }, 5000, 'sala en juego');
  const veredicto = ps => A.evaluate(p => AVPortal.victorias.veredicto({ uid: 'yo' }, { ps: p, visto: {} }), ps);
  assert.equal(await veredicto({ yo: { fin: 'win' } }), 'choque');
  assert.equal(await veredicto({ yo: { seat: 0, fin: 'win' }, otro: { seat: 1, fin: 'loss' } }), 'vale');
  assert.equal(await veredicto({ yo: { seat: 0, fin: 'win' } }), 'vale', 'el rival borró solo su jugador: abandonó');
  await dice(A, 'win'); await esperar(800); await escribir('rooms/' + id, null); await esperar(2500);
  assert.equal(await elo(A), null);
  await A.context().close(); await B.context().close();
});

test('V30.1 · El que borra solo su jugador abandona: gana el que queda', async () => {
  const { A, B } = await pareja('me-borro');
  await B.evaluate(() => AVPortal.rooms.ref.child('players/' + AVPortal.rooms.uid).remove());
  const r = await hasta(() => elo(A), 10000, 'victoria del que queda');
  assert.ok(r.elo > 1000);
  await A.context().close(); await B.context().close();
});

const dice = (p, result) => fr(p).evaluate(r => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: r } }, '*'), result);

test('V26.4 · Decir que ganó al arrancar no paga: el que juega de verdad cobra cuando gana', async () => {
  const { A, B } = await pareja('falsa');
  const [ma, mb] = [await monedas(A), await monedas(B)];
  await dice(B, 'win');
  await esperar(4500);
  await fr(A).evaluate(() => handleColumnClick(3));
  await esperar(7000);
  assert.equal(await elo(B), null, 'B no sube el Elo'); assert.equal(await monedas(B), mb, 'B no cobra');
  await dice(A, 'win');
  const r = await hasta(() => elo(A), 8000, 'A cobra su victoria');
  assert.equal(r.partidas, 1); assert.ok(r.elo > 1000);
  await hasta(async () => (await monedas(A)) > ma, 5000, 'monedas de A');
  await esperar(1500);
  assert.equal(await elo(B), null); assert.equal(await monedas(B), mb);
  assert.deepEqual(await B.evaluate(() => Storage.victoriasPendientes()), [], 'la de B se descarta');
  await A.context().close(); await B.context().close();
});

test('V26.4 · La victoria se acredita cuando el rival manda su resultado, aunque quien ganó haya recargado', async () => {
  const { A, B } = await pareja('espera');
  await dice(B, 'win');
  await esperar(2000);
  assert.equal(await elo(B), null, 'todavía no');
  await cargar(B, 'game-061');                             // otro juego: la pendiente se revisa igual
  assert.equal((await B.evaluate(() => Storage.victoriasPendientes())).length, 1);
  await dice(A, 'loss');
  const [rb, ra] = [await hasta(() => elo(B), 10000, 'Elo de B'), await hasta(() => elo(A), 5000, 'Elo de A')];
  assert.ok(rb.elo > 1000 && ra.elo < 1000); assert.equal(rb.partidas, 1);
  await cargar(B, 'game-060');
  assert.equal((await elo(B)).partidas, 1, 'una sola vez');
  await A.context().close(); await B.context().close();
});

test('V28 · Decir que ganó y salir con la partida abierta: pasado el plazo gana el que queda', async () => {
  const { A, B } = await pareja('gana-y-sale');
  await A.evaluate(() => { AVPortal.rooms.AUSENCIA_MS = 6000; });
  await dice(B, 'win');
  await esperar(500);
  await B.close();
  await esperar(3000);
  assert.ok(!(await mensajes(fr(A), 'AV_PEER_STATUS')).some(m => m.left), 'todavía no: puede ser cierto');
  assert.equal(await elo(A), null);
  const r = await hasta(() => elo(A), 15000, 'victoria del que queda');
  assert.ok(r.elo > 1000); assert.equal(r.partidas, 1);
  await A.context().close();
});

test('V26.4 · Rival con la app en segundo plano: se paga recién cuando pasa el plazo sin conexión', async () => {
  const { A, B } = await pareja('fondo');
  await B.evaluate(() => { AVPortal.rooms.AUSENCIA_MS = 6000; });
  await dice(B, 'win');
  await A.evaluate(() => firebase.database().goOffline());
  await esperar(4000);
  assert.equal(await elo(B), null, 'puede volver');
  await A.evaluate(() => firebase.database().goOnline());
  await esperar(6000);
  assert.equal(await elo(B), null, 'volvió: sigue pendiente');
  await A.evaluate(() => firebase.database().goOffline());
  await hasta(() => elo(B), 15000, 'pasado el plazo se acredita');
  await A.context().close(); await B.context().close();
});

test('V26.4 · Un resultado "ranked" sin sala en juego no se paga', async () => {
  const P = await entrar('sinsala');
  const m = await monedas(P);
  await dice(P, 'win'); await esperar(1500);
  assert.equal(await monedas(P), m); assert.equal(await elo(P), null);
  await P.context().close();
});

test('AV_MATCH_END de otro juego o con resultado inventado se ignora', async () => {
  const P = await entrar('gameId');
  const m = await monedas(P);
  await fr(P).evaluate(() => {
    parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: 'ludo', mode: 'solo', playersCount: 1, result: 'win' } }, '*');
    parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'solo', playersCount: 1, result: 'super' } }, '*');
  });
  await esperar(1200);
  assert.equal(await monedas(P), m, 'no se paga');
  await fr(P).evaluate(() => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'solo', playersCount: 1, result: 'win' } }, '*'));
  await hasta(async () => (await monedas(P)) > m, 5000, 'el válido sí se paga');
  await P.context().close();
});

test('Al pasar al bot, cerrar la app no borra la cola de otro', async () => {
  await prepararBase();
  const A = await entrar('bot-A');
  await buscar(A);
  await llega(A, 'AV_MATCH_BOT', 15000);
  // Otro jugador queda esperando después
  const t = Date.now();
  await escribir('avMatch/game-060_2', { room: '-Otra', by: 'otro', t, libres: 1 });
  await A.close();
  await esperar(2000);
  assert.ok(await leer('avMatch/game-060_2'), 'la entrada del otro tiene que seguir en la cola');
  await A.context().close();
});

test('Si mi lugar en la cola se pierde, no se queda esperando: vuelve a buscar o pasa al bot', async () => {
  await prepararBase();
  const A = await entrar('cola');
  await buscar(A);
  await hasta(() => leer('avMatch/game-060_2'), 8000, 'entrada en la cola');
  // Alguien tomó el último lugar y nunca llegó
  await escribir('avMatch/game-060_2', null);
  await llega(A, 'AV_MATCH_BOT', 45000);
  await A.context().close();
});

test('De a 3: el que cancela en espera libera su asiento y su lugar, y no se lo cuenta como presente', async () => {
  await prepararBase();
  const A = await entrar('tres-A', 'game-061'), B = await entrar('tres-B', 'game-061'), C = await entrar('tres-C', 'game-061'), D = await entrar('tres-D', 'game-061');
  await buscar(A, 3); await hasta(() => leer('avMatch/game-061_3'), 8000, 'cola');
  await buscar(B, 3);
  const [id] = (await hasta(async () => { const s = await sala('waiting', 'game-061'); return s.length && Object.keys(s[0][1].players || {}).length === 2 && s[0]; }, 8000, 'dos en la sala'));
  await fr(B).evaluate(() => parent.postMessage({ type: 'AV_CANCEL_MATCH' }, '*'));
  await hasta(async () => { const r = await leer('rooms/' + id); return r && Object.keys(r.players).length === 1 && !(r.seats || {})[1]; }, 6000, 'asiento libre');
  assert.equal((await leer('avMatch/game-061_3')).libres, 2, 'el lugar vuelve a la cola');
  await buscar(C, 3); await esperar(1500);
  assert.equal((await mensajes(fr(A), 'AV_ROOM_READY')).length, 0, 'faltaba uno: no tiene que empezar contando al que se fue');
  await buscar(D, 3);
  const rs = await Promise.all([A, C, D].map(p => llega(p, 'AV_ROOM_READY')));
  assert.deepEqual(rs.map(r => r[0].seat).sort(), [0, 1, 2]);
  for (const p of [A, B, C, D]) await p.context().close();
});

// Un celular con la hora mal puesta: Date.now() y new Date()
const corrido = ms => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ms); } static now() { return D.now() + ms; } }; };
test('Con el reloj del celular corrido dos horas se empareja igual', async () => {
  await prepararBase();
  const A = await entrar('hora-A');
  const B = await nav.pagina('hora-B');
  await B.addInitScript(corrido, 7200000);
  await cargar(B, 'game-060');
  await buscar(A); await hasta(() => leer('avMatch/game-060_2'), 8000, 'cola');
  await buscar(B);
  await Promise.all([llega(A, 'AV_ROOM_READY'), llega(B, 'AV_ROOM_READY')]);
  // El código de sala también vence por la hora del servidor
  const C = await nav.pagina('hora-C');
  await C.addInitScript(corrido, -5 * 3600000);
  await cargar(C, 'game-060');
  const r = await C.evaluate(() => AVPortal.crearSalaCodigo());
  const cod = await leer('avCodigos/' + r.codigo);
  assert.ok(Math.abs((cod.t || cod.at || 0) - Date.now()) < 60000, 'la hora del código es la del servidor: ' + JSON.stringify(cod));
  for (const p of [A, B, C]) await p.context().close();
});
