// V23: Online Casual y Ranked separados. Solo el Ranked público cambia el Elo; la IA, el mismo celu,
// el Casual, los desafíos y las salas con código nunca lo tocan.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, leer, esperar, espiar, mensajes } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const fr4 = p => p.frame({ url: /cuatro-en-linea/ });
async function entrar(nombre, id = 'game-060') {
  const p = await nav.pagina(nombre);
  await p.goto(`${nav.base}pages/juego.html?id=${id}&directo=1`);
  await p.waitForFunction(() => window.AVPortal && document.querySelector('#juego-iframe'), null, { timeout: 15000 });
  await esperar(2000);
  return p;
}
const ranked = p => p.evaluate(async () => ((await Storage.getUsuario()).ranked || {}));
const fin = (f, result) => f.evaluate(r => parent.postMessage({ type: 'AV_MATCH_END', payload: { gameId: AltoVicioSDK.gameId, mode: 'ranked', playersCount: 2, result: r } }, '*'), result);

async function pareja(boton) {
  const A = await entrar('A-' + boton), B = await entrar('B-' + boton);
  await espiar(fr4(A)); await espiar(fr4(B));
  await fr4(A).getByText(boton).first().click();
  await esperar(1500);
  await fr4(B).getByText(boton).first().click();
  await esperar(4000);
  const [ra] = await mensajes(fr4(A), 'AV_ROOM_READY'), [rb] = await mensajes(fr4(B), 'AV_ROOM_READY');
  assert.ok(ra && rb, 'los dos tienen que recibir AV_ROOM_READY');
  return { A, B, ra, rb };
}

test('ajedrez: perder contra la IA no cambia el Elo Ranked', async () => {
  const P = await entrar('ajedrez', 'game-051');
  const f = P.frame({ url: /juego-local-37/ });
  await espiar(f); await espiar(P.mainFrame());
  const antes = await f.evaluate(() => { localStorage.setItem('av_chess_elo', '1200'); return document.getElementById('elo-display').textContent; });
  await f.evaluate(() => { cfg.modo = 'ai'; cfg.aiLevel = 2; cfg.myColor = 'w'; iniciarDesdeMenu(); finalizarPartida('b', 'Jaque mate'); });
  await esperar(2500);
  const [m] = await mensajes(P.mainFrame(), 'AV_MATCH_END');
  assert.equal(m.payload.mode, 'solo', 'contra la IA se reporta como solo');
  assert.deepEqual(await ranked(P), {}, 'no se tiene que crear ningún Elo');
  assert.equal(await f.evaluate(() => localStorage.getItem('av_chess_elo')), '1200', 'la clave vieja tampoco cambia');
  assert.equal(await f.evaluate(() => document.getElementById('go-elo-box').style.display), 'none', 'sin cuadro de Elo al terminar');
  assert.equal(await f.evaluate(() => document.getElementById('elo-display').textContent), antes);
  // El menú tiene los cuatro modos, con Casual y Ranked separados
  const modos = await f.evaluate(() => [...document.querySelectorAll('#grid-modo [data-val]')].map(b => b.dataset.val));
  assert.deepEqual(modos, ['ai', 'local', 'casual', 'ranked']);
  assert.deepEqual(P.errores, []);
});

test('Online Casual: otra cola, la sala queda marcada y el Elo no cambia', async () => {
  const { A, B, ra, rb } = await pareja('🌐 Online Casual');
  assert.equal(ra.casual, true); assert.equal(ra.ranked, false); assert.equal(rb.ranked, false);
  const todas = await leer('rooms');
  const sala = Object.values(todas).find(r => r.status === 'playing' && r.gameId === 'game-060' && r.casual === true);
  assert.ok(sala, 'la sala tiene que tener casual: true');
  assert.ok(Object.values(sala.players).every(p => p.elo === undefined), 'en Casual no se publica el Elo');
  const [P0, P1] = ra.seat === 0 ? [A, B] : [B, A];
  await fin(fr4(P0), 'win'); await fin(fr4(P1), 'loss');
  await esperar(2500);
  assert.deepEqual(await ranked(P0), {}); assert.deepEqual(await ranked(P1), {});
  assert.deepEqual([...A.errores, ...B.errores], []);
});

test('Ranked: el que gana sube de Elo y el que pierde baja', async () => {
  const { A, B, ra, rb } = await pareja('🏆 Ranked');
  assert.equal(ra.ranked, true); assert.equal(rb.ranked, true);
  const todas = await leer('rooms');
  const sala = Object.values(todas).find(r => r.status === 'playing' && r.gameId === 'game-060' && !r.casual);
  assert.ok(sala && Object.values(sala.players).every(p => p.elo === 1000), 'cada jugador publica su Elo (1000 al empezar)');
  const [P0, P1] = ra.seat === 0 ? [A, B] : [B, A];
  await fin(fr4(P0), 'win'); await fin(fr4(P1), 'loss');
  await esperar(3000);
  const g = (await ranked(P0))['game-060'], p = (await ranked(P1))['game-060'];
  assert.ok(g && g.elo > 1000 && g.partidas === 1 && g.victorias === 1, `ganador: ${JSON.stringify(g)}`);
  assert.ok(p && p.elo < 1000 && p.partidas === 1, `perdedor: ${JSON.stringify(p)}`);
  assert.equal(g.elo - 1000, 1000 - p.elo, 'mismo Elo de partida: lo que uno gana el otro lo pierde');
  const [info] = await mensajes(fr4(P0), 'AV_RANKED_INFO').then(l => l.filter(x => x.delta));
  assert.ok(info && info.elo === g.elo, 'el juego recibe AV_RANKED_INFO con el Elo nuevo');
  assert.deepEqual([...A.errores, ...B.errores], []);
});
