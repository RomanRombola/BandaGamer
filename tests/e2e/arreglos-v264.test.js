// V26.4 · Arreglos en los juegos y en Social (el visor es simulado salvo que se diga otra cosa).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, esperar, conJuego } = require('../lib/navegador');

let nav;
before(async () => { nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

async function online(archivo, seat, n = 2) {
  const j = await conJuego(nav, archivo, n === 2 ? '?desafio=1' : '');
  if (n > 2) await j.f.evaluate(k => { selectedPlayers = k; startGame('ranked'); }, n);
  await j.esperarMensaje('AV_FIND_MATCH');
  await j.mandar({ type: 'AV_ROOM_READY', seat, playersCount: n, names: Array.from({ length: n }, (_, i) => i === seat ? 'Vos' : 'Rival' + i), seed: 4321, privada: true, casual: true, ranked: false });
  await esperar(500);
  return j;
}

for (const archivo of ['damas.html', 'reaccion-en-cadena.html']) {
  test(`${archivo}: al rendirse, el resultado sale antes de soltar la sala`, async () => {
    const j = await online(archivo, 0);
    const orden = await j.f.evaluate(() => {
      window.confirm = () => true;
      const v = []; const s = AVRoom.salir; AVRoom.salir = function () { v.push('salir'); return s.apply(this, arguments); };
      const r = AltoVicioSDK.reportMatchEnd; AltoVicioSDK.reportMatchEnd = function () { v.push('fin'); return r.apply(this, arguments); };
      document.getElementById('btnRendirse').click();
      return v;
    });
    assert.deepEqual(orden, ['fin', 'salir']);
    assert.equal((await j.esperarMensaje('AV_MATCH_END'))[0].payload.result, 'loss');
    await j.p.context().close();
  });
}

// ── Tutti Frutti ──
test('Tutti Frutti: teclear cualquier cosa vale 0 y ninguna palabra del listado queda afuera', async () => {
  const j = await conJuego(nav, 'tutti-frutti.html');
  const r = await j.f.evaluate(() => {
    const n = t => normalizeText(t);
    return {
      malas: ['ASDFG', 'asdasd', 'Qwerty', 'Aqwert', 'Mnbvc', 'Agfds', 'Abcdf', 'Mrtplo', 'AAAA'].filter(t => pareceValida(n(t), n(t)[0])),
      buenas: ['Instrumento', 'Transportador', 'Abstracto', 'Kirchner', 'Amsterdam', 'Ñandú', 'Chocolate con churros', 'Frankfurt', 'Perro'].filter(t => !pareceValida(n(t), n(t)[0])),
      listado: CATEGORIES.flatMap(c => [...CONOCIDAS[c.id]]).filter(w => !pareceValida(w, w[0])),
    };
  });
  assert.deepEqual(r, { malas: [], buenas: [], listado: [] });
  await j.p.context().close();
});

test('Tutti Frutti contra el bot: lo que no está en el listado vale 0; en Mismo Celu lo decide la mesa', async () => {
  const j = await conJuego(nav, 'tutti-frutti.html');
  const jugar = modo => j.f.evaluate(m => {
    beginMatch(m, 2, 1); matchId++; activeLetter = 'M';
    roundAnswers = [{ animal: 'Mono', comida: 'Milopa', color: 'Marrón' }, { animal: 'Morsa' }]; evaluateRound();
    return { pts: puntosRonda(1)[0], total: players[0].score, texto: document.getElementById('summaryTable').textContent };
  }, modo);
  const solo = await jugar('solo'), local = await jugar('local');
  assert.deepEqual([solo.pts.animal, solo.pts.comida, solo.pts.color, solo.total], [100, 0, 100, 200]);
  assert.match(solo.texto, /No está en la lista/);
  assert.deepEqual([local.pts.comida, local.total], [100, 300]);
  await j.p.context().close();
});

// ── Service worker ──
test('Sin conexión: Social sin guardar muestra "Sin conexión", y el lobby tiene todas las portadas', async () => {
  const p = await nav.pagina('sw264', { serviceWorkers: 'allow' });
  await p.goto(nav.base + 'index.html');
  const faltan = () => p.evaluate(async () => {
    const f = [];
    for (const j of juegos.filter(enCatalogo)) if (!await caches.match(new URL(j.thumbnail, location.href).href)) f.push(j.thumbnail);
    return f;
  });
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
  for (let i = 0; i < 40 && (await faltan()).length; i++) await esperar(500);
  assert.deepEqual(await faltan(), []);
  await p.context().setOffline(true);
  await p.goto(nav.base + 'pages/social.html').catch(() => {});
  assert.match(await p.locator('body').innerText(), /Sin conexión/);
  assert.equal(await p.locator('.game-card').count(), 0, 'no es el lobby con los estilos rotos');
  await p.getByText('Ir a los juegos').click();
  await p.waitForFunction(() => typeof juegos !== 'undefined');
  await p.context().close();
});

// ── Batalla Naval ──
const tableroNaval = j => j.f.evaluate(() => { fleets[0].board = generateRandomBoard(); renderSetup(); document.getElementById('btnConfirmFleet').click(); });
// Reparte entre los dos celulares lo que cada uno mandó y el otro no recibió todavía
function cable(js, tipos) {
  const visto = [0, 0];
  return async () => {
    for (const s of [0, 1]) {
      const ms = await js[s].p.evaluate(t => __r.filter(m => m && t.includes(m.type)), tipos);
      for (; visto[s] < ms.length; visto[s]++) await js[1 - s].mandar({ ...ms[visto[s]], type: ms[visto[s]].type.replace('SEND', 'REMOTE'), seat: s, hace: 100 });
    }
  };
}
async function batalla() {
  const js = await Promise.all([online('batalla-naval.html', 0), online('batalla-naval.html', 1)]);
  const pasar = cable(js, ['AV_SEND_FLEET', 'AV_SEND_SHOT']);
  for (const j of js) await tableroNaval(j);
  await esperar(500); await pasar(); await esperar(300);
  for (const j of js) assert.ok(await j.f.evaluate(() => net.listo), 'empezó la batalla');
  return { js, pasar };
}
const vence = extra => { AVReloj.esperar = 0; AVReloj.desde = Date.now() - AVReloj.SEG * 1000 - extra; };
const turnoNaval = j => j.f.evaluate(() => (currentTurn === 0 ? AVRoom.seat : 1 - AVRoom.seat));

test('Batalla Naval: la flota sin confirmar se ubica sola a los 60 s; si la del rival no llega, se fue', async () => {
  const j = await online('batalla-naval.html', 0);
  assert.match(await j.f.locator('#flotaReloj').innerText(), /^\d+s$/);
  await j.f.evaluate(() => { const d = Date.now; window.__d = 0; Date.now = () => d() + window.__d; });
  await j.f.evaluate(() => { window.__d = 61000; });
  const f = await j.esperarMensaje('AV_SEND_FLEET');
  assert.match(f[0].hash, /^[0-9a-f]{64}$/);
  assert.equal(await j.f.evaluate(() => getPlacedShipIds(fleets[0].board).size), 5);
  assert.equal((await j.recibidos('AV_MATCH_END')).length, 0);
  await j.f.evaluate(() => { window.__d = 92000; });
  assert.equal((await j.esperarMensaje('AV_MATCH_END', 9000))[0].payload.result, 'win');
  assert.deepEqual(j.p.errores, []);
  await j.p.context().close();
});

test('Batalla Naval: sin tiempo dispara solo; con el celular congelado pierde el turno en los dos, y a la segunda, la partida', async () => {
  const { js, pasar } = await batalla();
  const [a, b] = js;
  assert.equal(await turnoNaval(a), 0);
  // 1) Le toca al 0 y está mirando: se dispara solo
  await a.f.evaluate(vence, 0);
  await a.esperarMensaje('AV_SEND_SHOT');
  for (let i = 0; i < 4; i++) { await esperar(300); await pasar(); }
  await esperar(900);
  assert.equal(await a.f.evaluate(() => fleets[0].shots.flat().filter(Boolean).length), 1);
  assert.equal(await b.f.evaluate(() => fleets[1].shots.flat().filter(Boolean).length), 1);
  assert.equal(await turnoNaval(a), await turnoNaval(b));
  // 2) Quien tiene el turno está congelado: el otro lo saltea, y al volver él también
  const t = await turnoNaval(a), dormido = js[t], despierto = js[1 - t], antes = (await dormido.recibidos('AV_SEND_SHOT')).length;
  await despierto.f.evaluate(vence, 8100); await dormido.f.evaluate(vence, 8100);
  await esperar(1000);
  assert.deepEqual([await turnoNaval(a), await turnoNaval(b)], [1 - t, 1 - t]);
  assert.equal((await dormido.recibidos('AV_SEND_SHOT')).length, antes, 'el dormido no dispara');
  // 3) El otro dispara y el dormido no contesta: segunda falta
  await despierto.f.evaluate(() => { const i = fleets[0].shots.flat().indexOf(0); _marcar(0, i >> 3, i % 8); handleRadarFire(i >> 3, i % 8); });
  await despierto.f.evaluate(vence, 8100);
  assert.equal((await despierto.esperarMensaje('AV_MATCH_END'))[0].payload.result, 'win');
  const tiro = (await despierto.recibidos('AV_SEND_SHOT')).pop();
  await dormido.mandar({ ...tiro, type: 'AV_REMOTE_SHOT', seat: 1 - t, hace: 40000 });
  assert.equal((await dormido.esperarMensaje('AV_MATCH_END'))[0].payload.result, 'loss');
  assert.deepEqual([...a.p.errores, ...b.p.errores], []);
  for (const j of js) await j.p.context().close();
});

// ── Ajedrez ──
async function ajedrez(seat) {
  const j = await conJuego(nav, 'juego-local-37.html', '?desafio=1');
  await esperar(500);
  await j.f.evaluate(() => { if (!AVNet.buscando) buscarRanked(false); });
  await j.mandar({ type: 'AV_ROOM_READY', seat, playersCount: 2, names: ['A', 'B'], seed: 1, privada: true, casual: true, ranked: false });
  await j.f.waitForFunction(() => Net.via === 'av' && Net.listo);
  return j;
}
test('Ajedrez online: reloj por jugador según la hora de cada jugada, sin jugar solo', async () => {
  const j = await ajedrez(0);
  assert.match(await j.f.locator('#clock-bot').innerText(), /^(10:00|9:5\d)$/);
  const r = await j.f.evaluate(() => {
    Crono.desde = Date.now() - 60000;                                     // las blancas pensaron 1 minuto
    ejecutarMovimiento(jugadaLegal({ fr: 6, fc: 4, tr: 4, tc: 4 }));
    Crono.desde -= 90000;                                                  // la respuesta se jugó a los 60 s y llegó 30 s tarde
    return Math.round(Crono.resta.w / 1000);
  });
  assert.equal(r, 540);
  await j.mandar({ type: 'AV_REMOTE_MOVE', move: { fr: 1, fc: 4, tr: 3, tc: 4 }, hace: 30000, seat: 1 });
  await j.f.waitForFunction(() => turn === 'w');
  const s = await j.f.evaluate(() => [Math.round(Crono.resta.b / 1000), Math.round(Crono.queda('w') / 1000)]);
  assert.ok(Math.abs(s[0] - 540) <= 1 && Math.abs(s[1] - 510) <= 1, JSON.stringify(s));
  await j.f.evaluate(() => { Crono.esperar = 0; Crono.desde = Date.now() - Crono.resta.w - 10; });
  assert.equal((await j.esperarMensaje('AV_MATCH_END'))[0].payload.result, 'loss');
  assert.equal((await j.recibidos('AV_SEND_MOVE')).length, 1, 'no juega solo');
  assert.deepEqual(j.p.errores, []);
  await j.p.context().close();
});
test('Ajedrez online: al rival se le reclama el tiempo recién después de la gracia, y con el rey solo es tablas', async () => {
  for (const [rey, esperado] of [[false, 'win'], [true, 'draw']]) {
    const j = await ajedrez(1);
    await j.f.evaluate(solo => {
      if (solo) board = board.map(f => f.map(p => p && p === p.toLowerCase() && p !== 'k' ? null : p));
      Crono.esperar = 0; Crono.desde = Date.now() - Crono.resta.w - 3000;
    }, rey);
    await esperar(1500);
    assert.equal((await j.recibidos('AV_MATCH_END')).length, 0, 'todavía puede llegar su jugada');
    await j.f.evaluate(() => { Crono.esperar = 0; Crono.desde -= 6000; });
    assert.equal((await j.esperarMensaje('AV_MATCH_END'))[0].payload.result, esperado);
    await j.p.context().close();
  }
});

// ── Ocho Loco ──
test('Ocho Loco: por la red no viajan ni las manos ajenas ni el mazo, y los tres celulares terminan iguales', async () => {
  const js = await Promise.all([0, 1, 2].map(s => online('ocho-loco.html', s, 3)));
  const foto = j => j.f.evaluate(() => JSON.stringify([players.map(p => p.hand), deck, discard, currentIdx, direction, currentColor, log]));
  const visto = [0, 0, 0];
  let fin = false;
  for (let i = 0; i < 150 && !fin; i++) {
    const t = await js[0].f.evaluate(() => currentIdx);
    // Juega como el bot, pero desde el celular de quien tiene el turno
    await js[t].f.evaluate(() => { if (!gameOver && !isLocked && currentIdx === mySeat) runBotTurn(); });
    for (const s of [0, 1, 2]) {
      const ms = await js[s].recibidos('AV_SEND_STATE');
      for (; visto[s] < ms.length; visto[s]++) for (const o of [0, 1, 2]) if (o !== s) await js[o].mandar({ type: 'AV_REMOTE_STATE', seat: s, state: ms[visto[s]].state, hace: 50 });
    }
    await esperar(60);
    const f = await Promise.all(js.map(foto));
    assert.equal(f[1], f[0]); assert.equal(f[2], f[0]);
    fin = await js[0].f.evaluate(() => gameOver);
  }
  assert.ok(fin, 'la partida tiene que terminar');
  const enviados = (await Promise.all(js.map(j => j.recibidos('AV_SEND_STATE')))).flat();
  assert.ok(enviados.length > 5);
  for (const m of enviados) assert.deepEqual(Object.keys(m.state).sort(), ['log', 'out']);
  assert.ok(Math.max(...enviados.map(m => JSON.stringify(m.state).length)) < 20000);
  const res = (await Promise.all(js.map(j => j.esperarMensaje('AV_MATCH_END')))).map(m => m[0].payload.result).sort();
  assert.deepEqual(res, ['loss', 'loss', 'win']);
  assert.deepEqual(js.flatMap(j => j.p.errores), []);
  for (const j of js) await j.p.context().close();
});

test('Ocho Loco: si dos celulares resolvieron distinto el mismo turno, el registro más largo los pone al día; lo inventado se ignora', async () => {
  const [a, b] = await Promise.all([online('ocho-loco.html', 0), online('ocho-loco.html', 1)]);
  await a.f.evaluate(() => { runBotTurn(); if (currentIdx === 0) advanceTurn(); });          // jugó, pero su mensaje no llegó a tiempo
  await b.f.evaluate(() => { AVReloj.vencer(false); runBotTurn(); });                          // el otro ya lo había salteado y siguió
  const estado = (await b.recibidos('AV_SEND_STATE')).pop().state;
  while ((await a.f.evaluate(() => log.length)) >= estado.log.length) { await b.f.evaluate(() => { advanceTurn(); }); estado.log = await b.f.evaluate(() => log); }
  await a.mandar({ type: 'AV_REMOTE_STATE', seat: 1, state: estado, hace: 50 });
  await esperar(400);
  const foto = () => JSON.stringify([players.map(p => p.hand), deck.length, currentIdx, log]);
  const ok = await a.f.evaluate(foto);
  assert.equal(ok, await b.f.evaluate(foto));
  const trampa = { ...estado, log: [...estado.log, 'J' + (await a.f.evaluate(() => currentIdx)) + '0+-rwF', 'P00+'] };
  trampa.log[trampa.log.length - 1] = 'P11-'; trampa.log.push('P11-');
  await a.mandar({ type: 'AV_REMOTE_STATE', seat: 1, state: trampa, hace: 50 });
  await esperar(300);
  assert.equal(await a.f.evaluate(foto), ok);
  for (const j of [a, b]) await j.p.context().close();
});
