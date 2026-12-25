// Reglas de Firestore (firebase/firestore.rules): solicitudes de amistad. Se corre con: npm run reglas
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

let env, ana, beto, caro;
before(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({
    projectId: 'demo-av',
    firestore: { host, port: Number(port), rules: fs.readFileSync(path.join(__dirname, '..', '..', 'firebase', 'firestore.rules'), 'utf8') },
  });
  await env.clearFirestore();
  [ana, beto, caro] = ['ana', 'beto', 'caro'].map(u => env.authenticatedContext(u).firestore());
});
after(async () => { if (env) await env.cleanup(); });

const dato = (uid, extra) => ({ uid, sentAt: 1, status: 'pending', ...extra });
// Los mismos lotes que arma js/social.js
function enviar(db, de, para) {
  const b = db.batch();
  b.set(db.doc(`friendRequests/${de}/outgoing/${para}`), dato(para));
  b.set(db.doc(`friendRequests/${para}/incoming/${de}`), dato(de, { nombre: de, avatar: '😊' }));
  return b.commit();
}
function aceptar(db, yo, de) {
  const b = db.batch();
  b.set(db.doc(`friends/${yo}/list/${de}`), { uid: de, since: 1 });
  b.set(db.doc(`friends/${de}/list/${yo}`), { uid: yo, since: 1 });
  for (const r of [`${yo}/incoming/${de}`, `${de}/outgoing/${yo}`, `${yo}/outgoing/${de}`, `${de}/incoming/${yo}`]) b.delete(db.doc('friendRequests/' + r));
  return b.commit();
}

test('nadie se inventa una solicitud recibida para forzar una amistad', async () => {
  await assertFails(caro.doc('friendRequests/caro/incoming/ana').set(dato('ana')));
  await assertFails(aceptar(caro, 'caro', 'ana'));
  await assertFails(caro.doc('friendRequests/beto/incoming/ana').set(dato('ana')));   // en nombre de otro
  await assertFails(caro.doc('friendRequests/beto/incoming/caro').set(dato('ana')));  // haciéndose pasar por otro
  await assertFails(caro.doc('friendRequests/beto/outgoing/caro').set(dato('caro')));
});

test('enviar, leer, aceptar y rechazar siguen andando', async () => {
  await assertSucceeds(enviar(ana, 'ana', 'beto'));
  await assertSucceeds(beto.collection('friendRequests/beto/incoming').get());
  await assertFails(caro.collection('friendRequests/beto/incoming').get());
  await assertFails(beto.doc('friendRequests/beto/incoming/ana').update({ status: 'x' }));
  await assertSucceeds(aceptar(beto, 'beto', 'ana'));
  assert.ok((await ana.doc('friends/ana/list/beto').get()).exists);

  await assertSucceeds(enviar(caro, 'caro', 'ana'));
  const b = ana.batch();                                                     // Social.rechazarSolicitud
  b.delete(ana.doc('friendRequests/ana/incoming/caro')); b.delete(ana.doc('friendRequests/caro/outgoing/ana'));
  await assertSucceeds(b.commit());
  await assertSucceeds(enviar(caro, 'caro', 'ana'));
  await assertSucceeds(caro.doc('friendRequests/ana/incoming/caro').delete());        // quien la mandó la cancela
});

