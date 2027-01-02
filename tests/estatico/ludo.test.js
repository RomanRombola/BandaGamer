// V54 · Ludo: reglas clásicas, reglas de picnic, terrones, visita, encargos y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'pages', 'games', 'ludo.html'), 'utf8');
const { LU, LUGARES, ENCARGO, BICHO, partidaDe, nivelDe } = new Function(src.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return { LU, LUGARES, ENCARGO, BICHO, partidaDe, nivelDe };')();
const dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const con = (o, T, t = 0) => { const e = LU.crear(o); e.T = T.map(a => a.slice()); e.t = t; return e; };

test('clásico: se sale con 6, se llega justo, comer manda a casa y en las flores no se come', () => {
  let e = LU.crear({ js: [0, 2] }); assert.deepEqual(LU.jugadas(e, 5), []); assert.deepEqual(LU.jugadas(e, 6), [0, 1]); let q = LU.mover(e, 0, 6); assert.equal(e.T[0][0], 0); assert.ok(q.otra); LU.sigue(e, true); assert.equal(e.t, 0);
  e = con({ js: [0, 2] }, [[54, -1], [-1, -1]]); assert.deepEqual(LU.jugadas(e, 3), []); assert.deepEqual(LU.jugadas(e, 2), [0]); q = LU.mover(e, 0, 2); assert.ok(q.meta && q.otra); assert.equal(e.gano, -1);
  // Rojo en 27 + 3 = casilla 30; amarillo (sale de la 26) con 4 está en la misma
  e = con({ js: [0, 2] }, [[27, -1], [4, 4]]); q = LU.mover(e, 0, 3); assert.equal(q.come.length, 2); assert.deepEqual(e.T[1], [-1, -1]); assert.ok(q.otra);
  e = con({ js: [0, 2] }, [[31, -1], [8, 2]]); q = LU.mover(e, 0, 3); assert.equal(q.come.length, 0, 'la 34 es una flor'); assert.ok(!q.otra);
  e = con({ js: [0, 2] }, [[56, 53], [2, 2]]); LU.mover(e, 1, 3); assert.equal(e.gano, 0);
  // En la recta final no se come a nadie
  e = con({ js: [0, 1, 2, 3], m: 2 }, [[48, -1], [12, 38], [25, -1], [-1, -1]]); q = LU.mover(e, 0, 5); assert.equal(e.T[0][0], 53); assert.equal(q.come.length, 0);
});
test('el bot de siempre conserva sus números: meta, comer, salir, flor y la más adelantada', () => {
  const k = (T, v) => { const e = con({ js: [0, 2] }, T); return LU.clasico(e, LU.jugadas(e, v), v); };
  assert.equal(k([[50, 20], [-1, -1]], 6), 0); assert.equal(k([[40, 1], [1, 30]], 3), 1, 'comer vale más que avanzar'); assert.equal(k([[27, 40], [4, -1]], 3), 0, 'comer'); assert.equal(k([[30, -1], [-1, -1]], 6), 1, 'salir'); assert.equal(k([[5, 20], [-1, -1]], 3), 0, 'flor'); assert.equal(k([[10, 20], [-1, -1]], 2), 1);
});
test('un jugador que se fue no vuelve a jugar, aunque le tocara repetir', () => {
  const e = LU.crear({ js: [0, 1, 2] }); e.fuera[0] = true; LU.sigue(e, true); assert.equal(e.t, 1); LU.sigue(e, false); LU.sigue(e, false); assert.equal(e.t, 1);
});
test('hormigueros: adelantan 5, salen en una flor y nunca pasan de la entrada', () => {
  for (let g = 0; g < 52; g++) if (LU.hoyo(g)) assert.ok(LU.FLOR.has((g + 5) % 52));
  for (let j = 0; j < 4; j++) for (let s = 0; s < 51; s++) { const e = con({ js: [j, (j + 1) % 4], r: 'tunel' }, [[s, -1], [-1, -1]]); const q = LU.mover(e, 0, 1); if (s < 50 && LU.hoyo(LU.camino(j, s + 1))) assert.equal(e.T[0][0], s + 6); else { assert.ok(!q.tunel); assert.equal(e.T[0][0], s + 1); } assert.ok(e.T[0][0] <= 51); }
});
test('mermelada: pega un turno entero y con un 6 se suelta', () => {
  const e = con({ js: [0, 2], r: 'dulce' }, [[3, -1], [20, -1]]); const q = LU.mover(e, 0, 2); assert.ok(q.pega); LU.sigue(e, false); LU.sigue(e, false); assert.deepEqual(LU.jugadas(e, 3), []); assert.deepEqual(LU.jugadas(e, 6), [0, 1]); LU.sigue(e, false); LU.sigue(e, false); assert.deepEqual(LU.jugadas(e, 3), [0]);
});
test('la visita pisa una casilla por ronda, avisa cuál y respeta las flores', () => {
  const e = con({ js: [0, 2], visita: 5, ter: 1 }, [[50, -1], [-1, -1]]); assert.equal(LU.proxima(e), 50); assert.ok(LU.peligro(e, 0, 0) >= 6); assert.ok(!LU.sigue(e, false).visita); const q = LU.sigue(e, false); assert.equal(q.visita.a, 50); assert.equal(e.T[0][0], -1); assert.equal(e.ter[0], 2, 'consuela con un terrón'); assert.equal(e.st[0].vis, 1);
  const f = con({ js: [0, 2], visita: 5 }, [[8, -1], [-1, -1]]); f.v.g = 3; LU.sigue(f, false); LU.sigue(f, false); assert.equal(f.T[0][0], 8, 'en la flor no pasa nada');
});
test('terrones: uno al perder una ficha y uno cada tres tiradas secas, hasta tres', () => {
  const e = LU.crear({ js: [0, 2], ter: 1 }); for (let i = 0; i < 40; i++) LU.sigue(e, false, true); assert.deepEqual(e.ter, [3, 3]); const c = LU.crear({ js: [0, 2] }); for (let i = 0; i < 9; i++) LU.sigue(c, false, true); assert.deepEqual(c.ter, [0, 0], 'en el clásico no hay');
});
test('20 picnics: se gana seguido, no se regala, los encargos salen y la partida no se eterniza', () => {
  const az = dado(11), d = () => 1 + Math.floor(az() * 6); assert.deepEqual(LUGARES.map(l => l.L.length), [5, 5, 5, 5]); assert.equal(new Set(LUGARES.flatMap(l => l.L.map(n => n.n))).size, 20);
  for (let k = 0; k < 20; k++) {
    const L = nivelDe(k), N = 160; let g = 0, T = 0; const enc = [0, 0];
    for (let n = 0; n < N; n++) { const e = partidaDe(k); let x = 0; while (e.gano < 0) { assert.ok(++x < 3000); const i = e.t; let m; for (;;) { const ds = e.r === 'dados' ? [d(), d()] : [d()]; e.st[i].tir++; m = LU.bot(e, ds, i ? BICHO[e.js[i]] : 'buena', i ? L.err : .1, az); if (m || !e.ter[i] || az() > .7) break; e.ter[i]--; e.st[i].ter++; } if (!m) { LU.sigue(e, false, true); continue; } const q = LU.mover(e, m.k, m.v); if (e.gano < 0) LU.sigue(e, q.otra); } T += x; if (!e.gano) { g++; L.e.forEach(([c, v], i) => { if (ENCARGO[c].ok(e.st[0], v, e)) enc[i]++; }); } }
    assert.ok(g / N >= .3 && g / N <= .85, `${L.n}: gana ${g / N}`); assert.ok(T / N < 190, `${L.n}: ${T / N} turnos`); for (const i of [0, 1]) assert.ok(enc[i] >= 4, `${L.n}: el encargo ${L.e[i][0]} salió ${enc[i]} de ${N}`);
  }
});
test('online no cambia: dos fichas, sin reglas de picnic, mismos ids de tablero y dado', () => {
  assert.match(src, /const r = mode === 'local' \? reglaLocal : ''/); assert.match(src, /m: mode === 'ranked' \? 2 : tokensPerPlayer/); assert.match(src, /gameId: 'ludo'/); assert.match(src, /AVReloj\.azar\(tiradas\) \* 6/); assert.match(src, /moveToken\(LU\.clasico\(E, LU\.jugadas\(E, diceValue\), diceValue\), enviar\)/);
  for (const t of ["'classic': { '--board-surface': '#f8fafc'", "'neon': { '--board-surface': '#1e1b4b'", "'default': { '--dice-bg': '#ffffff'", "'gold': { '--dice-bg': '#fef08a'"]) assert.ok(src.includes(t));
});
