// V47 · Ratón a la Fuga: los 20 golpes se terminan sin que la agarren, oído, vista, escondites, trampas, trueno, luz, Noche larga y el Clásico de siempre, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-25.html'), 'utf8');
const RF = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return RF;')();
const hay = (g, e) => g.ev.some(x => x.e === e), C = RF.C, i = (x, y) => y * C + x, pasos = (g, s) => { for (let k = 0; k < s * 60; k++) g.paso(1 / 60); };
// Una habitación vacía, con lo que uno quiera adentro
const sala = (gatos = [], ev) => { const g = RF.crear({ nivel: 0 }); g.L = { ...g.L, ev }; g.M = { ...g.M, B: [], muro: new Uint8Array(RF.N), piso: new Array(RF.N).fill(''), queso: i(5, 0), ol: [i(0, 0), i(1, 0), i(2, 0)] }; g.cerca.clear(); g.armadas.clear(); g.ev = []; g.g = gatos.map((q, j) => ({ k: 'p', j, casa: q.i, a: q.i, p: 0, dur: 0, d: 0, n: 1, sos: 0, esp: 99, pierde: 0, est: q.k === 'd' ? 'duerme' : 'ronda', ruta: [q.i, q.i], dirs: [0, 1, 2, 3], ...q })); return g; };
const pone = (g, k) => { g.r.i = g.r.a = k; }, anda = (g, d, c) => { assert.ok(g.mover(d, c)); pasos(g, .3); };

