// V53 · Cuatro en Línea en el visor: tocar y deslizar, un puesto entero, acertijos, tómbola y truco, repetición, récord y premio.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });
async function entrar(n, w = 390, h = 844) {
  const P = await nav.pagina(n); await P.setViewportSize({ width: w, height: h }); P.on('dialog', d => d.accept().catch(() => {})); await P.goto(`${nav.base}pages/juego.html?id=game-060&directo=1`); await esperar(2500); const f = () => P.frame({ url: /cuatro-en-linea/ });
  await P.evaluate(() => { window.__s = []; addEventListener('message', e => { if (e.data && /^(bg-score|AV_MATCH_END|AV_SEND_MOVE)$/.test(e.data.type)) window.__s.push(e.data); }); });
  const dedo = (t, c, y, id = 1) => f().evaluate(([t, c, y, id]) => { const b = Feria.medida(), x = Feria._prueba.X(c), yy = y === 'palanca' ? b.y + b.h + 20 : y === 'fuera' ? 5 : b.y + b.h / 2; document.getElementById('board').dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: yy })); }, [t, c, y, id]);
  const quieta = () => f().waitForFunction(() => Feria.quieta(), null, { timeout: 20000 });
  return { P, f, dedo, quieta, msj: t => P.evaluate(t => window.__s.filter(m => m.type === t), t), toca: async (c, y) => { await esperar(380); await dedo('pointerdown', c, y); await dedo('pointerup', c, y); } };
}
const fichas = f => f().evaluate(() => E.b.filter(Boolean).length);