// ── V26.3 · Chats, invitaciones, grupos y bloqueos ─────────────────────────
const firebase = require('firebase/compat/app').default; require('firebase/compat/firestore');
const TS = firebase.firestore.FieldValue.serverTimestamp;
const { increment, arrayUnion, arrayRemove } = firebase.firestore.FieldValue;
const db = uid => env.authenticatedContext(uid).firestore();
const admin = fn => env.withSecurityRulesDisabled(c => fn(c.firestore()));
const amigos = (...pares) => admin(async d => { for (const [a, b] of pares) { await d.doc(`friends/${a}/list/${b}`).set({ uid: b }); await d.doc(`friends/${b}/list/${a}`).set({ uid: a }); } });
const id = (a, b) => [a, b].sort().join('_');
// Lo mismo que arma Social.enviarMensaje
function escribir(de, para, extra = {}, resumen = {}) {
  const d = db(de), b = d.batch(), chat = d.doc(`chats/${id(de, para)}`);
  b.set(chat.collection('messages').doc(), { from: de, fromNombre: de, texto: 'hola', at: TS(), leido: false, ...extra });
  b.set(chat, { participants: [de, para], lastMessage: 'hola', lastAt: TS(), lastSenderUid: de, lastSenderNombre: de, [`unread_${para}`]: increment(1), ...resumen }, { merge: true });
  return b.commit();
}
const invitar = (de, para, extra = {}) => db(de).collection(`gameInvites/${para}/pending`).add({ from: de, fromNombre: de, juegoId: 'game-060', juegoNombre: 'Cuatro en Línea', roomId: null, at: TS(), ...extra });
function bloquear(yo, uid) {
  const d = db(yo), b = d.batch();
  b.set(d.doc(`blocks/${yo}/list/${uid}`), { uid, nombre: uid, at: TS() });
  for (const [x, y] of [[yo, uid], [uid, yo]]) { b.delete(d.doc(`friends/${x}/list/${y}`)); b.delete(d.doc(`friendRequests/${x}/incoming/${y}`)); b.delete(d.doc(`friendRequests/${x}/outgoing/${y}`)); }
  return b.commit();
}

test('chat: solo entre amigos, y los dos lados pueden escribir', async () => {
  await assertFails(escribir('c1', 'c2'));
  await db('c1').doc('friends/c1/list/c2').set({ uid: 'c2' });              // anotarme yo solo no alcanza
  await assertFails(escribir('c1', 'c2'));
  await amigos(['c1', 'c2']);
  await assertSucceeds(escribir('c1', 'c2'));
  await assertSucceeds(escribir('c2', 'c1'));
  await assertFails(db('c3').doc('chats/c1_c2').get());
  await assertFails(db('c3').collection('chats/c1_c2/messages').add({ from: 'c3', fromNombre: 'x', texto: 'x', at: TS(), leido: false }));
});

test('chat: los que ya existen se leen y se marcan leídos aunque ya no sean amigos', async () => {
  await admin(async d => {
    await d.doc('chats/v1_v2').set({ participants: ['v1', 'v2'], lastMessage: 'vieja', lastAt: 1, lastSenderUid: 'v2', lastSenderNombre: 'v2', unread_v1: 3 });
    await d.doc('chats/v1_v2/messages/m1').set({ from: 'v2', fromNombre: 'v2', texto: 'vieja', at: 1, leido: false });
  });
  const v1 = db('v1');
  assert.equal((await assertSucceeds(v1.collection('chats').where('participants', 'array-contains', 'v1').get())).size, 1);
  assert.equal((await assertSucceeds(v1.collection('chats/v1_v2/messages').orderBy('at').get())).size, 1);
  const b = v1.batch(); b.update(v1.doc('chats/v1_v2'), { unread_v1: 0 }); b.update(v1.doc('chats/v1_v2/messages/m1'), { leido: true });
  await assertSucceeds(b.commit());
  await assertFails(v1.doc('chats/v1_v2').update({ lastMessage: 'trucho' }));
  await assertFails(escribir('v1', 'v2'));
  await amigos(['v1', 'v2']);
  await assertSucceeds(escribir('v1', 'v2'));                               // se agregan de nuevo y la charla sigue
});

test('chat: largo del texto y campos permitidos', async () => {
  await amigos(['t1', 't2']);
  await assertSucceeds(escribir('t1', 't2', { texto: 'ñ'.repeat(500) }));
  await assertSucceeds(escribir('t1', 't2', { texto: '😀'.repeat(250) }));
  await assertSucceeds(escribir('t1', 't2', { tipo: 'desafio', juegoId: 'game-060', roomId: '-Nabcdefghijklmnopqr' }));
  for (const malo of [{ texto: 'a'.repeat(501) }, { texto: '' }, { texto: 5 }, { otro: 1 }, { from: 't2' }, { at: new Date(0) }, { leido: true }, { fromNombre: 'a'.repeat(61) },
    { tipo: 'desafio' }, { tipo: 'raro', juegoId: 'game-060', roomId: '-Nabcdefghijklmnopqr' }, { tipo: 'desafio', juegoId: '"><script>', roomId: '-Nabcdefghijklmnopqr' }]) await assertFails(escribir('t1', 't2', malo));
  for (const malo of [{ lastMessage: 'a'.repeat(61) }, { foto: 'x' }, { lastSenderUid: 't2' }, { participants: ['t1', 't3'] }, { unread_t1: 9 }]) await assertFails(escribir('t1', 't2', {}, malo));
});

