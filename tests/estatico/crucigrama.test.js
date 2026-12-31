// V41 · Crucigrama: palabras y pistas, cruces válidos, titular escondido, edición del día, ayudas y guardado, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-29.html'), 'utf8');
const CR = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return CR;')();
const jugar = G => { let n = 0; while (!G.fin && n++ < 900) CR.bot(G); return G; };
const revisar = (G, x, que) => {
  assert.ok(G.P.length >= x.q - 1 && G.P.length <= x.q, `${que}: ${G.P.length} palabras de ${x.q}`); assert.ok(G.W <= x.m && G.H <= x.m, que + ': tamaño'); assert.equal(new Set(G.P.map(p => p.w)).size, G.P.length, que + ': sin repetidas');
  // toda tira de dos o más letras es una palabra puesta, con su pista: no quedan letras pegadas sin sentido
  const tiras = []; for (const v of [false, true]) for (let a = 0; a < (v ? G.W : G.H); a++) { let s = '', i0 = -1; for (let b = 0; b <= (v ? G.H : G.W); b++) { const i = v ? b * G.W + a : a * G.W + b, c = b < (v ? G.H : G.W) ? G.sol[i] : ''; if (c) { if (!s) i0 = i; s += c; } else { if (s.length > 1) tiras.push(`${i0}${v}${s}`); s = ''; } } }
  assert.deepEqual(tiras.sort(), G.P.map(p => `${p.cel[0]}${p.v}${p.w}`).sort(), que + ': cruces');
  const v = new Set([0]), l = [0]; while (l.length) { const a = l.pop(); G.P.forEach((p, k) => { if (!v.has(k) && p.cel.some(i => G.P[a].cel.includes(i))) { v.add(k); l.push(k); } }); } assert.equal(v.size, G.P.length, que + ': una sola pieza'); assert.ok(G.P.every(p => p.p && p.num === G.nums[p.cel[0]]));
};

test('palabras y pistas', () => {
  const todas = Object.values(CR.TODO).flat(); assert.ok(todas.length >= 540); assert.equal(new Set(todas).size, todas.length, 'ninguna repetida'); assert.deepEqual(Object.keys(CR.TODO), ['general', 'cocina', 'mundo', 'ciencia', 'cultura']);
  for (const w of todas) { const p = CR.PISTA[w]; assert.match(w, /^[A-ZÑ]{3,10}$/); assert.ok(p && p.length <= 64 && !/[<>|{}]/.test(p), w); assert.ok(!CR.norm(p).split(/[^A-ZÑ]+/).some(q => q === w || q === w + 'S' || q === w + 'ES'), `la pista de ${w} la dice`); }
  const X = CR.ZONAS.flatMap(z => z.paginas); assert.equal(X.length, 20); assert.equal(new Set(X.map(x => x.s)).size, 20); for (const x of X) { assert.match(x.s, /^[A-ZÑ]{5,8}$/); assert.equal(x.t.split('{}').length, 2); } assert.ok(CR.OCULTAS.every(s => /^[A-ZÑ]{5,8}$/.test(s)));
});

test('las 20 páginas, el Clásico y el del día se arman bien y se terminan', () => {
  CR.ZONAS.forEach((Z, zona) => Z.paginas.forEach((x, n) => { for (let s = 1; s <= 8; s++) { const G = CR.crear({ zona, n, semilla: s * 131 }), que = `página ${zona * 5 + n + 1}, semilla ${s}`; revisar(G, x, que); assert.equal(G.oculta, x.s, que + ': titular'); assert.equal(new Set(G.sec).size, x.s.length); assert.ok(G.P.every(p => CR.TODO[Z.b].includes(p.w) && p.w !== x.s), que + ': de su sección'); jugar(G); assert.deepEqual([G.fin, G.estrellas()], ['gana', 3], que); } }));
  for (let s = 1; s <= 12; s++) { const G = CR.crear({ clasico: 1, semilla: s * 77 }); revisar(G, CR.CLASICO, 'clásico'); assert.equal(G.sec.length, 0); assert.equal(jugar(G).fin, 'gana'); }
  for (let d = 0; d < 28; d++) { const semilla = 20270101 + d, G = CR.crear({ dia: 1, semilla }); revisar(G, { q: 12, m: 11 }, 'día ' + semilla); assert.ok(CR.OCULTAS.includes(G.oculta)); assert.deepEqual(G.exportar(), CR.crear({ dia: 1, semilla }).exportar(), 'igual para todos'); }
});

