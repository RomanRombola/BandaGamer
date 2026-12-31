// V43 · Trivia: preguntas bien formadas, las 9 rondas, comodines, apuesta, dificultad y mano a mano, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-20.html'), 'utf8');
const TV = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return TV;')();
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// Avanza hasta la primera pregunta de una clase de ronda
const hasta = (prog, tipo, s = 5) => { const G = TV.crear({ prog, semilla: s }), r = azar(9); let n = 0; while (!(G.tipo() === tipo && G.fase !== 'ronda') && n++ < 300) TV.bot(G, r, .8); return G; }, bien = G => G.P.op.indexOf(G.P.a), mal = G => G.P.op.findIndex(s => s !== G.P.a);

test('las preguntas: sin repetir, con opciones distintas y con todos los temas cargados', () => {
  const B = TV.BANCO, ids = Object.values(B).flat().map(x => x.id); assert.ok(ids.length > 540, String(ids.length)); assert.equal(new Set(ids).size, ids.length);
  for (const n of TV.NOMBRES) { const L = B.clasica.filter(x => x.k === n); assert.ok(L.filter(x => x.d).length >= 15 && L.filter(x => !x.d).length >= 15, n); }
  for (const x of [...B.clasica, ...B.colado, ...B.pistas]) { assert.equal(x.w.length, 3, x.q); assert.equal(new Set([x.a, ...x.w]).size, 4, x.q); assert.ok([x.q, x.a, ...x.w].every(s => s && s === s.trim() && !/[<*|]/.test(s)), x.q); assert.ok([x.a, ...x.w].every(s => s.length <= 34), x.q); assert.ok(x.q.length <= 110, x.q); }
  for (const x of B.pistas) { assert.equal(x.p.length, 3, x.a); assert.ok(x.p.every(p => !p.toLowerCase().includes(x.a.toLowerCase())), 'la pista no dice la respuesta: ' + x.a); }
  for (const x of B.orden) assert.equal(new Set(x.o).size, 4, x.q); for (const x of B.numero) { assert.ok(x.lo < x.n && x.n < x.hi, x.q); assert.equal(Number(((x.n - x.lo) % x.paso).toFixed(6)), 0, 'se puede poner justo: ' + x.q); }
  const v = B.vf.filter(x => x.a === 'Verdadero').length / B.vf.length; assert.ok(v > .4 && v < .6, 'verdades y mentiras parejas: ' + v);
  for (const n of TV.BANDERAS) assert.ok(new RegExp(`(^|[ ,{'])${n}'?\\(\\) \\{`, 'm').test(html), 'sin dibujo: ' + n);
});
test('los 20 programas se juegan enteros, sin repetir preguntas ni las ya vistas', () => {
  const tipos = new Set(); for (let prog = 0; prog < 20; prog++) { const r = azar(prog + 3), G = TV.crear({ prog, semilla: prog * 7 + 1 }); G.x.r.forEach(q => tipos.add(q[0])); let n = 0; while (!G.fin && n++ < 300) TV.bot(G, r); assert.ok(G.fin, 'termina ' + prog); assert.equal(G.hechas, G.total); assert.equal(G.bien + G.fallos, G.total); assert.equal(new Set(G.vistas).size, G.vistas.length); const E = TV.crear({ prog, semilla: prog * 7 + 1, evita: G.vistas }); n = 0; while (!E.fin && n++ < 300) TV.bot(E, r); const rep = E.vistas.filter(v => G.vistas.includes(v)).length; assert.ok(rep <= 1, `programa ${prog + 1}: ${rep} repetidas`); }
  assert.equal(tipos.size, 9);
});
test('puntos: la rapidez, la racha y las pistas suman; equivocarse no', () => {
  const G = TV.crear({ prog: 0, semilla: 3 }); G.seguir(); assert.equal(G.fase, 'pregunta'); assert.equal(G.responder(9), false); G.responder(bien(G)); assert.equal(G.puntos, 150); assert.equal(G.responder(0), false, 'una sola respuesta'); G.seguir(); G.paso(9); G.responder(bien(G)); assert.equal(G.puntos, 275); G.seguir(); G.responder(bien(G)); assert.equal(G.puntos, 445, 'tercera seguida: 20 más'); G.seguir(); G.responder(mal(G)); assert.deepEqual([G.puntos, G.racha, G.fallos], [445, 0, 1]);
  const P = hasta(6, 'pistas'); assert.deepEqual([P.pistas(), P.vale()], [1, 200]); P.paso(7); assert.deepEqual([P.pistas(), P.vale()], [2, 150]); P.paso(6); assert.equal(P.vale(), 100); const T = hasta(0, 'vf'); T.paso(60); assert.ok(T.ult.tarde && !T.ult.ok);
});
test('ordenar, número y tablero', () => {
  const O = hasta(5, 'orden'), i = O.P.o.map(s => O.P.op.indexOf(s)); O.responder(i[1]); O.responder(i[1]); assert.equal(O.elegidas.length, 0, 'tocar de nuevo la saca'); i.forEach(k => O.responder(k)); assert.ok(O.ult.ok); const O2 = hasta(5, 'orden'), j = O2.P.o.map(s => O2.P.op.indexOf(s)); [j[1], j[0], j[2], j[3]].forEach(k => O2.responder(k)); assert.deepEqual([O2.ult.ok, O2.ult.lugar, O2.ult.pts], [false, 2, 60]);
  const N = hasta(10, 'numero'); assert.equal(N.responder(NaN), false); N.responder(N.P.n); assert.deepEqual([N.ult.ok, N.ult.pts], [true, 250]); const M = hasta(10, 'numero'); M.responder(M.P.lo); assert.ok(M.riv.some(v => v.ult >= 150), 'alguien queda más cerca'); const K = hasta(10, 'numero'); K.paso(99); assert.equal(K.ult.ok, false);
  const T = hasta(4, 'panel'); assert.equal(T.fase, 'panel'); assert.equal(T.panel.length, 6); assert.ok(T.elegir(3)); assert.deepEqual([T.P.k, T.P.d, T.valor], [T.panel[3].k, true, 200]); T.responder(bien(T)); T.seguir(); assert.equal(T.elegir(3), false, 'esa casilla ya salió');
});
test('la final: se apuesta nada, la mitad o todo', () => {
  for (const [n, k] of [[0, 1], [1, 1.5], [2, 2]]) { const G = hasta(5, 'final'), p = G.puntos; assert.ok(p > 0); assert.equal(G.fase, 'apuesta'); assert.equal(G.apostar(7), false); G.apostar(n); assert.equal(G.puede('cambiar'), false, 'el tema ya está jugado'); G.responder(bien(G)); assert.ok(Math.abs(G.puntos - p * k) <= 1); G.seguir(); assert.ok(G.fin); } const G = hasta(5, 'final'); G.apostar(2); G.responder(mal(G)); assert.equal(G.puntos, 0); G.seguir(); assert.equal(G.fin, 'pierde');
});
test('comodines: uno de cada uno, y cuestan la tercera estrella', () => {
  const G = TV.crear({ prog: 0, semilla: 8 }); G.seguir(); G.comodin('mitad'); assert.equal(G.fuera.length, 2); assert.ok(!G.fuera.includes(bien(G))); assert.equal(G.responder(G.fuera[0]), false); G.comodin('publico'); assert.ok(G.fuera.every(i => G.sala[i] === 0)); assert.equal(G.sala.indexOf(Math.max(...G.sala)), bien(G)); const q = G.P.id, t = G.tiempo; G.comodin('tiempo'); assert.equal(G.tiempo, t + 10); G.comodin('cambiar'); assert.notEqual(G.P.id, q); assert.deepEqual([G.fuera.length, G.sala], [0, null]); assert.equal(G.comodin('mitad'), false); assert.equal(G.ayudas, 4); while (!G.fin) TV.bot(G, azar(2), 2); assert.equal(G.fin, 'gana'); assert.equal(G.estrellas(), 2); const V = hasta(0, 'vf'); assert.equal(V.puede('mitad'), false);
});
test('la dificultad crece, y sabiendo bastante se gana', () => {
  const f = (prog, sabe) => { const r = azar(4242); let g = 0; for (let s = 1; s <= 150; s++) { const G = TV.crear({ prog, semilla: s * 991 }); while (!G.fin) TV.bot(G, r, sabe); g += G.fin === 'gana'; } return g / 150; }; assert.ok(f(0, .5) > .55); assert.ok(f(0, .65) > f(19, .65) + .15); assert.ok(f(19, .65) > .35); for (const p of [4, 9, 14, 19]) assert.ok(f(p, .95) > .82, String(p));
});
test('Clásico conserva el puntaje de siempre y el tema elegido', () => {
  const G = TV.crear({ clasico: 'Ciencia', semilla: 6 }); G.seguir(); let p = 0; for (let i = 0; i < 10; i++) { assert.equal(G.P.k, 'Ciencia'); assert.equal(G.tiempo, 15); G.paso(5); p += Math.round((100 + 10 * 10) * Math.min(2, 1 + i * .15)); G.responder(bien(G)); G.seguir(); } assert.deepEqual([G.puntos, G.fin, G.bien], [p, 'gana', 10]); assert.equal(TV.crear({ clasico: '<x>' }).x.r[0][2], undefined);
});
test('mano a mano: gana quien acierta primero y el que falla queda afuera', () => {
  const D = TV.duelo({ semilla: 5 }); D.seguir(); assert.equal(D.P.op.length, 4); D.toca(0, mal(D)); assert.deepEqual([D.no, D.fase], [[true, false], 'pregunta']); assert.equal(D.toca(0, bien(D)), false); D.toca(1, bien(D)); assert.deepEqual([D.p, D.gana], [[0, 1], 1]); D.seguir(); D.toca(0, mal(D)); D.toca(1, mal(D)); assert.deepEqual([D.p, D.gana, D.fase], [[0, 1], null, 'respuesta']); D.seguir(); D.paso(20); assert.equal(D.gana, null); while (D.fin == null) { D.seguir(); D.toca(0, bien(D)); } assert.deepEqual([D.p, D.fin], [[7, 1], 0]);
});
