// V26.2 · Arreglos puntuales de juegos.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { abrir, esperar, conJuego } = require('../lib/navegador');

let nav;
before(async () => { nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const SALA = (seat = 0) => ({ type: 'AV_ROOM_READY', seat, playersCount: 2, names: seat ? ['Rival', 'Vos'] : ['Vos', 'Rival'], seed: 777, privada: true, casual: true, ranked: false });

for (const modo of ['1P', 'Duelo']) {
  test(`Bullet Hell (${modo}): perder las 3 vidas entre balas llega a la pantalla final sin errores`, async () => {
    const j = await conJuego(nav, 'bullet-hell.html');
    if (modo === '1P') await j.f.evaluate(() => AVJuego.empezar('solo'));
    else {
      await j.f.evaluate(() => AVJuego.empezar('ranked'));
      await j.esperarMensaje('AV_FIND_MATCH'); await j.mandar(SALA());
      await j.f.waitForFunction(() => AVJuego.corriendo, null, { timeout: 8000 });
    }
    for (let v = 0; v < 3; v++) {
      await j.f.evaluate(() => {
        S.inv = 0; S.escudo = 0;
        for (let k = 0; k < 40; k++) S.balasE.push({ x: k < 20 ? 10 + k : S.x, y: k < 20 ? 100 : S.y, vx: 0, vy: 0, r: 5, color: '#fff' });
      });
      await esperar(400);
    }
    assert.equal(await j.f.evaluate(() => S.vidas), 0);
    if (modo === 'Duelo') await j.mandar({ type: 'AV_REMOTE_SCORE', seat: 1, score: 0, done: true });
    const fin = await j.esperarMensaje('AV_MATCH_END');
    assert.equal(fin.length, 1);
    await esperar(400);
    assert.equal(await j.f.evaluate(() => document.getElementById('avFin').checkVisibility()), true, 'se tiene que ver la pantalla final');
    assert.deepEqual(j.p.errores, []);
    await j.p.context().close();
  });
}

test('Cuatro en Línea: un doble toque tira una sola ficha', async () => {
  const j = await conJuego(nav, 'cuatro-en-linea.html');
  await j.f.evaluate(() => startGame('local'));
  const fichas = () => j.f.evaluate(() => board.flat().filter(Boolean).length);
  // Dos toques seguidos, incluso si la animación de la primera ya terminó
  await j.f.evaluate(() => { handleColumnClick(3); isLocked = false; handleColumnClick(3); });
  assert.equal(await fichas(), 1);
  await esperar(1200);
  await j.f.evaluate(() => handleColumnClick(3));
  assert.equal(await fichas(), 2, 'el turno siguiente se juega normal');
  await j.p.context().close();
});

test('Buscaminas: reiniciar después de perder no deja explosiones ni el cartel de la partida anterior', async () => {
  const j = await conJuego(nav, 'juego-local-8.html');
  await j.f.evaluate(() => { BG.ui.hide(); start({ clas: 'facil' }); G.abrir(40); G.abrir(G.C.findIndex((c, i) => G.esTrampa(i))); correr(); });
  assert.equal(await j.f.evaluate(() => state), 'over', 'la primera partida se perdió');
  await j.f.evaluate(() => BG.game.onRestart());
  await esperar(3200);   // el cartel de la partida perdida salía a los 2,5 s
  const r = await j.f.evaluate(() => ({ abiertas: G.C.filter(c => c.abierta || c.pisada).length, cartel: /CASI, CASI/.test(document.body.innerText), state, fin: G.fin }));
  assert.deepEqual(r, { abiertas: 0, cartel: false, state: 'play', fin: null });
  await j.p.context().close();
});

// ── Pantallas angostas ──
for (const w of [360, 390]) {
  test(`a ${w} px no se cortan los botones y los de arriba miden 48 px`, async () => {
    const revisar = async (archivo, preparar) => {
      const p = await nav.pagina(archivo, { viewport: { width: w, height: 640 }, hasTouch: true, isMobile: true });
      await p.goto(`${nav.base}pages/games/${archivo}`); await esperar(500);
      if (preparar) { await preparar(p); await esperar(500); }
      const r = await p.evaluate(() => {
        const ver = [...document.querySelectorAll('button, input, .bg-pill, #aviso > *')].filter(e => e.offsetParent && e.checkVisibility() && getComputedStyle(e).visibility !== 'hidden');
        const n = e => (e.id || e.textContent || e.className).trim().slice(0, 24);
        return {
          cortados: ver.filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); }).map(n),
          chicos: ver.filter(e => e.closest('.top-bar, .av-top, #bg-top') && e.tagName === 'BUTTON').filter(e => { const b = e.getBoundingClientRect(); return b.width < 48 || b.height < 48; }).map(n),
          letra: ver.filter(e => e.tagName === 'INPUT' && !/checkbox|range|radio/.test(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16).map(n),
        };
      });
      await p.context().close();
      return Object.entries(r).filter(([, v]) => v.length).map(([k, v]) => `${archivo} ${k}: ${v}`);
    };
    const fallas = [];
    const mesa = ['cuatro-en-linea', 'ludo', 'generala', 'ocho-loco', 'batalla-naval', 'damas', 'tutti-frutti', '2048', 'reaccion-en-cadena', 'bullet-hell', 'mina-de-cristales', 'juego-local-40'];
    for (const m of mesa) fallas.push(...await revisar(m + '.html'));
    fallas.push(...await revisar('juego-local-22.html'));
    fallas.push(...await revisar('juego-local-22.html', p => p.locator('button:visible').filter({ hasText: /DUELO TÁCTICO/ }).click()));
    fallas.push(...await revisar('juego-local-22.html', p => p.locator('button:visible').filter({ hasText: /SALA ONLINE/ }).click()));
    fallas.push(...await revisar('juego-local-37.html'));
    fallas.push(...await revisar('juego-local-37.html', p => p.locator('#btn-start-game').click()));
    fallas.push(...await revisar('operacion-87.html', p => p.locator('button:visible').filter({ hasText: /2 jugadores|Mismo Celu|cooperativo/i }).first().click()));
    assert.deepEqual(fallas, []);
  });
}

