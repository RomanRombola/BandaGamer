// Salas propias de Gartic, Gartic Phone, Impostor y la sala con código del Ajedrez.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, leer, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const JUEGOS = [
  { dir: 'gartic', raiz: 'gartic', varCod: 'code', ini: 'hostStart' },
  { dir: 'gartic-phone', raiz: 'gor2phone', varCod: 'code', ini: 'hostStart' },
  { dir: 'impostor', raiz: 'impost', varCod: 'roomCode', ini: 'startGame' },
];

for (const J of JUEGOS) {
  test(`${J.dir}: lobby, partida, llegada tarde, cambio de anfitrión y limpieza`, async () => {
    const url = `${nav.base}pages/${J.dir}/index.html`;
    const [A, B, C, D] = await Promise.all(['A', 'B', 'C', 'D'].map(n => nav.pagina(`${J.dir}-${n}`)));
    for (const p of [A, B, C, D]) { await p.goto(url); await esperar(1500); }
    await A.fill('#inp-name', 'Ana'); await A.evaluate(() => createRoom()); await esperar(2500);
    const cod = await A.evaluate(v => eval(v), J.varCod);
    assert.match(cod, /^[A-Z0-9]{4}$/, 'código de sala');
    for (const [p, n] of [[B, 'Beto'], [C, 'Caro']]) {
      await p.fill('#inp-name', n); await p.fill('#inp-code', cod); await p.evaluate(() => joinRoom()); await esperar(2000);
    }
    let sala = await leer(`${J.raiz}/${cod}`);
    assert.equal(Object.keys(sala.players || {}).length, 3, '3 jugadores en el lobby');
    await A.evaluate(f => eval(f + '()'), J.ini); await esperar(3000);
    sala = await leer(`${J.raiz}/${cod}`);
    assert.ok(sala.status && sala.status !== 'lobby', 'la partida tiene que empezar');
    if (J.raiz === 'impost') {
      const sec = await leer(`impost/${cod}__sec`);
      assert.equal(Object.keys(sec || {}).length, 4, 'cartas repartidas (3 jugadores + _host)');
      await esperar(1500);
      assert.match(await B.evaluate(() => myRole), /^(impostor|civil)$/, 'B ve su rol');
    }
    await D.fill('#inp-name', 'Dani'); await D.fill('#inp-code', cod); await D.evaluate(() => joinRoom()); await esperar(1500);
    const toasts = await D.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
    assert.match(toasts, /ya comenzó/i, 'al que llega tarde se le avisa');
    assert.ok(!Object.values((await leer(`${J.raiz}/${cod}`)).players || {}).some(p => p.name === 'Dani'), 'el que llega tarde no entra');

    const uidA = await A.evaluate(() => firebase.auth().currentUser.uid);
    await A.evaluate(() => leaveRoom()); await esperar(2500);
    sala = await leer(`${J.raiz}/${cod}`);
    assert.ok(sala && sala.host && sala.host !== uidA, 'al irse el anfitrión, el mando pasa a otro');
    assert.ok(!Object.values(sala.players).some(p => p.name === 'Ana'));
    await B.evaluate(() => leaveRoom()); await esperar(2000);
    await C.evaluate(() => leaveRoom()); await esperar(2500);
    assert.equal(await leer(`${J.raiz}/${cod}`), null, 'al irse todos se borra la sala');
    if (J.raiz === 'impost') {
      assert.equal(await leer(`impost/${cod}__sec`), null, 'sin cartas huérfanas');
      assert.equal(await leer(`impost/${cod}__chat`), null, 'sin chat huérfano');
    }
    assert.deepEqual([A, B, C, D].flatMap(p => p.errores), []);
  });
}

test('ajedrez: sala con código para dos y el tercero ve "llena"', async () => {
  const url = nav.base + 'pages/games/juego-local-37.html';
  const [A, B, C] = await Promise.all(['A', 'B', 'C'].map(n => nav.pagina('ajedrez-' + n)));
  for (const p of [A, B, C]) { await p.goto(url); await esperar(2000); }
  await A.evaluate(() => crearSalaOnline()); await esperar(2500);
  const cod = await A.evaluate(() => Net.code);
  assert.match(cod, /^[A-Z0-9]{4}$/);
  await B.evaluate(c => unirseSalaOnline(c), cod); await esperar(2500);
  assert.equal(await B.evaluate(() => Net.miColor), 'b', 'el que entra juega con negras');
  assert.ok(await A.evaluate(() => Net.rivalConectado), 'el anfitrión ve al rival');
  await C.evaluate(c => unirseSalaOnline(c), cod); await esperar(2000);
  assert.match(await C.evaluate(() => document.getElementById('room-status-txt').textContent), /llena/i);
  // V26.4: reloj por jugador. Arranca con la primera jugada, y quien recarga lo recupera de la hora de cada jugada
  assert.equal(await A.evaluate(() => Crono.desde), null);
  await A.evaluate(() => ejecutarMovimiento(jugadaLegal({ fr: 6, fc: 4, tr: 4, tc: 4 })));
  await B.waitForFunction(() => turn === 'b'); await esperar(3000);
  await B.evaluate(() => ejecutarMovimiento(jugadaLegal({ fr: 1, fc: 4, tr: 3, tc: 4 })));
  await A.waitForFunction(() => turn === 'w');
  await B.reload(); await esperar(2000);
  await B.evaluate(c => unirseSalaOnline(c), cod); await B.waitForFunction(() => sanHistory.length === 2);
  const [ra, rb] = [await A.evaluate(() => Crono.resta), await B.evaluate(() => Crono.resta)];
  assert.equal(ra.w, 600000); assert.ok(ra.b < 597500 && ra.b > 590000, 'a las negras se les descuenta: ' + ra.b);
  assert.ok(Math.abs(ra.b - rb.b) < 1500 && Math.abs(ra.w - rb.w) < 1500, JSON.stringify([ra, rb]));
  assert.deepEqual([...A.errores, ...B.errores], []);
});