test('20 golpes con 20 quesos distintos y todos se terminan sin que la agarren, con las tres aceitunas', () => {
  assert.deepEqual([RF.ZONAS.length, RF.TODOS.length], [4, 20]); assert.equal(new Set(RF.TODOS.map(L => L.q[0])).size, 20); assert.equal(new Set(RF.TODOS.map(L => L.n)).size, 20);
  RF.TODOS.forEach((L, k) => { const M = RF.armar(L, L.s), D = RF.mapa(M, RF.SAL); assert.equal(M.gatos.length, L.g.length); for (let q = 0; q < RF.N; q++) if (!M.muro[q]) assert.ok(D[q] >= 0, `${L.n}: casilla ${q} aislada`); const g = RF.jugar(RF.crear({ nivel: k }), {}, 70); assert.deepEqual([g.fin, g.golpes, g.olivas, g.estrellas()], ['gana', 0, 3, 3], `${k + 1} ${L.n}`); });
});
test('la Noche larga usa habitaciones revisadas, de menor a mayor, y no repite dos seguidas', () => {
  for (const [k, s] of RF.LARGA.filter((_, j) => j % 4 === 0)) { const g = RF.jugar(RF.crear({ nivel: k, s }), {}, 70); assert.deepEqual([g.fin, g.golpes], ['gana', 0], `${k}/${s}`); } const g = RF.crear({ larga: 7 }); assert.ok(g.orden.slice(0, 3).every(o => o[0] < 5) && g.orden.slice(9).every(o => o[0] >= 15)); for (let j = 1; j < 400; j++) assert.notDeepEqual(g.orden[j], g.orden[j - 1]); RF.jugar(g, { hasta: 4 }, 150); assert.equal(g.quesos, 4); assert.equal(g.fin, null);
});
test('oído: en puntas de pie no escuchan, corriendo sí; la tabla cruje y la alfombra calla', () => {
  const con = (piso, c, lejos = 2) => { const g = sala([{ k: 'd', i: i(5, 10 - lejos) }]); pone(g, i(4, 10)); g.M.piso[i(5, 10)] = piso; anda(g, 1, c); return g.g[0].est; }; assert.equal(con('', false), 'duerme'); assert.notEqual(con('', true), 'duerme'); assert.equal(con('', true, 5), 'duerme', 'de lejos no llega'); assert.notEqual(con('c', false), 'duerme'); assert.equal(con('a', true), 'duerme'); const t1 = RF.PUNTAS, t2 = RF.CORRE; assert.ok(t2 < .195 && t1 > .195, 'corriendo gana al gato, caminando no');
});
test('vista: ve para adelante, los muebles tapan, y debajo del repasador no la ven', () => {
  const ver = (x, y, arma) => { const g = sala([{ i: i(5, 5), d: 2 }]); if (arma) arma(g); pone(g, i(x, y)); pasos(g, .6); return g.g[0].est; }; assert.equal(ver(5, 8), 'corre'); assert.equal(ver(5, 2), 'ronda', 'de espaldas'); assert.equal(ver(5, 10), 'ronda', 'más lejos que su vista'); assert.equal(ver(5, 8, g => { g.M.muro[i(5, 7)] = 1; }), 'ronda'); assert.equal(ver(5, 8, g => { g.M.piso[i(5, 8)] = 'm'; }), 'ronda');
  const g = sala([{ i: i(5, 5), d: 2 }]); pone(g, i(5, 8)); pasos(g, .2); assert.ok(g.g[0].est === 'ronda' && g.g[0].sos > 0, 'avisa antes de correr'); pasos(g, 2); assert.deepEqual([g.por, g.vidas, g.golpes], ['gato', 2, 1]); pasos(g, 1.3); assert.deepEqual([g.r.i, g.fase, g.g[0].est], [RF.SAL, 'juega', 'ronda']);
});
test('tapita: distrae, desarma trampas y son tres; la trampa pisada atrapa', () => {
  let g = sala([{ k: 'd', i: i(8, 6) }]); pone(g, i(5, 10)); g.r.d = 0; assert.equal(g.caida(), i(5, 5)); assert.ok(g.tirar()); assert.equal(g.tirar(), false, 'de a una'); pasos(g, .8); assert.deepEqual([g.g[0].est, g.g[0].meta], ['busca', i(5, 5)]); g = sala(); pone(g, i(5, 10)); g.armadas.add(i(5, 8)); g.r.d = 0; g.tirar(); pasos(g, .6); assert.equal(g.armadas.size, 0); g.tirar(); pasos(g, .6); g.tirar(); pasos(g, .6); assert.deepEqual([g.tapitas, g.tirar()], [0, false]); g = sala(); pone(g, i(5, 10)); g.armadas.add(i(5, 9)); anda(g, 0); assert.equal(g.por, 'trampa');
});
test('aspiradora, trueno y luz', () => {
  let g = sala([{ k: 'r', i: i(5, 8) }, { k: 'd', i: i(3, 10) }]); pone(g, i(4, 10)); anda(g, 1, true); assert.equal(g.g[1].est, 'duerme', 'la aspiradora tapa el ruido'); pone(g, i(5, 8)); pasos(g, .1); assert.equal(g.por, 'aspiradora'); g = sala([{ k: 'd', i: i(5, 8) }], 'trueno'); g.t = 5.4; pone(g, i(4, 10)); anda(g, 1, true); assert.equal(g.g[0].est, 'duerme'); g = sala([{ i: i(5, 5), d: 2 }], 'luz'); g.t = 6; pone(g, i(5, 8)); pasos(g, 1); assert.equal(g.g[0].est, 'ronda', 'a oscuras ve poco'); assert.equal(g.alcance(g.g[0]), 2);
});
test('agarrar el queso despierta a la casa; si la agarran no lo pierde, y se gana volviendo', () => {
  const g = sala([{ k: 'd', i: i(0, 7) }]); pone(g, i(5, 1)); anda(g, 0); assert.ok(g.tiene && g.g[0].est === 'ronda'); g.g[0].esp = 99; g.g[0].i = g.g[0].a = g.r.i; pasos(g, 1.4); assert.deepEqual([g.vidas, g.tiene, g.r.i], [2, true, RF.SAL]); g.g = []; anda(g, 0); anda(g, 2); assert.deepEqual([g.fin, g.estrellas()], ['gana', 1]); const p = sala(); p.vidas = 1; p.armadas.add(i(5, 12)); anda(p, 0); pasos(p, 1.4); assert.deepEqual([p.fin, p.estrellas()], ['pierde', 0]);
});
test('el Clásico conserva laberintos, puntos, tiempos y velocidades', () => {
  const g = RF.clasico({ rnd: () => .5 }); assert.deepEqual([g.vidas, g.num, g.T.length, g.T[0].length, g.quedan], [3, 1, 30, 28, g.T.flat().filter(c => c === '.' || c === 'o').length]); pasos(g, 2.3); assert.equal(g.fase, 'juega'); const x = g.r.x; g.paso(.1); assert.ok(Math.abs(x - g.r.x - .72) < .03, '9 casillas por segundo al 80 %'); pasos(g, .5); assert.ok(g.puntos % 10 === 0 && g.puntos > 0);
  g.g.forEach(q => { q.est = 'activo'; }); g.r.x = g.r.tx = 2; g.r.y = g.r.ty = 3; g.r.dir = { x: -1, y: 0 }; g.r.tx = 1; g.quiere = g.r.dir; g.girar(3); const a = g.puntos; g.paso(.16); assert.ok(g.susto > 5.8 && g.g.every(q => q.miedo) && g.puntos - a >= 50); const b = g.puntos; g.g[1].x = g.r.x; g.g[1].y = g.r.y; g.paso(1 / 60); assert.ok(g.puntos - b >= 200 && g.g[1].est === 'ojos'); g.hielo = 0; g.susto = 0; g.g[0].miedo = false; g.g[0].x = g.r.x; g.g[0].y = g.r.y; g.paso(1 / 60); assert.equal(g.fase, 'cae'); pasos(g, 2.1); assert.equal(g.vidas, 2); g.puntos = 9990; g.girar(1); pasos(g, 3); assert.equal(g.vidas, 3, 'vida extra a los 10.000');
});
