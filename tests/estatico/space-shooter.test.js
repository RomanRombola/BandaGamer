// V49 · Space Shooter: niveles, cuerda, juguetes, regalos, jefes y el Clásico, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-4.html'), 'utf8');
const SP = new Function(html.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return SP;')();
const correr = (G, s, f, d = 1 / 60) => { const ev = []; for (let t = 0; t < s && !G.fin; t += d) { if (f) f(G); G.paso(d); ev.push(...G.ev.splice(0)); } return ev; }, hay = (ev, k) => ev.some(e => e.k === k);
// Un nivel vacío, sin oleadas que molesten, con el juguete quieto en un lugar
const vacio = (o = {}, x = 400, y = 560) => { const G = SP.crear({ zona: 0, n: 0, semilla: 5, ...o }); correr(G, 1.4); G.ola = G.olas; G.bichos = []; G.balas = []; G.caen = []; G.ev.length = 0; G.L = { ...G.L }; G.x = x; G.y = y; G.regalo = 999; return G; };
const con = (k, m = {}, o) => { const G = vacio(o), e = { id: 900, k, v: SP.BICHOS[k].v, r: SP.BICHOS[k].r, x: 200, y: 20, vx: 0, vy: 0, x0: 200, t: 0, cd: .5, est: 'entra', lado: 1, a: 0, golpe: 0, espera: 0, i: 0, f: 'f', ...m }; G.bichos = [e]; return [G, e]; };

test('20 niveles bien armados: cada oleada existe, un jefe por lugar y aparecen todos los juguetes', () => {
  const N = SP.ZONAS.flatMap(z => z.niveles); assert.equal(N.length, 20); assert.equal(new Set(N.map(L => L.n)).size, 20); assert.deepEqual(N.filter(L => L.j).map(L => L.j), SP.ORDEN);
  N.forEach((L, i) => { assert.equal(!!L.j, i % 5 === 4, L.n); const o = L.o.split(/[ +]/); if (!L.j) assert.ok(L.o.split(' ').length >= 7, L.n); for (const s of o) { assert.match(s, /^[asktcxpdqr]\d[cfvlxmz]$/, `${L.n}: ${s}`); assert.equal(s[0] === 'c', 'mz'.includes(s[2]), s); } });
  for (const k of 'asktcxpdqr') assert.ok(N.some(L => new RegExp(k + '\\d').test(L.o)), k); assert.deepEqual(SP.JUGUETES.map(J => J.e), [0, 8, 18, 30, 44]); assert.ok(SP.JUGUETES.at(-1).e <= 60);
});
test('la cuerda se gasta, las llavecitas la cargan y decide cuánto disparás', () => {
  let G = vacio(); G.cuerda = 50; correr(G, 2); assert.ok(G.cuerda < 45 && G.cuerda > 40); const tiros = c => { G = vacio(); G.cuerda = c; G.tiros = []; while (!G.tiros.length) G.paso(1 / 240); return G.tiros.length; }; assert.deepEqual([10, 50, 80].map(tiros), [1, 2, 3]);
  G = vacio(); G.cuerda = 97; G.caen = [{ k: 'llave', x: G.x, y: G.y, t: 0 }]; const ev = correr(G, .1); assert.ok(hay(ev, 'llave') && hay(ev, 'turbo')); assert.equal(G.nivel(), 3); G.caen = []; G.bichos = [{ id: 1, k: 'a', v: 1, r: 1, x: 0, y: -40, espera: 99, t: 0, golpe: 0 }]; correr(G, 7.2); assert.ok(!G.turbo && G.cuerda > 55 && G.cuerda < 63, 'después baja');
  G = vacio(); G.cuerda = 0; correr(G, 1); assert.equal(G.cuerda, 0); assert.ok(G.tiros.length > 0, 'sin cuerda igual dispara'); G = vacio(); G.inv = 0; const c = G.cuerda; G.balas = [{ x: G.x + 22, y: G.y, vx: 0, vy: 30, k: 'bola', r: 6, t: 0 }]; assert.ok(hay(correr(G, .05), 'roce')); assert.ok(G.cuerda > c); assert.equal(G.golpes, 0);
});
test('cada juguete enemigo se porta distinto', () => {
  let [G, e] = con('s'), ev = correr(G, 4); assert.ok(hay(ev, 'escupe')); [G, e] = con('k'); ev = correr(G, 4); assert.ok(hay(ev, 'canon')); [G, e] = con('t'); ev = correr(G, 3); assert.ok(hay(ev, 'zumba') && e.est === 'va'); [G, e] = con('x'); ev = correr(G, 1); assert.ok(hay(ev, 'bocina')); assert.ok(e.y < 0, 'primero avisa'); ev = correr(G, .6); assert.ok(hay(ev, 'arranca') && e.y > 100); assert.ok(Math.abs(e.x - 400) < 62);
  [G, e] = con('p'); ev = correr(G, 8, g => { g.inv = 9; g.tiros = []; }); assert.ok(ev.filter(q => q.k === 'bota').length >= 3); [G, e] = con('d'); correr(G, 2, g => { g.tiros = []; }); assert.ok(e.x > 225, 'te persigue'); [G, e] = con('q', { lado: -1 }); ev = correr(G, 3); assert.ok(hay(ev, 'burbuja')); [G, e] = con('r', { i: 1 }); G.inv = 99; ev = correr(G, 9.2, g => { g.inv = 9; g.tiros = []; }); assert.ok(hay(ev, 'canon') && hay(ev, 'dormido')); assert.equal(e.est, 'dormido');
  const baja = est => { const [G, e] = con('r', { est, y: 150, t: 0 }); G.tiros = [{ x: 200, y: 150, vx: 0, vy: -1, d: 3, k: 'corcho', r: 5 }]; G.paso(1 / 60); return 55 - e.v; }; assert.equal(baja('dormido'), 2 * baja('anda'), 'sin cuerda le duele el doble');
  G = vacio(); G.balas = [{ x: 200, y: 200, vx: 0, vy: 0, k: 'burbuja', r: 11, t: 0 }]; G.tiros = [{ x: 200, y: 205, vx: 0, vy: -1, d: 1, k: 'corcho', r: 5 }]; assert.ok(hay(correr(G, .03), 'pop')); assert.equal(G.balas.length, 0);
  for (let s = 1; s < 30; s++) { const G = SP.crear({ zona: 1, n: 1, semilla: s }); while (G.ola < 1) G.paso(1 / 60); const c = G.bichos.filter(e => e.k === 'c').map(e => Math.round((e.x - 23) / 46)); assert.equal(c.length, 6, 'muralla con un hueco de 4'); }
});
test('golpes, tapa, corazón, regalos y caja sorpresa', () => {
  const pega = G => { G.inv = 0; G.balas = [{ x: G.x, y: G.y, vx: 0, vy: 1, k: 'bola', r: 6, t: 0 }]; return correr(G, .04); }; let G = vacio(); pega(G); assert.deepEqual([G.vida, G.golpes], [2, 1]); assert.ok(G.inv > 2); pega(G); G.caen = [{ k: 'corazon', x: G.x, y: G.y, t: 0 }]; correr(G, .05); assert.equal(G.vida, 2); pega(G); pega(G); assert.equal(G.fin, 'pierde');
  const da = g => { const G = vacio(); G.cuerda = 20; G.cajas = 1; G.caen = [{ k: 'regalo', g, x: G.x, y: G.y, t: 0 }]; correr(G, .05); return G; }; G = da('tapa'); pega(G); assert.deepEqual([G.vida, G.tapa], [3, 0]); assert.ok(da('cuerda').cuerda > 65); assert.equal(da('caja').cajas, 2); assert.ok(da('pareja').pareja > 13); G = da('iman'); G.caen = [{ k: 'llave', x: 60, y: 100, t: 0 }]; assert.ok(hay(correr(G, 1.5), 'llave'), 'el imán las trae');
  const [Q, e] = con('a', { y: 300 }); Q.balas = [{ x: 50, y: 50, vx: 0, vy: 0, k: 'bola', r: 6, t: 0 }]; assert.equal(Q.caja(), true); assert.deepEqual([Q.balas.length, e.muerto, Q.cajas], [0, true, 1]); Q.caja(); assert.equal(Q.caja(), false);
  G = vacio(); for (let i = 0; i < 3; i++) { G.caen = [{ k: 'boton', x: G.x, y: G.y, t: 0 }]; correr(G, .03); } assert.equal(G.estrellas(), 3); G.golpes = 2; assert.equal(G.estrellas(), 2);
});
test('el lugar empuja, y el dedo se mueve con uno', () => {
  let G = vacio({ zona: 1, n: 2 }, 230, 400); G.meta = { x: 230, y: 400 }; let m = 0; correr(G, 5, g => { m = Math.max(m, Math.abs(g.viento)); }); assert.ok(m > 50); assert.ok(Math.abs(G.x - 230) > 40); G = vacio({ zona: 2, n: 2 }, 400, 560); const d = Math.hypot(400 - 230, 560 - 330); correr(G, 2); assert.ok(Math.hypot(G.x - 230, G.y - 330) < d - 40); G = vacio({}, 230, 400); G.meta = { x: -900, y: 9000 }; correr(G, 2); assert.deepEqual([G.x, G.y], [18, 616]);
});
test('los jefes tienen su momento flojo, y quedarse quieto se paga', () => {
  const llega = z => { const G = SP.crear({ zona: z, n: 4, semilla: 3 }); G.ola = G.olas; for (let i = 0; i < 900 && !G.jefe; i++) { G.bichos = []; G.inv = 9; G.paso(1 / 60); } return G; };
  ['frena', 'abre', 'mareado', 'dormido'].forEach((est, z) => { const G = llega(z); let visto = 0, flojo = 0; correr(G, 45, g => { g.inv = 9; g.tiros = []; g.cajas = 0; if (g.jefe.est === est) { visto++; flojo += g.jefe.flojo; } }); assert.ok(visto > 20 && flojo === visto, `${G.L.j}: ${visto}`); let g = 0; for (let s = 1; s < 4; s++) { const Q = llega(z); Q.vida = 99; correr(Q, 30, q => { q.meta = { x: 230, y: 540 }; q.tiros = []; q.jefe.v = q.jefe.vMax; }); g += Q.golpes; } assert.ok(g >= 3, `${G.L.j} quieto: ${g}`); });
});
test('jugando bien se terminan todos, con cualquier juguete; jugando mal cuesta', () => {
  const juega = (o, B) => { const G = SP.crear(o); while (!G.fin && G.t < 260) { SP.bot(G, B, 1 / 40); G.paso(1 / 40); G.ev.length = 0; } return G; }; let eb = 0, em = 0, gm = 0;
  for (let k = 0; k < 20; k++) { const o = { zona: k / 5 | 0, n: k % 5 }; let w = 0; for (let s = 1; s < 4; s++) { const A = juega({ ...o, semilla: s * 11 }, {}), M = juega({ ...o, semilla: s * 11 }, { err: .6, cada: .28, caja: .12 }); w += A.fin === 'gana'; if (A.fin === 'gana') eb += A.estrellas(); if (M.fin === 'gana') { gm++; em += M.estrellas(); } } assert.ok(w >= 2, `nivel ${k + 1}: ${w}/3`); } assert.ok(eb > em + 30, `${eb} contra ${em}`); assert.ok(gm > 15 && gm < 55, `mal: ${gm}/60`);
  for (let j = 1; j < 5; j++) { let w = 0; for (const [z, n] of [[1, 1], [2, 3], [3, 4]]) w += juega({ zona: z, n, semilla: 7, juguete: j }, {}).fin === 'gana'; assert.ok(w >= 2, SP.JUGUETES[j].n); } const G = juega({ jefes: true, semilla: 2 }, {}); assert.ok(G.vencidos >= 2 && G.puntos >= 6000, `desfile ${G.vencidos}`);
});
test('el Clásico conserva sus números, y el jefe viene solo', () => {
  const E = SP.V.EN; assert.deepEqual(Object.keys(E).map(k => [E[k].hp, E[k].pts, E[k].r]), [[1, 60, 13], [3, 100, 16], [4, 150, 16], [12, 320, 22], [34, 700, 32]]);
  let G = SP.viejo(3); assert.deepEqual([G.vidas, G.cajas, G.arma, G.ola, G.W, G.H], [3, 3, 1, 1, 480, 720]); G.tira = true; G.paso(1 / 60); assert.equal(G.tiros.length, 2); G.arma = 5; G.cd = 0; G.mcd = 0; G.tiros = []; G.paso(1 / 60); assert.equal(G.tiros.length, 10); G.tira = false;
  for (let i = 0; i < 60 * 300 && G.ola < 5; i++) { G.inv = 9; G.cadenaT = 0; G.caja && (G.cajas = 9, G.caja()); G.paso(1 / 60); } assert.equal(G.ola, 5); correr(G, 6, g => { g.inv = 9; }); assert.equal(G.ola, 5, 'sin la oleada siguiente encima'); assert.equal(G.jefe.max, 640); assert.equal(G.bichos.length, 0);
  const p = G.puntos; G.jefe.hp = .5; G.tiros = [{ x: G.jefe.x, y: G.jefe.y, vx: 0, vy: 0, d: 1, k: 'corcho', r: 5 }]; G.caen = []; G.paso(1 / 60); assert.equal(G.puntos - p, 5000); correr(G, 4, g => { g.inv = 9; }); assert.equal(G.ola, 6);
  G = SP.viejo(3); for (let v = 2; v >= 0; v--) { G.inv = 0; G.balas = [{ x: G.x, y: G.y, vx: 0, vy: 0, r: 5, k: 'bola', t: 0 }]; G.paso(1 / 60); assert.equal(G.vidas, v); correr(G, 1.6); } assert.equal(G.fin, 'pierde');
});
