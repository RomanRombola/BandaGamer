// V36 · Rocas Espaciales: rocas, carga, base, chatarrero, jefes y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-14.html'), 'utf8');
const RE = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return RE;')();
const solo = (o = {}) => { const G = RE.crear({ zona: 0, n: 0, semilla: 3, ...o }); G.rocas = []; G.L.m = 0; G.nave.inv = 0; return G; };
const correr = (G, s, f) => { const ev = []; for (let t = 0; t < s; t += 1 / 60) { if (f) f(G); G.paso(1 / 60); ev.push(...G.ev.splice(0)); } return ev; };
const piedra = (tipo, tam, x, y) => ({ id: 999, tipo, tam, r: RE.TAM[tam], x, y, vx: 0, vy: 0, giro: 0, rot: 0, v: 1, vm: 1, forma: 1, golpe: 0 });
const m0 = RE.ZONAS.map(z => z.turnos.map(L => L.m)), volver = () => RE.ZONAS.forEach((z, i) => z.turnos.forEach((L, k) => { L.m = m0[i][k]; }));

test('los 20 turnos se pueden cumplir con las rocas que traen', () => {
  assert.equal(RE.ZONAS.flatMap(z => z.turnos).length, 20);
  for (const z of RE.ZONAS) { z.turnos.forEach((L, i) => { assert.ok(L.m >= 2 && L.t >= 60, L.n); for (const k of Object.keys(L.r)) assert.ok(RE.ROCAS[k], k); for (const q of Object.keys(L.q)) assert.ok(Object.keys(L.r).some(k => RE.ROCAS[k].da === q), `${L.n}: nadie da ${q}`); assert.equal(!!L.j, i === 4); assert.equal(Object.keys(L.q).length > 0, i < 4); }); }
});
test('cada roca se parte como corresponde y la lava explota', () => {
  const tira = (tipo, tam) => { const G = solo(); G.nave.x = 100; G.nave.y = 480; G.nave.a = 0; G.rocas = [piedra(tipo, tam, 210, 480)]; G.nave.tira = true; const ev = []; for (let i = 0; i < 60 && !ev.some(e => e.k === 'parte'); i++) { G.paso(1 / 60); ev.push(...G.ev.splice(0)); } assert.ok(ev.some(e => e.k === 'parte'), tipo); return [G, ev]; };
  assert.equal(tira('barro', 3)[0].rocas.length, 2); assert.equal(tira('hielo', 3)[0].rocas.length, 3); let [G] = tira('dorada', 1); assert.equal(G.rocas.length, 0); assert.deepEqual(G.minerales.map(m => m.k), ['o']); assert.ok(tira('lava', 3)[1].some(e => e.k === 'boom'));
  G = solo(); G.nave.x = 60; G.nave.y = 480; G.rocas = [piedra('barro', 1, 60, 430)]; G.t = 1; assert.equal(G.dinamita(), true); assert.equal(G.rocas.length, 0); assert.equal(G.dinamita(), false, 'una sola carga'); volver();
});
test('se junta, se llena la bodega, se entrega y se cumple', () => {
  const G = solo(); G.nave.x = 60; G.nave.y = 60; for (let i = 0; i < 8; i++) G.minerales.push({ k: 'c', x: 70 + i, y: 66, vx: 0, vy: 0, t: 1, rot: 0 }); let ev = correr(G, 1.5); assert.equal(G.carga.length, 6); assert.ok(ev.some(e => e.k === 'lleno')); assert.equal(G.minerales.length, 2, 'lo que no entra queda flotando');
  G.vida = 2; G.nave.x = RE.BX; G.nave.y = RE.BY + 50; G.nave.vx = G.nave.vy = 0; ev = correr(G, 1.2); assert.equal(ev.filter(e => e.k === 'entrega').length, 6); assert.equal(G.fin, 'gana'); assert.equal(G.estrellas(), 3);
  // un golpe hace perder la mitad de la carga; la base repara cada 8 entregas
  const Q = solo({ infinito: true }); Q.nave.x = 60; Q.nave.y = 60; Q.carga = ['c', 'c', 'c', 'c']; Q.rocas = [piedra('barro', 2, 66, 60)]; correr(Q, .1); assert.equal(Q.vida, 2); assert.equal(Q.carga.length, 2); Q.rocas = []; Q.carga = Array(8).fill('c'); Q.aire = 20; Q.nave.x = RE.BX; Q.nave.y = RE.BY + 50; ev = correr(Q, 1.4, g => { g.rocas = []; g.malos = []; }); assert.ok(ev.some(e => e.k === 'repara')); assert.equal(Q.vida, 3); assert.ok(Q.aire > 30, 'entregar da aire');
  const A = solo(); A.aire = .2; correr(A, .5); assert.deepEqual([A.fin, A.porque, A.estrellas()], ['pierde', 'aire', 0]); volver();
});
test('el chatarrero roba y devuelve; las rocas no entran a la base', () => {
  const G = solo({ zona: 0, n: 2 }); G.aire = 999; G.nave.x = 20; G.nave.y = 540; const pone = () => { if (!G.malos.some(e => e.botin.length)) for (const e of G.malos) if (!G.minerales.length) G.minerales.push({ k: 'c', x: e.x < 220 ? e.x + 60 : e.x - 60, y: e.y, vx: 0, vy: 0, t: 1, rot: 0 }); G.rocas = []; }; let ev = correr(G, 25, pone); assert.ok(ev.some(e => e.k === 'viene') && ev.some(e => e.k === 'roba')); volver();
  const B = solo(); B.nave.inv = 99; B.aire = 99; B.rocas = [{ ...piedra('barro', 3, 220, 100), v: 99, vy: 90 }]; let min = 999; correr(B, 6, g => { if (g.rocas[0]) min = Math.min(min, Math.hypot(g.rocas[0].x - RE.BX, g.rocas[0].y - RE.BY) - 40); }); assert.ok(min >= RE.RB + 12, `llegó a ${min}`); volver();
});
test('al jefe hay que romperle una placa, y quedarse quieto en la base no alcanza', () => {
  const G = solo({ zona: 0, n: 4 }), j = G.jefe; j.sale = 0; Object.assign(j, { x: 220, y: 100, vx: 0, vy: 0, rot: 1.5708 - .6 }); const v = j.v; G.nave.x = 220; G.nave.y = 215; G.nave.a = -Math.PI / 2; for (const p of [0]) assert.ok(j.placas[p] > 0); G.nave.tira = true; correr(G, .5, g => { g.jefe.rot = 1.5708 - .6; g.nave.inv = 1; g.rocas = []; }); assert.equal(j.v, v, 'la placa frena los tiros'); correr(G, 6, g => { if (g.jefe) g.jefe.rot = 1.5708 - .6; g.nave.inv = 1; g.nave.x = 220; g.nave.y = 215; g.nave.vx = g.nave.vy = 0; g.rocas = []; }); assert.ok(j.v < v, 'sin placa, le entra');
  for (let z = 0; z < 4; z++) { let golpes = 0; for (let s = 1; s < 5; s++) { const Q = RE.crear({ zona: z, n: 4, semilla: s }); Q.aire = 999; Q.vida = 99; correr(Q, 60, g => { g.nave.ux = g.nave.uy = 0; }); golpes += Q.golpes; } assert.ok(golpes >= 4, `jefe ${z + 1}: ${golpes}`); } volver();
});
test('jugando bien se cumplen todos los turnos; jugando mal, cuesta', () => {
  volver(); const juega = (o, B) => { const G = RE.crear(o); while (!G.fin && G.t < 400) { RE.bot(G, B, 1 / 30); G.paso(1 / 30); G.ev.length = 0; } return G; }, bien = { err: .1, cada: .1 }, mal = { err: .5, cada: .3, miedo: 14 }; let gm = 0;
  for (let k = 0; k < 20; k++) { const p = Math.min(4, Math.round(k / 5)), taller = Object.fromEntries(Object.keys(RE.TALLER).map(q => [q, p])); let w = 0; for (let s = 1; s < 5; s++) { const o = { zona: Math.floor(k / 5), n: k % 5, semilla: s * 5, taller }; if (juega(o, { ...bien }).fin === 'gana') w++; if (juega(o, { ...mal }).fin === 'gana') gm++; } assert.ok(w >= 3, `turno ${k + 1}: ${w}/4`); } assert.ok(gm > 15 && gm < 65, `mal: ${gm}/80`);
  const G = juega({ infinito: true, semilla: 2 }, { ...mal }); assert.equal(G.fin, 'pierde'); assert.ok(G.puntos > 0);
});
