// Reglas de Realtime Database (firebase/database.rules.json) contra el emulador.
// Cada caso dice si la escritura/lectura tiene que pasar (true) o ser rechazada (false).
// Se corre con: npm run reglas  (desde tests/, levanta el emulador solo)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

let env, A, B, C, D, X;
const sala = { gameId: 'game-060', n: 2, host: 'A', status: 'waiting', created: 1 };

// Junta los casos que fallan y los muestra todos juntos al final de cada bloque.
function bloque() {
  const fallas = [];
  const t = async (nombre, p, debe) => {
    try { await (debe ? assertSucceeds(p) : assertFails(p)); }
    catch (e) { fallas.push(`${nombre}: tenía que ${debe ? 'pasar' : 'ser rechazada'} (${String(e.message).slice(0, 100)})`); }
  };
  t.fin = () => assert.deepEqual(fallas, [], 'casos que fallaron:\n' + fallas.join('\n'));
  return t;
}

before(async () => {
  const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');
  env = await initializeTestEnvironment({
    projectId: 'demo-av',
    database: { host, port: Number(port), rules: fs.readFileSync(path.join(__dirname, '..', '..', 'firebase', 'database.rules.json'), 'utf8') },
  });
  await env.clearDatabase();
  const db = u => env.authenticatedContext(u).database();
  [A, B, C, D, X] = ['A', 'B', 'C', 'D', 'X'].map(db);
});
after(async () => { if (env) await env.cleanup(); });

test('V30.1 · el anfitrión no puede borrar una partida empezada ni terminada', async () => {
  const t = bloque();
  const armar = (id, status, n = 2, seats = { 0: 'A', 1: 'B' }, fin = {}) => env.withSecurityRulesDisabled(c => c.database().ref('rooms/' + id).set({ ...sala, n, status, seats,
    players: { A: { seat: 0, name: 'A', ...fin.A }, B: { seat: 1, name: 'B', ...fin.B } } }));
  await armar('bj', 'playing');
  await t('borrar a mitad de partida', A.ref('rooms/bj').remove(), false);
  await t('volver a "waiting" para borrar', A.ref('rooms/bj/status').set('waiting'), false);
  await t('borrar el status', A.ref('rooms/bj/status').remove(), false);
  await t('status inventado', A.ref('rooms/bj/status').set('x'), false);
  await t('borrar jugadores', A.ref('rooms/bj/players').remove(), false);
  await t('borrar al rival', A.ref('rooms/bj/players/B').remove(), false);
  await t('borrar los asientos', A.ref('rooms/bj/seats').remove(), false);
  await t('borrar las jugadas', A.ref('rooms/bj/ev').remove(), false);
  await t('repetir "playing" (lo marcan todos)', B.ref('rooms/bj/status').set('playing'), true);
  await t('pasar a "done"', A.ref('rooms/bj/status').set('done'), true);
  await t('borrar después de pasar a "done"', A.ref('rooms/bj').remove(), false);
  await t('de "done" a "playing"', A.ref('rooms/bj/status').set('playing'), false);
  await armar('bg', 'done', 2, { 0: 'A', 1: 'B' }, { B: { fin: 'win' } });
  await t('borrar después de que ganó el rival', A.ref('rooms/bg').remove(), false);
  await armar('bw', 'waiting');
  await t('anfitrión que nunca marcó "playing": llena, no se borra', A.ref('rooms/bw').remove(), false);
  await t('el invitado marca "playing"', B.ref('rooms/bw/status').set('playing'), true);
  await armar('b3', 'waiting', 3);
  await t('de a 3 con un lugar libre: cancelar la espera', A.ref('rooms/b3').remove(), true);
  await armar('b4', 'waiting', 3, { 0: 'A', 1: 'B', 2: 'C' });
  await t('de a 3 llena', A.ref('rooms/b4').remove(), false);
  t.fin();
});

