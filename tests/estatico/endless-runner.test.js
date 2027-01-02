// V51 · Endless Runner: páginas, tramos, los tres cuerpos, la Masa y los tres modos de siempre, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-5.html'), 'utf8');
const ER = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return ER;')();
const N = ER.NIV, D = 1 / 60, VIEJO = { v0: [400, 620, 500], est: [[80, 790, 1], [60, 830, 1.25], [40, 865, 1.5], [20, 895, 2], [-1, 925, 3]] };
// Un camino a medida: las filas van de arriba para abajo y la última es el suelo
const camino = (mapa, o = {}) => { const G = ER.crear({ nivel: 0 }), F = mapa.split('/'), g = F.pop(); G.M.col = []; G.M.tr = []; for (const c of g) G.M.col.push({ g: c, o: [] }); F.reverse().forEach((f, r) => [...f].forEach((c, i) => { if (c !== '.') G.M.col[i].o.push({ k: c, r, c: i, x: (i + .5) * 40, id: 5000 + r * 100 + i }); })); G.M.fin = g.length * 40 - 400; Object.assign(G.S, { x: 60, h: 0, ...o }); return G; };
const correr = (G, s, m = () => ({})) => { const ev = []; for (let t = 0; t < s && !G.S.fin; t += D) { G.paso(D, m(G, t)); ev.push(...G.ev.splice(0)); } return ev; }, hay = (ev, k, f = () => true) => ev.some(e => e.k === k && f(e)), S = '#'.repeat(40);
const juega = (k, o) => { const G = ER.crear({ nivel: k }), B = { ...o }; while (!G.S.fin && G.S.t < 200) { G.paso(D, ER.bot(G, B, D)); G.ev.length = 0; } return G; };

