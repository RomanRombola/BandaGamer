// V42 · Cinco Letras: diccionario, marcas, encargos (uno, cadena, dos moldes y tipos gastados), pista, palabra del día y guardado, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-9.html'), 'utf8');
const IM = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return IM;')();
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647, pone = (G, w) => { while (G.cur) G.borrar(); for (const c of w) G.escribir(c); return G.enviar(); };

test('diccionario y encargos', () => {
  assert.ok(IM.VALE.size > 10000); assert.ok([...IM.VALE].every(w => /^[a-zñ]{5}$/.test(w))); assert.ok(IM.SOL.length > 850 && new Set(IM.SOL).size === IM.SOL.length); assert.ok(IM.SOL.every(IM.vale)); for (const w of ['pibes', 'tenes', 'mirar', 'choma', 'ñandu', 'ñoqui']) assert.ok(IM.vale(w), w); for (const w of ['aaaaa', 'nandu', 'perr', '']) assert.ok(!IM.vale(w), w);
  assert.match(html, /Copyright \(c\) 2016 Zeke Sikelianos, licencia MIT/, 'el aviso de la lista se conserva'); const E = IM.ZONAS.flatMap(z => z.enc); assert.equal(E.length, 20);
  for (const Z of IM.ZONAS) for (const e of Z.enc) { const m = e.m || Z.m; assert.equal(e.t.split('{}').length - 1, e.h.length, e.t); assert.equal(e.h.length, { uno: 1, cadena: 3, dos: 2 }[m]); assert.ok(e.p < e.f); for (const h of e.h) { assert.ok(h.length >= 3 && new Set(h).size === h.length); assert.ok(h.every(IM.vale), h.join()); } }
});
test('las marcas cuentan bien las letras repetidas', () => {
  for (const [g, w, r] of [['perro', 'perla', [2, 2, 2, 0, 0]], ['arroz', 'carta', [1, 0, 2, 0, 0]], ['casas', 'sacos', [1, 2, 1, 0, 2]], ['ganas', 'manga', [1, 2, 2, 1, 0]], ['queso', 'queso', [2, 2, 2, 2, 2]], ['señal', 'senda', [2, 2, 0, 1, 0]]]) assert.deepEqual(IM.marcas(g, w), r, `${g} contra ${w}`);
});
test('escribir, rechazar sin gastar hoja, ganar y perder', () => {
  const G = IM.crear({ libre: 1, pal: ['queso'] }); assert.equal(G.escribir('1'), false); G.escribir('Á'); assert.equal(G.cur, 'a', 'las tildes no cuentan'); assert.equal(G.enviar(), 'faltan'); assert.equal(pone(G, 'qqqqq'), 'no'); assert.equal(G.usadas, 0); assert.equal(pone(G, 'perro'), 'ok'); assert.equal(pone(G, 'perro'), 'repe'); assert.deepEqual([G.usadas, G.T[0].length, G.tecla('e', 0), G.tecla('o', 0), G.tecla('r', 0), G.tecla('z', 0)], [1, 1, 1, 2, 0, null]); assert.equal(G.pista(), null, 'en Libre no hay pistas');
  assert.equal(pone(G, 'queso'), 'ok'); assert.equal(G.fin, 'gana'); assert.equal(G.escribir('a'), false); const H = IM.crear({ dia: 1000 }), mal = IM.SOL.filter(w => w !== H.pal[0]).slice(0, 6); mal.forEach(w => pone(H, w)); assert.deepEqual([H.fin, H.estrellas()], ['pierde', 0]);
});
test('cadena, dos moldes y tipos gastados', () => {
  const C = IM.crear({ zona: 1, n: 0, semilla: 4 }); assert.equal(C.pal.length, 3); pone(C, C.pal[0]); assert.deepEqual([C.k, C.usadas, C.T[1].length, C.T[1][0].regalo, C.T[1][0].w], [1, 1, 1, true, C.pal[0]], 'la anterior queda impresa y no gasta hoja'); pone(C, C.pal[1]); pone(C, C.pal[2]); assert.deepEqual([C.fin, C.usadas, C.estrellas()], ['gana', 3, 3]);
  const D = IM.crear({ zona: 2, n: 1, semilla: 4 }); pone(D, D.pal[1]); assert.deepEqual([D.lista, D.T.map(t => t.length)], [[false, true], [1, 1]]); pone(D, 'mundo'); assert.deepEqual(D.T.map(t => t.length), [2, 1], 'la lista ya no recibe líneas'); pone(D, D.pal[0]); assert.equal(D.fin, 'gana');
  const N = IM.crear({ zona: 3, n: 0, semilla: 4 }); pone(N, 'mundo'); pone(N, 'cielo'); for (const q of N.T[0]) { assert.equal(q.r.filter(v => v === -1).length, 1); const e = IM.marcas(q.w, N.pal[0]); assert.ok(q.r.every((v, i) => v === -1 || v === e[i])); } const i = N.T[0][0].r.indexOf(-1), c = 'mundo'[i]; if (!'cielo'.includes(c)) assert.equal(N.tecla(c, 0), null, 'la mancha no pinta el teclado'); pone(N, N.pal[0]); assert.ok(N.T[0][2].r.every(v => v === 2)); assert.equal(N.fin, 'gana');
});
test('la pista da hasta dos letras por palabra y cuesta una estrella', () => {
  const G = IM.crear({ zona: 0, n: 0, semilla: 3 }), a = G.pista(), b = G.pista(); assert.notEqual(a.i, b.i); assert.equal(G.pista(), null); assert.equal(G.ayudas, 2); assert.equal(G.tecla(G.pal[0][a.i], 0), 2); pone(G, G.pal[0]); assert.equal(G.estrellas(), 2);
});
test('los 20 encargos se pueden terminar sin mirar la frase, y cada tirada cambia', () => {
  const r = azar(777); IM.ZONAS.forEach((Z, zona) => Z.enc.forEach((x, n) => { let g = 0, p = 0; for (let s = 1; s <= 25; s++) { const G = IM.crear({ zona, n, semilla: s * 77 }); assert.equal(new Set(G.pal).size, G.pal.length); while (!G.fin) assert.ok(IM.bot(G, r)); g += G.fin === 'gana'; p += G.fin === 'gana' && G.usadas <= x.p; } assert.ok(g >= 21, `encargo ${zona * 5 + n + 1}: ${g} de 25`); assert.ok(p >= 8, `estrella del encargo ${zona * 5 + n + 1}: ${p} de 25`); }));
  const a = IM.crear({ zona: 0, n: 0, semilla: 1 }).pal; assert.notDeepEqual(IM.crear({ zona: 0, n: 0, semilla: 1, evita: a }).pal, a);
});
test('palabra del día igual para todos, y guardado sin confiar en datos rotos', () => {
  const v = new Set(); for (let d = 1000; d < 1100; d++) { assert.equal(IM.delDia(d), IM.crear({ dia: d }).pal[0]); v.add(IM.delDia(d)); } assert.ok(v.size > 85, 'casi no se repiten: ' + v.size);
  const G = IM.crear({ zona: 3, n: 2, semilla: 9 }); pone(G, 'mundo'); pone(G, G.pal[0]); G.pista(); G.escribir('q'); const d = JSON.parse(JSON.stringify(G.exportar())), o = { zona: 3, n: 2 }; assert.ok(IM.valida(o, d)); const H = IM.crear({ ...o, pal: d.pal, semilla: d.s }); assert.ok(H.volver(d)); assert.deepEqual([H.T, H.k, H.cur, H.ayudas, H.dadas, H.usadas], [G.T, G.k, 'q', 1, G.dadas, G.usadas]);
  for (const mal of [null, {}, { pal: ['queso'] }, { pal: ['<b>xx', 'gnomo', 'banda'] }, { pal: 'x' }]) assert.equal(IM.valida(o, mal), false); assert.equal(IM.crear({ libre: 1 }).volver({ log: ['zzzzz'] }), false); assert.equal(IM.crear({ libre: 1 }).volver({ log: [5] }), false);
});