test('salas AltoVicio SDK: asientos, jugadas y emotes', async () => {
  const t = bloque();
  await t('crear sala sin asiento', A.ref('rooms/r0').set(sala), false);
  await t('crear sala con asiento 0', A.ref('rooms/r1').set({ ...sala, seats: { 0: 'A' } }), true);
  await t('crear sala a nombre de otro', C.ref('rooms/r9').set({ ...sala, host: 'B', seats: { 0: 'B' } }), false);
  await t('anfitrión cambia n', A.ref('rooms/r1/n').set(4), false);
  await t('anfitrión reescribe la sala', A.ref('rooms/r1').update({ status: 'done', gameId: 'x' }), false);
  await t('A se sienta en 0', A.ref('rooms/r1/players/A').set({ seat: 0, name: 'A', online: true }), true);
  await t('B toma asiento 1', B.ref('rooms/r1/seats/1').set('B'), true);
  await t('C pisa asiento 1', C.ref('rooms/r1/seats/1').set('C'), false);
  await t('C asiento 2 en sala de 2', C.ref('rooms/r1/seats/2').set('C'), false);
  await t('C toma asiento 0', C.ref('rooms/r1/seats/0').set('C'), false);
  await t('C entra con asiento ajeno', C.ref('rooms/r1/players/C').set({ seat: 1, name: 'C' }), false);
  await t('C entra sin asiento', C.ref('rooms/r1/players/C').set({ name: 'C', online: false }), false);
  await t('C onDisconnect fantasma', C.ref('rooms/r1/players/C/online').set(false), false);
  await t('B entra en 1', B.ref('rooms/r1/players/B').set({ seat: 1, name: 'B', online: true, look: { e: 'e_smile' } }), true);
  await t('B se cambia al asiento 0', B.ref('rooms/r1/players/B/seat').set(0), false);
  await t('B actualiza online', B.ref('rooms/r1/players/B/online').set(false), true);
  await t('B actualiza look', B.ref('rooms/r1/players/B/look').set({ e: 'e_cool' }), true);
  await t('B guarda su Elo Ranked', B.ref('rooms/r1/players/B/elo').set(1240), true);
  await t('B no puede poner un Elo de 99999', B.ref('rooms/r1/players/B/elo').set(99999), false);
  await t('B no puede poner un Elo de texto', B.ref('rooms/r1/players/B/elo').set('1500'), false);
  await t('A pone playing', A.ref('rooms/r1/status').set('playing'), true);
  await t('B jugada con su asiento', B.ref('rooms/r1/ev').push({ by: 'B', seat: 1, t: 'MOVE', d: { col: 3 } }), true);
  await t('B jugada con asiento de A', B.ref('rooms/r1/ev').push({ by: 'B', seat: 0, t: 'MOVE', d: { col: 3 } }), false);
  await t('B jugada a nombre de A', B.ref('rooms/r1/ev').push({ by: 'A', seat: 0, t: 'MOVE', d: { col: 3 } }), false);
  await t('A jugada sin campo seat', A.ref('rooms/r1/ev').push({ by: 'A', t: 'MOVE', d: { col: 3 } }), false);
  await t('C (afuera) jugada', C.ref('rooms/r1/ev').push({ by: 'C', seat: 1, t: 'MOVE' }), false);
  await t('anfitrión escribe jugada de B', A.ref('rooms/r1/ev/zz').set({ by: 'B', seat: 1, t: 'MOVE' }), false);
  await t('B emote propio', B.ref('rooms/r1/emotes').push({ by: 'B', seat: 1, e: 2 }), true);
  await t('B emote con asiento de A', B.ref('rooms/r1/emotes').push({ by: 'B', seat: 0, e: 2 }), false);
  await t('C lee sala ajena', C.ref('rooms/r1').get(), false);
  await t('B lee la sala', B.ref('rooms/r1').get(), true);
  await t('B suelta asiento ya jugando', B.ref('rooms/r1/seats/1').remove(), false);

  // Sala de 4: no se entra después de empezar
  await t('sala de 4', A.ref('rooms/r4').set({ ...sala, n: 4, seats: { 0: 'A' } }), true);
  await t('B asiento 3 en sala de 4', B.ref('rooms/r4/seats/3').set('B'), true);
  await A.ref('rooms/r4/players/A').set({ seat: 0, name: 'A' });
  await A.ref('rooms/r4/status').set('playing');
  await t('C entra con la sala empezada', C.ref('rooms/r4/seats/1').set('C'), false);
  await t('crear n=5', A.ref('rooms/r5').set({ ...sala, n: 5, seats: { 0: 'A' } }), false);

  // Desafío: solo el invitado
  await t('desafío', A.ref('rooms/rd').set({ ...sala, privada: true, invitado: 'X', seats: { 0: 'A' } }), true);
  await t('C se cuela en desafío', C.ref('rooms/rd/seats/1').set('C'), false);
  await t('invitado entra', X.ref('rooms/rd/seats/1').set('X'), true);
  await t('invitado sale en espera', X.ref('rooms/rd/seats/1').remove(), true);
  await t('anfitrión suelta asiento 0', A.ref('rooms/rd/seats/0').remove(), false);
  // Sala con código: cualquiera con el código
  await t('sala con código', A.ref('rooms/rc').set({ ...sala, privada: true, codigo: 'AB23', seats: { 0: 'A' } }), true);
  await t('C lee sala con código', C.ref('rooms/rc').get(), true);
  await t('C entra con código', C.ref('rooms/rc/seats/1').set('C'), true);
  await t('anfitrión borra la sala llena (la partida puede haber empezado)', A.ref('rooms/rc').remove(), false);
  await C.ref('rooms/rc/seats/1').remove();
  await t('anfitrión borra la sala en espera', A.ref('rooms/rc').remove(), true);
  await t('B no borra sala ajena', B.ref('rooms/r1').remove(), false);
  t.fin();
});

