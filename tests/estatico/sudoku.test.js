// V40 · Sudoku: ninguna hoja obliga a adivinar. Páginas, trucos, hoja del día, Clásico, pistas y guardado, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-35.html'), 'utf8');
const SK = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return SK;')();
const jugar = G => { let n = 0; while (!G.fin && n++ < 500) { const z = G.pista(true); assert.notEqual(z.por, 'brava', 'toda hoja se explica con lógica'); assert.ok(!z.mal); if (z.saca) for (const [i, d] of z.saca) assert.notEqual(G.sol[i], d, 'nunca tacha el correcto'); if (!G.aplicar(z)) break; } return G; };
const unica = G => {   // cuenta soluciones a la fuerza, sin usar la lógica del juego
  const C = G.dado.slice(), { P, N, pares } = G.H; let n = 0; const va = () => { let b = -1, bl = null; for (let i = 0; i < G.T; i++) if (!C[i]) { const l = []; for (let d = 1; d <= N; d++) if (!(pares.includes(i) && d % 2) && !P[i].some(j => C[j] === d)) l.push(d); if (!bl || l.length < bl.length) { b = i; bl = l; } } if (b < 0) return ++n > 1; for (const d of bl) { C[b] = d; if (va()) return true; C[b] = 0; } return false; }; va(); return n === 1;
};
const revisar = (G, x, que) => {
  const { U, N, reg } = G.H; assert.ok(U.every(u => u.c.length === N && new Set(u.c.map(i => G.sol[i])).size === N), que + ': sin repetidos'); assert.ok(G.dado.every((c, i) => !c || c === G.sol[i])); assert.ok(G.dado.filter(Boolean).length <= x.dado + 3, que + ': números impresos'); assert.equal(U.length, N * 3 + (x.dia ? 2 : 0) + (x.ven ? 4 : 0));
  assert.equal(G.H.pares.length, x.par ? 16 : 0); assert.ok(G.H.pares.every(i => G.sol[i] % 2 === 0)); for (let k = 0; k < N; k++) { const c = reg.map((r, i) => r === k ? i : -1).filter(i => i >= 0), v = new Set([c[0]]), p = [c[0]]; while (p.length) { const i = p.pop(); for (const j of c) if (!v.has(j) && (Math.abs(i - j) === N || (Math.abs(i - j) === 1 && (i / N | 0) === (j / N | 0)))) { v.add(j); p.push(j); } } assert.equal(v.size, N, que + ': caja de una sola pieza'); }
};

test('las 20 páginas tienen una sola solución y salen con lógica', () => {
  assert.equal(SK.ZONAS.flatMap(z => z.paginas).length, 20);
  SK.ZONAS.forEach((Z, zona) => Z.paginas.forEach((x, n) => { for (let s = 1; s <= 6; s++) { const G = SK.crear({ zona, n, semilla: s * 131 }), que = `página ${zona * 5 + n + 1}, semilla ${s}`; revisar(G, x, que); if (s < 3) assert.ok(unica(G), que + ': solución única'); jugar(G); assert.deepEqual([G.fin, G.borrones, G.pistas, G.estrellas()], ['gana', 0, 0, 3], que); } }));
  assert.ok(SK.crear({ zona: 1, n: 4, semilla: 3 }).H.reg.join() !== SK.cajas(9).join(), 'los retazos no son cajas');
});

test('Clásico y hoja del día', () => {
  for (const [k, x] of Object.entries(SK.CLASICO)) for (let s = 1; s <= 8; s++) { const G = SK.crear({ clasico: k, semilla: s * 77 }); revisar(G, x, k); if (s < 4) assert.ok(unica(G)); jugar(G); assert.equal(G.fin, 'gana', `${k}, semilla ${s}`); }
  SK.DIA.forEach((x, dia) => { for (const semilla of [20260101 + dia, 20271105 + dia]) { const G = SK.crear({ dia, semilla }); revisar(G, x, 'día ' + dia); assert.deepEqual(G.exportar(), SK.crear({ dia, semilla }).exportar(), 'igual para todos'); jugar(G); assert.equal(G.fin, 'gana'); } });
});

