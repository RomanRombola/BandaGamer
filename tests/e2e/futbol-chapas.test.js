// V30 · Fútbol de Chapas (game-082): online real entre dos navegadores, trampas, ausencias, mismo celu y medidas táctiles.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar, espiar, mensajes, conJuego, leer } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const juego = p => p.frame({ url: /futbol-chapas/ });
const fase = (f, cual, ms = 15000) => f.waitForFunction(x => S && S.fase === x[0] && (!x[1] || S.tipo === x[1]), [].concat(cual), { timeout: ms });
const listo = f => f.locator('#bListo').click();
const ranked = p => p.evaluate(async () => ((await Storage.getUsuario()).ranked || {}));
async function entrar(nombre) {
  const p = await nav.pagina(nombre, { isMobile: true, hasTouch: true });
  await p.goto(`${nav.base}pages/juego.html?id=game-082&directo=1`);
  await p.waitForFunction(() => window.AVPortal && document.querySelector('#juego-iframe'), null, { timeout: 15000 });
  await esperar(2000);
  await espiar(p.mainFrame());
  return p;
}
const armarIA = f => f.evaluate(() => { S.armado = {}; planIA(S.c, S.quien, 'normal').forEach(([k, x, y]) => { S.armado[k] = [x, y]; }); });

async function partido(tipo) {
  const [A, B] = await Promise.all([entrar('A-' + tipo), entrar('B-' + tipo)]), fs = [juego(A), juego(B)];
  await fs[0].locator(`[data-modo="${tipo}"]`).click(); await esperar(1200); await fs[1].locator(`[data-modo="${tipo}"]`).click();
  await Promise.all(fs.map(f => fase(f, ['planear', 'forma'])));
  assert.deepEqual((await Promise.all(fs.map(f => f.evaluate(() => S.yo)))).sort(), [0, 1]);
  await fs[0].locator('[data-f="3"]').click();
  // El primero confirma: en la sala solo está el sello, todavía no se puede saber qué eligió
  await listo(fs[0]); await esperar(700);
  const evs = Object.values(Object.values(await leer('rooms')).filter(r => r.gameId === 'game-082' && r.status === 'playing').pop().ev);
  assert.equal(evs.length, 1); assert.deepEqual(Object.keys(evs[0].d).sort(), ['hash', 'huella', 'ronda']);
  await listo(fs[1]);
  for (let k = 0; k < 2; k++) {
    await Promise.all(fs.map(f => fase(f, ['planear', 'jugada'])));
    await Promise.all(fs.map(async f => { await armarIA(f); await listo(f); }));
    await Promise.all(fs.map(f => fase(f, 'mover')));
    const [a, b] = await Promise.all(fs.map(f => f.evaluate(() => JSON.stringify([S.c, S.golesNuevos, S.forma]))));
    assert.equal(a, b, 'los dos celulares tienen que ver la misma jugada');
    await esperar(300);
    await Promise.all(fs.map(f => f.waitForFunction(() => S.fase === 'planear', null, { timeout: 15000 })));
    if (await fs[0].evaluate(() => S.tipo) === 'forma') { await Promise.all(fs.map(listo)); }
  }
  // Tiro de gol servido para el asiento 0, que va 2 a 0
  await Promise.all(fs.map(f => fase(f, ['planear', 'jugada'])));
  await Promise.all(fs.map(f => f.evaluate(() => { S.goles = [2, 0]; S.c = Chapas.colocar(1, 1, -1); Object.assign(S.c[0], { x: 60000, y: -200000 }); Object.assign(S.c[5], { x: 60000, y: -150000 }); S.armado = S.yo === 0 ? { 4: [0, -100] } : {}; })));
  await Promise.all(fs.map(listo));
  await esperar(6000);
  const fin = [];
  for (const [i, p] of [A, B].entries()) { const m = await mensajes(p.mainFrame(), 'AV_MATCH_END'); assert.equal(m.length, 1); fin[await fs[i].evaluate(() => S.yo)] = [m[0].payload.result, m[0].payload.mode, await ranked(p)]; }
  assert.deepEqual([...A.errores, ...B.errores], []);
  return fin;
}
test('Ranked real: sello antes que jugada, la misma mesa en los dos, y el Elo de los dos cambia', async () => {
  const [a, b] = await partido('ranked');
  assert.deepEqual([a[0], a[1], b[0], b[1]], ['win', 'ranked', 'loss', 'ranked']);
  assert.ok(a[2]['game-082'].elo > 1000 && b[2]['game-082'].elo < 1000, JSON.stringify([a, b]));
});
test('Online Casual real: el partido completo no toca el Elo', async () => {
  const [a, b] = await partido('casual');
  assert.deepEqual([a[0], b[0], a[2], b[2]], ['win', 'loss', {}, {}]);
});

