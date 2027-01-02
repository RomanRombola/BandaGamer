// V52 · ¡Adrián Come!: platos, noches, torre, clientes, ayudas del lugar, torneos y los tres modos de siempre, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-10.html'), 'utf8');
const AD = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return AD;')();
const N = AD.NIV, D = 1 / 60, MIRA = ['globo', 'espuma', 'viento', 'gaviota', 'parlante', 'doble'];
const crear = (k, o = {}) => { const G = AD.crear({ nivel: k, semilla: 1 }); G.sale = 1e9; for (const c of G.cli) c.llega = 0; Object.assign(G, o); G.ev.length = 0; return G; };
const correr = (G, s, m = () => ({})) => { const ev = []; for (let t = 0; t < s && !G.fin; t += D) { G.paso(D, m(G, t)); ev.push(...G.ev.splice(0)); } return ev; }, hay = (ev, k, f = () => true) => ev.some(e => e.k === k && f(e));
const tira = (G, o) => G.cosas.push({ x: G.x, y: 300, vx: 0, vy: 200, r: 0, w: 0, id: 1, ...o }), ing = (G, i, x = G.x) => { tira(G, { k: 'ing', i, x }); return correr(G, 2); };
const juega = (k, s, o) => { const G = AD.crear({ nivel: k, semilla: s }), B = { semilla: s, ...o }; while (!G.fin && G.t < 500) { G.paso(D, AD.bot(G, B, D)); G.ev.length = 0; } return G; };

