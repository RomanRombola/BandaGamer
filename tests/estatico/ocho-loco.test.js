// V56 · Ocho Loco: mazo, registro de acciones, reglas de taller, tinta, bot de siempre, encargos y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'pages', 'games', 'ocho-loco.html'), 'utf8');
const { OL, TALLERES, ENCARGO, GUSTO, tiradaDe, partidaDe } = new Function(src.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return { OL, TALLERES, ENCARGO, GUSTO, tiradaDe, partidaDe };')();
const foto = e => JSON.stringify([e.manos, e.mazo, e.pila, e.t, e.dir, e.color, e.robo, e.log]), C = s => s.split(' ').map(OL.dec);
// Mesa armada a mano: manos en código corto, la carta de arriba y el color que manda
const mesa = (manos, top, o = {}) => { const e = OL.crear({ n: manos.length, semilla: 4, ...o }); e.manos = manos.map(C); e.pila.push(OL.dec(top)); e.color = OL.UNCOL[top[0]]; return e; };
function partida(s, n) { const e = OL.crear({ n, semilla: s }); for (let x = 0; x < 2000 && OL.gano(e) < 0; x++) { let m = OL.viejo(e, e.t); if (!m) { OL.pide(e); m = OL.viejo(e, e.t); } if (m) OL.jugar(e, m.L, m.color); else OL.pasar(e); } return e; }

test('el mazo: 108 cartas, 7 por jugador, arranca con un número y con la misma semilla sale igual', () => {
  for (const n of [2, 3, 4]) { const e = OL.crear({ n, semilla: 77 }), t = [...e.mazo, ...e.pila, ...e.manos.flat()]; assert.equal(t.length, 108); assert.equal(t.filter(c => c.color === 'wild').length, 8); assert.ok(e.manos.every(m => m.length === 7)); assert.match(e.pila[0].value, /^\d$/); assert.equal(foto(e), foto(OL.crear({ n, semilla: 77 }))); }
});
test('el protocolo no cambia: misma huella que el motor de V26.4, y repetir el registro da la misma partida', () => {
  const h = createHash('sha256'); for (let s = 1; s <= 60; s++) { const n = 2 + s % 3, e = partida(s, n); assert.ok(OL.gano(e) >= 0); assert.ok(e.log.every(a => OL.ACCION.test(a))); const r = OL.crear({ n, semilla: s }); assert.ok(e.log.every(a => OL.aplicar(r, a))); assert.equal(foto(r), foto(e)); h.update(foto(e)); }
  assert.equal(h.digest('hex'), '875432adbfb23ecf8ea032fdd9e488d380eef5e53d93bf19a310afe82aad90ab', 'celulares con versiones distintas del juego dejarían de entenderse');
});
test('acciones inválidas: fuera de turno, carta que no tiene o que no va, doble robo; y nada de taller en la clásica', () => {
  const e = mesa([['r5', 'b7', 'g1'].join(' '), 'r1 r2'], 'r9'), no = a => { const f = foto(e); assert.equal(OL.aplicar(e, a), false, a); assert.equal(foto(e), f); };
  for (const a of ['J10+-rr1', 'J01+-rr8', 'J01+-bb7', 'P10+', 'T00+b7', 'J01+-rr5b5', 'hola', 'J09+-rr5']) no(a); assert.ok(OL.pide(e)); no('R00+'); assert.ok(OL.pasar(e)); assert.equal(e.t, 1);
});
test('especiales: saltear, reversa de a dos y de a tres, +2, +4 y el que se fue no juega', () => {
  let e = mesa(['rS r1', 'b1 b2', 'b3 b4'], 'r9'); OL.jugar(e, [0], 'red'); assert.equal(e.t, 2); e = mesa(['rR r1', 'b1 b2', 'b3 b4'], 'r9'); OL.jugar(e, [0], 'red'); assert.deepEqual([e.t, e.dir], [2, -1]); e = mesa(['rR r1', 'b1 b2'], 'r9'); OL.jugar(e, [0], 'red'); assert.equal(e.t, 0);
  e = mesa(['rD r1', 'b1 b2', 'b3 b4'], 'r9'); OL.jugar(e, [0], 'red'); assert.deepEqual([e.manos[1].length, e.t], [4, 2]); e = mesa(['wF r1', 'b1 b2', 'b3 b4'], 'r9'); e.fuera[1] = true; OL.jugar(e, [0], 'green'); assert.deepEqual([e.manos[2].length, e.t, e.color], [6, 0, 'green']);
  e = mesa(['rD', 'b1'], 'r9'); OL.jugar(e, [0], 'red'); assert.deepEqual([OL.gano(e), e.manos[1].length], [0, 1], 'si gana, ya no hace robar');
});
test('ochos locos, la cuenta se suma y en serie', () => {
  let e = mesa(['g8 r1', 'b1 b2'], 'r9', { r: 'ochos' }); OL.jugar(e, [0], 'blue'); assert.equal(e.color, 'blue'); assert.equal(OL.puede(mesa(['g8 r1', 'b1'], 'r9'), OL.dec('g8')), false);
  e = mesa(['rD r1', 'bD b2 r4', 'b3 b4'], 'r9', { r: 'pila', tin: 0 }); OL.jugar(e, [0], 'red'); assert.deepEqual([e.deuda, e.t, e.manos[1].length], [2, 1, 3]); assert.equal(OL.puede(e, OL.dec('r4')), false); OL.jugar(e, [0], 'blue'); assert.deepEqual([e.deuda, e.t], [4, 2]); assert.ok(OL.pide(e)); assert.deepEqual([e.manos[2].length, e.deuda, e.t, e.tin[2]], [6, 0, 0, 1], 'paga, pierde el turno y gana tinta');
  e = mesa(['g5 r5 y5 b2', 'b1 b2'], 'r9', { r: 'serie' }); assert.deepEqual(OL.tanda(e, 0, 2), [1, 0, 2]); assert.deepEqual(OL.tanda(e, 0, 1), [1], 'la única que va, tocada, sale sola'); assert.equal(OL.tanda(e, 0, 3), null); assert.ok(OL.jugar(e, [1, 0, 2], 'yellow')); assert.deepEqual([e.manos[0].length, e.color, e.st[0].ser], [1, 'yellow', 3]);
});
test('tinta: una por turno, no pinta comodines ni lo que ya tiene el color, y la carta vuelve a su color al mezclar', () => {
  const e = mesa(['b5 g6 wW r2', 'b1 b2'], 'r9', { tin: 1 }); assert.equal(OL.entintar(e, 2), null); assert.equal(OL.entintar(e, 3), null); assert.ok(OL.entintar(e, 0)); assert.deepEqual([e.manos[0][0].color, e.manos[0][0].orig, e.tin[0]], ['red', 'blue', 0]); e.tin[0] = 1; assert.equal(OL.entintar(e, 1), null, 'una por turno'); assert.ok(OL.jugar(e, [0], 'red')); e.pila.push(OL.dec('r1')); e.mazo = []; OL.pide(e); assert.ok([...e.mazo, ...e.manos.flat()].some(c => c.color === 'blue' && c.value === '5' && !c.orig));
  const f = mesa(['b5 g6', 'b1 b2'], 'r9'); assert.equal(OL.entintar(f, 0), null, 'en la clásica no hay');
});
test('el bot de siempre: la primera que va, los comodines al final y el color que más tiene', () => {
  const e = mesa(['wW b3 r4 r5', 'b1'], 'r9'); assert.deepEqual(OL.viejo(e, 0), { L: [2], color: 'red' }); const f = mesa(['b3 wF b4 g1', 'b1'], 'r9'); assert.deepEqual(OL.viejo(f, 0), { L: [1], color: 'blue' }); assert.equal(OL.viejo(mesa(['b3', 'b1'], 'r9'), 0), null);
});
test('20 tiradas: se ganan seguido, ninguna se regala ni se eterniza, y todos los encargos salen', () => {
  const az = OL.azar(9); assert.deepEqual(TALLERES.map(l => l.L.length), [5, 5, 5, 5]); assert.equal(new Set(TALLERES.flatMap(l => l.L.map(n => n.n))).size, 20);
  for (let k = 0; k < 20; k++) {
    const L = tiradaDe(k), N = 300; let g = 0; const enc = [0, 0], err = [0, ...L.q.map(() => L.err)], gs = [{}, ...L.q.map(j => GUSTO[j])];
    for (let n = 0; n < N; n++) { const e = partidaDe(k, 0, az); for (let x = 0; OL.gano(e) < 0; x++) { assert.ok(x < 3000, 'eterna'); const i = e.t; let m = OL.bot(e, i, err[i], az, gs[i]); if (m && m.tinta != null) { assert.ok(OL.entintar(e, m.tinta)); m = OL.bot(e, i, err[i], az, gs[i]); } if (!m) { assert.ok(OL.pide(e)); if (e.t !== i) continue; m = OL.bot(e, i, err[i], az, gs[i]); } if (m && m.L) assert.ok(OL.jugar(e, m.L, m.color)); else OL.pasar(e); } if (!OL.gano(e)) { g++; L.e.forEach(([c, v], i) => { if (ENCARGO[c].ok(e.st[0], v, e)) enc[i]++; }); } }
    assert.ok(g / N > .25 && g / N < .85, `${L.n}: gana ${g / N}`); for (const i of [0, 1]) assert.ok(enc[i] / N > .02, `${L.n}: el encargo ${L.e[i][0]} sale ${enc[i] / N}`);
  }
});
test('online sin reglas de taller, y los tapetes y dorsos de la tienda con sus ids y colores', () => {
  assert.match(src, /if \(gameMode === 'ranked'\) return OL\.crear\(\{ n, semilla: AVRoom\.seed \|\| 1 \}\)/); assert.match(src, /state: \{ log: E\.log, out: players\.map\(p => p\.out \? 1 : 0\) \}/); assert.match(src, /gameId: 'ocho_loco'/);
  const js = src.replace(/\s+/g, ' '); for (const t of ['#1e293b', '#334155', '#064e3b', '#059669', '#450a0a', '#b91c1c', '#0f172a', '#38bdf8', '#1c1917', '#facc15', '#2e1065', '#f472b6']) assert.ok(js.includes(`'${t}'`), t);
});
