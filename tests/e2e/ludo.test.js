// V54 · Ludo en el visor: un picnic entero, tocar ficha o casilla, terrones, dos dados, mismo celu, récord y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
async function entrar(n, w = 390, h = 844) {
  const P = await nav.pagina(n); await P.setViewportSize({ width: w, height: h }); P.on('dialog', d => d.accept().catch(() => {})); await P.goto(`${nav.base}pages/juego.html?id=game-061&directo=1`); await esperar(2500); const f = () => P.frame({ url: /games\/ludo/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && /^(bg-score|AV_MATCH_END|AV_SEND_)/.test(e.data.type)) window.__s.push(e.data); }); });
  const fase = (x, ms = 20000) => f().waitForFunction(x => phase === x && !currentPlayerObj().isBot, x, { timeout: ms });
  // Pone un tablero y le da el turno a quien se pida
  const poner = (T, t = 0) => f().evaluate(([T, t]) => { matchId++; E.T.forEach((a, i) => a.splice(0, 9, ...T[i])); E.t = turnPtr = t; Mantel.poner(E); Mantel.asegurar(E); prepareTurn(); }, [T, t]);
  const tocar = (k, s) => f().evaluate(([k, s]) => { const [x, y] = Mantel._prueba.px(turnPtr, k, s); document.getElementById('board').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', clientX: x, clientY: y })); }, [k, s]);
  return { P, f, fase, poner, tocar, tira: v => f().evaluate(v => executeDiceRoll(v), v), msj: t => P.evaluate(t => window.__s.filter(m => m.type === t), t) };
}

test('un picnic: consigna, jugar tocando la ficha o la casilla, ganar, estrellas que se suman, récord y premio', async () => {
  const { P, f, fase, poner, tocar, tira, msj } = await entrar('l1'); await f().click('#btnPicnic'); assert.equal(await f().evaluate(() => document.querySelectorAll('.nv:not([disabled])').length), 1);
  assert.ok(await f().evaluate(() => [...document.querySelectorAll('.nv, .top-bar button')].every(b => { const r = b.getBoundingClientRect(); return r.width >= 48 && r.height >= 48 && r.right <= innerWidth + 1; }))); await f().click('.nv.sigue'); assert.match(await f().locator('#nivelOverlay').innerText(), /Primer mordisco[\s\S]*Comete un bicho/); await f().click('#btnJugarNivel'); await fase('ROLL');
  await poner([[10, 20], [30, -1]]); await tira(3); await fase('SELECT'); assert.equal(await f().evaluate(() => V.op.length), 2); await tocar(1, 23); assert.deepEqual(await f().evaluate(() => E.T[0]), [10, 23], 'tocar la casilla de llegada también vale');
  await esperar(900); await poner([[10, 20], [30, -1]]); await f().click('#diceBtn'); await f().waitForFunction(() => phase === 'SELECT'); assert.equal(await f().evaluate(() => Number(/\d/.exec(document.getElementById('diceBtn').getAttribute('aria-label'))[0]) === diceValue), true);
  await esperar(250); await tocar(0, 10); assert.ok(await f().evaluate(() => E.T[0][0] > 10));
  const saldo = () => P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0)), a = await saldo(); await esperar(1200); await poner([[56, 54], [30, -1]]); await f().evaluate(() => { E.st[0].com = 1; E.st[0].tir = 60; }); await tira(2); await fase('SELECT'); await tocar(1, 54);
  await f().waitForSelector('#resultOverlay.show', { timeout: 20000 }); assert.match(await f().locator('#resultOverlay').innerText(), /torta[\s\S]*Sándwich de miga/); await esperar(600);
  const s = await msj('bg-score'), m = await msj('AV_MATCH_END'); assert.deepEqual(s.map(x => [x.mode, x.score]), [['picnic', 1002]]); assert.equal(m.length, 1); assert.deepEqual([m[0].payload.mode, m[0].payload.result, m[0].payload.playersCount], ['solo', 'win', 2]); assert.ok(await saldo() > a);
  // Repetir: el otro encargo se suma al que ya estaba
  await f().click('#btnRematch'); await fase('ROLL'); await poner([[56, 54], [30, -1]]); await tira(2); await fase('SELECT'); await tocar(1, 54); await f().waitForSelector('#resultOverlay.show', { timeout: 20000 }); assert.equal(await f().evaluate(() => Canasta.e[0]), 7); await esperar(300); assert.equal((await msj('bg-score')).pop().score, 1003);
  await f().click('#btnSigue'); assert.match(await f().locator('#nivelOverlay').innerText(), /Chirri tiene hambre/); assert.deepEqual(P.errores, []);
});
test('terrones: volver a tirar con jugada o sin ella, y pasar tocando el dado; comer devuelve a casa', async () => {
  const { P, f, fase, poner, tocar, tira } = await entrar('l2', 360, 640); await f().evaluate(() => { rapido = true; puesto = 0; startGame('picnic'); }); await fase('ROLL'); await poner([[-1, -1], [30, -1]]); await tira(3); await fase('NADA'); assert.ok(await f().evaluate(() => !document.getElementById('btnTerron').disabled)); await f().evaluate(() => { Math.random = () => .99; }); await f().click('#btnTerron'); await fase('SELECT'); assert.deepEqual(await f().evaluate(() => [E.ter[0], E.st[0].ter, diceValue]), [0, 1, 6]);
  await tocar(0, -1); assert.equal(await f().evaluate(() => E.T[0][0]), 0); await esperar(700); await f().evaluate(() => { E.ter[0] = 1; }); await poner([[-1, -1], [30, -1]]); await tira(2); await fase('NADA'); await f().click('#diceBtn'); await f().waitForFunction(() => turnPtr === 1 || E.ronda > 0);
  await f().evaluate(() => { E.ter[0] = 0; }); await poner([[27, -1], [4, -1]]); await tira(3); await f().waitForFunction(() => E.T[1][0] === -1); await f().waitForFunction(() => Mantel.quieta() && phase === 'ROLL', null, { timeout: 15000 }); assert.equal(await f().evaluate(() => turnPtr), 0, 'comer da otra tirada'); assert.deepEqual(await f().evaluate(() => V.F.map(d => d.s)), await f().evaluate(() => E.T.flat()), 'se ve lo que dicen las reglas');
  assert.ok(await f().evaluate(() => [...document.querySelectorAll('#gameScreen button')].filter(b => b.offsetParent).every(b => { const r = b.getBoundingClientRect(); return r.width >= 48 && r.height >= 48 && r.bottom <= innerHeight && r.right <= innerWidth; }))); assert.deepEqual(P.errores, []);
});
test('mismo celu con dos dados: se elige cuál usar; con teclado también; la visita pasa y nada se traba', async () => {
  const { P, f, fase, poner, msj } = await entrar('l3'); await f().click('#playerCountRow [data-val="2"]'); await f().click('#btnLocal'); await f().click('[data-r="dados"]'); await fase('ROLL'); assert.ok(await f().locator('#diceBtn2').isVisible()); await poner([[10, -1], [30, -1]]);
  await f().evaluate(() => { const v = [.2, .7]; const r = Math.random; Math.random = () => v.length ? v.shift() : r(); executeDiceRoll(); }); await fase('SELECT'); assert.deepEqual(await f().evaluate(() => [dados, diceValue]), [[2, 5], 2]); await f().click('#diceBtn2'); assert.equal(await f().evaluate(() => diceValue), 5); await f().focus('#board'); await P.keyboard.press('1'); assert.equal(await f().evaluate(() => E.T[0][0]), 15); await f().waitForFunction(() => turnPtr === 1 && phase === 'ROLL');
  await f().evaluate(() => verMenu()); await f().click('#btnLocal'); await f().click('[data-r="visita"]'); await fase('ROLL'); await poner([[10, -1], [24, -1]], 1); assert.equal(await f().evaluate(() => LU.proxima(E)), 50); await f().evaluate(() => { E.T[1][0] = 24; nextTurn(false); }); await fase('ROLL'); assert.deepEqual(await f().evaluate(() => [E.T[1][0], V.F.find(d => d.i === 1).s]), [-1, -1]); assert.equal((await msj('AV_SEND_MOVE')).length, 0); assert.deepEqual(P.errores, []);
});
test('bots libres con 4 fichas, tablero y dado de la tienda, sonido de tres estados y el récord del portal abre picnics', async () => {
  const { P, f } = await entrar('l4', 360, 740); await P.evaluate(() => Storage.registrarPuntaje('game-061', 'picnic', 6014, 'desc')); await P.reload(); await esperar(2500); await f().click('#btnPicnic'); assert.equal(await f().evaluate(() => document.querySelector('.nv.sigue').dataset.k), '6'); await f().click('#btnBack'); await f().click('#tokenCountRow [data-val="4"]'); await f().evaluate(() => { rapido = true; startGame('solo'); });
  assert.deepEqual(await f().evaluate(() => [E.js.length, E.m, E.con, E.r]), [4, 4, false, '']); await f().click('#diceBtn'); await f().waitForFunction(() => turnPtr === 2, null, { timeout: 20000 });
  await P.evaluate(() => { const w = document.getElementById('juego-iframe').contentWindow; w.postMessage({ type: 'AV_EQUIP_SKIN', skinId: 'neon' }, '*'); w.postMessage({ type: 'AV_EQUIP_DICE', diceId: 'gold' }, '*'); }); await esperar(300); assert.deepEqual(await f().evaluate(() => [V.sup, V.col[0], getComputedStyle(document.querySelector('.cubo > div')).backgroundColor]), ['#1e1b4b', '#f43f5e', 'rgb(254, 240, 138)']);
  const son = () => f().evaluate(() => document.getElementById('btnSound').textContent), v = []; for (let i = 0; i < 3; i++) { v.push(await son()); await f().click('#btnSound'); } assert.deepEqual(v, ['🔊', '🔉', '🔇']); assert.ok(await f().evaluate(() => !!Musica.sonando)); assert.deepEqual(P.errores, []);
});
