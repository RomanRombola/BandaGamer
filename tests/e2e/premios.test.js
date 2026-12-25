// Premios del portal: un juego del BG Kit cobra una vez por partida, no por cada avance.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

test('Tower Defense: las oleadas no pagan, salir a mitad de partida paga una vez', async () => {
  const P = await nav.pagina('td');
  await P.goto(`${nav.base}pages/juego.html?id=game-030&directo=1`);
  await esperar(3000);
  await P.evaluate(() => { window.__scores = []; addEventListener('message', e => { if (e.data && e.data.type === 'bg-score') window.__scores.push(e.data); }); });
  const fr = P.frame({ url: /juego-local-16/ });
  const monedas0 = await P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0));
  await fr.evaluate(() => start(0));
  for (let i = 0; i < 3; i++) {
    // Oleada superada: arranca una oleada vacía y el bucle la da por terminada en el próximo cuadro
    await fr.evaluate(() => { wave++; waveActive = true; spawnQ = []; enemies = []; });
    await esperar(400);
  }
  assert.equal(await fr.evaluate(() => wave), 3);
  assert.equal((await P.evaluate(() => window.__scores)).length, 0, 'superar oleadas no tiene que mandar bg-score');
  await fr.evaluate(() => BG.game.onMenu());
  await esperar(1500);
  const scores = await P.evaluate(() => window.__scores);
  assert.equal(scores.length, 1, 'salir a mitad de partida manda un solo bg-score');
  assert.equal(scores[0].score, 3, 'con las oleadas superadas');
  const monedas1 = await P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0));
  assert.equal(monedas1 - monedas0, 5 + 20, 'una partida premiada (+5) más el primer récord (+20), una sola vez');
  assert.deepEqual(P.errores, []);
});
