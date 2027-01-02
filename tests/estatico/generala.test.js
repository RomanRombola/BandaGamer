// V55 · Generala: puntajes, reglas de bar, bot de siempre, planes, encargos y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'pages', 'games', 'generala.html'), 'utf8');
const { GE, BARES, CORTA, ENCARGO, GUSTO, mesaDe, partidaDe } = new Function(src.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return { GE, BARES, CORTA, ENCARGO, GUSTO, mesaDe, partidaDe };')();
const dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const P = (c, d, tiro = 2, con = false, r = '') => GE.puntos(c, [...d].map(Number), tiro, con, r);

test('clásica: los puntajes de siempre, servidas y la doble solo después de la primera', () => {
  for (const [c, d, v, s] of [['1', '11345', 2, 2], ['6', '66612', 18, 18], ['escalera', '54321', 20, 25], ['escalera', '23456', 20, 25], ['escalera', '13456', 20, 25], ['escalera', '12456', 0, 0], ['escalera', '12346', 0, 0], ['full', '33366', 30, 35], ['full', '33333', 0, 0], ['full', '33466', 0, 0], ['poker', '44441', 40, 45], ['poker', '44444', 40, 45], ['generala', '22222', 50, 60], ['generala', '22221', 0, 0]]) { assert.equal(P(c, d), v, c + d); assert.equal(P(c, d, 1), s, 'servida ' + c + d); }
  assert.equal(P('doble', '55555'), 0); assert.equal(P('doble', '55555', 2, true), 100);
  const e = GE.crear(); e.s[0].generala = 0; assert.equal(GE.vale(e, 0, 'doble', [5, 5, 5, 5, 5], 2), 0, 'tachada no cuenta'); e.s[0].generala = 50; assert.equal(GE.vale(e, 0, 'doble', [5, 5, 5, 5, 5], 2), 100);
});
test('ases comodines: completan grandes, no números; seis dados: valen los mejores cinco', () => {
  const a = (c, d) => P(c, d, 2, false, 'ases'); assert.equal(a('poker', '44411'), 40); assert.equal(a('generala', '44111'), 50); assert.equal(a('full', '33661'), 30); assert.equal(a('full', '33641'), 0); assert.equal(a('escalera', '13461'), 20); assert.equal(a('escalera', '13361'), 0); assert.equal(a('4', '44411'), 12); assert.equal(a('1', '44411'), 2);
  const s = (c, d) => P(c, d, 2, true, 'seis'); assert.equal(s('escalera', '123455'), 20); assert.equal(s('full', '333661'), 30); assert.equal(s('full', '333666'), 30); assert.equal(s('generala', '444442'), 50); assert.equal(s('6', '666666'), 30, 'cinco dados, no seis'); assert.equal(s('poker', '444412'), 40);
});
test('el pedido paga 10 una vez por ronda y no se repite; tachar y servir dan regalos hasta tres', () => {
  const az = dado(5), e = GE.crear({ r: 'pedido', caf: 1, med: 1 }); GE.pide(e, az); const vistos = [e.ped]; e.ped = 'full'; let q = GE.anotar(e, 0, 'full', [3, 3, 3, 6, 6], 1); assert.deepEqual([q.pts, q.bono, q.regalo, e.med[0], GE.total(e, 0), e.st[0].ped], [35, 10, 'med', 2, 45, 1]);
  assert.ok(!GE.pasar(e, az)); q = GE.anotar(e, 1, 'full', [1, 2, 3, 6, 6], 2); assert.deepEqual([q.pts, q.bono, q.regalo, e.caf[1]], [0, 0, 'caf', 2], 'tachar el pedido no paga'); assert.ok(GE.pasar(e, az));
  const f = GE.crear({ r: 'pedido', n: 1 }); GE.pide(f, az); const L = [f.ped]; while (f.ped) { GE.anotar(f, 0, f.ped, [1, 1, 1, 1, 1], 2); GE.pide(f, az); if (f.ped) L.push(f.ped); } assert.equal(new Set(L).size, 10); assert.ok(vistos[0]);
  const c = GE.crear({ caf: 3 }); GE.anotar(c, 0, 'full', [1, 2, 3, 4, 6], 2); assert.equal(c.caf[0], 3); const d = GE.crear(); GE.anotar(d, 0, 'full', [1, 2, 3, 4, 6], 2); assert.deepEqual(d.caf, [0, 0], 'en la clásica no hay');
});
test('el turno saltea a quien se fue y a quien ya llenó', () => {
  const e = GE.crear({ n: 3 }); e.fuera[1] = true; GE.pasar(e, Math.random); assert.equal(e.t, 2); for (const c of GE.CATS) e.s[0][c] = 0; GE.pasar(e, Math.random); assert.equal(e.t, 2); for (const c of GE.CATS) e.s[2][c] = 0; assert.ok(GE.termino(e));
});
test('el bot de siempre conserva sus números: se planta con grandes, guarda lo repetido y sacrifica en orden', () => {
  const e = GE.crear(); assert.equal(GE.viejoGuarda(e, 0, [3, 3, 3, 6, 6], 1), null); assert.deepEqual(GE.viejoGuarda(e, 0, [2, 2, 5, 5, 1], 1), [false, false, true, true, false], 'empate: la cara más alta'); assert.deepEqual(GE.viejoGuarda(e, 0, [1, 2, 3, 4, 6], 1), [false, false, false, false, false]);
  assert.equal(GE.viejoElige(e, 0, [6, 6, 6, 2, 1], 3), '6'); assert.equal(GE.viejoElige(e, 0, [5, 5, 5, 5, 5], 3), 'generala'); for (const c of ['2', '3', '4', '5', '6']) e.s[0][c] = 1; assert.equal(GE.viejoElige(e, 0, [2, 3, 3, 5, 6], 3), 'doble'); e.s[0].doble = 0; assert.equal(GE.viejoElige(e, 0, [2, 3, 3, 5, 6], 3), '1'); e.s[0]['1'] = 0; assert.equal(GE.viejoElige(e, 0, [2, 3, 3, 5, 6], 3), 'generala');
});
test('el plan: se planta con generala, busca lo que falta y sabe cuándo conviene tirar', () => {
  const e = GE.crear(); let p = GE.plan(e, 0, [4, 4, 4, 4, 4], 1, 2); assert.deepEqual([p.c, p.g], ['generala', null]); p = GE.plan(e, 0, [6, 6, 6, 6, 2], 2, 1); assert.deepEqual(p.g, [true, true, true, true, false]);
  const f = GE.crear({ cats: ['escalera'] }); p = GE.plan(f, 0, [1, 2, 3, 4, 4], 2, 1); assert.deepEqual([...p.g].sort(), [false, true, true, true, true]); assert.ok(Math.abs(p.gana - 20 / 6) < 1e-9, 'una cara de seis completa la escalera');
});
test('20 mesas: se gana seguido, no se regala, los encargos salen y las planillas cortas tienen sentido', () => {
  const az = dado(11), D = () => 1 + Math.floor(az() * 6); assert.deepEqual(BARES.map(l => l.L.length), [5, 5, 5, 5]); assert.equal(new Set(BARES.flatMap(l => l.L.map(n => n.n))).size, 20); for (const c of Object.values(CORTA)) { assert.ok(c.every(x => GE.CATS.includes(x))); assert.ok(!c.includes('doble') || c.includes('generala')); }
  for (let k = 0; k < 20; k++) {
    const L = mesaDe(k), N = 60; let g = 0; const enc = [0, 0];
    for (let n = 0; n < N; n++) {
      const e = partidaDe(k); GE.pide(e, az); let x = 0; while (!GE.termino(e)) {
        assert.ok(++x < 60); const i = e.t; let d = Array.from({ length: GE.dados(e) }, D), t = 1; for (;;) { const m = GE.bot(e, i, d, t, i ? L.err : .15, az, i ? GUSTO[L.q[i - 1]] : {}); if (m.gira != null) { assert.ok(e.med[i]-- > 0); e.st[i].med++; d[m.gira] = 7 - d[m.gira]; continue; } const h = m.cafe || m.g; if (m.cafe) { assert.ok(e.caf[i]-- > 0); e.st[i].caf++; t = 4; } else if (h) t++; if (!h) { GE.anotar(e, i, m.c, d, t); break; } assert.ok(m.cafe || t <= 3); d = d.map((v, j) => h[j] ? v : D()); }
        if (!GE.termino(e)) GE.pasar(e, az);
      }
      const T = e.s.map((_, i) => GE.total(e, i)); if (T[0] > Math.max(...T.slice(1))) { g++; L.e.forEach(([c, v], i) => { if (ENCARGO[c].ok(e.st[0], v, e)) enc[i]++; }); }
    }
    assert.ok(g / N >= .18 && g / N <= .9, `${L.n}: gana ${g / N}`); for (const i of [0, 1]) assert.ok(enc[i] >= 1, `${L.n}: el encargo ${L.e[i][0]} no salió en ${N}`);
  }
});
test('online no cambia: regla clásica, mismo estado, mismo reloj, mismos ids de paño y dado', () => {
  assert.match(src, /const r = mode === 'local' \? reglaLocal : ''/); assert.match(src, /gameId: 'generala'/); assert.match(src, /AVReloj\.SEG = 40/); assert.match(src, /AVReloj\.azar\(n \+ i\) \* 6/); assert.match(src, /selectCategory\(GE\.viejoElige\(E, currentIdx, dice, rollCount\), enviar\)/); assert.match(src, /state: \{ scores: players\.map\(p => p\.scores\), currentIdx, dice, held, rollCount \}/);
  for (const t of ["'classic': { '--felt-bg': '#064e3b'", "'casino_red': { '--felt-bg': '#7f1d1d'", "'midnight': { '--felt-bg': '#1e1b4b'", "'--dice-bg': '#ffffff'", "'--dice-bg': '#fef08a'"]) assert.ok(src.includes(t), t);
});