test('las palabras que ya salieron tardan en volver', () => {
  const a = CR.crear({ zona: 1, n: 0, semilla: 3 }).P.map(p => p.w), b = CR.crear({ zona: 1, n: 0, semilla: 4, evita: a }).P.map(p => p.w); assert.equal(b.filter(w => a.includes(w)).length, 0);
});

test('escribir, borrar, moverse y ayudas', () => {
  const G = CR.crear({ zona: 0, n: 1, semilla: 5 }), p = G.P[0]; G.ir(0); assert.equal(G.sel, p.cel[0]); assert.equal(G.escribir('1'), false); G.escribir(p.w[0].toLowerCase()); assert.deepEqual([G.C[p.cel[0]], G.sel], [p.w[0], p.cel[1]]); G.borrar(); assert.deepEqual([G.C[p.cel[0]], G.sel], ['', p.cel[0]], 'con la casilla vacía borra la anterior');
  const cruce = p.cel.find(i => G.en(i).length > 1); G.tocar(cruce); const k = G.k; G.tocar(cruce); assert.notEqual(G.k, k, 'tocar otra vez cambia de sentido'); assert.equal(G.tocar(G.sol.indexOf('')), false, 'lo negro no se toca'); const libre = p.cel.find(i => G.en(i).length < 2); G.tocar(libre); assert.equal(G.girar(), false);
  G.ir(0); for (const c of p.w) G.escribir(c); assert.equal(G.lista[0], true); assert.notEqual(G.k, 0, 'pasa a la siguiente'); G.tocar(p.cel[0]); G.k = 0; G.sel = p.cel[0]; G.escribir(p.w[0] === 'A' ? 'B' : 'A'); assert.equal(G.C[p.cel[0]], p.w[0], 'lo impreso no se pisa'); G.k = 0; G.sel = p.cel[1]; assert.equal(G.borrar(), false);
  const H = CR.crear({ zona: 2, n: 0, semilla: 2 }), q = H.P[0]; H.ir(0); H.escribir(q.w[0] === 'X' ? 'Z' : 'X'); assert.equal(H.revisar(), 1); assert.deepEqual([H.t, H.ayudas, H.rev[q.cel[0]]], [10, 0, true]); H.tocar(q.cel[0]); H.k = 0; assert.ok(H.letra()); assert.deepEqual([H.t, H.ayudas, H.C[q.cel[0]], H.dada[q.cel[0]]], [30, 1, q.w[0], true]); assert.ok(H.palabra()); assert.deepEqual([H.t, H.ayudas, H.lista[0]], [90, 2, true]); H.ir(0); assert.equal(H.palabra(), false); H.otra(1); H.escribir(H.sol[H.sel] === 'X' ? 'Z' : 'X'); jugar(H); assert.equal(H.estrellas(), 2, 'pedir ayuda cuesta una estrella');
  const L = CR.crear({ zona: 0, n: 0, semilla: 9 }); L.C = L.sol.map((c, i) => c && (i === L.P[0].cel[0] ? '' : c)); L.ir(0, L.P[0].cel[0]); L.escribir(L.P[0].w[0] === 'X' ? 'Z' : 'X'); assert.ok(L.ev.some(e => e.k === 'llena')); assert.equal(L.fin, null);
});

test('guardar y seguir, sin confiar en datos rotos', () => {
  const G = CR.crear({ dia: 1, semilla: 20270101 }); for (let i = 0; i < 25; i++) CR.bot(G); G.letra(); const d = JSON.parse(JSON.stringify({ h: G.exportar(), C: G.C, dada: G.dada, t: 44, ayudas: G.ayudas })), H = CR.crear({ dia: 1, hoja: CR.valida(d.h) }); assert.ok(H.volver(d)); assert.deepEqual([H.C, H.lista, H.oculta, H.t, H.ayudas], [G.C, G.lista, G.oculta, 44, 1]); jugar(H); assert.equal(H.fin, 'gana');
  for (const mal of [null, {}, { P: [] }, { P: [['<b>', 0, 0, 0], ['SOL', 0, 0, 1]] }, { P: [['SOL', 0, 0, 0], ['MAR', 0, 0, 1]] }, { P: [['SOL', -1, 0, 0], ['SAL', 0, 0, 1]] }, { P: 'x' }, { P: [1, 2] }]) assert.equal(CR.valida(mal), null); assert.equal(H.volver({ C: [1] }), false);
});
