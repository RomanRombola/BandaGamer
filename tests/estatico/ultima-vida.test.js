// V31 · Última Vida (tower defense): reglas, mapas y dificultad, sin navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const txt = fs.readFileSync(path.join(RAIZ, 'pages', 'games', 'juego-local-16.html'), 'utf8');
const TD = new Function(txt.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0] + ';return TD;')();
const { juegos } = require(path.join(RAIZ, 'js', 'games-data.js'));
const correr = (G, seg) => { for (let i = 0; i < seg * 30 && !G.fin; i++) G.paso(1 / 30); };
const partida = (m, o, tope = 4000) => { const G = TD.crear(m, { semilla: 3, superados: m, ...o }); for (let i = 1; !G.fin && G.t < tope; i++) { G.paso(1 / 30); if (i % 15 === 0) TD.bot(G); G.ev.length = 0; } return G; };

test('los 8 mapas están bien armados y tienen su ranking en el catálogo', () => {
  assert.equal(TD.MAPAS.length, 8);
  TD.MAPAS.forEach((M, m) => {
    const piso = TD.casillasCamino(m), fin = M.caminos.map(c => c.at(-1).join());
    assert.equal(new Set(fin).size, 1, `${M.nombre}: todos los caminos van a la misma base`);
    for (const c of M.caminos) for (let i = 1; i < c.length; i++) assert.ok((c[i][0] === c[i - 1][0]) !== (c[i][1] === c[i - 1][1]), `${M.nombre}: tramo en diagonal`);
    const [x, y] = M.caminos[0].at(-1); assert.ok(x >= 0 && y >= 0 && x < TD.GW && y < TD.GH, `${M.nombre}: base afuera`);
    const fijos = [...M.bloq.map(b => b.join()), ...Object.keys(M.extra)];
    assert.equal(new Set(fijos).size, fijos.length); for (const f of fijos) assert.ok(!piso.has(f), `${M.nombre}: ${f} pisa el camino`);
    const G = TD.crear(m); let libres = 0; for (let a = 0; a < TD.GW; a++) for (let b = 0; b < TD.GH; b++) libres += G.libre(a, b); assert.ok(libres > 50);
  });
  assert.deepEqual(juegos.find(j => j.id === 'game-030').modos.map(m => m.id), ['infinito', ...TD.MAPAS.map((_, m) => 'c' + m)]);
});

test('oleadas: siempre iguales para un mapa, con el jefe al final, y cada enemigo tiene dibujo', () => {
  TD.MAPAS.forEach((M, m) => {
    assert.deepEqual(TD.oleada(m, 7, false), TD.oleada(m, 7, false));
    const jefes = TD.oleada(m, M.oleadas, false).filter(s => TD.ENEMIGOS[s.k].jefe).map(s => s.k); assert.deepEqual([...jefes].sort(), [...M.jefe].sort());
    for (let n = 1; n <= 80; n++) { const o = TD.oleada(m, n, true); assert.ok(o.length && o.length < 95); for (const s of o) { assert.ok(M.caminos[s.c], 'camino inexistente'); if (s.k === 'hacker') assert.ok(m >= 3, 'hackers antes de tener Antivirus'); } }
  });
  const arte = txt.split('const MALO = {')[1].split('\n};')[0]; for (const k in TD.ENEMIGOS) assert.match(arte, new RegExp(`\\n  ${k}\\(c`), k);
});

test('adelantar oleadas da oro, hay tope de tres juntas y el automático las manda solo', () => {
  const G = TD.crear(0); const oro = G.oro;
  assert.ok(G.llamar()); assert.equal(G.oro, oro, 'la primera no da premio');
  assert.ok(G.llamar()); assert.ok(G.oro > oro); assert.ok(G.llamar()); assert.equal(G.llamar(), false); assert.equal(G.ola, 3); assert.equal(G.adelantos, 2);
  const A = TD.crear(0); A.auto = true; correr(A, 5); assert.equal(A.ola, 0, 'espera a que mandes la primera');
  for (const [x, y] of [[4, 2], [6, 2], [8, 2]]) A.poner('joystick', x, y); A.llamar(); correr(A, 90); assert.ok(A.ola >= 2, 'tendría que haber seguido solo');
});