test('deslizar apunta y suelta al levantar el dedo; ganar un puesto da estrellas, un récord y premio', async () => {
  const { P, f, dedo, toca, quieta, msj } = await entrar('c1'); await f().click('#btnKermes'); assert.equal(await f().evaluate(() => document.querySelectorAll('.nv:not([disabled])').length), 1, 'solo el primero abierto');
  assert.ok(await f().evaluate(() => [...document.querySelectorAll('.nv, .top-bar button')].every(b => { const r = b.getBoundingClientRect(); return r.width >= 48 && r.height >= 48 && r.right <= innerWidth + 1; })));
  await f().click('.nv.sigue'); await quieta(); await dedo('pointerdown', 1); await dedo('pointermove', 5); assert.equal(await f().evaluate(() => V.apunta), 5); assert.equal(await fichas(f), 0); await dedo('pointerup', 5); assert.equal(await f().evaluate(() => E.b[40]), 1);
  await f().waitForFunction(() => E.n === 2 && !isLocked && Feria.quieta(), null, { timeout: 15000 }); await dedo('pointerdown', 2); await dedo('pointerup', 2, 'fuera'); assert.equal(await fichas(f), 2, 'levantar afuera cancela');
  const saldo = () => P.evaluate(() => Storage.getUsuario().then(u => u.monedas || 0)), a = await saldo();
  await f().evaluate(() => { E = C4.armar('', '302030'); hist = [3, 0, 2, 0, 3, 0]; antes = C4.crear(); sincronizar(); Feria.poner(E); updateTurnUI(); E.b[38] = E.b[37] = 1; E.b[36] = 1; E.b[35] = 2; E.b[39] = 0; }); await toca(4);
  await f().waitForSelector('#resultOverlay.show', { timeout: 20000 }); assert.match(await f().evaluate(() => document.querySelector('#resultOverlay').innerText), /Puesto ganado/); await esperar(700);
  const s = await msj('bg-score'); assert.equal(s.length, 1); assert.equal(s[0].mode, 'kermes'); assert.equal(s[0].score, 1003); const m = await msj('AV_MATCH_END'); assert.equal(m.length, 1); assert.deepEqual([m[0].payload.mode, m[0].payload.result], ['solo', 'win']); assert.ok(await saldo() > a);
  await f().click('#btnMenu'); assert.equal(await f().evaluate(() => document.querySelector('.nv.sigue').dataset.k), '1'); assert.deepEqual(P.errores, []);
});
test('acertijos: una mala vuelve a empezar, la pista marca la buena, resolver los tres paga una sola vez', async () => {
  const { P, f, quieta, toca, msj } = await entrar('c2', 360, 740); const libre = () => f().waitForFunction(() => !isLocked && Feria.quieta() || document.querySelector('.overlay.show'), null, { timeout: 25000 });
  const resolver = async () => { for (let v = 0; v < 12 && !await f().evaluate(() => !!document.querySelector('#resultOverlay.show')); v++) { await libre(); const j = await f().evaluate(() => gameOver ? -1 : C4.jugadas(E).find(j => C4.sirve(E, j, papel.quedan))); if (j < 0) break; await toca(j); } await f().waitForSelector('#resultOverlay.show', { timeout: 20000 }); };
  await f().evaluate(() => { puesto = 1; startGame('kermes'); }); await quieta(); const n = await fichas(f); const mal = await f().evaluate(() => C4.jugadas(E).find(j => !C4.sirve(E, j, papel.quedan))); await toca(mal); await f().waitForFunction(() => papel.errores === 1 && !isLocked, null, { timeout: 20000 }); assert.equal(await fichas(f), n, 'vuelve a como estaba');
  await f().click('#btnLoro'); assert.ok(await f().evaluate(() => C4.sirve(E, V.fantasma.c, papel.quedan))); await resolver(); assert.equal(await f().evaluate(() => Libreta.e[1]), 1); await esperar(1700); await f().click('#btnRematch'); await resolver(); assert.equal(await f().evaluate(() => Libreta.e[1]), 3); await esperar(500);
  assert.equal((await msj('AV_MATCH_END')).length, 1); assert.equal((await msj('bg-score')).length, 0, 'sin el primer puesto no hay récord'); assert.deepEqual(P.errores, []);
});
test('mismo celu con la tómbola y el truco; volver atrás; teclado', async () => {
  const { P, f, toca, quieta } = await entrar('c3'); await f().click('#btnLocal'); await f().click('[data-r="tombola"]'); for (const c of [3, 3, 2, 4, 2, 1, 5, 2]) { await toca(c); } await quieta(); assert.equal(await f().evaluate(() => E.n), 8);
  assert.deepEqual(await f().evaluate(() => V.F.map(d => d.f * 7 + d.c + ':' + d.p).sort()), await f().evaluate(() => E.b.map((p, i) => p ? i + ':' + p : 0).filter(Boolean).sort()), 'después de la vuelta se ve lo mismo que dicen las reglas');
  await f().evaluate(() => { puesto = 15; startGame('kermes'); [3, 2, 3, 4].forEach(m => jugar(m)); updateTurnUI(); scheduleBot = () => { }; }); await quieta(); await toca(3, 'palanca'); assert.equal(await f().evaluate(() => hist[4]), 10); await quieta(); assert.equal(await f().evaluate(() => V.F.length), 3);
  await f().evaluate(() => { jugar(0); updateTurnUI(); isLocked = false; }); await quieta(); await f().click('#btnVolver'); assert.deepEqual(await f().evaluate(() => [hist.length, ayudas, E.t]), [4, 1, 1]);
  await esperar(400); await f().focus('#board'); await P.keyboard.press('7'); assert.equal(await f().evaluate(() => hist[4]), 6); assert.deepEqual(P.errores, []);
});
test('repetición: paso a paso y dónde se decidió; el bot fácil avisa el peligro; el sonido tiene tres estados', async () => {
  const { P, f, quieta } = await entrar('c4', 360, 640); await f().evaluate(() => { scheduleBot = () => { }; startGame('solo_easy'); for (const m of [0, 3, 0, 3, 6, 3]) dropPiece(m, currentPlayer); }); await quieta(); assert.deepEqual(await f().evaluate(() => V.avisos), [17]); assert.match(await f().evaluate(() => document.getElementById('turnMsg').innerText), /Ojo/);
  await f().evaluate(() => { dropPiece(6, 1); dropPiece(3, 2); }); await f().waitForSelector('#resultOverlay.show', { timeout: 20000 }); await f().click('#btnVer'); await f().click('#repSigue'); await quieta(); assert.equal(await f().evaluate(() => V.F.length), 1); await f().click('#repClave'); assert.match(await f().evaluate(() => document.getElementById('repTxt').innerText), /Acá se decidió/); assert.equal(await f().evaluate(() => rep.i < 8 && V.fantasma.c), 3);
  assert.ok(await f().evaluate(() => [...document.querySelectorAll('#rep button')].every(b => { const r = b.getBoundingClientRect(); return r.width >= 48 && r.height >= 48 && r.bottom <= innerHeight; }))); await f().click('#repFin'); assert.ok(await f().evaluate(() => resultOverlay.classList.contains('show'))); await f().evaluate(() => verMenu());
  const son = () => f().evaluate(() => document.getElementById('btnSound').textContent), v = []; for (let i = 0; i < 3; i++) { v.push(await son()); await f().click('#btnSound'); } assert.deepEqual(v, ['🔊', '🔉', '🔇']); assert.equal(await son(), '🔊'); assert.ok(await f().evaluate(() => !!Musica.sonando)); assert.deepEqual(P.errores, []);
});
test('el récord del portal abre los puestos en otro celu', async () => {
  const { P, f } = await entrar('c5'); await P.evaluate(() => Storage.registrarPuntaje('game-060', 'kermes', 6014, 'desc')); await P.reload(); await esperar(2500); await f().click('#btnKermes'); assert.equal(await f().evaluate(() => document.querySelector('.nv.sigue').dataset.k), '6'); assert.deepEqual(P.errores, []);
});
