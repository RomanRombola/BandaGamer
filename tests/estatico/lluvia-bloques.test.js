// V50 · Lluvia de Bloques: fletes, estrellas, frágiles, soga, eventos y los tres modos de siempre, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-7.html'), 'utf8');
const MB = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return MB;')();
const N = MB.ZONAS.flatMap(z => z.niveles), correr = (G, s, d = 1 / 60) => { const ev = []; for (let t = 0; t < s && !G.fin; t += d) { G.paso(d); ev.push(...G.ev.splice(0)); } return ev; }, hay = (ev, k) => ev.some(e => e.k === k);
const arranca = o => { const G = MB.crear({ semilla: 3, ...o }); correr(G, 2); return G; }, llena = (G, r, menos = []) => { for (let c = 0; c < 10; c++) G.b[r][c] = menos.includes(c) ? null : { t: 'x', i: 9000 + r * 10 + c, p: 1, r: 0, f: false, roto: false }; }, limpia = G => { for (const f of G.b) f.fill(null); };
// Pone un mueble en la mano, girado, en una columna
const mano = (G, t, r = 0, x = 3, y = 1) => { G.cur = { t, r, m: MB.ROT[t][r], x, y, i: 7777 }; };
const juega = (o, B) => { const G = MB.crear(o); while (!G.fin && G.t < 700) { MB.bot(G, B, 1 / 30); G.paso(1 / 30); G.ev.length = 0; } return G; };