test('invitaciones: solo a amigos y con los campos de siempre', async () => {
  await assertFails(invitar('i1', 'i2'));
  await amigos(['i1', 'i2']);
  await assertSucceeds(invitar('i1', 'i2'));
  for (const malo of [{ from: 'i2' }, { juegoId: 'x' }, { juegoNombre: 'a'.repeat(61) }, { extra: 1 }, { at: 1 }, { roomId: 'algo' }]) await assertFails(invitar('i1', 'i2', malo));
  assert.equal((await assertSucceeds(db('i2').collection('gameInvites/i2/pending').get())).size, 1);
});

test('bloquear: corta la amistad y no deja escribir, invitar, pedir amistad ni aceptar una vieja', async () => {
  await amigos(['b1', 'b2']);
  await assertSucceeds(bloquear('b1', 'b2'));
  await assertFails(escribir('b2', 'b1')); await assertFails(escribir('b1', 'b2'));
  await assertFails(invitar('b2', 'b1'));
  await assertFails(enviar(db('b2'), 'b2', 'b1'));
  await assertFails(db('b2').doc('blocks/b1/list/b2').get());                // no se entera
  await assertFails(db('b2').doc('blocks/b1/list/b2').delete());
  await assertFails(db('b2').doc('blocks/b1/list/b3').set({ uid: 'b3', nombre: '', at: TS() }));
  await admin(d => d.doc('friendRequests/b2/incoming/b1').set(dato('b1')));  // una solicitud que quedó de antes
  await assertFails(aceptar(db('b2'), 'b2', 'b1'));
  await assertSucceeds(db('b1').doc('blocks/b1/list/b2').delete());
  await assertSucceeds(enviar(db('b2'), 'b2', 'b1'));
});

// ── Grupos ──
const nombres = us => Object.fromEntries(us.map(u => [u, u]));
function crearGrupo(yo, gid, members, extra = {}) {
  const d = db(yo), b = d.batch(), ref = d.doc('groups/' + gid);
  b.set(ref, { nombre: 'Barrio', emoji: '👥', owner: yo, members, nombres: nombres(members), createdAt: TS(), lastMessage: 'creó', lastAt: TS(), lastSenderUid: null, lastSenderNombre: '', ...extra });
  b.set(ref.collection('messages').doc(), { from: yo, fromNombre: yo, texto: 'creó el grupo', tipo: 'sistema', at: TS() });
  return b.commit();
}
const sembrar = (gid, owner, members) => admin(d => d.doc('groups/' + gid).set({ nombre: 'Barrio', emoji: '👥', owner, members, nombres: nombres(members), createdAt: 1, lastMessage: 'x', lastAt: 1, lastSenderUid: null, lastSenderNombre: '' }));
const sumar = (yo, gid, us, extra = {}) => db(yo).doc('groups/' + gid).update({ members: arrayUnion(...us), ...Object.fromEntries(us.map(u => ['nombres.' + u, u])), ...extra });
function alGrupo(yo, gid, extra = {}, resumen = {}) {
  const d = db(yo), b = d.batch(), ref = d.doc('groups/' + gid);
  b.set(ref.collection('messages').doc(), { from: yo, fromNombre: yo, texto: 'hola', tipo: 'msg', at: TS(), ...extra });
  b.update(ref, { lastMessage: 'hola', lastAt: TS(), lastSenderUid: yo, lastSenderNombre: yo, unread_otro: increment(1), ...resumen });
  return b.commit();
}