test('20 noches: cada quinta es un torneo; los platos, las ayudas y los encargos existen', () => {
  assert.equal(N.length, 20); assert.equal(new Set(N.map(L => L.n)).size, 20); const usados = new Set();
  N.forEach((L, i) => { assert.equal(!!L.r, i % 5 === 4, L.n); assert.ok(['sano', 'limpio', 'come', 'racha', 'rapido'].includes(L.e[0]), L.n); if (L.r) return; for (const p of L.p.split(' ')) { assert.ok(AD.PLATOS[p], p); usados.add(p); } for (const x of (L.x || '').split(' ').filter(Boolean)) assert.ok(MIRA.includes(x), x); });
  assert.equal(usados.size, Object.keys(AD.PLATOS).length, 'no sobra ningún plato'); for (const p of Object.values(AD.PLATOS)) for (const i of p.c) assert.ok(AD.ING[i], i); assert.ok(Math.max(...Object.values(AD.PLATOS).map(p => p.c.reduce((s, i) => s + AD.ING[i], 0))) < 200, 'la torre entra en la pantalla');
});
test('en orden suma, fuera de orden no va y comerlo lo arregla', () => {
  const G = crear(0); assert.deepEqual(G.pide(), ['pf']); let ev = ing(G, 'pf'); assert.ok(hay(ev, 'pone')); assert.deepEqual(G.pide(), ['cho']); ev = ing(G, 'pg'); assert.ok(hay(ev, 'mal')); assert.equal(G.malas(), 1); assert.deepEqual(G.pide(), []); assert.equal(G.racha, 0);
  ev = correr(G, .05, (g, t) => ({ come: !t })); assert.ok(hay(ev, 'come')); assert.equal(G.torre.length, 1); assert.ok(G.panza > 10); assert.equal(G.comidos, 1); assert.deepEqual(G.pide(), ['cho']); ev = correr(G, .5, (g, t) => ({ come: t > .4 && t < .42 })); assert.ok(hay(ev, 'nada')); assert.equal(G.torre.length, 1, 'lo que va bien no se come');
});
test('con el pedido listo hay que llevarlo; lo que cae encima rebota', () => {
  const G = crear(0); G.x = 230; for (const i of AD.PLATOS.chori.c) ing(G, i); assert.ok(G.listo()); const c = G.cli[0]; ing(G, 'pf'); assert.equal(G.torre.length, 4); const ev = correr(G, 4, () => ({ meta: AD.LADO[c.lado] })); assert.ok(hay(ev, 'sirve', e => e.pr > 40)); assert.equal(G.serv, 1); assert.equal(G.torre.length, 0); assert.ok(G.cli[0] && G.cli[0].lado !== c.lado, 'el próximo viene del otro lado');
});
test('la torre alta se cae si vas a los tirones y aguanta si vas suave', () => {
  const con = m => { const G = crear(17); G.mancha.x = -999; for (const i of AD.PLATOS.mostro.c.slice(0, 7)) G.torre.push({ k: i, ok: true }); const ev = correr(G, 6, m); return [G.caidas, ev]; };
  const [a, ev] = con((g, t) => ({ ux: Math.floor(t * 2.6) % 2 ? 1 : -1 })); assert.ok(a >= 1); assert.ok(hay(ev, 'cae', e => e.que === 'apuro')); assert.equal(con((g, t) => ({ meta: 230 + Math.sin(t * .8) * 90 }))[0], 0); assert.equal(con(() => ({}))[0], 0);
});
test('la basura saca una vida y tira lo de arriba; con ají se quema; la panza llena te hace lento', () => {
  let G = crear(0); G.torre = [{ k: 'pf', ok: true }]; tira(G, { k: 'bas', e: 'lata' }); let ev = correr(G, 1.5); assert.deepEqual([G.vidas, G.torre.length, G.basura], [2, 0, 1]); assert.ok(hay(ev, 'vida')); G = crear(0, { aji: 5 }); tira(G, { k: 'bas', e: 'lata' }); ev = correr(G, 1.5); assert.ok(hay(ev, 'quema')); assert.equal(G.vidas, 3); G = crear(0, { vidas: 1 }); tira(G, { k: 'bas', e: 'lata' }); correr(G, 1.5); assert.deepEqual([G.fin, G.por, G.estrellas()], ['pierde', 'basura', 0]); assert.ok(crear(0, { panza: 90 }).velmax() < crear(0).velmax() * .85);
});
test('el cliente se enoja, después se va y cuesta una vida', () => {
  const G = crear(0); const t = G.cli[0].tot, ev = correr(G, t + 1); assert.ok(hay(ev, 'enoja')); assert.ok(hay(ev, 'seva')); assert.equal(G.vidas, 2); assert.equal(G.segunda(), false);
});
test('ayudas del lugar: espuma, viento, gaviota, parlante y dos clientes', () => {
  let G = crear(6); G.x = G.mancha.x; correr(G, .2, () => ({ ux: 1 })); const a = G.v; G = crear(5); correr(G, .2, () => ({ ux: 1 })); assert.ok(a < G.v * .5, 'la espuma patina');
  G = crear(10); let ev = correr(G, 8.5); assert.ok(hay(ev, 'sopla')); assert.ok(Math.abs(G.fuerza) > .5);
  const gav = m => { const G = crear(11, { x: 230 }); G.torre = ['al', 'ar', 'sl'].map(k => ({ k, ok: true })); return [G, correr(G, 11.5, m)]; }; [G, ev] = gav(() => ({})); assert.ok(hay(ev, 'cae', e => e.que === 'gaviota')); [, ev] = gav(g => ({ meta: g.gav && !g.gav.hecho ? g.gav.x + (g.gav.x > 230 ? -110 : 110) : 230 })); assert.ok(hay(ev, 'zafa'));
  G = crear(16, { x: 60 }); ev = ing(G, 'tp', G.parl.x); assert.ok(hay(ev, 'rebota')); G = crear(15); assert.equal(G.cli.length, 2); assert.equal(new Set(G.cli.map(c => c.lado)).size, 2); assert.equal(new Set(G.pide()).size, G.pide().length > 1 && G.cli[0].p !== G.cli[1].p ? new Set(G.cli.map(c => c.p.c[0])).size : 1);
});
test('torneo: se come de a bocados, la basura resta, y gana quien suma más', () => {
  const G = crear(4); G.riv.x = 420; tira(G, { k: 'com', e: 'pizza' }); tira(G, { k: 'com', e: 'pizza', oro: true, y: 200 }); correr(G, 2); assert.equal(G.pts, 30); tira(G, { k: 'bas', e: 'lata' }); correr(G, 2); assert.equal(G.pts, 20); assert.equal(G.vidas, 3); G.pts = 500; correr(G, 60); assert.deepEqual([G.fin, G.segunda()], ['gana', true]); const H = crear(4); H.riv.pts = 50; H.t = N[4].s - .1; correr(H, 1); assert.equal(H.fin, 'pierde');
});
test('dificultad: un buen jugador termina las 20 y se pueden sacar las tres estrellas; uno torpe pierde seguido al final', () => {
  N.forEach((L, k) => { const g = Array.from({ length: 16 }, (_, s) => juega(k, s + 1, { cada: .1 })), n = g.filter(G => G.fin === 'gana').length; assert.ok(n >= (L.r ? 9 : 14), `${L.n}: ${n}/16`); assert.ok(g.some(G => G.estrellas() === 3), `${L.n}: tres estrellas`); });
  const t = [17, 18, 19].map(k => Array.from({ length: 12 }, (_, s) => juega(k, s + 1, { cada: .3, err: .22 })).filter(G => G.fin === 'gana').length); assert.ok(t.reduce((a, b) => a + b) < 24, t.join());
});
test('los modos de siempre conservan sus números', () => {
  assert.deepEqual(AD.MODOS, { default: { lives: 3, lvl: 1, pts: 1 }, tiempo: { lives: 99, lvl: 2, pts: 1, time: 60 }, picante: { lives: 2, lvl: 5, pts: 2 } }); assert.deepEqual(AD.DURA, { chili: 6, star: 8, magnet: 7, soda: 6 }); assert.deepEqual(AD.FOODS.map(f => f[1]), [12, 14, 12, 10, 14, 12, 9, 9, 12, 10, 12, 11]);
  const con = (m, o, e = {}) => { const G = AD.viejo(m, 3); G.sale = 1e9; Object.assign(G, e); G.cosas.push({ x: 260, y: 520, vx: 0, vy: 200, rot: 0, vr: 0, ...o }); G.paso(D); return G; }, pz = { kind: 'food', e: 'pizza', pts: 12 }, bas = { kind: 'trash', e: 'lata' };
  assert.equal(con('default', pz).pts, 12); assert.equal(con('default', { ...pz, y: 560 }).pts, 12); assert.equal(con('default', { ...pz, x: 300 }).pts, 0, 'fuera del alcance'); assert.equal(con('tiempo', pz).pts, 24); assert.equal(con('picante', pz).pts, 120); assert.equal(con('default', pz, { combo: 11, comboT: 1 }).pts, 36); assert.equal(con('default', pz, { poder: { star: 5 } }).pts, 24); assert.equal(con('default', bas).vidas, 2); assert.ok(Math.abs(con('tiempo', bas).queda - 55) < .05); assert.equal(con('default', bas, { poder: { chili: 3 } }).pts, 15);
  const G = AD.viejo('default', 1); assert.equal(G.sube, 150); G.sale = 1e9; for (let i = 0; i < 60; i++) G.paso(D); assert.ok(Math.abs(G.hambre - (100 - 4.38)) < .05); G.hambre = .01; G.paso(D); assert.deepEqual([G.vidas, G.hambre], [2, 55]); assert.equal(AD.viejo('picante', 1).sube, 2250);
});
