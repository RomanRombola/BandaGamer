// V26.2 · Los juegos online cuando un rival abandona o no juega a tiempo (sin emparejar: el visor es simulado).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { abrir, esperar, conJuego } = require('../lib/navegador');

let nav;
before(async () => { nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'games-data.js'), 'utf8') + ';this.__j = juegos;', ctx);
const AV = JSON.parse(JSON.stringify(ctx.__j)).filter(j => j.av);

const listo = (n, seat) => ({ type: 'AV_ROOM_READY', seat, playersCount: n, names: Array.from({ length: n }, (_, i) => i === seat ? 'Vos' : 'Rival' + i), seed: 12345, privada: true, casual: true, ranked: false });
async function online(archivo, n, seat) {
  const j = await conJuego(nav, archivo, n === 2 ? '?desafio=1' : '');
  if (n > 2) await j.f.evaluate(k => { selectedPlayers = k; startGame('ranked'); }, n);
  await j.esperarMensaje('AV_FIND_MATCH');
  await j.mandar(listo(n, seat));
  await esperar(500);
  return j;
}

test('en los juegos del SDK, si el rival abandona gana el que queda (de a 2)', async () => {
  const fallas = [];
  const cola = AV.slice();
  await Promise.all([0, 1, 2].map(async () => {
    for (let g; (g = cola.shift());) {
      const j = await online(g.embed_url.split('/').pop(), 2, 1).catch(e => { fallas.push(`${g.nombre}: no arrancó (${e.message.slice(0, 80)})`); });
      if (!j) continue;
      await esperar(1200);
      await j.mandar({ type: 'AV_PEER_STATUS', seat: 0, online: false, left: true });
      const fin = await j.esperarMensaje('AV_MATCH_END', 7000).catch(() => []);
      if (!fin.length) fallas.push(`${g.nombre}: la partida no terminó`);
      else if (fin.length > 1 || fin[0].payload.result !== 'win' || fin[0].payload.mode !== 'ranked') fallas.push(`${g.nombre}: ${JSON.stringify(fin.map(x => x.payload))}`);
      if (j.p.errores.length) fallas.push(`${g.nombre}: ${j.p.errores[0]}`);
      await j.p.context().close();
    }
  }));
  assert.deepEqual(fallas, []);
});

for (const [archivo, turno, activo] of [
  ['ludo.html', () => turnPtr, () => players.map(p => !!p.out)],
  ['generala.html', () => currentIdx, () => players.map(p => !!p.out)],
  ['ocho-loco.html', () => currentIdx, () => players.map(p => !!p.out)],
]) {
  test(`${archivo} de a 3: se saltea el turno del que se fue y gana el último`, async () => {
    const j = await online(archivo, 3, 1);
    assert.equal(await j.f.evaluate(turno), 0, 'empieza el asiento 0');
    await j.mandar({ type: 'AV_PEER_STATUS', seat: 0, online: false, left: true });
    await esperar(600);
    assert.equal(await j.f.evaluate(turno), 1, 'le tiene que tocar al asiento 1');
    assert.deepEqual(await j.f.evaluate(activo), [true, false, false]);
    assert.equal((await j.recibidos('AV_MATCH_END')).length, 0, 'quedan dos: la partida sigue');
    await j.mandar({ type: 'AV_PEER_STATUS', seat: 2, online: false, left: true });
    const fin = await j.esperarMensaje('AV_MATCH_END');
    assert.equal(fin[0].payload.result, 'win');
    assert.deepEqual(j.p.errores, []);
  });
}