test('grupos: crear y agregar, solo con amigos', async () => {
  const ocho = [1, 2, 3, 4, 5, 6, 7, 8].map(n => 'a' + n);
  await amigos(...ocho.map(a => ['g0', a]), ['g0', 'a9'], ['a1', 'z1']);
  await assertSucceeds(crearGrupo('g0', 'G1', ['g0', ...ocho]));             // el tope por escritura
  await assertFails(crearGrupo('g0', 'G2', ['g0', 'a1', 'desconocido']));
  await assertFails(crearGrupo('g0', 'G2', ['g0', 'a1'], { owner: 'a1' }));
  await assertFails(crearGrupo('g0', 'G2', ['g0', 'a1'], { nombre: 'a'.repeat(31) }));
  await assertFails(crearGrupo('g0', 'G2', ['g0', 'a1'], { basura: 'x' }));
  await assertFails(sumar('g0', 'G1', ['z1']));                              // no es amigo de g0…
  await assertSucceeds(sumar('a1', 'G1', ['z1']));                           // …pero sí de a1
  await assertFails(sumar('g0', 'G1', ['a9'], { nombre: 'Otro' }));
  await assertFails(sumar('g0', 'G1', ['a9'], { 'nombres.a1': 'Trucho' }));
  await assertSucceeds(sumar('g0', 'G1', ['a9']));
});

test('grupos: cada uno se saca a sí mismo; a otros, solo quien maneja el grupo', async () => {
  await sembrar('S1', 's0', ['s0', 's1', 's2', 's3']);
  const g = u => db(u).doc('groups/S1');
  await assertFails(g('s1').update({ members: arrayRemove('s2') }));
  await assertFails(g('s1').update({ members: arrayRemove('s1', 's2') }));
  await assertFails(g('s1').update({ members: arrayRemove('s1'), owner: 's2' }));
  await assertFails(g('s1').update({ owner: 's1' }));
  await assertSucceeds(g('s1').update({ members: arrayRemove('s1') }));
  await assertSucceeds(g('s0').update({ members: arrayRemove('s2') }));
  // Se va la dueña: pasa a quien sigue, no a cualquiera ni queda sin nadie a cargo
  await assertFails(g('s0').update({ members: arrayRemove('s0') }));
  await assertSucceeds(g('s0').update({ members: ['s3'], owner: 's3' }));
  // Último: borra mensajes y grupo
  await admin(d => d.doc('groups/S1/messages/m').set({ from: 's0', texto: 'x' }));
  await assertSucceeds(db('s3').doc('groups/S1/messages/m').delete());
  await assertSucceeds(g('s3').delete());
  await sembrar('S2', 's0', ['s0', 's1']);
  await admin(d => d.doc('groups/S2/messages/m').set({ from: 's0', texto: 'x' }));
  await assertFails(db('s1').doc('groups/S2/messages/m').delete());
  await assertFails(db('s1').doc('groups/S2').delete());
});

test('grupos viejos sin la dueña adentro: quien sale deja a alguien a cargo', async () => {
  await sembrar('V1', 'fantasma', ['w1', 'w2']);
  await assertSucceeds(db('w1').doc('groups/V1').update({ members: ['w2'], owner: 'w2' }));
});

test('grupos: mensajes con largo y campos permitidos', async () => {
  await sembrar('M1', 'm0', ['m0', 'm1']);
  await assertSucceeds(alGrupo('m1', 'M1'));
  await assertSucceeds(alGrupo('m1', 'M1', { texto: 'ñ'.repeat(500) }));
  await assertSucceeds(alGrupo('m1', 'M1', { tipo: 'invitacion', juegoId: 'game-060' }));
  await assertSucceeds(db('m0').doc('groups/M1').update({ unread_m0: 0 }));
  await assertFails(alGrupo('m2', 'M1'));
  for (const malo of [{ texto: 'a'.repeat(501) }, { texto: '' }, { otro: 1 }, { tipo: 'x' }, { from: 'm0' }, { juegoId: 'game-060' }, { at: 1 }]) await assertFails(alGrupo('m1', 'M1', malo));
  for (const malo of [{ lastMessage: 'a'.repeat(61) }, { nombre: 'Otro' }, { foto: 'x' }, { lastSenderUid: 'm0' }]) await assertFails(alGrupo('m1', 'M1', {}, malo));
});
