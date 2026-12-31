// V37 · Snake: mapas, frutas, choques, puertas, yacarés, rodear al jefe y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-1.html'), 'utf8');
const VB = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return VB;')();
const correr = (G, s, f) => { const ev = []; for (let t = 0; t < s && !G.fin; t += 1 / 60) { if (f) f(G); G.paso(1 / 60); ev.push(...G.ev.splice(0)); } return ev; };
const pon = (G, x, y, d, n = 4) => { G.S = Array.from({ length: n }, (_, i) => ({ x: x - VB.DIR[d][0] * i, y: y - VB.DIR[d][1] * i })); G.P = G.S.map(q => ({ ...q })); G.dir = d; G.acc = 0; };

test('los 20 mapas: se puede salir, y toda casilla libre se alcanza', () => {
  assert.equal(VB.ZONAS.flatMap(z => z.niveles).length, 20);
  VB.ZONAS.forEach((Z, zona) => Z.niveles.forEach((L, n) => {
    const G = VB.crear({ zona, n }), T = VB.mapa(L.m); assert.equal(T.length, VB.C * VB.F, L.n + ': algo se sale del mapa'); for (const s of (L.m || '').split(';').filter(Boolean)) { const [, x, y, w = 1, h = 1] = s.split(',').map(Number); assert.ok(x + w <= VB.C && y + h <= VB.F, `${L.n}: ${s}`); }
    for (let x = 2; x < 10; x++) assert.ok(!G.solido(x, 14) && !'ab'.includes(T[14 * VB.C + x]), `${L.n}: salida tapada en ${x}`); for (const k of 'ab') assert.ok([0, 2].includes(T.filter(q => q === k).length), `${L.n}: puerta ${k}`);
    const v = new Set(['5,14']), P = [[5, 14]]; while (P.length) { const [x, y] = P.pop(); for (let d = 0; d < 4; d++) { const q = G.sigue(x, y, d); if (q && !G.solido(q.x, q.y) && !v.has(q.x + ',' + q.y)) { v.add(q.x + ',' + q.y); P.push([q.x, q.y]); } } } assert.equal(v.size, T.filter(k => k !== '#').length, L.n); assert.equal(!!L.jefe, n === 4);
  }));
});
test('chocar saca un corazón y espera; el Clásico tiene una sola vida', () => {
  const G = VB.crear({ zona: 0, n: 0 }); G.inv = 0; G.frutas = []; let ev = correr(G, 4); assert.deepEqual([G.vida, G.quieta, ev.filter(e => e.k === 'golpe').length], [2, true, 1]); assert.equal(G.girar(0), false, 'contra la pared no'); assert.equal(G.girar(2), false, 'sobre el cuello tampoco'); assert.equal(G.girar(3), true); correr(G, .5); assert.ok(G.S[0].y < 14);
  const C = VB.crear({ clasico: true }); C.inv = 0; C.frutas = []; correr(C, 5); assert.deepEqual([C.fin, C.porque], ['pierde', 'pared']);
  // la gracia: doblar pegado a la pared todavía salva
  const D = VB.crear({ clasico: true }); D.inv = 0; pon(D, 14, 5, 0); for (let i = 0; i < 90 && !D.dudo; i++) D.paso(1 / 60); assert.equal(D.dudo, true); D.girar(1); correr(D, .3); assert.equal(D.fin, null); assert.ok(D.S[0].y > 5);
});
test('frutas: crecer, orden del canasto y efectos', () => {
  const da = (k, o = { zona: 0, n: 0 }) => { const G = VB.crear(o); pon(G, 5, 8, 0); G.frutas = [{ x: 6, y: 8, k, t: 0, vida: 0 }]; correr(G, .7); return G; };
  assert.equal(da('g').falta.g, 9); assert.ok(da('g').S.length > 4); assert.ok(da('a').fuego > 5); assert.ok(da('f').fantasma > 6); assert.ok(da('y').calma > 6); const o = { zona: 0, n: 3 }; assert.equal(da('g', o).ix, 1); assert.equal(da('p', o).ix, 0, 'fuera de orden no cuenta');
  const F = VB.crear({ clasico: true }); F.frutas = []; pon(F, 7, 8, 0, 9); F.S = [[7, 8], [7, 9], [6, 9], [5, 9], [5, 8], [5, 7], [6, 7], [7, 7], [8, 7], [8, 8], [8, 9]].map(([x, y]) => ({ x, y })); F.P = F.S.map(q => ({ ...q })); F.inv = 0; F.fantasma = 3; correr(F, .5); assert.equal(F.fin, null, 'con mburucuyá se cruza el cuerpo');
});
test('puertas, borde abierto, rejas, yacaré y piso flojo', () => {
  let G = VB.crear({ zona: 2, n: 0 }); assert.deepEqual([G.sigue(1, 5, 0).x, G.sigue(1, 5, 0).y], [12, 11]); assert.equal(G.sigue(0, 3, 2), null); G = VB.crear({ zona: 1, n: 0 }); assert.equal(G.sigue(0, 3, 2).x, 14); assert.equal(G.sigue(4, 0, 3).y, 16);
  G = VB.crear({ zona: 2, n: 1 }); const ev = correr(G, 5, g => { g.quieta = true; }); assert.ok(ev.some(e => e.k === 'reja' && !e.abre)); assert.ok(G.solido(4, 8));
  G = VB.crear({ zona: 1, n: 1 }); G.inv = 0; G.quieta = true; pon(G, 9, 10, 0, 9); G.yac = [{ x: 4, y: 9, px: 4, py: 9, d: 1, t: 0, sig: .1 }]; G.inv = 0; assert.ok(correr(G, .3).some(e => e.k === 'corta')); assert.equal(G.S.length, 5);
  G = VB.crear({ zona: 3, n: 0 }); assert.ok(correr(G, 20, g => { g.quieta = true; }).some(e => e.k === 'cae')); for (const q of G.grietas) if (q.cae) assert.ok(G.solido(q.x, q.y));
});
test('al jefe se le gana rodeándolo tres veces, no tocándolo', () => {
  const G = VB.crear({ zona: 0, n: 4 }); G.frutas = []; Object.assign(G.jefe, { x: 7, y: 4, sig: 99, cd: 99 }); assert.equal(G.encierro(7, 4), null);
  const anillo = []; for (let i = 0; i < 4; i++) anillo.push([5 + i, 2]); for (let i = 0; i < 4; i++) anillo.push([9, 2 + i]); for (let i = 0; i < 4; i++) anillo.push([9 - i, 6]); for (let i = 0; i < 4; i++) anillo.push([5, 6 - i]);
  G.S = anillo.slice(1).reverse().map(([x, y]) => ({ x, y })); G.P = G.S.map(q => ({ ...q })); G.S.shift(); G.dir = 3; G.crece = 5; let ev = correr(G, .6); assert.ok(ev.some(e => e.k === 'rodea')); assert.equal(G.jefe.v, 2);
  const Q = VB.crear({ zona: 0, n: 4 }); pon(Q, 5, 8, 0); Q.frutas = []; Object.assign(Q.jefe, { x: 6, y: 8, sig: 99 }); ev = correr(Q, .4); assert.ok(ev.some(e => e.k === 'huye')); assert.equal(Q.jefe.v, 3);
});
test('jugando bien se cumplen todas las tareas; jugando mal, los jefes cuestan', () => {
  const juega = (o, err) => { const G = VB.crear(o), B = { err }; while (!G.fin && G.t < 400) { VB.bot(G, B); G.paso(1 / 30); G.ev.length = 0; } return G; }; let mal = 0, est = 0;
  for (let k = 0; k < 20; k++) { let w = 0; for (let s = 1; s < 5; s++) { const o = { zona: Math.floor(k / 5), n: k % 5, semilla: s * 3 }, G = juega(o, .02); if (G.fin === 'gana') w++; est += G.estrellas(); if (juega(o, .3).fin === 'gana') mal++; } assert.ok(w >= 3, `tarea ${k + 1}: ${w}/4`); } assert.ok(est > 200, `estrellas ${est}/240`); assert.ok(mal > 45 && mal < 78, `mal: ${mal}/80`);
});
