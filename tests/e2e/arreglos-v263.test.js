// V26.3 · Blackjack (una mano se cierra una vez), ajedrez (tablas, color al azar, IA pendiente) y pistas del Ahorcado.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, esperar, conJuego } = require('../lib/navegador');

let nav;
before(async () => { nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

// ── Blackjack ──────────────────────────────────────────────────────────────
// Cartas por valor (r): 9 = 10, 0 = As. `mazo` son las que salen, en orden. Crupier: 10 + 8 = 18 (se planta).
const BJS = [
  { nombre: 'pasarse + Plantarse', manos: [[9, 5]], mazo: [9], jugada: () => { boton('pedir'); boton('plantarse'); }, cartas: [3], banco: 900 },
  { nombre: 'pasarse + Pedir', manos: [[9, 5]], mazo: [9, 1], jugada: () => { boton('pedir'); boton('pedir'); }, cartas: [3], banco: 900 },
  { nombre: '21 + Plantarse', manos: [[9, 5]], mazo: [4], jugada: () => { boton('pedir'); boton('plantarse'); }, cartas: [3], banco: 1100 },
  { nombre: 'Doblar + Plantarse', manos: [[5, 4]], mazo: [9], jugada: () => { boton('doblar'); boton('plantarse'); }, cartas: [3], banco: 1200 },
  { nombre: 'Doblar + teclado (S, H y D)', manos: [[5, 4]], mazo: [9], jugada: () => { boton('doblar'); for (const c of ['KeyS', 'KeyH', 'KeyD']) dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c[3].toLowerCase(), bubbles: true })); }, cartas: [3], banco: 1200 },
  // Primera mano se pasa y enseguida se toca Plantarse: la segunda no se puede plantar sola
  { nombre: 'manos divididas', manos: [[9, 5], [9, 6]], mazo: [9], jugada: () => { boton('pedir'); boton('plantarse'); }, despues: () => { if (G.fase !== 'juego' || G.hi !== 1 || G.manos[1].hecha) throw new Error('la segunda mano tiene que esperar su turno'); boton('plantarse'); }, cartas: [3, 2], banco: 800 },
];
test('Blackjack: cada mano pasa al crupier y se paga una sola vez', { concurrency: true }, async t => {
  await Promise.all(BJS.map(c => t.test(c.nombre, async () => {
    const j = await conJuego(nav, 'juego-local-30.html');
    await j.f.waitForFunction(() => state === 'menu' && BG.ui.open);
    await j.f.evaluate(({ manos, mazo }) => {
      BG.save('bank', 1000); BG.ui.hide(); start({ libre: true }); G.apostar(100); G.correr(); if (G.fase !== 'juego') { G.fase = 'juego'; } correrEv();
      window.n = { pago: 0, destapa: 0, cartas: null, banco: null }; const p0 = EV.pago, d0 = EV.destapa;
      EV.pago = e => { n.pago++; n.cartas = G.manos.map(h => h.c.length); n.banco = G.jug[0].f; p0(e); }; EV.destapa = e => { n.destapa++; d0(e); };
      const carta = r => ({ r, s: 0, up: true }); G.jug[0].f = 1000 - manos.length * 100; G.hi = 0; G.fase = 'juego';
      G.manos = manos.map(m => ({ j: 0, c: m.map(carta), bet: 100, hecha: false, res: null, dividida: manos.length > 1 })); G.banca = [carta(9), { ...carta(7), up: false }];
      G.zapato.push(...mazo.slice().reverse().map(r => ({ r, s: 0 })));
    }, { manos: c.manos, mazo: c.mazo });
    await j.f.evaluate(c.jugada);
    assert.equal(await j.f.evaluate(() => BOT().length), 0, 'sin botones apenas termina la mano');
    if (c.despues) { await j.f.waitForFunction(() => G.fase === 'juego' && G.quieto(), null, { timeout: 5000 }); await j.f.evaluate(c.despues); }
    await j.f.waitForFunction(() => n.pago > 0, null, { timeout: 8000 });
    await j.f.waitForFunction(() => G.fase === 'apuesta', null, { timeout: 6000 });
    await esperar(900);
    assert.deepEqual(await j.f.evaluate(() => n), { pago: 1, destapa: 1, cartas: c.cartas, banco: c.banco });
    assert.equal(await j.f.evaluate(() => BG.load('bank')), c.banco);
    assert.deepEqual(j.p.errores, []);
    await j.p.context().close();
  })));
});

