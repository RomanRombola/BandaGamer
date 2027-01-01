// V46 · Salta Rana: los 20 cruces se pueden terminar, reglas de la ruta, el agua y el tren, salto largo, garza, Sin parar y el Clásico de siempre, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-43.html'), 'utf8');
const SR = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return SR;')();
const hay = (g, e) => g.ev.some(x => x.e === e), pasto = () => ({ t: 'p', it: {}, arb: [] });
// Una partida con las filas que uno quiera
const con = (...F) => { const g = SR.crear({ nivel: 0 }); g.F = F; g.meta = F.length - 1; g.r.f = 0; g.r.x = 4.5; g.moscas = 0; return g; }, sig = g => g.paso(SR.HOP + .03);

test('20 cruces con su músico, su instrumento y tres farolitos; todos se terminan sin perder una vida, a ritmo de persona', () => {
  assert.deepEqual([SR.ZONAS.length, SR.TODOS.length], [4, 20]); for (const k of [0, 1, 2]) assert.equal(new Set(SR.TODOS.map(L => L.m[k])).size, 20); assert.equal(new Set(SR.TODOS.map(L => L.n)).size, 20);
  SR.TODOS.forEach((L, i) => { assert.equal([...L.f].filter(c => SR.FAROL.includes(c)).length, 3, L.n); assert.equal([...L.f].filter(c => c === 'M').length, 1, L.n); assert.match(L.f, /^pp[a-zA-Z]+$/); assert.equal(!!L.cola, i % 5 === 4); const g = SR.bot.jugar(SR.crear({ nivel: i }), { pausa: .25 }, 90); assert.deepEqual([g.fin, g.golpes, g.luces, g.estrellas()], ['gana', 0, 3, 3], `${i + 1} ${L.n}: ${g.por || ''}`); });
});
test('cada lugar usa lo suyo', () => { const usa = (z, l) => SR.ZONAS[z].L.every(L => [...l].some(c => L.f.includes(c))); assert.ok(SR.ZONAS[0].L.every(L => !/[auybwnNxvVm]/.test(L.f))); assert.ok(usa(1, 'auynwx') && usa(2, 'v') && usa(3, 'auynwx')); assert.ok(SR.ZONAS[1].L.every(L => !/[rRcfsvVm]/.test(L.f))); });
test('saltar: bordes, estorbos, acomodarse a la casilla y volver', () => {
  const g = con(pasto(), { ...pasto(), arb: [4] }, pasto(), { t: 'e', it: {}, arb: [] }); assert.equal(g.saltar(0), false); assert.ok(hay(g, 'choca')); assert.equal(g.saltar(2), false, 'no hay nada abajo'); assert.ok(g.saltar(1)); assert.equal(g.saltar(0), false, 'en el aire no'); sig(g); assert.equal(g.r.x, 5.5); g.saltar(0); sig(g); assert.deepEqual([g.r.f, g.base.f], [1, 1]); g.saltar(0); sig(g); assert.equal(g.saltar(0), false, 'sin el músico no se sube al escenario'); assert.ok(hay(g, 'falta')); g.tiene = true; g.saltar(0); sig(g); assert.equal(g.fin, 'gana');
});
test('salto largo: cuesta una mosca, pasa por arriba y no se junta más de tres', () => {
  const g = con(pasto(), { ...pasto(), arb: [0, 1, 2, 3, 4, 5, 6, 7, 8] }, { ...pasto(), it: { 4: 'o' } }, pasto()); assert.equal(g.saltar(0, true), false); assert.ok(hay(g, 'sin')); g.moscas = 3; assert.ok(g.saltar(0, true)); g.paso(.25); assert.deepEqual([g.r.f, g.moscas], [2, 3], 'gastó una y juntó otra');
});
test('ruta: un auto pega, y en el aire se salva', () => {
  const ruta = o => ({ t: 'r', it: {}, arb: [], v: 0, M: 0, L: 99, o: [{ o, w: 1.5, f: 0 }] }); let g = con(pasto(), ruta(4), pasto()); g.saltar(0); sig(g); assert.deepEqual([g.fase, g.por, g.vidas], ['cae', 'auto', 2]); g.paso(1.2); assert.deepEqual([g.fase, g.r.f, g.r.x], ['juega', 0, 4.5], 'vuelve al último pasto'); g = con(pasto(), ruta(6), pasto()); g.saltar(0); sig(g); assert.equal(g.fase, 'juega');
  const l = { t: 'r', v: 2, sem: 7, fa: 0, M: 1, L: 20, o: [{ o: 3, w: 1, f: 0 }] }; assert.equal(SR.pos(l, l.o[0], 4.4), SR.pos(l, l.o[0], 6.5), 'en rojo no avanza'); assert.ok(SR.rojo(l, 5) && !SR.rojo(l, 2)); for (let t = 0; t < 30; t += .1) assert.ok(Math.abs(SR.avance(l, t + .1) - SR.avance(l, t)) < .21, 'no pega saltos');
});
test('agua: el tronco lleva, el borde moja, la tortuga se hunde y el yacaré muerde solo con la boca abierta', () => {
  const agua = (o, x) => ({ t: 'a', k: 'tronco', it: {}, arb: [], v: 1, M: 0, L: 99, o: [o], ...x }); let g = con(pasto(), agua({ o: 3.5, w: 2, f: 0 }), pasto()); g.saltar(0); sig(g); const x = g.r.x; g.paso(1); assert.ok(Math.abs(g.r.x - x - 1) < .02); g.paso(4); assert.equal(g.por, 'borde'); g = con(pasto(), agua({ o: 7, w: 1, f: 0 }), pasto()); g.saltar(0); sig(g); assert.equal(g.por, 'agua');
  g = con(pasto(), agua({ o: 4, w: 2, f: 0, bz: 0 }, { k: 'tortuga', v: .01 }), pasto()); g.quieta = -99; g.saltar(0); sig(g); g.paso(3.5); assert.equal(g.fase, 'juega'); g.paso(1.5); assert.equal(g.por, 'agua');
  g = con(pasto(), agua({ o: 1.9, w: 3.2, f: 0, fb: 0 }, { k: 'yacare', v: .01 }), pasto()); g.saltar(0); sig(g); g.paso(2); assert.equal(g.fase, 'juega', 'con la boca cerrada aguanta'); g.paso(.6); assert.equal(g.por, 'yacare');
});
test('camalote flojo, cinta y tren con aviso', () => {
  let g = con(pasto(), { t: 'n', it: {}, arb: [], pads: [4], flojo: true }, pasto()); g.saltar(0); sig(g); g.paso(.9); assert.equal(g.fase, 'juega'); g.paso(.3); assert.equal(g.por, 'agua'); g = con(pasto(), { t: 'm', it: {}, arb: [], v: -2 }, pasto()); g.saltar(0); sig(g); g.paso(4); assert.equal(g.r.x, .5, 'la cinta deja contra el borde, no tira');
  const v = { t: 'v', it: {}, arb: [], dir: 1, w: 13, vt: 17, cada: 6, fa: 0 }; g = con(pasto(), v, pasto()); g.saltar(0); sig(g); g.paso(1.2); assert.equal(g.fase, 'juega'); assert.ok(SR.tren(v, g.t).aviso > 0); g.paso(.6); assert.equal(g.por, 'tren');
  for (let i = 10; i < 20; i++) for (const l of SR.crear({ nivel: i }).F) if (l.t === 'v') { let a = 0, libre = 0; for (let t = 0; t < l.cada; t += .05) { const q = SR.tren(l, t); if (q && q.aviso > 0) a += .05; if (!q) libre += .05; } assert.ok(a > 1.4 && libre > 2, 'avisa antes y deja tiempo'); }
});
test('quedarse quieta trae a la garza, con aviso; lo de atrás alcanza a la que se duerme', () => {
  let g = con(pasto(), pasto(), pasto()); g.paso(SR.ALERTA + .1); assert.ok(hay(g, 'garza') && g.fase === 'juega'); g.saltar(0); sig(g); g.paso(4); assert.equal(g.fase, 'juega', 'moverse la espanta'); g.paso(6); assert.equal(g.por, 'garza'); g = SR.crear({ nivel: 4 }); g.paso(6); assert.equal(g.fase, 'juega'); while (g.fase === 'juega' && g.t < 12) g.paso(1 / 60); assert.equal(g.por, 'cola'); while (g.fase === 'cae') g.paso(1 / 60); assert.ok(g.cola <= g.r.f - 4.9, 'da aire al volver'); g.vidas = 1; g.paso(20); assert.deepEqual([g.fin, g.estrellas()], ['pierde', 0]);
});
test('Sin parar: una vida, cada vez más difícil y siempre con camino', () => {
  let s = 0; for (let k = 1; k <= 8; k++) { const g = SR.crear({ semilla: k }); assert.equal(g.vidas, 1); SR.bot.jugar(g, { pausa: .25 }, 60); s += g.puntos; g.F.forEach((l, f) => assert.ok(l.al.length, `semilla ${k}, fila ${f}: no hay por dónde pasar`)); } assert.ok(s / 8 > 70, `promedio ${s / 8}`);
});
test('el Clásico conserva carriles, velocidades, tiempo y puntos', () => {
  const g = SR.crear({ clasico: true, semilla: 3 }); assert.deepEqual([g.C, g.F.length, g.vidas, g.reloj, g.F[13].t], [13, 14, 3, 32, 'c']); const esp = { 6: -46, 5: 150, 4: -64, 3: 40, 2: 56, 1: -84, 12: 46 * .95, 11: -62 * .95, 10: 72 * .95, 9: 38 * .95, 8: -50 * .95 }; for (const f in esp) assert.ok(Math.abs(g.F[f].v * 40 - esp[f]) < 1e-9, `fila ${f}`);
  const nido = n => { g.r.f = 12; g.r.h = 0; g.r.x = SR.NIDOS[n]; g.fase = 'juega'; g.reloj = 20.5; g.mosca = g.yaca = null; g.max = 13; const a = g.puntos; g.saltar(0); g.F[13].t = 'c'; g.paso(SR.HOP + .001); return g.puntos - a; }; const p = nido(0); assert.ok(p === 250 || p === 450, `50 más 10 por segundo: ${p}`); assert.deepEqual([g.r.f, g.nidos[0]], [0, 1]); nido(0); assert.equal(g.por, 'zarza', 'ese nido ya está lleno'); g.paso(1.2); for (const n of [1, 2, 3]) nido(n); const a = g.puntos; nido(4); assert.ok(g.puntos - a >= 1250); g.paso(1.7); assert.deepEqual([g.num, g.nidos.join('')], [2, '00000']); assert.ok(Math.abs(g.F[5].v * 40 - 150 * 1.16) < 1e-9); g.vidas = 2; g.reloj = .1; g.paso(.2); assert.equal(g.por, 'tiempo');
});