test('los botones del visor y sus campos de texto cumplen 48 px y 16 px', async () => {
  const p = await nav.pagina('visor', { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  await p.goto(nav.base + 'pages/juego.html?id=game-060&directo=1'); await esperar(1500);
  const r = await p.evaluate(() => ({
    chicos: [...document.querySelectorAll('.jp-top button')].filter(e => e.offsetParent).filter(e => { const b = e.getBoundingClientRect(); return b.width < 48 || b.height < 48 || b.right > innerWidth + 1; }).map(e => e.id),
    letra: getComputedStyle(document.getElementById('qc-texto')).fontSize,
  }));
  assert.deepEqual(r, { chicos: [], letra: '16px' });
  await p.goto(nav.base + 'pages/social.html'); await esperar(800);
  assert.equal(await p.evaluate(() => ['search-input', 'chat-input'].map(c => { const i = document.createElement('input'); i.className = c; document.body.appendChild(i); return getComputedStyle(i).fontSize; }).join()), '16px,16px');
  await p.context().close();
});

// ── Tutti Frutti ──
test('Tutti Frutti: lo que no es una palabra vale 0 y las palabras normales valen', async () => {
  const j = await conJuego(nav, 'tutti-frutti.html');
  const r = await j.f.evaluate(() => {
    const v = (w) => pareceValida(normalizeText(w), normalizeText(w)[0] || 'A');
    return {
      malas: ['m', 'mm', 'mmmm', 'mjkl', 'maaaa', 'm4r', 'mamamama', 'mskdjf', 'mrtghjk a', 'axqz', 'abcde', 'edcba'].filter(v),
      buenas: ['Mono', 'Ñandú', 'Dulce de leche', 'Trinidad y Tobago', 'Pingüino', 'Uva', 'Té', 'Abstracto', 'Quilmes', 'Qatar', 'Iraq', 'Haedo', 'Zoe', 'Luxemburgo'].filter(w => !v(w)),
      listado: [['nombre', 'zoe'], ['animal', 'benteveo'], ['pais', 'quilmes'], ['pais', 'haedo']].filter(([c, w]) => !esConocida(c, normalizeText(w))),
      propias: Object.entries(LISTADO).flatMap(([c, l]) => l.split(' ').map(normalizeText).filter(w => !pareceValida(w, w[0]))),
      banco: Object.entries(BOT_BANK).flatMap(([l, b]) => CATEGORIES.flatMap(c => b[c.id].filter(w => !pareceValida(normalizeText(w), l) || !esConocida(c.id, normalizeText(w))))),
    };
  });
  assert.deepEqual(r, { malas: [], buenas: [], listado: [], propias: [], banco: [] });
  await j.p.context().close();
});

async function tuttiOnline(seat) {
  const j = await conJuego(nav, 'tutti-frutti.html', '?desafio=1');
  await j.esperarMensaje('AV_FIND_MATCH'); await j.mandar(SALA(seat));
  await j.f.waitForFunction(() => document.getElementById('playScreen').classList.contains('active'), null, { timeout: 8000 });
  return j;
}
test('Tutti Frutti online: se puede impugnar una palabra dudosa y los dos llegan al mismo puntaje', async () => {
  const js = [await tuttiOnline(0), await tuttiOnline(1)];
  // El visor simulado: lo que manda uno le llega al otro
  const pasados = [0, 0], T = { AV_SEND_ANSWERS: 'AV_REMOTE_ANSWERS', AV_SEND_MOVE: 'AV_REMOTE_MOVE' };
  const cartero = async () => { for (const s of [0, 1]) { const todos = (await js[s].p.evaluate(() => __r)).filter(m => m && T[m.type]); for (const m of todos.slice(pasados[s])) await js[1 - s].mandar({ ...m, type: T[m.type], seat: s }); pasados[s] = todos.length; } };
  // Reparte hasta que los dos celulares muestren lo esperado (no un tiempo fijo: el de GitHub es más lento)
  const reparteHasta = async (fn, esperado) => {
    let v; const t = Date.now();
    do { await cartero(); await esperar(100); v = [await js[0].f.evaluate(fn), await js[1].f.evaluate(fn)]; } while (JSON.stringify(v) !== JSON.stringify([esperado, esperado]) && Date.now() - t < 10000);
    assert.deepEqual(v, [esperado, esperado]);
  };
  const puntos = () => historial[1] ? players.map(p => p.score) : null;
  assert.equal(await js[0].f.evaluate(() => activeLetter), await js[1].f.evaluate(() => activeLetter));
  await js[0].f.evaluate(() => { totalRounds = 1; }); await js[1].f.evaluate(() => { totalRounds = 1; });
  // 0 inventa un color; 1 deja uno del listado
  for (const s of [0, 1]) await js[s].f.evaluate(k => { const l = activeLetter; document.getElementById('inp-color').value = k ? BOT_BANK[l].color[0] : l + 'otilaneso'.replace(/^o/, /[AEIOU]/.test(l) ? 'r' : 'o'); submitCurrentForm(); }, s);
  await reparteHasta(puntos, [100, 100]);
  assert.equal(await js[0].f.locator('.impug').count(), 0, 'una palabra del listado no se puede impugnar');
  await js[1].f.locator('.impug').first().click();
  await reparteHasta(puntos, [0, 100]);
  // El resultado sale recién cuando los dos dieron el listo
  await js[0].f.locator('#btnNextRound').click();
  await reparteHasta(() => listos.has(0), true);
  assert.equal((await js[0].recibidos('AV_MATCH_END')).length, 0);
  await js[1].f.locator('#btnNextRound').click();
  await reparteHasta(() => gameOver, true);
  assert.equal((await js[0].esperarMensaje('AV_MATCH_END'))[0].payload.result, 'loss');
  assert.equal((await js[1].esperarMensaje('AV_MATCH_END'))[0].payload.result, 'win');
  assert.deepEqual([...js[0].p.errores, ...js[1].p.errores], []);
});

test('Tutti Frutti en Mismo Celu: la mesa anula una palabra tocándola', async () => {
  const j = await conJuego(nav, 'tutti-frutti.html');
  const r = await j.f.evaluate(() => {
    beginMatch('local', 2, 1); matchId++; activeLetter = 'M';
    roundAnswers = [{ animal: 'Mono' }, { animal: 'Morsa' }]; evaluateRound();
    const antes = players.map(p => p.score);
    document.querySelector('.impug').click();
    const anulada = players.map(p => p.score);
    document.querySelector('.impug').click();
    return { antes, anulada, despues: players.map(p => p.score) };
  });
  assert.deepEqual(r, { antes: [100, 100], anulada: [0, 100], despues: [100, 100] });
  await j.p.context().close();
});
