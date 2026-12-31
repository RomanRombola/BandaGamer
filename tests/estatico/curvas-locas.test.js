// V35 · Curvas Locas: choques, salto, cosas del patio y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-26.html'), 'utf8');
const CL = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return CL;')();
const yo = { id: 'vos', humano: true }, bot = (id, s) => ({ id, R: CL.cerebro(id, s) });
const arrancar = (o = {}) => { const G = CL.crear({ mapa: 0, semilla: 4, chicos: [yo, { id: 'p2', humano: true }], ...o }); while (G.fase === 'cuenta') G.paso(1 / 60); G.ev.length = 0; return G; };
const poner = (p, x, y, a) => Object.assign(p, { x, y, a, dir: 0, tH: 99, hueco: 0 });
const correr = (G, s) => { const ev = []; for (let t = 0; t < s && G.fase === 'juega'; t += 1 / 60) { G.paso(1 / 60); ev.push(...G.ev.splice(0)); } return ev; };

test('los patios dejan lugar para empezar y cada compañero existe', () => {
  assert.equal(CL.MAPAS.length, CL.GRADOS.length);
  CL.GRADOS.forEach((g, i) => { g.q.forEach(id => assert.ok(CL.CHICOS[id], id)); for (let s = 1; s < 25; s++) { const G = CL.crear({ mapa: i, semilla: s, chicos: [yo, ...g.q.map(id => bot(id, g.s))] }); for (const p of G.chicos) assert.ok(!G.solido(p.x, p.y, 20), `patio ${i}`); for (const p of G.chicos) for (const q of G.chicos) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 50, `patio ${i}: ${Math.hypot(p.x - q.x, p.y - q.y)}`); G.paso(1); G.paso(1); } });
});
test('la pared y la raya ajena sacan; el que queda suma la ronda', () => {
  let G = arrancar(); poner(G.chicos[0], 40, 300, Math.PI); poner(G.chicos[1], 300, 100, Math.PI / 2); let e = correr(G, 2).find(q => q.k === 'choca'); assert.deepEqual([e.i, e.con], [0, -1]); assert.equal(G.chicos[1].puntos, 1); assert.equal(G.fase, 'pausa');
  G = arrancar(); poner(G.chicos[1], 100, 200, 0); poner(G.chicos[0], 200, 330, -Math.PI / 2); e = correr(G, 3).find(q => q.k === 'choca'); assert.deepEqual([e.i, e.por], [0, 1]);
  // dando la vuelta entera se choca la propia
  G = arrancar(); poner(G.chicos[0], 200, 200, 0); poner(G.chicos[1], 40, 440, 0); G.chicos[0].dir = 1; e = correr(G, 4).find(q => q.k === 'choca'); assert.deepEqual([e.i, e.por], [0, 0]);
});
test('el salto pasa una raya y después hay que esperar', () => {
  const G = arrancar(); poner(G.chicos[1], 60, 200, 0); poner(G.chicos[0], 150, 300, -Math.PI / 2); let ya = false; for (let t = 0; t < 1.9; t += 1 / 60) { if (!ya && G.chicos[0].y < 216) { ya = G.saltar(0); assert.equal(G.saltar(0), false); } G.paso(1 / 60); }
  assert.ok(ya && G.chicos[0].vivo && G.chicos[0].y < 170); assert.equal(G.saltar(0), false); assert.ok(G.chicos[0].carga > 0);
});
test('cada cosa del patio hace lo suyo', () => {
  const con = k => { const G = arrancar(); poner(G.chicos[0], 60, 60, 0); poner(G.chicos[1], 60, 400, 0); correr(G, .3); G.cosas = [{ k, x: G.chicos[0].x + 10, y: 60, t: 1 }]; const e = correr(G, .1); assert.ok(e.some(q => q.k === 'cosa' && q.c === k)); return G; };
  assert.ok(con('goma').chicos[0].goma > 3); assert.ok(con('mareo').chicos[1].mareo > 3 && !con('mareo').chicos[0].mareo); assert.ok(con('gorda').chicos[1].gorda > 4); assert.ok(con('timbre').chicos[1].rapido > 3);
  const n = G => G.due.reduce((a, v) => a + (v > 0), 0); assert.ok(n(con('borrador')) < n(con('goma')) / 2);
  const G = con('porton'); poner(G.chicos[0], 410, 60, 0); correr(G, .5); assert.ok(G.chicos[0].vivo && G.chicos[0].x < 60, 'sale por un lado y entra por el otro');
});
test('arenero, charco, compañeros que chocan contra las cosas y Recreo largo', () => {
  let G = arrancar({ mapa: 4 }); poner(G.chicos[0], 140, 200, 0); poner(G.chicos[1], 20, 20, 0); correr(G, 1); assert.ok(G.chicos[0].x < 195, 'en la arena se corre más lento');
  G = arrancar({ mapa: 5 }); poner(G.chicos[0], 290, 220, 0); poner(G.chicos[1], 20, 440, 0); correr(G, .4); assert.equal(G.due[110 * 212 + 150], 0, 'el charco no marca');
  G = arrancar({ mapa: 2 }); poner(G.chicos[0], 150, 234, 0); poner(G.chicos[1], 20, 20, 0); assert.equal(correr(G, 1.5).find(q => q.k === 'choca').con, -2);
  G = arrancar({ recreo: true, chicos: [yo, ...['juanchi', 'rulo', 'mili', 'luz'].map(id => bot(id, .3))] }); const e = correr(G, 60); assert.equal(G.fase, 'fin'); assert.equal(e.filter(q => q.k === 'fin').length, 1); assert.ok(G.puntos >= 5);
});
test('se puede ganar cada grado y los primeros son más fáciles', () => {
  const gana = (i, n = 14) => { let w = 0; const D = CL.GRADOS[i]; for (let k = 1; k <= n; k++) { const G = CL.crear({ mapa: i, hasta: D.a, semilla: k * 7, chicos: [{ ...yo, R: CL.cerebro('mili', .9) }, ...D.q.map(id => bot(id, D.s))] }); for (let t = 0; t < 900 && !G.fin; t += 1 / 30) { G.paso(1 / 30); G.ev.length = 0; } assert.ok(G.fin, 'termina'); if (G.fin === 1) { w++; const s = CL.estrellas(G); assert.ok(s >= 1 && s <= 3); } else assert.equal(CL.estrellas(G), 0); } return w; };
  const w = CL.GRADOS.map((_, i) => gana(i)); w.forEach((v, i) => assert.ok(v >= 1, `grado ${i + 1}: ${w}`)); assert.ok(w[0] + w[1] + w[2] > w[5] + w[6] + w[7], `${w}`);
});