test('20 fletes bien armados: pedidos posibles, un cliente por lugar y encargos que existen', () => {
  assert.equal(N.length, 20); assert.equal(new Set(N.map(L => L.n)).size, 20); assert.deepEqual(N.filter(L => L.c).map(L => L.c), ['perla', 'licenciado', 'colo', 'condesa']);
  N.forEach((L, i) => { assert.equal(!!L.c, i % 5 === 4, L.n); assert.match(L.o, /^([FV]|P[IJLOSTZDKPU])$/); if (L.o[0] === 'P') assert.ok('IJLOSTZ'.includes(L.o[1]) || L.raros.includes(L.o[1]), L.n); if (L.o === 'V') assert.ok(L.vf >= L.m || L.ev.perla, L.n + ': alcanzan los frágiles'); assert.ok(['doble', 'cuad', 'combo', 'sano'].includes(L.e[0])); assert.ok(L.p > 10 && L.p < 99 + 10, L.n); if (L.b) assert.ok(L.b[0] <= 11); });
  for (const k of ['sube', 'pozo', 'curva', 'perla', 'cambia']) assert.ok(N.some(L => L.ev && L.ev[k]), k); for (let k = 0; k < 20; k++) for (let s = 1; s < 6; s++) { const G = MB.crear({ nivel: k, semilla: s }); assert.equal(G.b.flat().filter(c => c && c.f).length, N[k].vf || 0, N[k].n); assert.ok(!G.b.some(f => f.every(Boolean))); }
});
test('girar contra la pared, guardar una sola vez por mueble y soltar', () => {
  const G = arranca({ modo: 'maraton' }); mano(G, 'I', 1, -2, 5); assert.ok(G.girar(1)); assert.ok(G.casillas().every(([x]) => x >= 0 && x < 10)); mano(G, 'T', 0, 0); assert.equal(G.mover(-1), false); const t = G.cur.t; assert.ok(G.guardar()); assert.equal(G.guarda, t); assert.equal(G.guardar(), false); mano(G, 'O', 0, 0, 2); const p = G.puntos; G.soltar(); assert.equal(G.puntos - p, 36); assert.ok(G.b[21][0] && G.b[20][1]); correr(G, .1); assert.equal(G.guardo, false);
  for (let s = 1; s < 4; s++) { const Q = MB.crear({ modo: 'maraton', semilla: s }); assert.equal(new Set(Q.cola.slice(0, 7)).size, 7, 'una de cada una'); }
});
test('los modos de siempre conservan puntajes, niveles y finales', () => {
  const con = (n, g, f = {}) => { const G = arranca({ modo: 'maraton' }); Object.assign(G, f); limpia(G); G.b[10][0] = { t: 'x', i: 1, p: 1, r: 0 }; for (let i = 0; i < n; i++) llena(G, 21 - i, [9]); mano(G, 'I', 1, 7, 18); const p = G.puntos; G.soltar(); return [G.puntos - p, G]; };
  assert.deepEqual([1, 2, 3, 4].map(n => con(n)[0]), [100, 300, 500, 800]); assert.equal(con(4, 0, { seguido: true })[0], 1200); assert.equal(con(1, 0, { combo: 1 })[0], 200); assert.equal(con(1, 0, { nivel: 3, filas: 20 })[0], 300); const [, Q] = con(1, 0, { filas: 9 }); assert.equal(Q.nivel, 2);
  let G = arranca({ modo: 'maraton' }); limpia(G); llena(G, 21, [4]); llena(G, 20, [3, 4, 5]); G.b[19][3] = { t: 'x', i: 1, p: 1, r: 0 }; mano(G, 'T', 1, 3, 19); assert.ok(G.girar(1)); const p = G.puntos; G.soltar(); assert.equal(G.puntos - p, 1200, 'giro en T doble');
  G = arranca({ modo: 'maraton' }); limpia(G); llena(G, 21, [3, 4, 5, 6]); mano(G, 'I', 0, 3, 20); G.soltar(); const ev = correr(G, .5); assert.ok(hay(ev, 'vacio')); assert.equal(G.puntos, 3100); assert.ok(Math.abs(G.lento() - 1) < 1e-9); G.nivel = 5; assert.ok(Math.abs(G.lento() - Math.pow(.772, 4)) < 1e-9);
  G = arranca({ modo: 'sprint' }); G.filas = 39; limpia(G); llena(G, 21, [9]); mano(G, 'I', 1, 7, 18); G.soltar(); correr(G, .6); assert.deepEqual([G.fin, G.filas], ['gana', 40]); G = arranca({ modo: 'ultra' }); G.queda = .05; correr(G, .2); assert.equal(G.fin, 'gana'); G = arranca({ modo: 'maraton' }); for (let i = 0; i < 40 && !G.fin; i++) { if (G.cur) G.soltar(); correr(G, .1); } assert.equal(G.fin, 'pierde'); assert.equal(G.soga(), false, 'sin soga en los de siempre'); assert.equal(arranca({ modo: 'maraton' }).cola.some(t => 'DKPU'.includes(t)), false);
});
test('lo frágil se rompe de golpe y no si se apoya; embalarlo cuenta', () => {
  const arma = () => { const G = arranca({ nivel: 1 }); limpia(G); llena(G, 21, [9]); G.b[21][0].f = true; return G; }; let G = arma(); mano(G, 'O', 0, 0, 2); G.soltar(); assert.equal(G.rotos, 1); assert.equal(G.encargo(), false); G = arma(); mano(G, 'O', 0, 0, 16); G.soltar(); assert.equal(G.rotos, 0); G = arma(); mano(G, 'I', 1, 7, 2); G.soltar(); assert.equal(G.rotos, 0); assert.equal(G.va, 1); assert.equal(G.encargo(), true);
});
test('soga, pozo, curva y bultos mueven la carga sin perder ni inventar nada', () => {
  const cuenta = G => G.b.flat().filter(Boolean).length; let G = arranca({ nivel: 0 }); limpia(G); llena(G, 20, [2]); G.b[15][2] = { t: 'x', i: 1, p: 1, r: 0 }; G.b[15][3] = { t: 'x', i: 2, p: 1, r: 0 }; assert.equal(G.soga(), false, 'sin carga no anda'); G.fuerza = 10; assert.equal(G.soga(), true); assert.ok(G.b[21].every(Boolean)); const m = G.muebles, ev = correr(G, 1); assert.ok(hay(ev, 'fila')); assert.equal(G.va, 1); assert.equal(G.fuerza, 0, 'la soga no se paga sola'); assert.equal(G.muebles, m); assert.equal(cuenta(G), 1); assert.ok(G.cur);
  const evento = (nivel, k, arma) => { const G = arranca({ nivel }); limpia(G); arma(G); G.muebles = N[nivel].ev[k] - 1; for (const q in N[nivel].ev) if (q !== k) delete G.L.ev[q]; mano(G, 'O', 0, 8, 19); const n = cuenta(G); G.soltar(); return [G, n]; };
  let n; [G, n] = evento(10, 'pozo', G => { G.b[18][0] = { t: 'x', i: 1, p: 1, r: 0 }; G.b[19][0] = { t: 'x', i: 2, p: 1, r: 0 }; G.b[21][0] = { t: 'x', i: 3, p: 1, r: 0 }; }); assert.ok(!G.b[18][0] && G.b[19][0] && G.b[20][0]); assert.equal(cuenta(G), n + 4);
  [G, n] = evento(11, 'curva', G => { G.b[21][2] = { t: 'x', i: 1, p: 1, r: 0 }; G.b[18][9] = { t: 'x', i: 2, p: 1, r: 0 }; }); assert.ok(G.b[21][3] && !G.b[21][2] && G.b[18][9]); assert.equal(cuenta(G), n + 4); [G, n] = evento(5, 'sube', G => { G.b[21][2] = { t: 'x', i: 1, p: 1, r: 0 }; }); assert.ok(G.b[20][2]); assert.equal(G.b[21].filter(Boolean).length, 9); assert.ok(hay(G.ev, 'sube'));
  for (let s = 1; s < 8; s++) { const A = juega({ nivel: 14, semilla: s }, { cada: .1, err: .5, semilla: s }); assert.ok(A.b.length === 22 && A.b.every(f => f.length === 10)); }
});
test('clientes: adornos, cambio de idea, tiempo, muebles raros', () => {
  let G = arranca({ nivel: 4 }); const f = () => G.b.flat().filter(c => c && c.f).length, a = f(); G.muebles = 4; mano(G, 'O', 0, 0, 2); G.soltar(); assert.equal(f(), a + 1); G = arranca({ nivel: 19 }); limpia(G); G.muebles = 3; mano(G, 'O', 0, 0, 18); G.soltar(); correr(G, .1); const t = G.cur.t, s = G.cola[0]; let ev = correr(G, 1.1); assert.ok(hay(ev, 'otro')); assert.deepEqual([G.cur.t, G.cola[0]], [s, t]);
  G = arranca({ nivel: 7 }); G.queda = .05; correr(G, .2); assert.deepEqual([G.fin, G.por, G.estrellas()], ['pierde', 'hora', 0]); G = MB.crear({ nivel: 15, semilla: 4 }); assert.ok(G.cola.slice(0, 9).includes('P'));
});
test('jugando bien se hacen todos, las tres estrellas se pueden y jugar mal cuesta', () => {
  const X = { cuad: { cuad: 1 }, doble: { pares: 1 }, combo: { racha: 1 }, sano: {} }; let mal = 0, eb = 0, em = 0; for (let k = 0; k < 20; k++) { let w = 0, tres = 0; for (let s = 1; s < 4; s++) { const A = juega({ nivel: k, semilla: s * 37 }, { cada: .12, semilla: s }); w += A.fin === 'gana'; eb += A.estrellas(); const M = juega({ nivel: k, semilla: s * 37 }, { cada: .35, err: .14, guarda: 0, bruto: 1, semilla: s }); mal += M.fin === 'gana'; em += M.estrellas(); } assert.equal(w, 3, N[k].n); for (let s = 1; s < 40 && !tres; s++) for (const B of [{}, X[N[k].e[0]]]) if (juega({ nivel: k, semilla: s * 37 }, { cada: .12, semilla: s, ...B }).estrellas() === 3) tres = 1; assert.ok(tres, N[k].n + ': tres estrellas'); } assert.ok(mal > 15 && mal < 52, `mal ${mal}/60`); assert.ok(eb > em + 30, `${eb} contra ${em}`);
});