test('escribir, borrones, lápiz, goma y atrás', () => {
  const G = SK.crear({ clasico: 'facil', semilla: 5 }), v = G.dado.map((c, i) => i).filter(i => !G.dado[i]), i = v[0], bien = G.sol[i], mal = bien % 9 + 1, f = G.dado.findIndex(Boolean); assert.equal(G.poner(f, 1), false, 'lo impreso no se toca'); assert.equal(G.borrar(f), false);
  G.anotar(i, mal); G.anotar(i, bien); assert.equal(G.M[i], 1 << mal | 1 << bien); G.anotar(i, mal); assert.equal(G.M[i], 1 << bien); const vecina = G.H.P[i].find(j => !G.C[j]); G.anotar(vecina, bien); G.poner(i, bien); assert.equal(G.M[vecina], 0, 'limpia el lápiz de las vecinas'); assert.equal(G.borrar(i), false, 'lo que está bien no se borra'); assert.equal(G.poner(i, mal), false);
  G.deshacer(); assert.deepEqual([G.C[i], G.M[vecina]], [0, 1 << bien]); G.poner(i, mal); assert.deepEqual([G.borrones, G.mal(i)], [1, true]); G.borrar(i); assert.equal(G.C[i], 0); G.poner(i, mal); G.deshacer(); assert.equal(G.borrones, 2, 'atrás no perdona el borrón'); G.poner(i, mal); assert.equal(G.fin, 'pierde'); assert.equal(G.poner(v[1], G.sol[v[1]]), false);
  const Z = SK.crear({ zona: 0, n: 4, semilla: 5 }), k = Z.dado.indexOf(0); for (let q = 0; q < 5; q++) { Z.poner(k, Z.sol[k] % 9 + 1); Z.borrar(k); } assert.deepEqual([Z.fin, Z.borrones], [null, 5], 'en el cuaderno se sigue'); jugar(Z); assert.equal(Z.estrellas(), 2);
  const N = SK.crear({ zona: 3, n: 0, semilla: 2 }); N.anotarTodo(); assert.ok(N.C.every((c, j) => c || N.M[j] & 1 << N.sol[j]), 'anota también el correcto'); assert.equal(N.anotarTodo(), false);
});

test('la pista primero explica, y el Clásico tiene pocas', () => {
  const G = SK.crear({ clasico: 'experto', semilla: 9 }), i = G.dado.indexOf(0); G.poner(i, G.sol[i] % 9 + 1); const p = G.pista(); assert.deepEqual([p.mal, p.cel, G.pistas], [true, i, 1], 'primero avisa el error'); G.aplicar(p); assert.equal(G.C[i], 0); const q = G.pista(); assert.ok(q.txt.length > 10 && q.txt.length < 90); assert.equal(G.pista(), null, 'dos en Experto');
  let vio = new Set(); for (let s = 1; s < 40 && vio.size < 3; s++) { const H = SK.crear({ clasico: 'experto', semilla: s }); let n = 0; while (!H.fin && n++ < 400) { const z = H.pista(true); if (z.saca) { vio.add(z.por); H.anotarTodo(); H.aplicar(z); assert.ok(z.saca.every(([a, d]) => !(H.M[a] & 1 << d)), 'tacha del lápiz'); } else H.aplicar(z); } } assert.ok(vio.size >= 3, 'técnicas distintas: ' + [...vio]);
});

test('guardado: vuelve igual, y lo roto se ignora', () => {
  const G = SK.crear({ zona: 2, n: 4, semilla: 4 }); for (let k = 0; k < 9; k++) SK.bot(G); G.t = 50; const h = JSON.parse(JSON.stringify(G.exportar())); assert.ok(SK.valida(h)); const O = SK.crear({ zona: 2, n: 4, hoja: h }); assert.ok(O.volver({ C: G.C, M: G.M, quita: G.quita, t: 50, borrones: 1, pistas: 2 })); assert.deepEqual([O.C, O.t, O.borrones, O.pistas, O.H.U.length], [G.C, 50, 1, 2, 33]); jugar(O); assert.equal(O.fin, 'gana');
  for (const d of [null, {}, { C: [1] }, { C: Array(81).fill('<b>'), M: Array(81).fill(0) }]) assert.equal(O.volver(d), false); for (const x of [null, {}, { ...h, N: 5 }, { ...h, sol: [1] }, { ...h, dado: h.dado.map(() => 9) }, { ...h, reg: 'x' }]) assert.equal(SK.valida(x), false);
});
