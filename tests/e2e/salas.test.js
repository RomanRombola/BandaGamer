// Salas online del AltoVicio SDK (Cuatro en Línea) con dos y tres navegadores reales.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, leer, escribir, esperar, espiar, mensajes } = require('../lib/navegador');

let nav, URL_JUEGO;
const fr = p => p.frame({ url: /cuatro-en-linea/ });
async function entrar(nombre) {
  const p = await nav.pagina(nombre);
  await p.goto(URL_JUEGO);
  await p.waitForFunction(() => window.AVPortal && document.querySelector('#juego-iframe'), null, { timeout: 15000 });
  await esperar(2000);
  await espiar(fr(p));
  return p;
}

before(async () => { await prepararBase(); nav = await abrir(); URL_JUEGO = nav.base + 'pages/juego.html?id=game-060'; });
after(async () => { if (nav) await nav.cerrar(); });

test('Ranked real: dos jugadores, jugadas con su asiento y trampas rechazadas', async () => {
  const A = await entrar('A'), B = await entrar('B');
  await fr(A).getByText('Online Ranked').first().click();
  await esperar(1500);
  await fr(B).getByText('Online Ranked').first().click();
  await esperar(4000);
  const [ra] = await mensajes(fr(A), 'AV_ROOM_READY'), [rb] = await mensajes(fr(B), 'AV_ROOM_READY');
  assert.ok(ra && rb, 'los dos tienen que recibir AV_ROOM_READY');
  assert.deepEqual(new Set([ra.seat, rb.seat]), new Set([0, 1]), 'asientos 0 y 1');
  assert.equal((await mensajes(fr(A), 'AV_MATCH_BOT')).length, 0, 'con dos jugadores no tiene que aparecer el bot');

  const [P0, P1] = ra.seat === 0 ? [A, B] : [B, A];
  await fr(P0).evaluate(() => parent.postMessage({ type: 'AV_SEND_MOVE', col: 3 }, '*'));
  await esperar(1500);
  const mov = await mensajes(fr(P1), 'AV_REMOTE_MOVE');
  assert.equal(mov.length, 1); assert.equal(mov[0].col, 3); assert.equal(mov[0].seat, 0);

  const todas = await leer('rooms');
  const roomId = Object.keys(todas).find(k => todas[k].status === 'playing' && todas[k].gameId === 'game-060');
  assert.ok(roomId && todas[roomId].seats[0] && todas[roomId].seats[1], 'la sala tiene que tener seats 0 y 1');

  // Trampa: el asiento 1 escribe directo en la base una jugada como si fuera el 0
  const t = await P1.evaluate(async rid => {
    const db = firebase.database(), uid = firebase.auth().currentUser.uid;
    return {
      falsa: await db.ref('rooms/' + rid + '/ev').push({ by: uid, seat: 0, t: 'MOVE', d: { col: 1 } }).then(() => 'paso', () => 'rechazada'),
      asiento: await db.ref('rooms/' + rid + '/players/' + uid + '/seat').set(0).then(() => 'paso', () => 'rechazada'),
    };
  }, roomId);
  assert.deepEqual(t, { falsa: 'rechazada', asiento: 'rechazada' });
  await esperar(1000);
  assert.equal((await mensajes(fr(P0), 'AV_REMOTE_MOVE')).length, 0, 'a 0 no le tiene que llegar ninguna jugada falsa');

  await fr(P1).evaluate(() => parent.postMessage({ type: 'AV_SEND_MOVE', col: 4 }, '*'));
  await fr(P1).evaluate(() => parent.postMessage({ type: 'AV_SEND_EMOTE', e: 1 }, '*'));
  await esperar(1500);
  const mov2 = await mensajes(fr(P0), 'AV_REMOTE_MOVE');
  assert.equal(mov2.length, 1); assert.equal(mov2[0].col, 4); assert.equal(mov2[0].seat, 1);
  const em = await mensajes(fr(P0), 'AV_EMOTE');
  assert.equal(em.length, 1, 'el emote de 1 tiene que llegar a 0'); assert.equal(em[0].seat, 1);

  // Un tercero (anónimo) intenta colarse
  const C = await entrar('C');
  const c = await C.evaluate(async rid => {
    const db = firebase.database(); const uid = (await firebase.auth().signInAnonymously()).user.uid;
    return {
      asiento: await db.ref('rooms/' + rid + '/seats/1').set(uid).then(() => 'paso', () => 'rechazada'),
      jugador: await db.ref('rooms/' + rid + '/players/' + uid).set({ seat: 1, name: 'C' }).then(() => 'paso', () => 'rechazada'),
      lectura: await db.ref('rooms/' + rid).get().then(() => 'paso', () => 'rechazada'),
    };
  }, roomId);
  assert.deepEqual(c, { asiento: 'rechazada', jugador: 'rechazada', lectura: 'rechazada' });
  assert.deepEqual([...A.errores, ...B.errores], []);
});

test('Ranked sin rival: a los 6 s aparece el bot', async () => {
  const S = await entrar('S');
  await fr(S).getByText('Online Ranked').first().click();
  await esperar(8500);
  const [bot] = await mensajes(fr(S), 'AV_MATCH_BOT');
  assert.ok(bot && bot.bot && bot.bot.name, 'tiene que llegar AV_MATCH_BOT con el nombre del bot');
  await esperar(1000);
  assert.ok((await fr(S).evaluate(() => document.body.innerText)).includes(bot.bot.name), 'el juego tiene que mostrar el nombre del bot');
  assert.deepEqual(S.errores, []);
});

test('Sala con código: entra uno, el tercero ve "llena" y el portal ignora jugadas con asiento ajeno', async () => {
  const A = await entrar('A2');
  const r = await A.evaluate(() => AVPortal.crearSalaCodigo());
  assert.match(r.codigo, /^[A-Z2-9]{4}$/);
  await A.goto(URL_JUEGO + '&avroom=' + r.room);
  await esperar(2500);
  const B = await entrar('B2');
  await B.evaluate(c => AVPortal.unirseConCodigo(c), r.codigo);
  await B.waitForURL(/avroom=/);
  await esperar(5000);
  const sala = await leer('rooms/' + r.room);
  assert.ok(sala.seats[0] && sala.seats[1], 'los dos sentados');
  assert.equal(Object.keys(sala.players).length, 2);
  assert.equal(sala.status, 'playing');

  await espiar(fr(A));
  // Una jugada falsa que llegó igual a la base (como con reglas viejas sin publicar): el visor la descarta
  await escribir('rooms/' + r.room + '/ev', { by: sala.seats[1], seat: 0, t: 'MOVE', d: { col: 2 } }, 'POST');
  await esperar(1500);
  assert.equal((await mensajes(fr(A), 'AV_REMOTE_MOVE')).length, 0, 'el visor tiene que ignorar la jugada con asiento ajeno');
  await fr(B).evaluate(() => parent.postMessage({ type: 'AV_SEND_MOVE', col: 5 }, '*'));
  await esperar(1500);
  const m = await mensajes(fr(A), 'AV_REMOTE_MOVE');
  assert.equal(m.length, 1); assert.equal(m[0].col, 5); assert.equal(m[0].seat, 1);

  const C = await entrar('C2');
  await C.evaluate(c => AVPortal.unirseConCodigo(c), r.codigo);
  await C.waitForURL(/avroom=/);
  await esperar(4000);
  assert.equal(Object.keys((await leer('rooms/' + r.room)).players).length, 2, 'el tercero no tiene que entrar');
  assert.match(await fr(C).evaluate(() => document.body.innerText), /llena|ya se jugó/i);
});