// Reloj de turno: un celular (el 0) tiene la app congelada; el otro (el 1) tiene que poder seguir, y los dos llegar a lo mismo.
const RELOJ = {
  'cuatro-en-linea.html': { foto: () => JSON.stringify([board, currentPlayer]), n: 2 },
  'ludo.html': { foto: () => JSON.stringify([players.map(p => p.tokens), turnPtr, tiradas]), n: 2 },
  'generala.html': { foto: () => JSON.stringify([players.map(p => p.scores), currentIdx]), n: 2 },
  'ocho-loco.html': { foto: () => JSON.stringify([players.map(p => p.hand.length), currentIdx, deck.length, seq]), n: 2 },
  'damas.html': { foto: () => JSON.stringify([board, turn]), n: 2 },
};
for (const [archivo, r] of Object.entries(RELOJ)) {
  test(`${archivo}: si el rival no juega, el turno avanza igual en los dos celulares`, async () => {
    const [dormido, despierto] = await Promise.all([online(archivo, 2, 0), online(archivo, 2, 1)]);
    const antes = await despierto.f.evaluate(r.foto);
    // Al despierto le vence la espera (plazo + gracia); el dormido se despierta tarde y resuelve su turno solo.
    // Ludo son dos pasos (tirar y mover): sin ficha en la base solo se mueve con 6, así que alcanza con el primero.
    const vencer = extra => { AVReloj.esperar = 0; AVReloj.desde = Date.now() - AVReloj.SEG * 1000 - AVReloj.GRACIA - extra; };
    await despierto.f.evaluate(vencer, 100);
    await dormido.f.evaluate(vencer, 100);
    await esperar(2500);
    const [a, b] = [await dormido.f.evaluate(r.foto), await despierto.f.evaluate(r.foto)];
    assert.notEqual(b, antes, 'el turno del dormido tiene que avanzar');
    assert.equal(a, b, 'los dos tableros tienen que quedar iguales');
    for (const t of ['AV_SEND_MOVE', 'AV_SEND_ROLL', 'AV_SEND_STATE']) assert.equal((await dormido.recibidos(t)).length, 0, 'el que volvió tarde no manda la jugada: los demás ya la hicieron');

    // Otra vez sin jugar: se lo da por ido, y él mismo lo ve como derrota
    for (const j of [dormido, despierto]) await j.f.evaluate(() => { AVReloj.faltas = { 0: 1, 1: 0 }; AVReloj.armar(0, AVReloj.mio); });
    await dormido.f.evaluate(() => { AVReloj.mio = true; }); await despierto.f.evaluate(() => { AVReloj.mio = false; });
    await despierto.f.evaluate(vencer, 100); await dormido.f.evaluate(vencer, 100);
    assert.equal((await despierto.esperarMensaje('AV_MATCH_END'))[0].payload.result, 'win');
    assert.equal((await dormido.esperarMensaje('AV_MATCH_END'))[0].payload.result, 'loss');
    assert.deepEqual([...dormido.p.errores, ...despierto.p.errores], []);
  });

  test(`${archivo}: quien está jugando y se queda sin tiempo manda su jugada automática`, async () => {
    const j = await online(archivo, 2, 0);
    assert.match(await j.f.evaluate(() => document.body.innerText), /\b\d{1,2}s\b/, 'se tienen que ver los segundos');
    await j.f.evaluate(() => { AVReloj.desde = Date.now() - AVReloj.SEG * 1000; });
    await esperar(1500);
    const n = (await Promise.all(['AV_SEND_MOVE', 'AV_SEND_ROLL', 'AV_SEND_STATE'].map(j.recibidos))).flat().length;
    assert.ok(n >= 1, 'tiene que mandar la jugada automática');
    assert.deepEqual(j.p.errores, []);
  });
}

test('el reloj de turno es el mismo bloque en todos los juegos que usan AVReloj', () => {
  const archivos = [...Object.keys(RELOJ), 'batalla-naval.html'];
  const bloques = archivos.map(f => fs.readFileSync(path.join(__dirname, '..', '..', 'pages', 'games', f), 'utf8').split('/*AVRELOJ*/')[1].split('/*AVRELOJ:FIN*/')[0]);
  assert.equal(new Set(bloques).size, 1);
});
