// V32 · Canciones de los juegos (kit/musica.js): acordes, notas e instrumentos que existen y melodías que duran lo que su parte.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const JUEGOS = path.join(__dirname, '..', '..', 'pages', 'games');
const w = {}; new Function('window', 'document', fs.readFileSync(path.join(JUEGOS, 'kit', 'musica.js'), 'utf8'))(w, { addEventListener() {} });
const V = /const V = '(\?v=\d+)'/.exec(fs.readFileSync(path.join(JUEGOS, '..', '..', 'sw.js'), 'utf8'))[1];

test('cada juego con música nueva tiene canciones que suenan bien armadas', () => {
  let n = 0;
  for (const f of fs.readdirSync(JUEGOS).filter(f => f.endsWith('.html'))) {
    const s = fs.readFileSync(path.join(JUEGOS, f), 'utf8'), c = /kit\/musica\.js(\?v=\d+)/.exec(s); if (!c) continue; n++;
    assert.equal(c[1], V, `${f}: el ?v de musica.js tiene que ser el de sw.js`);
    const i = s.indexOf('const CANCIONES = ['); assert.ok(i > 0, `${f}: falta CANCIONES`); const L = new Function(s.slice(i, s.indexOf('\n];', i) + 3) + 'return CANCIONES;')();
    L.forEach((q, k) => { const P = q.pasos || 16; assert.ok(q.bpm >= 50 && q.bpm <= 200);
      for (const x of [...(q.forma || '')]) assert.ok(q.partes[x], `${f} ${k}: parte ${x}`);
      for (const x in q.partes) { const [p] = w.Musica.compilar({ ...q, forma: x }); for (const m in p.mel) assert.equal(p.mel[m].n % (P * (m === 'melodia' ? q.partes[x].acordes.length : 1)), 0, `${f} canción ${k}, parte ${x}: ${m} dura ${p.mel[m].n} pasos`);
        for (const m in p.capas) { const l = p.capas[m]; if (m.startsWith('bateria')) { for (const b in l) if (typeof l[b] === 'string') assert.ok(w.Musica.BAT.includes(b), `${f}: batería ${b}`); } else { assert.ok(w.Musica.INS.includes(l.ins), `${f}: instrumento ${l.ins}`); if (l.pat) assert.equal(l.pat.length % P, 0, `${f} canción ${k}: patrón de ${m}`); } } } });
  }
  assert.ok(n >= 1);
});
