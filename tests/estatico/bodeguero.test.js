// V45 · Bodeguero: niveles, hielo, etiquetas, agua, deshacer, llevar una caja, pista y estrellas, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-42.html'), 'utf8');
const BO = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return BO;')();
const TODOS = BO.MUNDOS.flatMap(z => z.L), D = { r: 0, d: 1, l: 2, u: 3 }, G = (...m) => BO.crear({ m, p: 3 }), juega = (g, s) => [...s].map(c => g.mover(D[c])), hay = (g, e) => g.ev.some(x => x.e === e);

test('los 49 niveles se resuelven y el mínimo anotado es el de verdad', () => {
  assert.deepEqual([BO.MUNDOS.length, TODOS.length, BO.CLASICO.length], [4, 20, 29]); assert.equal(new Set(TODOS.map(L => L.n)).size, 20); assert.equal(new Set(TODOS.map(L => L.e)).size, 20); assert.equal(new Set(TODOS.concat(BO.CLASICO).map(L => L.m.join())).size, 49);
  for (const o of TODOS.map((_, i) => ({ nivel: i })).concat(BO.CLASICO.map((_, i) => ({ clasico: i })))) { const g = BO.crear(o), n = JSON.stringify(o), s = BO.resolver(g); assert.equal(s.fin, 'si', n); assert.equal(s.res.length, g.min, n); assert.ok(g.jug >= 0 && g.metas > 0, n); assert.ok(!g.perdida(), n); BO.bot(g); assert.deepEqual([g.fin, g.empujes, g.estrellas()], ['gana', g.min, 3], n); }
});
test('cada lugar usa lo suyo, y entran en la pantalla', () => {
  const hielo = [], agua = [], color = []; TODOS.forEach((L, i) => { const s = L.m.join(''); if (s.includes('i')) hielo.push(i); if (s.includes('~')) agua.push(i); if (/[abc]/.test(s)) color.push(i); const c = s.match(/[$abc]/g).length, m = s.match(/[.ABC]/g).length, a = (s.match(/~/g) || []).length; assert.ok(c >= m && c <= m + a, L.n); assert.ok(L.m[0].length <= 8 && L.m.length <= 9 && L.m.every(f => f.length === L.m[0].length), L.n); for (const q of 'abc') assert.equal((s.match(new RegExp(q, 'g')) || []).length, (s.match(new RegExp(q.toUpperCase(), 'g')) || []).length, L.n); });
  assert.deepEqual(hielo.filter(i => i < 15), [5, 6, 7, 8, 9]); assert.deepEqual(color.filter(i => i < 15), [10, 11, 12, 13, 14]); assert.deepEqual(agua, [15, 16, 17, 18, 19]); for (let z = 0; z < 4; z++) assert.ok(TODOS[z * 5 + 4].p > TODOS[z * 5].p * 2, 'cada lugar va de menor a mayor');
  // En el frigorífico las soluciones patinan de verdad y en el correo las etiquetas cambian la cuenta
  for (let i = 5; i < 10; i++) { const g = BO.crear({ nivel: i }); assert.ok(BO.resolver(g).res.filter(m => Math.abs(m.a - m.k) > Math.abs(g.D[m.d])).length >= 2, TODOS[i].n); } for (let i = 10; i < 15; i++) { const m = TODOS[i].m.map(f => f.replace(/[abc]/g, '$').replace(/[ABC]/g, '.')); assert.ok(BO.resolver(BO.crear({ m, p: 1 })).res.length < TODOS[i].p); }
});
test('empujar, chocar y deshacer', () => {
  let g = G('#######', '#@$ $.#', '#   . #', '#######'); assert.deepEqual(juega(g, 'r'), ['empuja']); assert.deepEqual(juega(g, 'r'), [''], 'dos cajas juntas no se empujan'); assert.ok(hay(g, 'traba')); assert.equal(g.empujes, 1); assert.equal(g.jug, 9); assert.deepEqual(juega(g, 'u'), ['']); assert.ok(g.deshacer()); assert.deepEqual([g.empujes, g.jug, g.cajas[0].k, g.deshacer()], [0, 8, 9, false]);
  g = G('######', '#@$ .#', '######'); juega(g, 'rr'); assert.deepEqual([g.fin, g.mover(2), g.deshacer(), g.estrellas()], ['gana', '', false, 3]); g = G('#####', '# $.#', '#@  #', '#####'); juega(g, 'rru'); assert.equal(g.fin, null); juega(g, 'dlu'); assert.equal(g.fin, null); g = G('#####', '#   #', '#@$.#', '#  $#', '#  .#', '#####'); juega(g, 'dru'); assert.ok(g.perdida() === false); juega(g, 'u');
  g = G('######', '#    #', '# $@ #', '#   .#', '######'); g.mover(2); g.mover(1); g.mover(2); g.mover(3); assert.ok(g.perdida() && hay(g, 'mala'), 'en un rincón sin marca avisa');
});
test('hielo: la caja patina hasta el piso firme, una pared u otra caja', () => {
  let g = G('########', '#@$iii #', '#     .#', '########'); g.mover(0); assert.equal(g.cajas[0].k, 14, 'sigue hasta el primer piso firme'); g = G('#######', '#@$iii#', '#    .#', '#######'); g.mover(0); assert.equal(g.cajas[0].k, 12, 'frena contra la pared'); g = G('########', '#@$ii$ #', '#    ..#', '########'); g.mover(0); assert.equal(g.cajas[0].k, 12, 'frena contra otra caja'); assert.ok(g.deshacer()); assert.equal(g.cajas[0].k, 10);
});
test('agua: no se camina, una caja la tapa, y deshacer la saca', () => {
  const g = G('########', '#@$~ $.#', '########'); assert.equal(g.camino(12), null); g.mover(0); assert.deepEqual([g.cajas[0].h, g.seco[11], g.fin], [true, 1, null]); assert.ok(hay(g, 'hunde')); assert.ok(g.camino(12)); g.deshacer(); assert.deepEqual([g.cajas[0].h, g.seco[11]], [false, 0]); juega(g, 'rrrr'); assert.equal(g.fin, 'gana');
});
test('etiquetas: solo vale la marca de su color', () => {
  let g = G('#######', '#@a A #', '#  b B#', '#######'); juega(g, 'rr'); assert.equal(g.listas(), 1); g = G('######', '#@a B#', '# bA #', '######'); juega(g, 'rr'); assert.equal(g.listas(), 0); assert.ok(g.perdida());
});
test('llevar una caja: el camino termina donde se la soltó, sin mover las otras', () => {
  for (const nivel of [1, 4, 7, 9, 13, 16, 18]) { const g0 = BO.crear({ nivel }); g0.cajas.forEach((_, i) => { for (const [k, r] of g0.alcance(i)) { const g = BO.crear({ nivel }); let n = 0; for (const d of r) { if (g.fin) break; assert.ok(g.mover(d), 'ningún paso choca'); n++; } assert.equal(g.cajas[i].k, k); g.cajas.forEach((c, j) => j === i || assert.equal(c.k, g0.cajas[j].k)); } }); }
});
test('la pista sirve desde cualquier momento y avisa cuando ya no sale', () => {
  let az = 7; const r = n => (az = az * 16807 % 2147483647) % n; for (let k = 0; k < 20; k++) { const g = BO.crear({ nivel: k }); let n = 0, no = 0; while (n++ < 30 && !g.fin) { const c = g.cajas[r(g.cajas.length)], L = [...g.alcance(c.i).values()]; if (!L.length) continue; for (const d of L[r(L.length)]) if (!g.fin) g.mover(d); } if (g.fin) continue; for (;;) { const s = g.buscar(150000); s.paso(Infinity); assert.notEqual(s.fin, 'nose'); if (s.fin === 'si') break; no++; assert.ok(g.deshacer(), 'volviendo atrás siempre se llega a una que sale'); } BO.bot(g); assert.equal(g.fin, 'gana'); }
  const g = BO.crear({ nivel: 19 }), a = g.buscar(); let v = 0; while (!a.fin && v++ < 1e4) a.paso(50); assert.equal(a.res.length, g.min, 'de a poco da lo mismo'); assert.ok(v > 3);
});
test('estrellas: en el Clásico, el mínimo justo; en los turnos hay margen; con pista, dos como mucho', () => {
  const c = BO.crear({ clasico: 12 }), t = BO.crear({ nivel: 9 }); assert.deepEqual([c.estrellas(22), c.estrellas(23), c.estrellas(33), c.estrellas(34)], [3, 2, 2, 1]); assert.deepEqual([t.oro, t.estrellas(24), t.estrellas(25), t.estrellas(34)], [24, 3, 2, 1]); t.pistas = 1; assert.equal(t.estrellas(22), 2);
});
