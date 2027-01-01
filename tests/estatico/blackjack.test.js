// V44 · Blackjack: pagos, doblar y dividir, caras de los crupieres, favores, reglas de mesa, dificultad y de a dos, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-30.html'), 'utf8');
const BJ = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return BJ;')();
const PUERTOS = BJ.TRAMOS.flatMap(z => z.L), nivel = r => PUERTOS.findIndex(L => L.r === r);
const R = { A: 0, J: 10, Q: 11, K: 12 }, carta = s => ({ r: R[s[0]] ?? +s.match(/\d+/)[0] - 1, s: /c$/.test(s) ? 1 : 0 });
// Reparte un mazo armado: con una mano, el orden es tuya, crupier, tuya, crupier y después las que se piden ("c" al final = corazón)
const armar = (o, n, mazo) => { const G = BJ.crear({ semilla: 3, ...o }); G.zapato.push(...mazo.split(' ').map(carta).reverse()); G.apostar(n); G.correr(); return G; };
const libre = (mazo, n = 100) => armar({ libre: true, banco: 1000 }, n, mazo), fin = G => { G.correr(); return [G.fase, G.manos.map(h => h.res), G.jug[0].f]; };

test('pagos de siempre: blackjack 3 a 2, ganar, empatar, perder y pasarse', () => {
  assert.deepEqual(fin(libre('A 9 K 8')), ['pago', ['bj'], 1150]); assert.deepEqual(fin(libre('A A K K')), ['pago', ['empate'], 1000]); assert.deepEqual(fin(libre('9 A 9 K')), ['pago', ['pierde'], 900]);
  let G = libre('10 10 9 8'); G.plantarse(); assert.deepEqual(fin(G), ['pago', ['gana'], 1100]); G = libre('10 10 8 8'); G.plantarse(); assert.deepEqual(fin(G), ['pago', ['empate'], 1000]); G = libre('10 10 6 7 K'); G.pedir(); assert.deepEqual(fin(G), ['pago', ['pasada'], 900]); assert.equal(G.banca.length, 2, 'si te pasaste, el crupier no pide');
  G = libre('10 6 2 10 9 4'); G.pedir(); assert.deepEqual(fin(G), ['pago', ['gana'], 1100]); assert.equal(G.banca.length, 3, 'pide con 16'); G = libre('10 A 9 6'); G.plantarse(); G.correr(); assert.equal(G.banca.length, 2, 'se planta en 17 con as'); G = libre('A 9 K 8', 25); G.correr(); assert.equal(G.jug[0].f, 1037, 'medias fichas, para abajo');
  const a = BJ.total([{ r: 0 }, { r: 0 }, { r: 8 }]); assert.deepEqual(a, { t: 21, soft: true }); assert.equal(G.seguir(), true); assert.equal(G.apostar(5), false, 'mínimo 10'); assert.equal(G.apostar(99999), false); assert.equal(G.apostar(NaN), false);
});
test('doblar y dividir: cuestan lo mismo, hasta cuatro manos y los ases reciben una sola carta', () => {
  let G = libre('6 10 5 8 9'); assert.ok(G.doblar()); assert.equal(G.pedir(), false); assert.deepEqual(fin(G), ['pago', ['gana'], 1200]); assert.deepEqual(G.manos[0].bet, 200);
  G = libre('8 10 8 8 3 K'); assert.ok(G.dividir()); assert.equal(G.pedir(), false, 'mientras se reparte no se juega'); G.correr(); assert.deepEqual([G.manos.length, G.jug[0].f, G.hi], [2, 800, 0]); G.pedir(); G.plantarse(); G.correr(); assert.ok(G.manos.every(h => h.c.length >= 2));
  G = libre('A 10 A 8 K 5'); G.dividir(); assert.deepEqual(fin(G), ['pago', ['gana', 'pierde'], 1000]); assert.equal(G.manos[0].res, 'gana', '21 dividido paga normal');
  G = libre('8 10 8 8 8 8 8 8'); G.dividir(); G.correr(); G.dividir(); G.correr(); assert.equal(G.manos.length, 4 - 1); G.dividir(); G.correr(); assert.equal(G.manos.length, 4); assert.equal(G.puede('dividir'), false); G = armar({ libre: true, banco: 150 }, 100, '8 10 8 8'); assert.deepEqual([G.puede('dividir'), G.puede('doblar')], [false, false], 'sin fichas no se puede');
});
test('las fichas cierran en cualquier partida', () => {
  for (let s = 1; s <= 150; s++) { const G = BJ.crear({ libre: true, banco: 1000, semilla: s * 31 }); let n = 0; while (G.fin == null && G.mano < 40 && n++ < 900) { const antes = G.jug[0].f, pago = G.fase === 'apuesta'; BJ.bot(G); if (pago) { while (G.fase !== 'pago') BJ.bot(G); assert.equal(G.jug[0].f, antes + G.neto[0]); } assert.ok(Number.isInteger(G.jug[0].f) && G.jug[0].f >= 0); assert.ok(G.zapato.length > 40); } }
});
test('las caras: Nacho siempre dice la verdad, el capitán casi nunca', () => {
  const f = k => { let si = 0, n = 0; for (let s = 1; n < 400; s++) { const G = BJ.crear({ nivel: k, semilla: s * 77 }); G.apostar(20); G.correr(); if (G.fase !== 'juego') continue; const t = BJ.total(G.banca).t; if (t < 12) continue; n++; si += G.gesto === (t >= 17 ? 'bien' : 'mal'); } return si / n; };
  assert.equal(f(0), 1); assert.ok(Math.abs(f(6) - .85) < .07); assert.ok(Math.abs(f(10) - .7) < .08); assert.ok(f(15) < .17); const L = BJ.crear({ libre: true, banco: 1000, semilla: 4 }); L.apostar(50); L.correr(); assert.equal(L.gesto, '', 'en la Mesa libre no hay pistas');
});
test('favores: uno de cada uno por puerto, y cuestan la tercera estrella', () => {
  let G = armar({ nivel: 2 }, 20, '10 9 6 10 K 2'); assert.ok(G.usar('catalejo')); assert.equal(G.usar('catalejo'), false); assert.match(G.consejo()[1], /19/, 'el consejo aprovecha lo que viste'); assert.ok(G.usar('salvavidas')); G.pedir(); assert.deepEqual([G.fase, G.manos[0].c.length, G.favor], ['juego', 2, false], 'la carta que te pasaba vuelve al mazo'); assert.ok(G.usar('timon')); assert.equal(BJ.total(G.manos[0].c).t, 12); assert.equal(G.ayudas, 3); G.fin = 'gana'; G.encargo = true; assert.equal(G.estrellas(), 2);
  G = armar({ nivel: 2 }, 20, '6 10 5 7 4'); G.usar('salvavidas'); G.doblar(); G.correr(); assert.deepEqual([G.fase, G.manos[0].c.length], ['pago', 3]); assert.equal(libre('10 9 6 10').usar('timon'), false, 'en la Mesa libre no hay favores');
});
test('las ocho reglas de mesa', () => {
  let G = armar({ nivel: nivel('cinco') }, 20, '2 10 2 10 2 2 3'); G.pedir(); G.pedir(); G.pedir(); G.correr(); assert.deepEqual([G.manos[0].res, G.jug[0].f], ['cinco', 220], 'cinco cartas le ganan a 20');
  G = armar({ nivel: nivel('corazon') }, 20, '10c 10 9 8'); G.plantarse(); G.correr(); assert.equal(G.jug[0].f, 230); G = armar({ nivel: nivel('corazon') }, 20, '10 10 9 8'); G.plantarse(); G.correr(); assert.equal(G.jug[0].f, 220);
  G = armar({ nivel: nivel('vista') }, 20, '10 10 8 8'); assert.ok(G.banca.every(c => c.up)); G.plantarse(); G.correr(); assert.equal(G.manos[0].res, 'pierde', 'el empate es del crupier'); G = armar({ nivel: nivel('dos') }, 20, '10 10 10 9 9 8'); assert.deepEqual([G.manos.length, G.jug[0].f], [2, 160]);
  G = armar({ nivel: nivel('reloj') }, 20, '10 10 4 8'); G.paso(7.9); assert.equal(G.fase, 'juego'); G.paso(.2); assert.ok(G.manos[0].hecha, 'a los ocho segundos te plantás'); G = BJ.crear({ nivel: nivel('sindiez'), semilla: 2 }); assert.ok(G.zapato.every(c => c.r !== 9) && G.zapato.length === 288); G.zapato.push(...'9 K 5 5 7 6'.split(' ').map(carta).reverse()); G.apostar(20); G.correr(); G.pedir(); G.correr(); assert.equal(G.manos[0].res, 'gana', 'tu 21 gana siempre');
  G = armar({ nivel: nivel('niebla') }, 20, '10 10 6 8'); assert.ok(G.banca.every(c => !c.up)); assert.match(G.consejo()[1], /sin ver/); G = BJ.crear({ nivel: nivel('ola'), semilla: 6 }); while (G.mano < 2 || G.fase !== 'apuesta') BJ.bot(G); G.zapato.push(...'4 K 7 8'.split(' ').map(carta).reverse()); G.apostar(20); G.correr(); assert.deepEqual([G.olaya, G.manos[0].c[0].r, G.banca[0].r], [true, 12, 3]);
});
test('encargos: cada uno se puede cumplir, y las estrellas salen de ahí', () => {
  const falta = new Set(PUERTOS.map(L => L.x)); for (const x of falta) assert.ok(BJ.ENCARGO[x], x); for (let k = 0; k < 20; k++) for (let s = 1; s < 120; s++) { const G = BJ.crear({ nivel: k, semilla: s * 13 }); while (G.fin == null) BJ.bot(G, true); if (G.encargo && G.fin === 'gana') { falta.delete(G.L.x); assert.equal(G.estrellas(), 3); break; } } assert.equal(falta.size, 0, [...falta].join());
});
test('dificultad: al principio se gana casi siempre, al final cuesta, y leer la cara ayuda', () => {
  const f = (k, lee) => { let g = 0; for (let s = 1; s <= 500; s++) { const G = BJ.crear({ nivel: k, semilla: s * 7919 }); let n = 0; while (G.fin == null && n++ < 2000) BJ.bot(G, lee); assert.ok(G.fin, 'termina'); g += G.fin === 'gana'; } return g / 500; }, v = PUERTOS.map((_, k) => f(k, true)); assert.ok(v[0] > .82 && v[1] > .72, String(v)); assert.ok(v.every(x => x > .4), String(v)); assert.ok(v[19] < v[0] - .2); let a = 0, b = 0; for (const k of [0, 2, 4, 19]) { a += f(k, false); b += v[k]; } assert.ok(b > a + .1, `${a} ${b}`);
});
test('de a dos: apuestas por turno, cada uno con su mano y sus fichas', () => {
  const G = BJ.crear({ duo: true, semilla: 5 }); assert.ok(G.apostar(50)); assert.deepEqual([G.fase, G.turno], ['apuesta', 1]); G.zapato.push(...'10 9 10 9 7 8'.split(' ').map(carta).reverse()); G.apostar(20); G.correr(); assert.deepEqual(G.manos.map(h => [h.j, h.bet]), [[0, 50], [1, 20]]); G.plantarse(); G.correr(); assert.equal(G.hi, 1); G.plantarse(); G.correr(); assert.deepEqual(G.jug.map(j => j.f), [250, 180]); G.jug[1].f = 0; G.seguir(); G.apostar(50); G.correr(); assert.equal(G.manos.length, 1, 'sin fichas mira'); let n = 0; while (G.fin == null && n++ < 400) BJ.bot(G); assert.ok(G.fin === 0 || G.fin === 'empate' || G.fin === 1);
});
