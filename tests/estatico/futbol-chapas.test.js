// V30 · Fútbol de Chapas: reglas y física, sin navegador. Los dos celulares tienen que llegar exactamente a lo mismo.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const txt = fs.readFileSync(path.join(__dirname, '..', '..', 'pages', 'games', 'futbol-chapas.html'), 'utf8');
const reglas = txt.split('/*REGLAS*/')[1].split('/*REGLAS:FIN*/')[0];
const { Chapas, sha256, sellar, planIA } = new Function(reglas + ';return { Chapas, sha256, sellar, planIA };')();

// Azar con semilla: la prueba siempre juega lo mismo
const azar = s => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; let t = s ^ s >>> 12; t = Math.imul(t, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
const plan = r => { const f = new Set(); while (f.size < 3) f.add(r() * 5 | 0); return [...f].map(k => { const a = r() * 6.283; return [k, Math.trunc(99 * Math.cos(a)), Math.trunc(99 * Math.sin(a))]; }); };
const espejo = p => p.map(([f, x, y]) => [f, 0 - x, 0 - y]);

test('la física usa solo enteros, nadie se sale y las dos mitades son iguales', () => {
  const r = azar(7); let goles = 0;
  for (let i = 0; i < 1500; i++) {
    const [f, g, a, b] = [r() * 4 | 0, r() * 4 | 0, plan(r), plan(r)];
    const x = Chapas.simular(Chapas.colocar(f, g, -1), [a, b]), y = Chapas.simular(Chapas.colocar(g, f, -1), [espejo(b), espejo(a)]);
    x.c.forEach((q, k) => {
      assert.ok(Number.isInteger(q.x) && Number.isInteger(q.y), 'posición no entera');
      assert.ok(Math.abs(q.x) <= Chapas.HW + 2000 && (k === 0 || Math.abs(q.y) <= Chapas.HH + 2000), `el cuerpo ${k} se salió: ${q.x},${q.y}`);
      const z = y.c[k === 0 ? 0 : k < 6 ? k + 5 : k - 5];
      assert.ok(q.x + z.x === 0 && q.y + z.y === 0, 'dado vuelta tiene que dar lo mismo');
    });
    assert.equal(x.gol < 0 ? -1 : 1 - x.gol, y.gol);
    if (x.gol >= 0) goles++;
  }
  assert.ok(goles > 50, 'tiene que haber goles');
  assert.ok(!/Math\.(sin|cos|random|atan2|hypot|pow|exp|log)/.test(reglas.split('// SHA-256')[0].split('const Chapas')[1]), 'funciones que pueden variar entre celulares');
});

test('V30.1 · la pelota que frena pisando la línea es gol, y nunca queda trabada en el arco', () => {
  const con = (x, y) => Chapas.simular(Chapas.colocar(1, 1, -1).map((b, i) => i ? b : { ...b, x, y }), [[[4, 1, 0]], []]).gol;
  for (const y of [245001, 250000, 256000, 264000]) assert.deepEqual([con(60000, y), con(60000, -y)], [1, 0], `y = ${y}`);
  assert.deepEqual([con(60000, 245000), con(60000, -245000), con(100000, 245000)], [-1, -1, -1], 'antes de la línea, o contra la pared, no');
  // Tiros al arco de cualquier fuerza: o es gol, o la pelota queda de la línea para acá
  const r = azar(31); let cerca = 0;
  for (let i = 0; i < 4000; i++) {
    const c = Chapas.colocar(1, 1, -1); c[0].x = Math.trunc(r() * 140 - 70) * 1000; c[0].y = -200000; c[5].x = c[0].x; c[5].y = -160000;
    const q = Chapas.simular(c, [[[4, Math.trunc(r() * 20 - 10), -10 - Math.trunc(r() * 80)]], []]);
    if (q.gol < 0) { assert.ok(Math.abs(q.c[0].y) <= Chapas.HH - Chapas.R[0], `quedó en ${q.c[0].y}`); if (q.c[0].y < -235000) cerca++; }
  }
  assert.ok(cerca > 0);
});

test('partido de referencia: si cambia la física hay que subir VERSION', () => {
  const r = azar(2026); let c = Chapas.colocar(1, 2, -1);
  for (let i = 0; i < 12; i++) { const x = Chapas.simular(c, [plan(r), plan(r)]); c = x.gol >= 0 ? Chapas.colocar(0, 3, 1 - x.gol) : x.c; }
  assert.deepEqual([Chapas.VERSION, Chapas.huella(c, [0, 0], 12)], [2, 'e03fed1d'], 'cambió la física: subí VERSION en futbol-chapas.html y actualizá esta huella');
});

test('jugadas: se aceptan las válidas y se rechaza el resto', () => {
  assert.deepEqual(Chapas.leerPlan(''), []);
  assert.deepEqual(Chapas.leerPlan('0,10,-20;4,0,100'), [[0, 10, -20], [4, 0, 100]]);
  for (const malo of ['5,1,1', '0,1', '0,100,100', '1,5,5;1,6,6', '0,1,1;1,1,1;2,1,1;3,1,1', '0,1,1;', 'F1', '0,999,0', '<b>', null, 3]) assert.equal(Chapas.leerPlan(malo), null, String(malo));
});

test('formaciones: 4 distintas, 5 chapas adentro de su mitad y sin pisarse', () => {
  assert.equal(new Set(Chapas.FORMAS.map(f => f.id)).size, 4);
  for (let f = 0; f < 4; f++) for (const saca of [-1, 0, 1]) {
    const c = Chapas.colocar(f, f, saca);
    assert.equal(c.length, 11);
    for (let i = 0; i < 11; i++) {
      if (i) assert.ok(i < 6 ? c[i].y > 0 : c[i].y < 0);
      for (let j = i + 1; j < 11; j++) assert.ok(Math.hypot(c[i].x - c[j].x, c[i].y - c[j].y) >= Chapas.R[i] + Chapas.R[j], `${Chapas.FORMAS[f].id}: ${i} y ${j} se pisan`);
    }
  }
});

test('el sello es SHA-256 de verdad y cambia con el asiento y la ronda', () => {
  for (const s of ['', 'abc', 'ñandú⚽', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(200)]) assert.equal(sha256(s), crypto.createHash('sha256').update(s).digest('hex'));
  assert.equal(new Set([sellar(0, 1, '', 'a'), sellar(1, 1, '', 'a'), sellar(0, 2, '', 'a'), sellar(0, 1, '', 'b')]).size, 4);
});

test('la IA siempre propone jugadas válidas y la difícil le gana a la fácil', () => {
  const r = azar(99); let a = 0, b = 0, c = null, saca = -1;
  for (let i = 0; i < 45; i++) {
    c = c || Chapas.colocar(1, 1, saca);
    const p = [planIA(c, 0, 'dificil', r), planIA(c, 1, 'facil', r)];
    p.forEach(x => assert.ok(Chapas.leerPlan(Chapas.escribirPlan(x)), JSON.stringify(x)));
    const x = Chapas.simular(c, p); c = x.c;
    if (x.gol >= 0) { x.gol ? b++ : a++; saca = 1 - x.gol; c = null; }
  }
  assert.ok(a > b, `difícil ${a}, fácil ${b}`);
});
