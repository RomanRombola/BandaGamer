// V48 · Enjambre Estelar: niveles, bichos, verduras, sapo, jefes y los dos modos de siempre, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-23.html'), 'utf8');
const EN = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return EN;')();
const correr = (G, s, f) => { const ev = []; for (let t = 0; t < s && !G.fin; t += 1 / 60) { if (f) f(G); G.paso(1 / 60); ev.push(...G.ev.splice(0)); } return ev; }, hay = (ev, k) => ev.some(e => e.k === k);
// Un solo bicho, sin que la carretilla lo moleste
const solo = (k, d = {}, o = {}) => { const G = EN.crear({ zona: 0, n: 0, semilla: 3, ...o }); G.paso(1 / 60); G.ev = []; let n = 0; while (!G.bichos.length && n++ < 200) G.paso(1 / 60); const b = G.bichos[0]; G.bichos = [Object.assign(b, { k, v: EN.BICHOS[k].v, r: EN.BICHOS[k].r, espera: 0, est: 'lugar', apuro: false, x: 230, y: 200, cx: 0, cy: 20, t: 0 }, d)]; G.ola = G.L.o.length; G.L = { ...G.L, d: 0 }; G.inv = 99; G.x = 30; G.meta = 30; G.ev = []; return [G, b]; };

