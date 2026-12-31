// V38 · Buscaminas: ningún tablero obliga a adivinar. Mapas, cámaras, números borrados, herramientas y guía, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-8.html'), 'utf8');
const BM = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return BM;')();
const libres = G => G.C.map((c, i) => i).filter(i => G.C[i].hay && G.C[i].cam === 1);
const jugar = G => { let n = 0; while (!G.fin && n++ < 900) if (!BM.bot(G)) break; return G; };

test('las 20 excavaciones salen solo con lógica, toques donde toques primero', () => {
  assert.equal(BM.ZONAS.flatMap(z => z.niveles).length, 20); assert.equal(BM.RELIQUIAS.length, 20);
  BM.ZONAS.forEach((Z, zona) => Z.niveles.forEach((L, n) => {
    assert.ok(L.m.every(f => f.length === L.m[0].length), L.n + ': filas parejas'); assert.ok(L.m[0].length <= 10 && L.m.length <= 14, L.n + ': entra en el celu');
    for (let s = 1; s <= 15; s++) {
      const G = BM.crear({ zona, n, semilla: s }), l = libres(G), i = l[(s * 37) % l.length]; G.abrir(i); assert.equal(G.golpes, 0, L.n + ': la primera es segura'); assert.equal(G.num(i), 0, L.n + ': y abre lugar');
      assert.equal(G.C.filter((c, j) => G.esTrampa(j)).length, L.q, L.n + ': trampas'); assert.ok(G.C.every((c, j) => c.hay || !G.esTrampa(j)), L.n + ': nada en las paredes'); assert.ok(G.reliquia.c.every(j => !G.esTrampa(j)), L.n + ': la reliquia no tiene trampas encima');
      jugar(G); assert.deepEqual([G.fin, G.golpes, G.reliquia.lista], ['gana', 0, true], `${L.n} con la semilla ${s}`); assert.equal(G.cam, G.camaras);
    }
  }));
});
test('los tres clásicos tampoco piden adivinar y tienen el tamaño de siempre', () => {
  for (const [k, w, h, q, v] of [['facil', 9, 9, 10, 12], ['medio', 16, 16, 40, 10], ['dificil', 30, 16, 99, 5]]) for (let s = 1; s <= v; s++) {
    const G = BM.crear({ clasico: k, semilla: s, giro: true }); assert.deepEqual([G.W, G.H, G.vida], [h, w, 1]); G.abrir((s * 53) % (w * h)); assert.equal(G.C.filter((c, j) => G.esTrampa(j)).length, q); jugar(G); assert.deepEqual([G.fin, G.golpes], ['gana', 0], `${k} ${s}`);
  }
});
test('corazones, banderas y tocar un número', () => {
  const G = BM.crear({ zona: 0, n: 2, semilla: 4 }); assert.equal(G.marcar(0) && G.C[0].marca, true); G.marcar(0); G.abrir(44); const T = G.C.map((c, i) => i).filter(G.esTrampa); G.marcar(T[0]); assert.equal(G.abrir(T[0]), false, 'la bandera protege'); G.marcar(T[0]);
  G.abrir(T[0]); assert.deepEqual([G.vida, G.fin, G.C[T[0]].pisada], [2, null, true]); G.abrir(T[0]); assert.equal(G.vida, 2, 'la misma no pincha dos veces'); G.abrir(T[1]); G.abrir(T[2]); assert.deepEqual([G.fin, G.porque, G.estrellas()], ['pierde', 'trampa', 0]);
  const R = BM.crear({ zona: 0, n: 2, semilla: 4 }); R.abrir(44); const i = R.C.findIndex((c, j) => c.abierta && R.num(j) > 0 && R.V[j].some(k => !R.C[k].abierta && !R.esTrampa(k))); assert.ok(i >= 0); assert.equal(R.racimo(i), false, 'sin banderas no abre'); for (const k of R.V[i]) if (R.esTrampa(k)) R.marcar(k); assert.equal(R.racimo(i), true); assert.ok(R.V[i].every(k => R.C[k].abierta || R.C[k].marca)); assert.equal(R.golpes, 0);
});
test('pincel, farol, llave y números borrados', () => {
  const G = BM.crear({ zona: 3, n: 1, semilla: 3 }); assert.equal(G.usarFarol(0), false, 'antes de empezar no'); const l = libres(G); G.abrir(l[14]); const lejos = G.C.findIndex(c => c.cam === 3); assert.equal(G.abrir(lejos), false, 'cámara cerrada'); assert.equal(G.marcar(lejos), false);
  const p = G.pincel, tr = l.find(i => G.esTrampa(i)); assert.equal(G.usarPincel(tr), true); assert.deepEqual([G.pincel, G.vida, G.C[tr].marca], [p - 1, 3, true]);
  const f = l.find(i => !G.C[i].abierta && i !== tr); G.usarFarol(f); for (const j of [f, ...G.V[f]]) if (!G.C[j].abierta && !G.C[j].pisada) assert.equal(G.C[j].marca, G.esTrampa(j));
  const ev = []; let n = 0; while (!G.fin && n++ < 400) { BM.bot(G); ev.push(...G.ev.splice(0)); } assert.equal(ev.filter(e => e.k === 'llave').length, 2); assert.equal(G.golpes, 0);
  const B = BM.crear({ zona: 2, n: 3, semilla: 2 }); B.abrir(55); const g = B.C.map((c, i) => i).filter(B.gast); assert.ok(g.length >= 8); assert.ok(g.every(i => !B.esTrampa(i) && B.num(i) > 0)); assert.equal(B.racimo(g[0]), false, 'un ? no abre nada');
});
test('la guía explica, nunca miente, corrige banderas y cuesta 10 segundos', () => {
  for (let s = 1; s <= 12; s++) { const G = BM.crear({ zona: s % 4, n: s % 5, semilla: s }); G.abrir(libres(G)[20]); let n = 0; while (!G.fin && n++ < 300) { const z = G.guia(); assert.ok(z && z.txt, 'siempre hay un paso'); for (const i of z.trampas) assert.ok(G.esTrampa(i)); for (const i of z.seguras) assert.ok(!G.esTrampa(i)); for (const i of z.nums) assert.ok(!G.gast(i), 'no se apoya en un número borrado'); if (G.cuenta) G.t = 0; for (const i of z.trampas) G.marcar(i); for (const i of z.seguras) if (!G.fin) G.abrir(i); } assert.equal(G.fin, 'gana'); assert.equal(G.golpes, 0); }
  const G = BM.crear({ zona: 0, n: 1, semilla: 9 }); assert.equal(G.guia(), null); G.abrir(30); const mal = G.C.findIndex((c, i) => !c.abierta && !G.esTrampa(i)); G.marcar(mal); const t = G.t, z = G.guia(); assert.deepEqual([z.mal, z.cel[0], G.t - t, G.guias], [true, mal, 10, 1]);
});
test('reloj y estrellas', () => {
  const G = BM.crear({ zona: 0, n: 4, semilla: 2 }); G.paso(50); assert.equal(G.t, 0, 'el reloj espera la primera losa'); G.abrir(40); assert.ok(G.cuenta > G.par); G.paso(G.cuenta); assert.deepEqual([G.fin, G.porque], ['pierde', 'tiempo']);
  const H = BM.crear({ zona: 0, n: 0, semilla: 2 }); jugar(H); assert.equal(H.estrellas(), 3); H.golpes = 1; assert.equal(H.estrellas(), 2); H.t = H.par + 1; assert.equal(H.estrellas(), 1);
});