test('torres: costo, casillas, mejoras con dos ramas, venta y desbloqueo', () => {
  const G = TD.crear(0, { superados: 0 }); G.oro = 5000;
  assert.equal(G.poner('joystick', 5, 1), null, 'sobre el camino'); assert.equal(G.poner('joystick', 0, 3), null, 'sobre un adorno'); assert.equal(G.poner('router', 5, 2), null, 'bloqueada'); assert.equal(G.poner('toString', 5, 2), null);
  const t = G.poner('joystick', 5, 2); assert.ok(t); assert.equal(G.poner('cooler', 5, 2), null, 'ocupada');
  G.subir(t); G.subir(t); assert.equal(t.nv, 3); assert.equal(G.subir(t), false, 'en el último hay que elegir'); assert.ok(G.subir(t, 'b')); assert.equal(G.subir(t, 'a'), false);
  assert.equal(G.vender(t), t.gasto, 'antes de empezar se devuelve todo'); assert.equal(G.oro, 5000); assert.equal(G.vender(t), 0, 'no se vende dos veces');
  G.oro = 10; assert.equal(G.poner('joystick', 5, 2), null, 'sin oro');
  for (const k in TD.TORRES) for (const r of ['a', 'b']) { const Q = TD.crear(3); Q.oro = 1e5; const q = Q.poner(k, 5, 4); Q.subir(q); Q.subir(q); Q.subir(q, r); Q.ola = 5; Q.llamar(); correr(Q, 60); assert.ok(Number.isFinite(Q.oro) && Q.enemigos.every(e => Number.isFinite(e.hp + e.d + e.arm)), k + r); if (k !== 'streamer' && k !== 'cooler') assert.ok(q.bajas > 0, `${k} ${r} no elimina a nadie`); }
});

test('el hacker no se puede apuntar sin algo que lo descubra; el Lanzacartuchos no alcanza a los que vuelan', () => {
  const con = (torre, k) => { const G = TD.crear(3); G.oro = 1e5; G.moverHeroe(13, 0); G.heroe.x = 13; G.heroe.y = 0; for (const x of [4, 5, 6]) G.poner(torre, x, 2); G.ola = 8; G.llamar(); G.activas[0].cola = [{ k, c: 0, d: 1 }]; correr(G, 9); return G.enemigos[0] ? G.enemigos[0].hp / G.enemigos[0].max : 0; };
  assert.equal(con('joystick', 'hacker'), 1); assert.ok(con('antivirus', 'hacker') < 1); assert.equal(con('cartucho', 'popup'), 1); assert.ok(con('joystick', 'popup') < 1);
});

test('guardar y continuar deja la partida igual; el puntaje dice cuántas estrellas hay', () => {
  const G = partida(2, {}, 120); const g = JSON.parse(JSON.stringify(G.guardar())), H = TD.crear(2); H.cargar(g); assert.deepEqual(JSON.parse(JSON.stringify(H.guardar())), g);
  for (const [v, e] of [[20, 3], [17, 3], [16, 2], [9, 2], [8, 1], [1, 1]]) { const F = TD.crear(0); F.fin = 'gano'; F.vidas = v; F.superadas = 24; F.bajas = 9e5; F.adelantos = 99; assert.equal(Math.floor(F.puntaje() / 10000), e, `${v} vidas`); }
  const P = TD.crear(0); P.fin = 'perdio'; P.superadas = 90; P.bajas = 1e6; assert.ok(P.puntaje() < 10000, 'perder no da estrellas');
});

test('dificultad: jugando bien se gana, sin torres se pierde y el infinito termina', () => {
  for (const m of [0, 3, 5]) { const G = partida(m, {}); assert.equal(G.fin, 'gano', TD.MAPAS[m].nombre); }
  for (const m of [0, 7]) { const G = TD.crear(m); G.auto = true; G.llamar(); correr(G, 900); assert.equal(G.fin, 'perdio'); assert.ok(G.superadas < 8); }
  const I = partida(5, { infinito: true }); assert.equal(I.fin, 'perdio'); assert.ok(I.superadas >= 12 && I.superadas <= 60, `llegó a ${I.superadas}`);
});