// ── Con el visor simulado: qué pasa si el otro hace trampa, tarda o vuelve tarde ──
const LISTA = { type: 'AV_ROOM_READY', seat: 1, playersCount: 2, names: ['Rival0', 'Vos'], seed: 5, privada: true, casual: true, ranked: false };
async function solo() {
  const j = await conJuego(nav, 'futbol-chapas.html', '?desafio=1');
  await j.esperarMensaje('AV_FIND_MATCH'); await j.mandar(LISTA); await fase(j.f, ['planear', 'forma']);
  j.sellar = (ronda, plan, sal, asiento = 0) => j.f.evaluate(a => sellar(...a), [asiento, ronda, plan, sal]);
  j.rival = d => j.mandar({ type: 'AV_REMOTE_CHAPAS', seat: 0, hace: 100, ...d });
  j.chapas = () => j.recibidos('AV_SEND_CHAPAS');
  j.fin = async () => { const [m] = await j.esperarMensaje('AV_MATCH_END'); assert.deepEqual(j.p.errores, []); return [m.payload.result, await j.f.locator('#avFinTit').textContent()]; };
  j.huella = () => j.f.evaluate(() => S.huella);
  return j;
}
const SAL = 'ab'.repeat(12);

test('no se muestra la jugada propia hasta tener el sello del rival, y un sello que no coincide pierde', async () => {
  const j = await solo();
  await j.rival({ ronda: 1, plan: 'F0', sal: SAL });                       // sin sello previo: se ignora
  await listo(j.f); await esperar(300);
  assert.deepEqual((await j.chapas()).map(m => !!m.hash), [true], 'solo tiene que haber viajado el sello');
  await j.rival({ ronda: 1, hash: await j.sellar(1, 'F1', SAL), huella: await j.huella() }); await esperar(200);
  assert.equal((await j.chapas())[1].plan, 'F1', 'con los dos sellos se abre la jugada');
  await j.rival({ ronda: 1, plan: 'F3', sal: SAL });                       // selló una y muestra otra
  assert.deepEqual(await j.fin(), ['win', '¡Ganaste! La jugada del rival no era válida']);
});
test('reenviar el sello del otro no sirve: el asiento va adentro', async () => {
  const j = await solo(); await listo(j.f); await esperar(200);
  const [mio] = await j.chapas();
  await j.rival({ ronda: 1, hash: mio.hash, huella: mio.huella }); await esperar(200);
  const [, abierto] = await j.chapas();
  await j.rival({ ronda: 1, plan: abierto.plan, sal: abierto.sal });
  assert.equal((await j.fin())[0], 'win');
});
test('versiones distintas del juego: se anula en la primera ronda', async () => {
  const j = await solo(); await listo(j.f);
  await j.rival({ ronda: 1, hash: await j.sellar(1, 'F1', SAL), huella: '00000000' }); await j.rival({ ronda: 1, plan: 'F1', sal: SAL });
  assert.deepEqual(await j.fin(), ['draw', 'Partido anulado']);
});
test('tiempo: si no confirmás va lo armado; si el rival no aparece ganás; si volvés muy tarde perdés', async () => {
  const [a, b, c] = await Promise.all([solo(), solo(), solo()]);
  await a.f.evaluate(() => { S.t0 = Date.now() - 16000; }); await esperar(600);
  assert.equal((await a.chapas()).length, 1, 'manda solo al vencer el tiempo');
  assert.equal(await a.f.evaluate(() => S.fase), 'esperar');
  await a.f.evaluate(() => { S.t0 = Date.now() - 76000; });
  assert.deepEqual(await a.fin(), ['win', '¡Ganaste! Tu rival abandonó']);
  await b.f.evaluate(() => { S.t0 = Date.now() - 61000; });                // la app estuvo congelada
  assert.deepEqual(await b.fin(), ['loss', 'Perdiste por ausencia']);
  await listo(c.f);                                                         // confirmó, se congeló y el rival ya había abierto la suya
  await c.f.evaluate(d => { S.sello[1] = { hash: 'x', huella: 'x' }; S.abierto[1] = { plan: 'F1', sal: '', hace: 60000 }; revisar(); });
  assert.equal((await c.fin())[0], 'loss');
});
// Vence el plazo sin que nadie toque nada
const vencer = f => f.evaluate(() => { S.t0 = Date.now() - 31000; });
test('V30.1 · dos plazos seguidos sin tocar nada = abandono; tocar o confirmar vacío no cuenta', async () => {
  const jugar = async (j, n, plan, falta) => { await j.rival({ ronda: n, hash: await j.sellar(n, plan, SAL), huella: await j.huella() }); await j.rival({ ronda: n, plan, sal: SAL, ...(falta ? { falta: true } : {}) }); };
  const [a, b, c, d] = await Promise.all([solo(), solo(), solo(), solo()]);
  // a: no toco nada dos veces → pierdo, y la segunda ya viaja marcada
  await vencer(a.f); await esperar(500); await jugar(a, 1, 'F1'); await fase(a.f, ['planear', 'jugada']);
  await vencer(a.f); await esperar(500); await jugar(a, 2, '');
  assert.deepEqual(await a.fin(), ['loss', 'Perdiste por ausencia']);
  assert.deepEqual((await a.chapas()).filter(m => m.sal).map(m => m.falta), [true, true]);
  // b: el que no toca es el rival → gano
  await listo(b.f); await jugar(b, 1, 'F1', true); await fase(b.f, ['planear', 'jugada']);
  await listo(b.f); await jugar(b, 2, '', true);
  assert.deepEqual(await b.fin(), ['win', '¡Ganaste! Tu rival abandonó']);
  // c: falta, vacía a mano, falta: no son seguidas. Y apuntar sin llegar a confirmar tampoco es falta
  await vencer(c.f); await esperar(500); await jugar(c, 1, 'F1'); await fase(c.f, ['planear', 'jugada']);
  await listo(c.f); await jugar(c, 2, '', true); await fase(c.f, ['planear', 'jugada']);
  await vencer(c.f); await esperar(500); await jugar(c, 3, ''); await fase(c.f, ['planear', 'jugada']);
  assert.deepEqual(await c.f.evaluate(() => S.faltas), [0, 1]);
  await c.f.locator('#cv').click({ position: { x: 5, y: 5 } }); await vencer(c.f); await esperar(500); await jugar(c, 4, ''); await fase(c.f, ['planear', 'jugada']);
  assert.deepEqual(await c.f.evaluate(() => [S.terminado, S.faltas]), [false, [0, 0]]);
  // d: ninguno de los dos
  await vencer(d.f); await esperar(500); await jugar(d, 1, 'F1', true); await fase(d.f, ['planear', 'jugada']);
  await vencer(d.f); await esperar(500); await jugar(d, 2, '', true);
  assert.deepEqual(await d.fin(), ['draw', 'Empate: no jugó nadie']);
});
test('V30.1 · rival con la app abierta que no juega: los dos celulares llegan al mismo final', async () => {
  const [A, B] = await Promise.all([entrar('A-quieto'), entrar('B-quieto')]), fs = [juego(A), juego(B)];
  await fs[0].locator('[data-modo="ranked"]').click(); await esperar(1200); await fs[1].locator('[data-modo="ranked"]').click();
  for (const tipo of ['forma', 'jugada']) {
    await Promise.all(fs.map(f => fase(f, ['planear', tipo])));
    await listo(fs[0]); await vencer(fs[1]);
  }
  await esperar(4000);
  const r = await Promise.all([A, B].map(async p => (await mensajes(p.mainFrame(), 'AV_MATCH_END')).map(m => m.payload.result)));
  assert.deepEqual(r, [['win'], ['loss']]);
  assert.ok((await ranked(A))['game-082'].elo > 1000 && (await ranked(B))['game-082'].elo < 1000);
  await A.context().close(); await B.context().close();
});
test('si el rival sale después del gol decisivo, vale el gol', async () => {
  const j = await solo();
  const ronda = async (n, plan) => { await j.rival({ ronda: n, hash: await j.sellar(n, plan, SAL), huella: await j.huella() }); await j.rival({ ronda: n, plan, sal: SAL }); };
  await listo(j.f); await ronda(1, 'F1'); await fase(j.f, ['planear', 'jugada']);
  await j.f.evaluate(() => { S.goles = [2, 0]; Object.assign(S.c[0], { x: 60000, y: -200000 }); Object.assign(S.c[5], { x: 60000, y: -150000 }); });
  await listo(j.f); await ronda(2, '4,0,-100'); await fase(j.f, 'mover');
  await j.mandar({ type: 'AV_PEER_STATUS', seat: 0, online: false, left: true });
  assert.deepEqual(await j.fin(), ['loss', 'Ganó Rival0']);
});