// ── Ajedrez ────────────────────────────────────────────────────────────────
const AJ = 'juego-local-37.html';
const mov = s => ({ fr: 8 - s[1], fc: 'abcdefgh'.indexOf(s[0]), tr: 8 - s[3], tc: 'abcdefgh'.indexOf(s[2]) });
const VUELTA = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
const jugar = (f, m) => f.evaluate(x => { const l = jugadaLegal(x); if (!l) throw new Error('jugada ilegal'); ejecutarMovimiento(l); }, mov(m));
const fin = f => f.evaluate(() => ({ gameOver, tit: document.getElementById('go-title').textContent, sub: document.getElementById('go-sub').textContent }));
// Arma una posición: { e1: 'K', ... }
const poner = (f, piezas, t = 'w') => f.evaluate(([p, turno]) => {
  initBoard(); board = board.map(r => r.map(() => null));
  for (const k in p) board[8 - k[1]]['abcdefgh'.indexOf(k[0])] = p[k];
  turn = turno; castling = { K: false, Q: false, k: false, q: false }; epSquare = null;
}, [piezas, t]);

test('Ajedrez: triple repetición en Mismo Celu', async () => {
  const j = await conJuego(nav, AJ);
  await j.f.evaluate(() => { cfg.modo = 'local'; iniciarDesdeMenu(); });
  for (const m of [...VUELTA, ...VUELTA.slice(0, 3)]) await jugar(j.f, m);
  assert.equal((await fin(j.f)).gameOver, false, 'la segunda vez todavía no es tablas');
  await jugar(j.f, VUELTA[3]);
  const r = await fin(j.f);
  assert.equal(r.gameOver, true); assert.equal(r.tit, '¡Tablas!'); assert.match(r.sub, /triple repetición/);
  assert.equal((await j.recibidos('AV_MATCH_END'))[0].payload.result, 'draw');
  await j.p.context().close();
});

test('Ajedrez: deshacer también deshace la cuenta de repeticiones', async () => {
  const j = await conJuego(nav, AJ);
  await j.f.evaluate(() => { cfg.modo = 'local'; iniciarDesdeMenu(); });
  for (const m of VUELTA) await jugar(j.f, m);
  await j.f.evaluate(() => deshacerJugada());
  await jugar(j.f, VUELTA[3]);
  assert.equal((await fin(j.f)).gameOver, false);
  await j.p.context().close();
});

test('Ajedrez: material insuficiente y 50 jugadas; el jaque mate va primero', async () => {
  const j = await conJuego(nav, AJ);
  const f = j.f;
  await f.evaluate(() => { cfg.modo = 'local'; iniciarDesdeMenu(); });
  const caso = async (piezas, m, espera) => {
    await poner(f, piezas); await jugar(f, m);
    const r = await fin(f);
    if (espera) { assert.equal(r.gameOver, true, JSON.stringify(piezas)); assert.match(r.sub, espera); } else assert.equal(r.gameOver, false, JSON.stringify(piezas));
  };
  const K = { e1: 'K', e8: 'k' };
  await caso({ ...K, d2: 'q' }, 'e1d2', /material insuficiente/);              // queda rey contra rey
  await caso({ ...K, d2: 'q', a1: 'N' }, 'e1d2', /material insuficiente/);
  await caso({ ...K, d2: 'q', c1: 'B', f8: 'b' }, 'e1d2', /material insuficiente/);   // los dos alfiles en casillas negras
  await caso({ ...K, d2: 'q', c1: 'B', c8: 'b' }, 'e1d2', null);               // alfiles de distinto color
  await caso({ ...K, d2: 'q', a1: 'N', b1: 'N' }, 'e1d2', null);
  await caso({ ...K, d2: 'q', a2: 'P' }, 'e1d2', null);
  // 50 jugadas: 99 medias jugadas y la número 100
  await poner(f, { ...K, a1: 'R' });
  await f.evaluate(() => { mediasSinAvance = 98; });
  await jugar(f, 'a1a2'); assert.equal((await fin(f)).gameOver, false);
  await jugar(f, 'e8e7'); assert.match((await fin(f)).sub, /50 jugadas/);
  // Un peón vuelve a empezar la cuenta
  await poner(f, { ...K, a2: 'P', h7: 'p' });
  await f.evaluate(() => { mediasSinAvance = 99; });
  await jugar(f, 'a2a3'); assert.equal((await fin(f)).gameOver, false);
  // Mate en la jugada 100: gana, no es tablas
  await poner(f, { g6: 'K', h8: 'k', a1: 'R' });
  await f.evaluate(() => { mediasSinAvance = 99; });
  await jugar(f, 'a1a8'); assert.match((await fin(f)).sub, /Jaque Mate/);
  await j.p.context().close();
});

