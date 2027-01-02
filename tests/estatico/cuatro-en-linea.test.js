// V53 · Cuatro en Línea: reglas, reglas de puesto, acertijos, vecinos y repetición, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'pages', 'games', 'cuatro-en-linea.html'), 'utf8');
const { C4, LUGARES } = new Function(src.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return { C4, LUGARES };')();
const dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const regla = (l, n) => n.r == null ? l.r : n.r;

test('clásico: 69 líneas, se gana en las cuatro direcciones y el tablero lleno es empate', () => {
  assert.equal(C4.LIN.length, 69);
  for (const [s, lin] of [['0011223', [35, 36, 37, 38]], ['3434343', [17, 24, 31, 38]], ['01122323343', [35, 29, 23, 17]], ['65544343323', [41, 33, 25, 17]]]) { const e = C4.armar('', s); assert.equal(e.gano, 1, s); assert.deepEqual([...e.lin].sort((a, b) => a - b), [...lin].sort((a, b) => a - b)); assert.ok(e.fin); assert.deepEqual(C4.jugadas(e), []); }
  const e = C4.armar('', '010101232323454545101010323232545454666666'); assert.equal(e.b.filter(Boolean).length, 42); assert.equal(e.gano, 0); assert.ok(e.fin);
  assert.ok(!C4.jugadas(C4.armar('', '333333')).includes(3), 'columna llena');
});
test('la calesita: el caballito va y viene, tapa su columna y se corre si es la única', () => {
  assert.deepEqual(Array.from({ length: 14 }, (_, n) => C4.caballo(n)), [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0, 1]);
  const e = C4.crear({ r: 'caballo' }); for (let n = 0; n < 7; n++) { assert.ok(!C4.jugadas(e).includes(C4.caballo(n))); C4.mover(e, C4.jugadas(e)[(n * 3) % 6]); if (e.fin) break; }
  const x = C4.crear({ r: 'caballo', n: 3 }); x.b = x.b.map((_, i) => i % 7 === 3 && i < 7 ? 0 : 1 + (i % 2)); assert.deepEqual(C4.jugadas(x), [3]);
});
test('la tómbola: a las 8 fichas da media vuelta, nadie pierde fichas y dos vueltas dejan todo igual', () => {
  const e = C4.armar('tombola', '3324215'); const antes = C4.copia(e), q = C4.mover(e, 6); assert.ok(q.giro); const b = antes.b.slice(); b[41] = 2; assert.deepEqual(e.b, C4.girado(b)); assert.deepEqual(C4.girado(C4.girado(b)), b);
  for (let c = 0; c < 7; c++) { const col = [0, 1, 2, 3, 4, 5].map(f => b[f * 7 + c]).filter(Boolean); assert.deepEqual([5, 4, 3, 2, 1, 0].map(f => e.b[f * 7 + 6 - c]).filter(Boolean), col, 'la de arriba queda abajo, del otro lado'); }
});
test('el truco: solo se saca la propia de abajo, lo demás baja y puede ganar cualquiera', () => {
  const e = C4.armar('sacar', '3340'); assert.deepEqual(C4.jugadas(e).filter(m => m > 6).sort((a, b) => a - b), [10, 11]); C4.mover(e, 10); assert.equal(e.b[38], 2); assert.equal(e.b[31], 0); assert.equal(e.t, 2);
  const x = C4.crear({ r: 'sacar' }); [[35, 2], [36, 2], [37, 2], [31, 2], [38, 1]].forEach(([i, p]) => { x.b[i] = p; }); C4.mover(x, 10); assert.equal(x.gano, 2, 'sacar puede regalarle la línea al otro');
});
test('20 puestos: cada acertijo sale en lo que dice, con una sola primera jugada, y el lorito se defiende', () => {
  assert.deepEqual(LUGARES.map(l => l.L.length), [5, 5, 5, 5]); const vistos = new Set(), nombres = new Set(); let n = 0;
  for (const l of LUGARES) for (const L of l.L) { assert.ok(!nombres.has(L.n)); nombres.add(L.n); if (!L.a) continue; assert.equal(L.a.length, 3);
    for (const [s, k] of L.a) { n++; assert.ok(!vistos.has(l.r + s)); vistos.add(l.r + s); let e = C4.armar(regla(l, L), s); assert.ok(!e.fin && e.t === 1 && s.length % 2 === 0, s); assert.ok(!C4.lineas(e.b).some(Boolean)); assert.equal(C4.mate(e, k), k, `${L.n} ${s}`); assert.equal(C4.jugadas(e).filter(j => C4.sirve(e, j, k)).length, 1, s);
      for (let q = k; q > 0; q--) { const j = C4.jugadas(e).find(j => C4.sirve(e, j, q)); assert.ok(j != null); C4.mover(e, j); if (e.fin) break; C4.mover(e, C4.defensa(e, q - 1)); } assert.equal(e.gano, 1, `${s}: siguiendo la solución se gana`);
      e = C4.armar(regla(l, L), s); const mal = C4.jugadas(e).find(j => !C4.sirve(e, j, k)); C4.mover(e, mal); if (!e.fin && k > 1) { C4.mover(e, C4.defensa(e, k - 1)); assert.ok(e.fin || !C4.mate(e, k - 1), `${s}: con una mala jugada, zafa`); } } }
  assert.equal(n, 24);
});
test('dificultad: un vecino distraído se deja ganar, el lorito no; y todos contestan rápido', () => {
  const juega = (L, r, yo, N, semilla) => { let g = 0; const az = dado(semilla); for (let i = 0; i < N; i++) { const e = C4.crear({ r }); while (!e.fin) C4.mover(e, C4.bot(e, e.t === 1 ? yo : L.v, az)); if (e.gano === 1) g++; } return g / N; }, normal = { p: 3, err: .03, ciego: .06, ruido: 6 };
  const q = k => LUGARES[Math.floor(k / 5)].L[k % 5]; assert.ok(juega(q(0), '', normal, 24, 5) >= .8, 'Tito'); assert.ok(juega(q(19), '', normal, 10, 9) <= .5, 'el lorito');
  for (const k of [2, 4, 5, 7, 10, 15, 17]) assert.ok(juega(q(k), LUGARES[Math.floor(k / 5)].r, { p: 5, err: 0, ruido: 4 }, 16, 3 + k) >= .5, `${q(k).n}: jugando bien se gana seguido`);
  const t = Date.now(), e = C4.crear(); for (const m of [3, 3, 2]) C4.mover(e, m); C4.bot(e, q(19).v, dado(1)); assert.ok(Date.now() - t < 1200);
});
test('la repetición encuentra dónde se decidió: la alternativa que marca todavía aguantaba', () => {
  let n = 0; const az = dado(21); for (let i = 0; i < 14; i++) { const r = ['', 'caballo', 'tombola'][i % 3], e = C4.crear({ r }), h = []; while (!e.fin) { const m = C4.bot(e, { p: 2, err: .08, ruido: 8 }, az); h.push(m); C4.mover(e, m); } const c = C4.clave(r, h, 1, 2); if (!c) continue; n++; const x = C4.crear({ r }); h.slice(0, c.n).forEach(m => C4.mover(x, m)); assert.notEqual(x.t, e.gano); assert.notEqual(c.mejor, h[c.n]); const y = C4.tras(x, c.mejor); assert.ok(y.fin ? y.gano !== e.gano : !C4.mate(y, 2)); }
  assert.ok(n >= 7, `solo en ${n}`);
});
test('online no cambia: se juega sin regla de puesto, mandando solo columnas de 0 a 6, y las reglas no usan azar propio', () => {
  assert.match(src, /regla = L \? reglaDe\(puesto\) : mode === 'local' \? reglaLocal : ''/); assert.match(src, /AVReloj\.SEG = 20;/); assert.match(src, /gameId: 'connect4'/);
  const mover = src.slice(src.indexOf('function mover(e, m)'), src.indexOf('const tras =')); assert.doesNotMatch(mover, /random/);
  for (const [id, c] of [['classic', '#1d4ed8'], ['obsidian', '#18181b'], ['cyber', '#311042']]) assert.ok(src.includes(`'${id}': { '--board-bg': '${c}'`));
});