test('Mismo Celu: cada uno arma en secreto, se pasa el celu y se resuelve junto', async () => {
  const j = await conJuego(nav, 'futbol-chapas.html'), f = j.f;
  await f.locator('[data-modo="local"]').click(); await fase(f, ['planear', 'forma']);
  const vistas = [];
  for (const tipo of ['forma', 'jugada', 'jugada']) {
    for (const turno of [0, 1]) {
      await fase(f, ['planear', tipo]); vistas.push(await f.evaluate(() => S.vista));
      assert.deepEqual(await f.evaluate(() => S.armado), {}, 'no se ve lo que armó el otro');
      if (tipo === 'jugada') await f.evaluate(t => { S.armado = { 1: [t ? 30 : -30, 0] }; }, turno);
      await listo(f);
      if (!turno) { assert.ok(await f.locator('#pasar.show').isVisible()); await f.locator('#pasarOk').click(); }
    }
  }
  assert.deepEqual(vistas, [0, 1, 1, 0, 0, 1], 'quien tiene el celu empieza la próxima: se pasa una sola vez por jugada');
  await fase(f, 'mover'); await f.evaluate(() => { S.fin = { ganador: 1, motivo: 'jugadas' }; });
  const [m] = await j.esperarMensaje('AV_MATCH_END');
  assert.deepEqual([m.payload.mode, m.payload.playersCount], ['local', 2]);
  assert.match(await f.locator('#avFinTit').textContent(), /Jugador 2/); assert.deepEqual(j.p.errores, []);
});