test('Ajedrez / Pool / PPT (anfitrión + invitado)', async () => {
  const t = bloque();
  await t('crear sala ajedrez', A.ref('chessRooms/QWER').set({ host: 'A', status: 'waiting' }), true);
  await t('C pisa sala ajedrez', C.ref('chessRooms/QWER').set({ host: 'C' }), false);
  await t('B lee sala con lugar', B.ref('chessRooms/QWER').get(), true);
  await t('B se une', B.ref('chessRooms/QWER').update({ guest: 'B', guestNombre: 'B', status: 'playing' }), true);
  await t('C lee sala llena', C.ref('chessRooms/QWER').get(), false);
  await t('C se une a sala llena', C.ref('chessRooms/QWER').update({ guest: 'C' }), false);
  await t('C borra sala', C.ref('chessRooms/QWER').remove(), false);
  await t('B juega', B.ref('chessRooms/QWER/moves').push({ m: 'e2e4' }), true);
  await t('B se adueña', B.ref('chessRooms/QWER/host').set('B'), false);
  await t('B lee', B.ref('chessRooms/QWER').get(), true);
  await t('A borra', A.ref('chessRooms/QWER').remove(), true);
  await t('pool crear', A.ref('gameRooms/POOL').set({ host: 'A', status: 'waiting' }), true);
  await t('pool joiner', B.ref('gameRooms/POOL').update({ joiner: 'B', joinerNombre: 'B' }), true);
  await t('pool C entra', C.ref('gameRooms/POOL').update({ joiner: 'C' }), false);
  await t('pool B termina', B.ref('gameRooms/POOL').update({ status: 'ended', leftBy: 1 }), true);
  await t('ppt crear', A.ref('gameRooms/rps_ZZZZ').set({ host: 'A', round: 1 }), true);
  await t('ppt guest', B.ref('gameRooms/rps_ZZZZ').update({ guest: 'B' }), true);
  await t('ppt C lee', C.ref('gameRooms/rps_ZZZZ').get(), false);
  t.fin();
});

test('Gartic / Gartic Phone', async () => {
  const t = bloque();
  for (const raiz of ['gartic', 'gor2phone']) {
    await t(raiz + ' crear', A.ref(raiz + '/GGGG').set({ host: 'A', status: 'lobby', players: { A: { name: 'A' } } }), true);
    await t(raiz + ' crear a nombre de otro', C.ref(raiz + '/HHHH').set({ host: 'B', status: 'lobby', players: { B: {} } }), false);
    await t(raiz + ' C lee lobby', C.ref(raiz + '/GGGG').get(), true);
    await t(raiz + ' C se une', C.ref(raiz + '/GGGG/players/C').set({ name: 'C' }), true);
    await t(raiz + ' D une a otro', D.ref(raiz + '/GGGG/players/X').set({ name: 'X' }), false);
    await t(raiz + ' A empieza', A.ref(raiz + '/GGGG').update({ status: 'playing', currentWord: 'perro' }), true);
    await t(raiz + ' D lee partida', D.ref(raiz + '/GGGG').get(), false);
    await t(raiz + ' D se une tarde', D.ref(raiz + '/GGGG/players/D').set({ name: 'D' }), false);
    await t(raiz + ' D escribe chat', D.ref(raiz + '/GGGG/chat').push({ text: 'hola' }), false);
    await t(raiz + ' D borra', D.ref(raiz + '/GGGG').remove(), false);
    await t(raiz + ' C escribe chat', C.ref(raiz + '/GGGG/chat').push({ text: 'hola' }), true);
    await t(raiz + ' C suma puntos al dibujante', C.ref(raiz + '/GGGG/players/A/score').set(10), true);
    await t(raiz + ' A traspasa y sale', A.ref(raiz + '/GGGG').update({ 'players/A': null, 'players/C/isHost': true, host: 'C' }), true);
    await t(raiz + ' A ya no lee', A.ref(raiz + '/GGGG').get(), false);
    await t(raiz + ' C borra al final', C.ref(raiz + '/GGGG').remove(), true);
  }
  t.fin();
});

