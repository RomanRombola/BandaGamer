// V34 · Explota Burbujas (la gaseosería): mapas, mira, burbujas especiales y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const txt = fs.readFileSync(path.join(RAIZ, 'pages', 'games', 'juego-local-28.html'), 'utf8');
const GB = new Function(txt.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return GB;')();
const correr = (G, seg) => { for (let i = 0; i < seg * 60; i++) G.paso(1 / 60); };
const n = (c, k = 'n') => ({ k, c });
const vacio = o => { const G = GB.crear({ zona: 0, n: 0, ...o }); G.f = [Array(11).fill(null)]; return G; };   // tablero limpio para armar a mano

test('los 24 mapas tienen filas del largo justo, nada flota y se puede cumplir', () => {
  assert.equal(GB.ZONAS.length, 4);
  GB.ZONAS.forEach((Z, z) => { assert.equal(Z.niveles.length, 6); Z.niveles.forEach((L, i) => {
    const id = `${z}.${i} ${L.n}`; L.m.forEach((l, k) => { assert.equal(l.length, k % 2 ? 10 : 11, `${id} fila ${k}`); assert.match(l, /^[a1-6hTMCK.]+$/, id); });
    assert.equal([L.p, L.tapas, L.limpiar].filter(Boolean).length, 1, `${id}: un solo objetivo`); const G = GB.crear({ zona: z, n: i }); assert.equal(G.efecto(0, 0, null, []).cae.length, 0, `${id}: algo flota`);
    if (L.tapas) assert.ok(G.tapas >= 2, id); if (L.p) for (const s in L.p) assert.ok(G.sabores().includes(+s), `${id}: pide un sabor que no sale`); assert.ok(L.tiros >= 10, id); assert.ok(!G.cumplido()); }); });
});

test('la burbuja queda justo donde marca la mira, con rebotes y todo', () => {
  for (let k = 0; k < 40; k++) { const G = GB.crear({ zona: k % 4, n: k % 6, semilla: k + 1 }), a = -.2 - k * .068, C = G.camino(a); assert.ok(C.fin, `ángulo ${a}`); const [i, c] = C.fin; assert.ok(!(G.f[i] && G.f[i][c]), 'casilla libre'); G.tirar(a); G.cambiar(); let e = null; for (let q = 0; q < 300 && !e; q++) { G.paso(1 / 60); e = G.ev.find(x => x.k === 'pega'); } assert.deepEqual([e.i, e.c], [i, c]); }
});

test('tres iguales explotan, lo que cuelga cae a los vasos y un vaso lleno da un tiro', () => {
  const G = vacio(); G.f = [[n(0), n(0), null, null, null, null, null, null, null, null, n(1)], [n(2), n(3)]]; const e = G.efecto(0, 2, n(0)); assert.equal(e.pop.length, 3); assert.equal(e.cae.length, 2);
  G.pedido = { 0: 99 }; G.vasos[0] = GB.CAPV - 1; const t = G.tiros; G.caen.push({ x: GB.VASOS[0], y: 640, vx: 0, vy: 50, b: n(1) }); correr(G, .5); assert.equal(G.tiros, t + 1); assert.equal(G.vasos[0], 0);
});

test('cada burbuja especial hace lo suyo', () => {
  const G = vacio(); G.f = [[n(0), n(0), null, n(1, 'h'), n(1), null, { k: 'C', c: -1 }]]; let e = G.efecto(0, 2, n(0)); assert.equal(e.pop.length, 3); assert.deepEqual(e.des, [[0, 3]], 'el hielo se rompe'); assert.equal(e.g[0][3].k, 'n');
  assert.equal(G.efecto(0, 5, n(1)).pop.length, 0, 'la congelada no hace grupo');
  G.f = [[n(2), { k: 'T', c: -1 }, { k: 'M', c: -1 }, null, n(3)], [n(2), n(1), { k: 'C', c: -1 }]]; e = G.efecto(0, 3, n(0)); assert.equal(e.mentas.length, 1, 'la menta explota al tocarla'); assert.ok(e.pop.length >= 3, 'se lleva lo de alrededor, también el caramelo'); assert.ok(e.pop.some(q => q[2].k === 'C')); assert.ok(e.cae.some(q => q[2].k === 'T'), 'la tapita se suelta'); assert.ok(e.g[0][0] && e.g[0][4], 'lo de más lejos queda');
  G.f = [[n(4), n(4), null, n(5), n(5), n(5)]]; e = G.efecto(0, 2, { k: 'tutti', c: -1 }); assert.equal(e.col, 5, 'elige el grupo más grande'); assert.equal(e.pop.length, 4);
  const H = GB.crear({ zona: 2, n: 3 }); assert.equal(H.sacudir(), false); H.gas = GB.GAS; assert.equal(H.sacudir(), true); const antes = H.todas().length, r = JSON.stringify(H.reserva), a = JSON.stringify(H.actual); H.tirar(-1.4); correr(H, 1); assert.ok(antes - H.todas().length >= 6, 'el chorro atraviesa'); assert.equal(JSON.stringify(H.actual), a, 'no gasta la burbuja'); assert.ok(r);
});

test('nunca sale un sabor que ya no está, y sin tiros se pierde', () => {
  const G = GB.crear({ zona: 0, n: 3, semilla: 3 }); while (!G.fin) { GB.bot(G, .1, .12); correr(G, 1); const hay = G.todas().map(q => q[2].c); if (hay.length) for (const b of [G.actual, G.reserva]) if (b.k === 'n') assert.ok(hay.includes(b.c)); }
  const P = GB.crear({ zona: 1, n: 5 }); P.tiros = 1; P.tirar(-1.5); correr(P, 6); assert.equal(P.fin, 'pierde'); assert.equal(P.estrellas(), 0);
});

test('con buena puntería todas las recetas salen', () => {
  GB.ZONAS.forEach((Z, z) => Z.niveles.forEach((L, i) => { let ok = false; for (let s = 1; s <= 3 && !ok; s++) { const G = GB.crear({ zona: z, n: i, semilla: s * 7 }); while (!G.fin) { GB.bot(G, 0, .07); for (let k = 0; k < 45 && !G.fin; k++) G.paso(1 / 30); G.ev.length = 0; } ok = G.fin === 'gana'; } assert.ok(ok, `${z}.${i} ${L.n}`); }));
});