test('20 niveles bien armados: formas, bichos y un jefe por lugar', () => {
  const N = EN.ZONAS.flatMap(z => z.niveles); assert.equal(N.length, 20); assert.equal(new Set(N.map(L => L.n)).size, 20);
  N.forEach((L, i) => { assert.equal(!!L.j, i % 5 === 4, L.n); if (!L.j) assert.ok(L.o.length >= 3, L.n); for (const [f, b] of L.o) { assert.ok(EN.FORMAS[f], f); const usa = Math.max(...EN.FORMAS[f].f.join('').replace(/\./g, '').split('').map(Number)); assert.ok(b.length >= usa, `${L.n}: ${f}`); for (const k of b) assert.ok(EN.BICHOS[k], k); } });
  for (const [k, F] of Object.entries(EN.FORMAS)) for (const q of F.f) { assert.equal(q.length, 9, k); assert.match(q, /^[.12]+$/); } for (const k of 'hvlpagwf') assert.ok(N.some(L => L.o.some(o => o[1].includes(k))), k);
});
test('un bicho arranca la verdura, la suelta si lo bajan, y se ataja o se rompe', () => {
  let [G, e] = solo('h', { est: 'baja', obj: 2, x: 193, y: 600 }); let ev = correr(G, 3); assert.ok(hay(ev, 'muerde') && hay(ev, 'arranca')); const i = e.carga; assert.ok(i >= 0); assert.equal(G.huerta[i], 0); assert.equal(e.est, 'sube');
  G.tiros = [{ x: e.x, y: e.y, vx: 0, vy: -1, k: 'agua', r: 5 }]; ev = correr(G, .05); assert.ok(hay(ev, 'suelta')); assert.equal(G.caen.length, 1); G.meta = G.caen[0].x; const p = G.puntos; ev = correr(G, 5, g => { if (g.caen[0]) g.meta = g.caen[0].x; }); assert.ok(hay(ev, 'ataja')); assert.equal(G.huerta[i], 1); assert.ok(G.puntos >= p + 200); assert.equal(G.perdidas, 0);
  [G, e] = solo('h', { est: 'sube', carga: 5, x: 420, y: 300 }); G.huerta[5] = 0; ev = correr(G, 8); assert.ok(hay(ev, 'lleva')); assert.equal(G.perdidas, 1); [G, e] = solo('h', { espera: 99 }); G.huerta[5] = 0; G.caen = [{ i: 5, x: 420, y: 400, vy: 0, t: 0 }]; ev = correr(G, 4); assert.ok(hay(ev, 'rompe')); assert.equal(G.huerta[5], 0);
  [G, e] = solo('h', { est: 'sube', carga: 0, x: 300, y: 60 }); G.huerta.fill(0); correr(G, 2); assert.deepEqual([G.fin, G.porque], ['pierde', 'huerta']);
});
test('cada bicho se porta distinto', () => {
  const baja = (k, s) => { const [G, e] = solo(k); const V = { ...G }; let max = 0, ev = []; G.L.b = 1; ev = correr(G, s, g => { max = Math.max(max, e.y); g.huerta.fill(1); g.inv = 99; }); return [G, e, ev, max, V]; };
  const mata = k => { const [G, e] = solo(k); e.v = 1; G.tiros = [{ x: 230, y: 200, vx: 0, vy: -1, k: 'agua', r: 20 }]; G.paso(1 / 60); return [G, G.ev.splice(0)]; };
  for (const k of 'hvlg') assert.ok(hay(baja(k, 14)[2], 'muerde'), `${k} roba`); let r = baja('p', 9); assert.ok(hay(r[2], 'polvo')); r = baja('a', 9); assert.ok(hay(r[2], 'hilo') && hay(r[2], 'escupe')); r = baja('w', 9); assert.ok(hay(r[2], 'zumba') && hay(r[2], 'pica'));
  let [G, ev] = mata('g'); assert.deepEqual(G.bichos.map(e => e.k), ['m', 'm']); [G, ev] = mata('f'); assert.ok(hay(ev, 'boom')); [G] = solo('v'); G.tiros = [{ x: 230, y: 200, vx: 0, vy: -1, k: 'agua', r: 20 }]; G.paso(1 / 60); assert.equal(G.bichos[0].v, 2, 'la vaquita aguanta');
  [G] = solo('h', { espera: 99 }); G.balas = [{ x: 30, y: 600, vx: 0, vy: 50, k: 'polvo', r: 15, t: 0 }]; correr(G, .1); assert.ok(G.lento > 0); assert.equal(G.golpes, 0, 'el polvo frena pero no lastima'); G.inv = 0; G.balas = [{ x: G.x, y: 600, vx: 0, vy: 50, k: 'bola', r: 6, t: 0 }]; correr(G, .1); assert.deepEqual([G.golpes, G.vida], [1, 2]);
});
test('el sapo se carga, come a los que roban y devuelve las verduras; los frascos cambian el chorro', () => {
  let [G, e] = solo('h', { est: 'sube', carga: 3, x: 300, y: 400 }); G.huerta[3] = 0; assert.equal(G.sapo(), false); G.gana = EN.LLENO; G.caen = [{ i: 1, x: 100, y: 300, vy: 0, t: 0 }]; G.huerta[1] = 0; assert.equal(G.sapo(), true); assert.deepEqual(G.huerta, [1, 1, 1, 1, 1, 1]); assert.deepEqual([G.gana, G.caen.length, e.muerto], [0, 0, true]);
  for (const [k, n] of [['aji', 3], ['jabon', 1], ['choclo', 1]]) { [G] = solo('h', { espera: 99 }); G.frascos = [{ k, x: 30, y: 600, t: 0 }]; correr(G, .1); assert.equal(G.poder, k); G.tiros = []; correr(G, .05); G.tiros = []; while (!G.tiros.length) G.paso(1 / 120); assert.equal(G.tiros.length, n); correr(G, 10); assert.equal(G.poder, null); }
  [G] = solo('h', { espera: 99 }); G.frascos = [{ k: 'cerca', x: 30, y: 600, t: 0 }]; correr(G, .1); G.inv = 0; G.balas = [{ x: 30, y: 600, vx: 0, vy: 50, k: 'bola', r: 6, t: 0 }]; correr(G, .1); assert.deepEqual([G.vida, G.cerca], [3, 0]);
});
test('los jefes tienen su punto débil', () => {
  const J = z => { const G = EN.crear({ zona: z, n: 4, semilla: 4 }); G.vida = 99; while (!G.jefe || G.jefe.sale > 0) { G.paso(1 / 60); G.inv = 9; } return [G, G.jefe]; }, tira = (G, x, y) => { G.tiros = [{ x, y, vx: 0, vy: -1, k: 'agua', r: 5 }]; G.ev = []; G.paso(1 / 110); return G.ev.splice(0); };
  let [G, j] = J(0); const v = j.v; tira(G, j.x, Math.max(70, j.y)); assert.equal(j.v, v, 'la cabeza, al final'); const s = j.seg[0], a = s.v; G.tiros = [{ x: s.x, y: Math.max(64, s.y), vx: 0, vy: -1, k: 'agua', r: 5 }]; correr(G, .03); assert.ok(j.seg.some(q => q.v < a)); j.seg = []; correr(G, 2); tira(G, j.x, j.y); assert.ok(j.v < v);
  [G, j] = J(1); j.abre = false; let w = j.v; assert.ok(hay(tira(G, j.x, j.y), 'rebota')); assert.equal(j.v, w); j.abre = true; j.tA = 3; tira(G, j.x, j.y); assert.ok(j.v < w); [G, j] = J(3); w = j.guardia[0].v; tira(G, j.guardia[0].x, j.guardia[0].y); assert.ok(j.guardia.some(q => q.v < w));
  for (let z = 0; z < 4; z++) { let g = 0; for (let k = 1; k < 4; k++) { const Q = EN.crear({ zona: z, n: 4, semilla: k }); Q.vida = 99; correr(Q, 50, q => { q.ux = 0; q.meta = 230; q.huerta.fill(1); }); g += Q.golpes; } assert.ok(g >= 3, `quedarse quieto con el jefe ${z + 1}: ${g}`); }
});
test('jugando bien se terminan todos; jugando mal cuesta más estrellas', () => {
  const juega = (o, B) => { const G = EN.crear(o); while (!G.fin && G.t < 300) { EN.bot(G, B, 1 / 30); G.paso(1 / 30); G.ev.length = 0; } return G; }; let eb = 0, em = 0, gm = 0;
  for (let k = 0; k < 20; k++) { const p = Math.min(4, Math.round(k / 5)), taller = Object.fromEntries(Object.keys(EN.TALLER).map(q => [q, p])), o = { zona: k / 5 | 0, n: k % 5, taller }; let w = 0; for (let s = 1; s < 4; s++) { const A = juega({ ...o, semilla: s * 13 }, {}), M = juega({ ...o, semilla: s * 13 }, { err: .55, cada: .34, sapo: .01 }); w += A.fin === 'gana'; gm += M.fin === 'gana'; eb += A.estrellas(); em += M.estrellas(); } assert.ok(w >= 2, `nivel ${k + 1}: ${w}/3`); } assert.ok(eb > em + 20, `${eb} contra ${em}`); assert.ok(gm > 30 && gm < 60, `mal: ${gm}/60`);
  const G = juega({ infinito: true, semilla: 2 }, { err: .3, cada: .2 }); assert.equal(G.fin, 'pierde'); assert.ok(G.ola >= 5 && G.puntos > 3000, `${G.ola} ${G.puntos}`);
});
test('Enjambre e Invasores conservan sus números', () => {
  let G = EN.viejo('enjambre', 4); assert.deepEqual([G.bichos.length, G.vidas, G.bichos.filter(e => e.k === 'jefa').length, G.bichos.filter(e => e.k === 'polilla').length, G.bichos.filter(e => e.k === 'abeja').length], [40, 3, 4, 16, 20]); assert.deepEqual(EN.V.PTS, { jefa: [150, 400], polilla: [80, 160], abeja: [50, 100] }); assert.deepEqual(EN.V.INV, { l: 30, v: 20, h: 10 });
  G.tira = true; const ev = correr(G, 1); assert.ok(G.tiros.length <= 2 && hay(ev, 'tira')); correr(G, 16, g => { g.tira = false; g.inv = 9; }); const e = G.bichos.find(q => q.k === 'jefa' && q.est === 'lugar'); G.doble = true; G.tiros = [{ x: e.x, y: e.y }]; G.paso(1 / 60); assert.equal(e.v, 1, 'la jefa aguanta dos'); const p = G.puntos; G.tiros = [{ x: e.x, y: e.y }]; G.paso(1 / 60); assert.ok([150, 400].includes(G.puntos - p));
  G = EN.viejo('inv', 4); assert.deepEqual([G.bichos.length, G.reparos.length], [55, 4]); G.tira = true; for (let i = 0; i < 40; i++) { G.paso(1 / 60); assert.ok(G.tiros.length <= 1, 'un tiro a la vez'); } G.balas = []; G.tira = false; G.tiros = []; const x0 = G.bichos[0].x; correr(G, 1, g => { g.inv = 9; }); const d = Math.abs(G.bichos[0].x - x0); assert.ok(d % 8 < 1e-9 && d <= 16, `pasos de 8: ${d}`); G.bichos = [G.bichos[0]]; correr(G, 60, g => { g.inv = 9; }); assert.ok(G.entraron && G.fin === 'pierde', 'si llegan abajo, entraron');
  assert.match(html, /MIT License, Copyright \(c\) 2026 Prateek/);
});