test('Impostor', async () => {
  const t = bloque();
  await t('imp crear', A.ref('impost/IIII').set({ host: 'A', status: 'lobby', players: { A: { name: 'A' } } }), true);
  await t('imp B se une', B.ref('impost/IIII/players/B').set({ name: 'B' }), true);
  await t('imp A reparte', A.ref('impost/IIII__sec').set({ _host: { word: 'gato' }, A: { role: 'civil' }, B: { role: 'impostor' } }), true);
  await t('imp B reparte', B.ref('impost/IIII__sec').set({ B: { role: 'civil' } }), false);
  await t('imp D reparte', D.ref('impost/IIII__sec/B').set({ role: 'civil' }), false);
  await t('imp B lee su carta', B.ref('impost/IIII__sec/B').get(), true);
  await t('imp B lee la de A', B.ref('impost/IIII__sec/A').get(), false);
  await t('imp B lee _host', B.ref('impost/IIII__sec/_host').get(), false);
  await t('imp A lee _host', A.ref('impost/IIII__sec/_host').get(), true);
  await t('imp B chat', B.ref('impost/IIII__chat').push({ text: 'pista' }), true);
  await t('imp B lee chat', B.ref('impost/IIII__chat').get(), true);
  await t('imp D chat', D.ref('impost/IIII__chat').push({ text: 'spam' }), false);
  await t('imp D lee chat', D.ref('impost/IIII__chat').get(), false);
  await A.ref('impost/IIII/status').set('playing');
  await t('imp D lee partida', D.ref('impost/IIII').get(), false);
  await t('imp D se une tarde', D.ref('impost/IIII/players/D').set({ name: 'D' }), false);
  await t('imp A traspasa y sale', A.ref('impost/IIII').update({ 'players/A': null, 'players/B/isHost': true, host: 'B' }), true);
  await t('imp B limpia sec', B.ref('impost/IIII__sec').remove(), true);
  await t('imp B limpia chat', B.ref('impost/IIII__chat').remove(), true);
  await t('imp B borra sala', B.ref('impost/IIII').remove(), true);
  await env.withSecurityRulesDisabled(c => c.database().ref('impost/JJJJ__chat').set({ x: { text: 'viejo' } }));
  await t('imp limpia chat huérfano', D.ref('impost/JJJJ__chat').remove(), true);
  t.fin();
});

