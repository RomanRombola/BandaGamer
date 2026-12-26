// V27 · Ficha del juego (js/hub.js): modos, nivel, premios, misiones y avisos, con todos los juegos del SDK.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, conJuego, prepararBase, prepararFirestore, leer, esperar } = require('../lib/navegador');
const { juegos } = require('../../js/games-data.js');

const SDK = juegos.filter(j => j.av && !j.archivado && !j.retirado);
let nav;
before(async () => { await prepararBase(); await prepararFirestore(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

const usuario = p => p.evaluate(() => Storage.getUsuario());
async function ficha(nombre, id, opciones) {
  const p = await nav.pagina(nombre, opciones);
  await p.goto(`${nav.base}pages/juego.html?id=${id}`);
  await p.locator('#hub .hub-rango').waitFor();
  return p;
}
const pestana = (p, id) => p.locator(`.hub-tab[data-tab="${id}"]`).click();
const juego = async p => (await p.waitForSelector('#juego-iframe')).contentFrame();
const opcion = (p, t) => p.locator('.hub-op', { hasText: t });
const unirse = async (p, t) => { await opcion(p, t).click(); await p.locator('#hub-modal').getByText('Unirse', { exact: true }).click(); };
const cola = async () => Object.keys(await leer('avMatch') || {});
const sinDesborde = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const chicos = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect()]).filter(([, r]) => r.width < 48 || r.height < 48).map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`), sel);

test('los juegos del SDK tienen ficha: explicación, tienda, ranking, sin desborde y botones de 48 px (360 y 390)', async () => {
  for (const width of [360, 390]) {
    const p = await nav.pagina('fichas' + width, { viewport: { width, height: 800 } });
    for (const j of width === 360 ? SDK : SDK.slice(0, 4)) {
      await p.goto(`${nav.base}pages/juego.html?id=${j.id}`);
      await p.locator('#hub .hub-rango').waitFor();
      assert.equal(await p.evaluate(() => document.getElementById('juego-iframe').getAttribute('src')), null, 'el juego no se carga hasta elegir');
      for (const t of ['jugar', 'comprar', 'ranking', 'como']) {
        await pestana(p, t);
        assert.ok(await sinDesborde(p), `${j.id} a ${width}: se corre de costado en ${t}`);
        assert.ok(await p.locator('#hub-cuerpo').evaluate(e => e.innerText.trim().length > 40), `${j.id}: ${t} vacía`);
        assert.deepEqual(await chicos(p, '.hub button'), [], `${j.id} ${t}`);
      }
      assert.ok(await p.locator('.hub-como li').count() >= 3, j.id + ' sin explicación');
    }
    assert.deepEqual(p.errores, []);
    await p.context().close();
  }
});

test('cada juego arranca la búsqueda que se eligió en la ficha: Casual y Ranked van a colas distintas', async () => {
  await Promise.all([0, 1, 2].map(async k => {
    for (const j of SDK.filter((_, i) => i % 3 === k)) for (const modo of ['casual', 'ranked']) {
      const [archivo] = j.embed_url.split('/').slice(-1), n = /ludo|generala|ocho|tutti/.test(archivo) ? 3 : 2;
      const g = await conJuego(nav, archivo, `?modo=${modo}&jugadores=${n}`);
      const [m] = await g.esperarMensaje('AV_FIND_MATCH');
      assert.equal(m.casual === true, modo === 'casual', `${archivo} ${modo}`);
      assert.equal(m.playersCount, n, `${archivo}: jugadores`);
      assert.deepEqual(g.p.errores, []);
      await g.p.context().close();
    }
  }));
});

test('cancelar la búsqueda libera la cola y vuelve a la ficha', async () => {
  const p = await ficha('cancela', 'game-061');
  await opcion(p, 'Partida rápida').click();
  await p.locator('.hub-mesas button', { hasText: '3' }).click();
  await p.locator('#hub-modal').getByText('Unirse', { exact: true }).click();
  for (let i = 0; i < 40 && !(await cola()).length; i++) await esperar(100);
  assert.deepEqual(await cola(), ['game-061_3_c']);
  await p.frameLocator('#juego-iframe').getByRole('button', { name: /cancelar/i }).click();
  await p.locator('#hub .hub-op').first().waitFor();
  await esperar(500);
  assert.deepEqual(await cola(), []); assert.equal(await leer('rooms'), null);
  // Y se puede volver a buscar, ahora en Ranked
  await unirse(p, 'Ranked');
  for (let i = 0; i < 40 && !(await cola()).length; i++) await esperar(100);
  assert.deepEqual(await cola(), ['game-061_2']);
  p.on('dialog', d => d.accept());
  await p.goBack();                                       // Atrás: confirma y vuelve a la ficha, no al inicio
  await p.locator('#hub .hub-op').first().waitFor(); await esperar(500);
  assert.deepEqual(await cola(), []);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

async function partida(modo, nombres) {
  const [A, B] = await Promise.all(nombres.map(n => ficha(n, 'game-060')));
  await Promise.all([unirse(A, modo), unirse(B, modo)]);
  for (const p of [A, B]) await p.waitForFunction(() => document.body.classList.contains('av-hud-on'), null, { timeout: 15000 });
  await esperar(800);
  for (const [p, r] of [[B, 'loss'], [A, 'win']]) await (await juego(p)).evaluate(result => AltoVicioSDK.reportMatchEnd({ mode: 'ranked', playersCount: 2, result }), r);
  await A.waitForFunction(async () => ((await Storage.getUsuario()).stats_juegos || {})['game-060'], null, { timeout: 15000 });
  await esperar(500);
  return [A, B];
}

test('desde la ficha: Partida rápida no toca el Elo, Ranked sí', async () => {
  const [A, B] = await partida('Partida rápida', ['rapA', 'rapB']);
  for (const p of [A, B]) assert.deepEqual((await usuario(p)).ranked || {}, {});
  // Respuestas rápidas: el emote llega al rival
  assert.deepEqual(await chicos(A, '#av-rapidas button'), []);
  await A.locator('#av-rapidas button').nth(1).click();
  await B.locator('.av-burbuja', { hasText: 'GG' }).first().waitFor({ timeout: 4000 });
  assert.equal(await A.locator('#av-rapidas').count(), 0);
  // Salir del juego vuelve a la ficha con el nivel ya sumado
  await (await juego(A)).evaluate(() => parent.postMessage({ type: 'AV_EXIT_GAME' }, '*'));
  await A.waitForFunction(() => /20 \/ 40 XP/.test((document.getElementById('hub-nivel') || {}).textContent || ''));
  for (const p of [A, B]) { assert.deepEqual(p.errores, []); await p.context().close(); }

  const [C, D] = await partida('Ranked', ['ranA', 'ranB']);
  assert.ok((await usuario(C)).ranked['game-060'].elo > 1000);
  assert.ok((await usuario(D)).ranked['game-060'].elo < 1000);
  for (const p of [C, D]) await p.context().close();
});

test('premios apilados, misión "Juego del día" y nivel del juego', async () => {
  const p = await nav.pagina('premios');
  await p.addInitScript(() => { if (!localStorage.bandagamer_usuario_v2) localStorage.bandagamer_usuario_v2 = JSON.stringify({ nombre: 'Pepe', xp: 0, nivel: 1, monedas: 0 }); });
  await p.goto(nav.base + 'index.html'); await p.locator('.av-mision-card').first().waitFor();
  const m = await p.evaluate(async () => (await Storage.getEstadoDiario()).misiones.find(x => x.id === 'm_juegodia'));
  assert.ok(SDK.some(j => j.id === m.juegoId)); assert.equal(m.actual, 0);
  // La cabecera no arranca con ceros inventados
  for (const f of ['index.html', 'pages/juego.html']) assert.doesNotMatch(await (await fetch(nav.base + f)).text(), /0\/1000 XP|>Nv\.1<|id="perfil-monedas">0</);
  const ir = p.locator('.av-mision-btn.ir[href]');
  await ir.waitFor({ state: 'attached' });
  await p.goto(nav.base + await ir.getAttribute('href'));
  await opcion(p, 'Todos los modos').click();
  const f = await juego(p);
  await f.waitForFunction(() => typeof AltoVicioSDK !== 'undefined'); await esperar(600);
  assert.equal(await p.locator('#av-aro').count(), 0, 'el aro se va cuando carga el juego');
  await p.evaluate(() => { window.__t = []; const o = toastJuego; toastJuego = t => { __t.push(t); o(t); }; });
  await f.evaluate(() => AltoVicioSDK.reportMatchEnd({ mode: 'solo', playersCount: 1, result: 'win' }));
  await p.waitForFunction(() => __t.some(t => /Juego del día/.test(t)), null, { timeout: 8000 });
  const t = await p.evaluate(() => __t);
  assert.match(t[0], /^¡Victoria!/); assert.ok(t.includes('⭐ +20 XP')); assert.ok(t.includes('🪙 +30 VicioCoins')); assert.ok(!t.some(x => /Elo/.test(x)));
  const u = await usuario(p);
  assert.equal(u.diario.juegos[m.juegoId], 1); assert.deepEqual(u.ranked || {}, {});
  const r = await p.evaluate(async () => { const a = await Storage.reclamarMision('m_juegodia'), b = await Storage.reclamarMision('m_juegodia'); return [a.ok, b.ok]; });
  assert.deepEqual(r, [true, false], 'se cobra una sola vez');
  await p.context().close();
});

test('nivel por juego: sale de las partidas ya jugadas', async () => {
  const p = await ficha('nivel', 'game-060');
  const n = s => p.evaluate(x => { const r = Storage.nivelJuego({ stats_juegos: { a: x } }, 'a'); return [r.xp, r.nivel, r.actual, r.meta, r.rango]; }, s);
  assert.deepEqual(await n(undefined), [0, 1, 0, 40, 'Principiante']);
  assert.deepEqual(await n({ jugadas: 3, ganadas: 1, empatadas: 1, perdidas: 1 }), [40, 2, 0, 80, 'Principiante']);
  assert.deepEqual(await n({ ganadas: 20 }), [400, 5, 0, 200, 'Aficionado']);
  assert.deepEqual(await n({ ganadas: 600 }), [12000, 25, 0, 1000, 'Maestro']);
  assert.deepEqual(await n({ ganadas: 'x', perdidas: -4 }), [0, 1, 0, 40, 'Principiante']);
  await p.context().close();
});

test('tienda de la ficha: comprar y equipar; el juego abre con eso puesto', async () => {
  const p = await ficha('compra', 'game-060');
  await p.evaluate(() => Storage.sumarMonedas(2000));
  await pestana(p, 'comprar');
  const it = juegos.find(j => j.id === 'game-060').cosmeticos.skin[1];
  const carta = p.locator('#hub .av-cos', { hasText: it.nombre }).first();
  await carta.click(); await carta.click();
  await p.locator('#hub .av-cos.eq', { hasText: it.nombre }).waitFor();
  assert.ok((await usuario(p)).items_juegos['game-060'].includes('skin_' + it.id));
  await pestana(p, 'jugar');
  await opcion(p, 'Todos los modos').click();
  assert.match(await p.getAttribute('#juego-iframe', 'src'), new RegExp('skin=' + it.id + '$'));
  await p.context().close();
});

test('ventanas, aviso de reconexión y accesos directos', async () => {
  const p = await ficha('ventanas', 'game-060');
  await p.locator('.hub-info').click();
  assert.match(await p.locator('#hub-modal').innerText(), /Bronce[\s\S]*Platino/);
  assert.deepEqual(await chicos(p, '#hub-modal button'), []);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#hub-modal').count(), 0);
  await p.evaluate(() => AVHub.red(false)); await p.locator('#av-red').waitFor();
  assert.ok(await sinDesborde(p));
  await p.evaluate(() => AVHub.red(true)); assert.equal(await p.locator('#av-red').count(), 0);
  // Sin conexión no se intenta buscar
  await p.context().setOffline(true); await unirse(p, 'Ranked');
  assert.ok(await p.evaluate(() => AVHub.abierto)); await p.context().setOffline(false);
  for (const q of ['&avroom=-Nabcdefghij', '&room=ABCD', '&directo=1']) {
    await p.goto(`${nav.base}pages/juego.html?id=game-060${q}`); await esperar(600);
    assert.equal(await p.locator('#hub').count(), 0, q);
    assert.ok(await p.getAttribute('#juego-iframe', 'src'), q);
  }
  await p.goto(nav.base + 'pages/juego.html?id=game-030'); await esperar(600);
  assert.equal(await p.locator('#hub').count(), 0, 'los juegos sin SDK siguen como antes');
  await p.context().close();
});