test('contra la IA: normal y difícil se informan como Solo y la partida avanza', async () => {
  for (const [modo, dice] of [['ia', 'solo'], ['dificil', 'solo_hard']]) {
    const j = await conJuego(nav, 'futbol-chapas.html'), f = j.f;
    await f.locator(`[data-modo="${modo}"]`).click(); await listo(f);
    await fase(f, ['planear', 'jugada']); await armarIA(f); await listo(f); await fase(f, 'mover');
    assert.ok(await f.evaluate(() => S.pelicula.planes[1].length >= 0 && S.pelicula.cuadros.length > 5));
    await f.evaluate(() => { S.fin = { ganador: 0, motivo: 'jugadas' }; });
    const [m] = await j.esperarMensaje('AV_MATCH_END');
    assert.deepEqual([m.payload.mode, m.payload.result], [dice, 'win']); assert.deepEqual(j.p.errores, []);
    await j.p.context().close();
  }
});

test('sin rival: entra el bot con su nombre y se paga como Solo', async () => {
  const j = await conJuego(nav, 'futbol-chapas.html', '?modo=ranked');
  await j.esperarMensaje('AV_FIND_MATCH');
  await j.mandar({ type: 'AV_MATCH_BOT', playersCount: 2, bot: { name: 'Tato' }, names: ['Vos', 'Tato'] });
  await fase(j.f, ['planear', 'forma']);
  assert.equal(await j.f.locator('#nDer').textContent(), 'Tato'); assert.equal(await j.f.evaluate(() => S.modo), 'ia');
  await j.f.evaluate(() => terminar(0, 'goles'));
  assert.equal((await j.esperarMensaje('AV_MATCH_END'))[0].payload.mode, 'solo');
  await j.f.evaluate(() => { AVJuego.menu(); AVJuego.empezar('ia'); });
  assert.equal(await j.f.locator('#nDer').textContent(), 'IA', 'un Solo común vuelve al nombre de siempre');
});