test('V26.2 · avMatch: solo la entrada propia, tomar o devolver un lugar, borrar la propia o reemplazar una vencida', async () => {
  const t = bloque();
  const R = n => ('sala-cola-' + n).padEnd(16, 'x');
  const nueva = (host, n, extra) => ({ gameId: 'game-061', n, host, status: 'waiting', created: 1, seats: { 0: host }, ...extra });
  await env.withSecurityRulesDisabled(async c => {
    const db = c.database();
    await db.ref('rooms/' + R(1)).set(nueva('A', 3)); await db.ref('rooms/' + R(2)).set(nueva('B', 3));
    await db.ref('rooms/' + R(3)).set(nueva('A', 2)); await db.ref('rooms/' + R(4)).set(nueva('A', 2, { casual: true }));
  });
  const e = (r, by, libres, dt = 0) => ({ room: R(r), by, t: Date.now() + dt, libres });
  const q = db => db.ref('avMatch/game-061_3'), q2 = db => db.ref('avMatch/game-061_2');
  await t('basura', q(A).set('hola'), false);
  await t('en nombre de otro', q(C).set(e(1, 'A', 2)), false);
  await t('con la sala de otro', q(C).set(e(1, 'C', 2)), false);
  await t('sala inexistente', q(A).set({ ...e(1, 'A', 2), room: 'no-existe-esta-sala' }), false);
  await t('libres fuera de rango', q(A).set(e(1, 'A', 3)), false);
  await t('libres con decimales', q(A).set(e(1, 'A', 1.5)), false);
  await t('t en el futuro', q(A).set(e(1, 'A', 2, 3600000)), false);
  await t('campo de más', q(A).set({ ...e(1, 'A', 2), x: 1 }), false);
  await t('sala de 2 en la cola de 3', q(A).set(e(3, 'A', 1)), false);
  await t('sala casual en la cola Ranked', q2(A).set(e(4, 'A', 1)), false);
  await t('sala casual en su cola', A.ref('avMatch/game-061_2_c').set(e(4, 'A', 1)), true);
  await t('clave inventada', A.ref('avMatch/cualquiera').set(e(1, 'A', 2)), false);
  const mia = e(1, 'A', 2);
  await t('crear la propia', q(A).set(mia), true);
  await t('renovar la propia', q(A).set({ ...mia, t: Date.now() }), true);
  const act = (await q(A).get()).val();
  await t('pisar una vigente', q(B).set(e(2, 'B', 2)), false);
  await t('borrar una ajena con 2 lugares', q(B).remove(), false);
  await t('cambiarle la sala', q(B).set({ ...act, room: R(2), libres: 1 }), false);
  await t('tomar un lugar cambiando t', q(B).set({ ...act, t: act.t - 5, libres: 1 }), false);
  await t('tomar un lugar', q(B).set({ ...act, libres: 1 }), true);
  await t('devolver un lugar sin estar en la sala', q(C).set({ ...act, libres: 2 }), false);
  await env.withSecurityRulesDisabled(c => c.database().ref('rooms/' + R(1)).update({ 'seats/1': 'B', 'players/B': { seat: 1, name: 'B' } }));
  await t('devolver el lugar propio', q(B).set({ ...act, libres: 2 }), true);
  await t('tomar otra vez', q(B).set({ ...act, libres: 1 }), true);
  // V26.4: para sacar la entrada hay que tener un asiento reservado en esa sala
  await t('borrar con 1 lugar sin asiento', q(C).remove(), false);
  await env.withSecurityRulesDisabled(c => c.database().ref('rooms/' + R(2) + '/seats/2').set('C'));
  await t('borrar con 1 lugar y asiento en otra sala', q(C).remove(), false);
  await t('reservar el último asiento', C.ref('rooms/' + R(1) + '/seats/2').set('C'), true);
  await t('tomar el último lugar (borra la entrada)', q(C).remove(), true);
  await env.withSecurityRulesDisabled(c => c.database().ref('avMatch/game-061_3').set(e(1, 'A', 2, -120000)));
  await t('reemplazar una vencida', q(B).set(e(2, 'B', 2)), true);
  await t('borrar la propia', q(B).remove(), true);
  await t('transacción sobre una cola vacía', q(B).remove(), true);
  t.fin();
});

test('V26.2 · fin de partida y presencia', async () => {
  const t = bloque();
  await env.withSecurityRulesDisabled(c => c.database().ref('rooms/rfin').set({ ...sala, status: 'playing', seats: { 0: 'A', 1: 'B' }, players: { A: { seat: 0, name: 'A' }, B: { seat: 1, name: 'B' } } }));
  await t('A dice que ganó', A.ref('rooms/rfin/players/A/fin').set('win'), true);
  await t('A no puede cambiar lo que dijo', A.ref('rooms/rfin/players/A/fin').set('loss'), false);
  await t('A no habla por B', A.ref('rooms/rfin/players/B/fin').set('loss'), false);
  await t('resultado inventado', B.ref('rooms/rfin/players/B/fin').set('gané'), false);
  await t('A se va después de decir que ganó', A.ref('rooms/rfin/players/A').update({ online: false, left: true }), true);
  const anon = env.authenticatedContext('N', { firebase: { sign_in_provider: 'anonymous' } }).database();
  const goo = env.authenticatedContext('G', { firebase: { sign_in_provider: 'google.com' } }).database();
  await env.withSecurityRulesDisabled(c => c.database().ref('presence/A').set({ online: true, roomId: 'abc' }));
  await t('una cuenta anónima no ve quién está conectado', anon.ref('presence/A').get(), false);
  await t('una cuenta de Google sí', goo.ref('presence/A').get(), true);
  await t('nadie lista a todos', goo.ref('presence').get(), false);
  t.fin();
});