test('20 páginas: cada quinta es la Masa, los tramos existen y hay lo que pide el encargo', () => {
  assert.equal(N.length, 20); assert.equal(new Set(N.map(L => L.n)).size, 20);
  for (const k in ER.TRAMOS) { const F = ER.TRAMOS[k].split('/'); assert.equal(new Set(F.map(f => f.length)).size, 1, k); }
  N.forEach((L, i) => { assert.equal(!!L.j, i % 5 === 4, L.n); for (const t of L.t.split(' ')) assert.ok(ER.TRAMOS[t], `${L.n}: ${t}`); if (L.u) assert.ok(L.t.split(' ').includes(L.u), L.n); assert.ok(['fruta', 'factura', 'rompe', 'pisa', 'sano', 'liviano', 'pesado'].includes(L.e[0]), L.n); if (L.j) return;
    const o = ER.crear({ nivel: i }).M.col.flatMap(c => c.o); assert.equal(o.filter(q => 'PQ'.includes(q.k)).length, 3, L.n + ': 3 panes'); const k = { fruta: 'o', factura: 'm', pisa: 'bwd' }[L.e[0]]; if (k) assert.ok(o.filter(q => k.includes(q.k)).length >= L.e[1], L.n); });
  assert.deepEqual(ER.crear({ nivel: 6 }).M.col, ER.crear({ nivel: 6 }).M.col, 'la página es siempre la misma');
});
test('los tres cuerpos: doble salto, planeo y uno solo estando pesado', () => {
  assert.deepEqual([10, 50, 90].map(ER.tipo), [0, 1, 2]);
  const sube = (peso, saltos) => { const G = camino(S, { peso }); let max = 0, n = 0, p = -1; correr(G, 4, (G, t) => { max = Math.max(max, G.S.h); const pide = n < saltos && t - p > .3; if (pide) { n++; p = t; } return { salta: pide, tiene: true }; }); return max; };
  const aire = peso => { const G = camino(S, { peso }); let t = 0; correr(G, 4, (G, q) => { if (!G.S.suelo) t += D; return { salta: q === 0, tiene: true }; }); return t; };
  assert.ok(sube(50, 2) > sube(50, 1) + 20, 'justo: el segundo suma'); assert.equal(sube(90, 2), sube(90, 1), 'pesado: uno solo'); assert.ok(sube(10, 3) > sube(50, 3) + 20, 'liviano: triple y más alto'); assert.ok(aire(10) > aire(90) + .15, 'liviano planea');
});
test('la fruta baja el peso, la factura lo sube, y cambiar de cuerpo avisa', () => {
  const fila = k => '.'.repeat(4) + k.repeat(10) + '.'.repeat(26) + '/' + S; let G = camino(fila('o'), { peso: 50 }), ev = correr(G, 2.5); assert.ok(G.S.fruta >= 8); assert.ok(G.S.peso < 34); assert.ok(hay(ev, 'cuerpo', e => e.b === 0)); G = camino(fila('m'), { peso: 50 }); ev = correr(G, 2.5); assert.ok(G.S.factura >= 8); assert.ok(G.S.peso > 66); assert.ok(hay(ev, 'cuerpo', e => e.b === 2));
});
test('cajones: pesado los rompe, si no lastiman; lo duro lastima siempre y abajo del cartel se pasa agachado', () => {
  const con = (k, r, peso, m) => { const f = '.'.repeat(9) + k + '.'.repeat(30), G = camino([...(r ? [f, '.'.repeat(40)] : [f]), S].join('/'), { peso }); return [G, correr(G, 2.5, m)]; };
  let [G, ev] = con('C', 0, 90); assert.ok(hay(ev, 'rompe')); assert.deepEqual([G.S.rompe, G.S.golpes], [1, 0]); [G, ev] = con('C', 0, 50); assert.ok(hay(ev, 'golpe', e => e.que === 'cajon')); assert.equal(G.S.vidas, 2); [G] = con('X', 0, 90); assert.equal(G.S.golpes, 1); [G] = con('v', 1, 50); assert.equal(G.S.golpes, 1); [G] = con('v', 1, 50, () => ({ baja: true })); assert.equal(G.S.golpes, 0);
});
test('pisar un bicho rebota y cuenta; de costado lastima; la cama elástica tira para arriba', () => {
  const f = k => '.'.repeat(9) + k + '.'.repeat(30) + '/' + S; let G = camino(f('b')); correr(G, 2); assert.equal(G.S.golpes, 1); let ok = 0; for (let x = 10; x < 300 && !ok; x += 10) { G = camino(f('b')); const ev = correr(G, 2.5, (G, t) => ({ salta: Math.abs(G.S.x - x) < 3 && G.S.suelo, tiene: false, baja: !G.S.suelo && G.S.vh < 0 })); if (G.S.pisa === 1 && !G.S.golpes && hay(ev, 'pisa')) ok = 1; } assert.ok(ok, 'se puede pisar');
  G = camino(f('r')); let max = 0; const ev = correr(G, 2, G => { max = Math.max(max, G.S.h); return {}; }); assert.ok(hay(ev, 'rebota')); assert.ok(max > 120);
});
test('el pozo cuesta una vida y el globo devuelve; las tablas flojas solo se hunden estando pesado', () => {
  const p = c => '#'.repeat(8) + c.repeat(4) + '#'.repeat(28); let G = camino(p('.')), ev = correr(G, 3); assert.ok(hay(ev, 'golpe', e => e.que === 'pozo')); assert.equal(G.S.vidas, 2); assert.ok(G.S.x > 480, 'sigue del otro lado'); assert.ok(!G.S.fin); G = camino(p('~'), { peso: 40 }); correr(G, 3); assert.equal(G.S.golpes, 0); G = camino('#'.repeat(8) + '~'.repeat(8) + '#'.repeat(24), { peso: 95 }); ev = correr(G, 4); assert.ok(hay(ev, 'hunde'));
  G = camino('.'.repeat(9) + 'X' + '.'.repeat(30) + '/' + S, { vidas: 1 }); correr(G, 3); assert.deepEqual([G.S.fin, G.estrellas()], ['pierde', 0]);
});
test('los modos de siempre conservan sus números', () => {
  assert.deepEqual(Object.keys(ER.MODOS).sort(), ['default', 'sprint', 'turbo']); const a = ER.viejo('default', 1), b = ER.viejo('turbo', 1), c = ER.viejo('sprint', 1); assert.ok(b.speed > a.speed); assert.equal(c.timeLeft, 60); assert.equal(a.weight, 100); assert.equal(ER.ESTADOS[0].dbl, false); assert.ok(ER.ESTADOS.at(-1).dbl);
  assert.deepEqual([ER.MODOS.default.v0, ER.MODOS.turbo.v0, ER.MODOS.sprint.v0], VIEJO.v0); assert.deepEqual(ER.ESTADOS.map(e => [e.w, e.jump, e.mult]), VIEJO.est);
  const solo = ER.viejo('default', 3); while (!solo.fin && solo.elapsed < 60) solo.paso(D, {}); assert.equal(solo.fin, 'pierde', 'sin tocar nada se pierde'); let mejor = 0; for (let s = 1; s < 7; s++) { const G = ER.viejo('sprint', s), B = {}; while (!G.fin) { G.paso(D, ER.botViejo(G, B)); G.ev.length = 0; } mejor = Math.max(mejor, G.score); assert.ok(G.elapsed < 61); } assert.ok(mejor > 1500);
});
test('jugando bien se terminan las 20 con sus tres estrellas, y jugar mal cuesta', () => {
  let mal = 0, eb = 0, em = 0; for (let k = 0; k < 20; k++) { let w = 0, tres = 0; for (let s = 1; s < 4; s++) { const A = juega(k, { semilla: s, cada: [.1, .12, .08][s - 1] }); w += A.S.fin === 'gana'; eb += A.estrellas(); tres += A.estrellas() === 3; assert.ok(A.S.t > 20 && A.S.t < 120, N[k].n); const M = juega(k, { semilla: s, cada: .24, err: .3 }); mal += M.S.fin === 'gana'; em += M.estrellas(); } assert.ok(w >= 2, `${N[k].n}: ${w}/3`); assert.ok(tres, N[k].n + ': tres estrellas'); } assert.ok(mal < 50, `mal ${mal}/60`); assert.ok(eb > em + 25, `${eb} contra ${em}`);
});