test('táctil: se apunta estirando, hasta 3 chapas, y todo entra en pantallas chicas', async () => {
  for (const [width, height] of [[360, 560], [390, 844], [430, 932]]) {
    const p = await nav.pagina('tactil' + width, { viewport: { width, height }, isMobile: true, hasTouch: true });
    await p.goto(nav.base + 'pages/games/futbol-chapas.html');
    assert.match(p.url(), /futbol-chapas/);
    await p.locator('[data-modo="ia"]').click();
    const medir = () => p.evaluate(() => ({
      chicos: [...document.querySelectorAll('#barra button, #formas button, .av-tb')].filter(e => e.checkVisibility()).map(e => [e.textContent.trim().slice(0, 12), e.getBoundingClientRect()]).filter(([, r]) => r.width < 48 || r.height < 48 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1).map(([t]) => t),
      scroll: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight
    }));
    assert.deepEqual(await medir(), { chicos: [], scroll: false }, `formación a ${width}x${height}`);
    await p.locator('#bListo').click(); await p.waitForFunction(() => S.fase === 'planear' && S.tipo === 'jugada');
    assert.deepEqual(await medir(), { chicos: [], scroll: false }, `jugada a ${width}x${height}`);
    const cdp = await p.context().newCDPSession(p);
    const tirar = async (f, dx, dy) => {
      const q = await p.evaluate(k => { const b = S.c[1 + k], a = aPantalla(b.x / 1000, b.y / 1000), r = document.getElementById('cv').getBoundingClientRect(); return { x: r.left + a.x * r.width / 360, y: r.top + a.y * r.height / 584 }; }, f);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [q] });
      if (dx || dy) for (const k of [.5, 1]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q.x + dx * k, y: q.y + dy * k }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await tirar(4, 0, 50); await tirar(2, 40, 10); await tirar(3, -40, 0); await tirar(1, 0, 40);
    let a = await p.evaluate(() => S.armado);
    assert.deepEqual(Object.keys(a).sort(), ['2', '3', '4'], 'la cuarta no entra');
    assert.ok(a[4][1] < -40 && Math.abs(a[4][0]) <= 2, 'estirar hacia abajo tira hacia arriba: ' + a[4]);
    assert.match(await p.locator('#bListo').textContent(), /3\/3/);
    await tirar(2, 0, 0); assert.deepEqual(Object.keys(await p.evaluate(() => S.armado)).sort(), ['3', '4'], 'un toque la libera');
    await p.locator('#bBorrar').click(); a = await p.evaluate(() => S.armado); assert.deepEqual(a, {});
    assert.deepEqual(p.errores, []); await p.context().close();
  }
});

test('visor: el juego entra justo en la pantalla del celu, parado y acostado', async () => {
  for (const [id, width, height] of [['game-082', 360, 640], ['game-082', 390, 844], ['game-080', 390, 844], ['game-081', 844, 390]]) {
    const p = await nav.pagina(`${id}-${width}`, { viewport: { width, height }, isMobile: true, hasTouch: true });
    await p.goto(`${nav.base}pages/juego.html?id=${id}&directo=1`); await esperar(2000);
    const [abajo, alto] = await p.evaluate(() => [document.getElementById('juego-iframe').getBoundingClientRect().bottom, innerHeight]);
    assert.ok(Math.abs(abajo - alto) <= 1, `${id} a ${width}x${height}: termina en ${abajo} de ${alto}`);
    await p.context().close();
  }
});
