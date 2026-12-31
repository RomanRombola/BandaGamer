// V39 · Nonograma: ninguna lámina obliga a adivinar. Dibujos, murales, números borrados, Clásico, trazo y pista, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-27.html'), 'utf8');
const NM = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return NM;')();
const jugar = G => { let n = 0; while (!G.fin && n++ < 900) if (!NM.bot(G)) break; return G; };

test('las 20 láminas salen solo con pistas de lógica', () => {
  assert.equal(NM.ZONAS.flatMap(z => z.laminas).length, 20); assert.equal(new Set(NM.ZONAS.flatMap(z => z.laminas).map(L => L.n)).size, 20);
  NM.ZONAS.forEach((Z, zona) => Z.laminas.forEach((L, n) => {
    const w = L.g[0].length; assert.ok(L.g.every(f => f.length === w), L.n + ': filas parejas'); assert.ok(L.mural ? w === 16 && L.g.length === 16 : w <= 10 && L.g.length <= 12, L.n + ': entra en el celu'); assert.ok(L.g.every(f => [...f].every(q => '.abc'.slice(0, L.p.length + 1).includes(q))), L.n + ': colores que existen');
    for (let s = 1; s <= 8; s++) {
      const G = NM.crear({ zona, n, semilla: s }); assert.equal(G.partes.length, L.mural ? 4 : 1); assert.ok(G.partes.every(T => T.fijas.size <= 2), L.n + ': pocos azulejos de regalo'); assert.ok(G.partes.every(T => T.sol.some(Boolean)), L.n + ': ninguna parte vacía');
      jugar(G); assert.equal(G.fin, 'gana', `${L.n} con la semilla ${s}`); assert.equal(G.pistas, 0);
    }
  }));
});

test('el Clásico siempre se puede deducir y nunca trae regalos', () => {
  for (const [N, V] of [[5, 40], [10, 30], [15, 10]]) for (let s = 1; s <= V; s++) { const G = NM.crear({ clasico: N, semilla: s * 131 }); assert.deepEqual([G.w, G.h, G.T.fijas.size, G.T.borr.size], [N, N, 0, 0]); assert.ok(G.fil.concat(G.col).every(p => p.length <= NM.CLASICO[N].max)); jugar(G); assert.equal(G.fin, 'gana', `${N}×${N} con la semilla ${s}`); }
});

test('los números de colores y la cuenta de una línea', () => {
  assert.deepEqual(NM.grupos([1, 1, 2, 0, 2, -1, 1]), [{ n: 2, c: 1 }, { n: 1, c: 2 }, { n: 1, c: 2 }, { n: 1, c: 1 }]);
  const a = (n, c) => ({ n, c }), t = L => Array(L).fill(7);
  assert.deepEqual(NM.linea([a(3, 1), a(1, 1)], t(5)), [2, 2, 2, 1, 2], 'mismo color: hay hueco'); assert.deepEqual(NM.linea([a(3, 1), a(2, 2)], t(5)), [2, 2, 2, 4, 4], 'otro color: van pegados'); assert.deepEqual(NM.linea([a(4, 1)], t(5)), [3, 2, 2, 2, 3]); assert.deepEqual(NM.linea([], t(3)), [1, 1, 1]); assert.equal(NM.linea([a(3, 1), a(2, 1)], t(5)), null, 'no entra');
});

test('trazo, deshacer y pista', () => {
  const G = NM.crear({ zona: 0, n: 0 }); let z = G.trazo(5, 9, 1); assert.deepEqual([z.v, z.l, z.n], [1, [5, 6, 7, 8, 9], 5]); G.poner([7], -1); assert.deepEqual(G.trazo(5, 9, 1).l, [5, 6, 8, 9], 'no pisa la cruz'); G.deshacer(); assert.equal(G.C[7], 0);
  G.poner(z.l, z.v); assert.equal(G.hecho.f1, true); assert.deepEqual([G.trazo(5, 9, 1).v, G.trazo(5, 9, -1).v], [0, -1], 'repetir borra'); assert.equal(G.poner(z.l, 1), false, 'lo mismo no cuenta como jugada');
  G.poner([0], 1); const t = G.t, p = G.pista(); assert.deepEqual([p.mal, p.cel, G.pistas, G.t - t], [true, [0], 1, 10], 'primero avisa el error'); G.poner(p.cel, 0); assert.ok(!G.pista(true).mal); assert.equal(G.pistas, 1); jugar(G); assert.deepEqual([G.fin, G.estrellas()], ['gana', 2], 'sin la estrella de no pedir pistas');
  const F = NM.crear({ zona: 0, n: 1 }), i = [...F.T.fijas][0]; assert.equal(F.poner([i], 0), false, 'lo pegado no se toca');
});

test('estrellas, murales y partida guardada', () => {
  const G = jugar(NM.crear({ zona: 0, n: 0 })); assert.equal(G.estrellas(), 3); G.t = G.par + 1; assert.equal(G.estrellas(), 2);
  const M = NM.crear({ zona: 1, n: 4, semilla: 9 }); let n = 0; while (!M.espera && n++ < 99) NM.bot(M); assert.deepEqual([M.fin, M.parte], [null, 0]); assert.equal(M.poner([0], 1), false); M.seguir(); assert.equal(M.parte, 1); NM.bot(M);
  const O = NM.crear({ zona: 1, n: 4, semilla: 9 }); assert.equal(O.volver({ parte: 1, C: M.C, t: 33, pistas: 1 }), true); assert.deepEqual([O.parte, O.t, O.pistas, O.C], [1, 33, 1, M.C]); jugar(O); assert.equal(O.fin, 'gana');
  for (const d of [null, {}, { parte: 9, C: [] }, { parte: 0, C: [1] }]) assert.equal(O.volver(d), false, 'lo guardado roto se ignora'); const R = NM.crear({ zona: 0, n: 0 }); R.volver({ parte: 0, C: Array(25).fill('<b>'), t: 'x' }); assert.ok(R.C.every(c => c === 0) && R.t === 0);
});
