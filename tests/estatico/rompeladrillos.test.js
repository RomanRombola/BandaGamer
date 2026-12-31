// V32 · Rompeladrillos (demolición): obras, derrumbes y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const txt = fs.readFileSync(path.join(RAIZ, 'pages', 'games', 'juego-local-24.html'), 'utf8');
const RL = new Function(txt.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return RL;')();
const jugar = (o, err, tope = 700) => { const G = RL.crear(o); while (!G.fin && G.t < tope) { G.paso(1 / 60); RL.bot(G, err); G.ev.length = 0; } return G; };

test('las 24 obras miden 12 de ancho y arrancan enteras (nada cuelga del aire)', () => {
  assert.equal(RL.ZONAS.length, 4);
  RL.ZONAS.forEach((Z, z) => { assert.equal(Z.obras.length, 5); assert.ok(RL.JEFES[Z.jefe]); for (let n = 0; n < 6; n++) {
    const mapa = n < 5 ? Z.obras[n][1] : RL.PJ[z]; for (const l of mapa) assert.match(l, /^[1-4HAVTCG.]{12}$/, `zona ${z} obra ${n}: "${l}"`); assert.ok(mapa.length <= 13);
    const G = RL.crear({ zona: z, n }); assert.equal(G.sueltos().length, 0, `zona ${z} obra ${n}`); assert.ok(G.par > 50); } });
  for (let n = 0; n < 40; n++) for (const l of RL.generar(n, 9)) assert.equal(l.length, 12);
  for (let s = 1; s < 30; s++) { const G = RL.crear({ infinito: true, semilla: s }); assert.equal(G.sueltos().length, 0); assert.ok(G.lad.length > 12); }
});

test('cortar los apoyos derrumba lo de abajo y paga mejor cuanto más cae', () => {
  const G = RL.crear({ zona: 0, n: 1 });   // el tanque de agua, sostenido por dos patas
  for (const b of G.lad) if (b.t === 'H' && b.y === 4) b.hp = 1; const antes = G.lad.length;
  for (const b of G.lad.filter(b => b.t === 'H' && b.y === 4)) G.cola.push([b, 'tnt', 0]); for (let i = 0; i < 30; i++) G.paso(1 / 60);
  const d = G.ev.find(e => e.k === 'derrumbe'); assert.ok(d && d.n >= 30, 'tenía que caer toda la planta baja'); assert.equal(d.m, 5); assert.ok(antes - G.lad.length > 30); assert.ok(G.escombros.length > 20); assert.ok(Number.isInteger(G.puntos));
});

test('juntar escombros llena la caja y suelta la bola de demolición; la red salva una vez', () => {
  const G = RL.crear({ zona: 0, n: 0 }); G.carga = .99; G.escombros.push({ x: G.pala.x, y: RL.PY - 20, vx: 0, vy: 10, g: 0, vg: 0, t: 'L', c: 0 }); for (let i = 0; i < 40; i++) G.paso(1 / 60); assert.equal(G.carga, 1);
  G.tocar(); assert.equal(G.pesada, 0, 'el primer toque lanza la bola'); G.tocar(); assert.ok(G.pesada > 6); assert.equal(G.carga, 0);
  G.pesada = 0; G.red = 1; const b = G.bolas[0]; Object.assign(b, { x: 40, y: RL.PY + 30, vx: 0, vy: 300 }); G.pala.x = G.pala.tx = 400; for (let i = 0; i < 20; i++) G.paso(1 / 60); assert.equal(G.red, 0); assert.equal(G.vidas, 3); assert.ok(b.vy < 0);
  Object.assign(b, { x: 40, y: RL.PY + 30, vx: 0, vy: 300 }); for (let i = 0; i < 40; i++) G.paso(1 / 60); assert.equal(G.vidas, 2); assert.equal(G.perdidas, 1);
});

test('dificultad: jugando bien se terminan las 24 obras; sin mover el volquete se pierde', () => {
  for (let z = 0; z < 4; z++) for (let n = 0; n < 6; n++) { const G = jugar({ zona: z, n, semilla: 3 }, 20); assert.equal(G.fin, 'gano', `zona ${z} obra ${n} (faltan ${G.faltan})`); assert.ok(G.estrellas() >= 1 && G.estrellas() <= 3); }
  const Q = RL.crear({ zona: 1, n: 0 }); while (!Q.fin && Q.t < 400) { Q.paso(1 / 60); Q.pala.tx = 60; if (Q.bolas.some(b => b.pegada)) Q.tocar(); } assert.equal(Q.fin, 'perdio');
});
