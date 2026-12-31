// V33 · Duelo de Paletas (mesa de tejo): física, tiros especiales y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const txt = fs.readFileSync(path.join(RAIZ, 'pages', 'games', 'juego-local-12.html'), 'utf8');
const TJ = new Function(txt.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return TJ;')();
const mesa = (R, o) => TJ.crear({ mesa: R.mesa, dos: R.dos, rp2: R.rp, tiro2: R.tiro, hasta: R.a, ...o });
const YO = { vel: 480, reac: .22, err: 27, fuerza: 620, ataque: .8 };
const correr = (G, seg) => { for (let i = 0; i < seg * 60; i++) G.paso(1 / 60); };
const listo = o => { const G = TJ.crear({ sinFichas: true, ...o }); correr(G, 1.3); G.ev.length = 0; return G; };

test('los 8 vecinos tienen mesa, cara, frases y un tiro que existe', () => {
  assert.equal(TJ.RIVALES.length, 8); const ids = TJ.RIVALES.map(r => r.id); assert.equal(new Set(ids).size, 8);
  for (const R of TJ.RIVALES) { assert.ok(TJ.TIROS[R.tiro], R.id); for (const T of ['MESAS', 'DICE', 'CARA']) { const i = txt.indexOf(`const ${T} = `), b = txt.slice(i, txt.indexOf('\n};', i)); assert.ok(b.includes(`${R.id}: `), `${T} ${R.id}`); } }
  assert.deepEqual([...new Set(TJ.RIVALES.map(r => r.tiro))].sort(), Object.keys(TJ.TIROS).sort(), 'todos los tiros se pueden aprender');
});

test('nada se escapa de la mesa ni queda en NaN, contra ningún vecino', () => {
  TJ.RIVALES.forEach((R, i) => { const G = mesa(R, { semilla: i + 3 }); let n = 0; while (!G.fin && n++ < 60 * 60) { TJ.ia(G, 1, YO, 1 / 60); TJ.ia(G, 2, R, 1 / 60); G.paso(1 / 60); G.ev.length = 0;
    for (const d of G.discos) assert.ok(d.x >= 0 && d.x <= TJ.W && d.y > -40 && d.y < TJ.H + 40, `${R.id}: disco en ${d.x},${d.y}`);
    for (const p of G.pal) { assert.ok(p.x >= 0 && p.x <= TJ.W, R.id); assert.ok(p.lado === 1 ? p.y > TJ.H / 2 - 5 : p.y < TJ.H / 2 + 5, `${R.id}: la paleta ${p.lado} cruzó`); } assert.ok(G.vmax < 1400); } });
});

test('pegar de costado da efecto y el gol suma del lado que corresponde', () => {
  const G = listo(); G.discos[0].x = 220; G.discos[0].y = 480; const p = G.pal[0]; p.x = 190; p.y = 535; for (let i = 0; i < 8; i++) { G.mover(1, 190 + i * 14, 535 - i * 12); G.paso(1 / 60); } assert.ok(G.ev.some(e => e.k === 'golpe')); assert.ok(Math.abs(G.discos[0].w) > .05, 'tiene efecto');
  const H = listo(); H.mover(2, 60, 60); correr(H, .5); Object.assign(H.discos[0], { x: 220, y: 150, vx: 0, vy: -700 }); correr(H, .5); assert.deepEqual(H.goles, [0, 1, 0]); correr(H, 1); assert.ok(H.discos[0].y < TJ.H / 2, 'saca el que recibió el gol');
});

test('cada tiro especial hace lo suyo', () => {
  for (const k in TJ.TIROS) { const G = listo({ tiro1: k }); G.usa[1] = 1; const d = G.discos[0], p = G.pal[0]; Object.assign(d, { x: 180, y: 470 }); p.x = 180; p.y = 540; for (let i = 0; i < 12 && !G.ev.some(e => e.k === 'tiro'); i++) { G.mover(1, 180, 540 - i * 14); G.paso(1 / 60); }
    assert.ok(G.ev.some(e => e.k === 'tiro' && e.tiro === k), k); assert.equal(G.usa[1], 0); assert.ok(Math.hypot(d.vx, d.vy) > 600, k);
    if (k === 'doble') { assert.equal(G.discos.length, 2); assert.equal(G.discos.filter(q => q.falso).length, 1); } if (k === 'hielo') assert.ok(G.pal[1].hielo > 1); if (k === 'curva') assert.ok(Math.abs(d.w) > 1); }
  const G = listo(); G.mover(2, 60, 60); correr(G, .4); G.discos.push({ ...G.discos[0], x: 220, y: 120, vx: 0, vy: -700, falso: true, lado: 1 }); correr(G, .4); assert.deepEqual(G.goles, [0, 0, 0], 'el disco de mentira no vale gol');
});

test('la dificultad crece: un jugador parejo le gana a los primeros y sufre con los últimos', t => {
  // La IA usa Math.random: con azar fijo y 18 partidas el resultado no depende de la suerte (con 6 fallaba 1 de cada 25 veces)
  let k = 12345; const azar = Math.random; Math.random = () => (k = k * 16807 % 2147483647) / 2147483647; t.after(() => { Math.random = azar; });
  const dif = R => { let s = 0; for (let i = 1; i <= 18; i++) { const G = mesa(R, { semilla: i }); while (!G.fin && G.t < 400) { TJ.ia(G, 1, YO, 1 / 60); TJ.ia(G, 2, R, 1 / 60); G.paso(1 / 60); G.ev.length = 0; } s += G.goles[1] - G.goles[2]; } return s / 18; };
  const a = dif(TJ.RIVALES[0]), b = dif(TJ.RIVALES[7]); assert.ok(a > 1, `Don Tito: ${a}`); assert.ok(b < 0, `La Zurda: ${b}`);
});
