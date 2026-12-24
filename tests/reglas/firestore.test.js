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