test('Ajedrez online: los dos celulares llegan a las mismas tablas', async () => {
  const js = [await conJuego(nav, AJ), await conJuego(nav, AJ)];
  for (const s of [0, 1]) {
    await js[s].f.evaluate(() => buscarRanked(false));
    await js[s].mandar({ type: 'AV_ROOM_READY', seat: s, playersCount: 2, names: ['A', 'B'], seed: 1, privada: false, casual: false, ranked: true });
    await js[s].f.waitForFunction(() => cfg.modo === 'online' && Net.listo);
  }
  let ply = 0;
  for (const m of [...VUELTA, ...VUELTA]) {
    const s = ply % 2; ply++;
    await jugar(js[s].f, m);
    await js[s].p.waitForFunction(n => __r.filter(x => x.type === 'AV_SEND_MOVE').length >= n, Math.ceil(ply / 2));
    const env = (await js[s].recibidos('AV_SEND_MOVE')).pop();
    await js[1 - s].mandar({ type: 'AV_REMOTE_MOVE', seat: s, move: env.move });
    await js[1 - s].f.waitForFunction(n => history.length === n, ply);
  }
  for (const s of [0, 1]) {
    const f = await js[s].esperarMensaje('AV_MATCH_END');
    assert.equal(f.length, 1); assert.equal(f[0].payload.result, 'draw'); assert.equal(f[0].payload.mode, 'ranked');
    assert.match((await fin(js[s].f)).sub, /triple repetición/);
    await js[s].p.context().close();
  }
});

test('Ajedrez: "Aleatorio" se sortea en cada partida y no se pierde', async () => {
  const j = await conJuego(nav, AJ);
  const r = await j.f.evaluate(() => {
    jugarIA = () => {};
    const serie = [0.1, 0.9, 0.9, 0.1]; let i = 0; Math.random = () => serie[i++ % serie.length];
    selOpt('myColor', 'random', document.querySelector('#grid-color [data-val="random"]'));
    iniciarDesdeMenu();
    const dado = [flipped];
    for (let k = 0; k < 3; k++) { cerrarGameOverYReiniciar(); dado.push(flipped); }
    return { dado, elegido: cfg.myColor };
  });
  assert.equal(r.elegido, 'random');
  assert.deepEqual(r.dado, [false, true, true, false]);
  await j.p.context().close();
});

test('Ajedrez: la jugada pendiente de la IA no cae en la partida siguiente', async () => {
  const j = await conJuego(nav, AJ);
  await j.f.evaluate(() => { cfg.myColor = 'w'; iniciarDesdeMenu(); });
  await jugar(j.f, 'e2e4');                                  // la IA queda pensando
  await j.f.evaluate(() => reiniciarPartida());
  await esperar(900);
  assert.deepEqual(await j.f.evaluate(() => ({ jugadas: history.length, turn, iaPensando })), { jugadas: 0, turn: 'w', iaPensando: false });
  await jugar(j.f, 'e2e4');
  await j.f.evaluate(() => abrirMenu());                     // volver al menú también la cancela
  await esperar(900);
  assert.equal(await j.f.evaluate(() => history.length), 1);
  // Y la partida nueva sigue andando: la IA contesta
  await j.f.evaluate(() => iniciarDesdeMenu());
  await jugar(j.f, 'e2e4');
  await j.f.waitForFunction(() => history.length === 2, null, { timeout: 8000 });
  await j.p.context().close();
});

// ── Ahorcado ───────────────────────────────────────────────────────────────
test('Ahorcado: la pista cuesta o tiene límite, y la letra regalada no suma', async () => {
  const j = await conJuego(nav, 'juego-local-40.html');
  await j.f.waitForFunction(() => typeof iniciarPartida === 'function' && BG.ui.open);
  const r = await j.f.evaluate(() => {
    const armar = m => { BG.ui.hide(); iniciarPartida(m); palabra = 'BANANERO'; usadas.clear(); };
    const o = {};
    armar('timed'); tiempo = 60; puntaje = 0; usarPistaLetra();
    o.reloj = { gasto: Math.round(60 - tiempo), puntaje, letras: usadas.size };
    tiempo = 5; usarPistaLetra(); o.sinTiempo = { letras: usadas.size };
    armar('streak');
    for (let i = 0; i < 3; i++) usarPistaLetra();
    o.racha3 = usadas.size; usarPistaLetra(); o.racha4 = usadas.size; o.rachaPuntos = puntaje;
    armar('classic'); puntaje = 100; usarPistaLetra(); o.clasico = puntaje;
    armar('streak'); usarPistaLetra(); o.otraPartida = usadas.size;
    puntaje = 0; armar('timed'); intentarLetra('B'); o.propia = puntaje;
    return o;
  });
  assert.deepEqual(r, { reloj: { gasto: 8, puntaje: 0, letras: 1 }, sinTiempo: { letras: 1 }, racha3: 3, racha4: 3, rachaPuntos: 0, clasico: 70, otraPartida: 1, propia: 20 });
  assert.deepEqual(j.p.errores, []);
  await j.p.context().close();
});
