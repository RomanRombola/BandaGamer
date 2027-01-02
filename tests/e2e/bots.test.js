// Ranked sin rival en los juegos de mesa: el bot del visor juega con su nombre (V22.1, V22.2),
// y un Solo común después vuelve al nombre de siempre.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, esperar, espiar, mensajes } = require('../lib/navegador');

let nav;
before(async () => { await prepararBase(); nav = await abrir(); });
after(async () => { if (nav) await nav.cerrar(); });

async function rankedSinRival(id, archivo, iniciar) {
  const P = await nav.pagina(archivo);
  await P.goto(`${nav.base}pages/juego.html?id=${id}&directo=1`);
  await esperar(2500);
  const fr = P.frame({ url: new RegExp(archivo) });
  await espiar(fr);
  if (iniciar) await fr.evaluate(iniciar);
  else {
    await fr.locator('button, .mode-btn, [onclick]').filter({ hasText: /Ranked/ }).first().click();
    await esperar(600);
    const dos = fr.locator('button, [onclick]').filter({ hasText: /^\s*2\s*(jugadores)?\s*$/i }).first();
    // Algunos juegos preguntan cuántos son después de tocar Ranked. Si ya está buscando, ese botón es el del menú, tapado por la espera
    const buscando = await fr.locator('#waitOverlay.show, #avWait.show').count();
    if (!buscando && await dos.count() && await dos.isVisible()) await dos.click();
  }
  await esperar(8500);
  const [m] = await mensajes(fr, 'AV_MATCH_BOT');
  await esperar(1500);
  return { P, fr, nombre: m && m.bot && m.bot.name };
}

const MESA = { 'game-060': 'cuatro-en-linea', 'game-061': 'ludo', 'game-062': 'generala', 'game-063': 'ocho-loco', 'game-064': 'batalla-naval', 'game-065': 'damas', 'game-066': 'tutti-frutti', 'game-076': 'reaccion-en-cadena' };
for (const [id, archivo] of Object.entries(MESA)) {
  test(`${archivo}: el bot usa su nombre y un Solo común lo borra`, async () => {
    const { P, fr, nombre } = await rankedSinRival(id, archivo);
    assert.ok(nombre, 'tiene que llegar AV_MATCH_BOT');
    assert.equal(await fr.evaluate(() => avBotNombre), nombre, 'el juego tiene que guardar el nombre del bot');
    const solo = await fr.evaluate(() => {
      const modo = typeof startGame === 'function' ? (document.body.innerHTML.includes("solo_easy") ? 'solo_easy' : 'solo') : 'solo';
      (typeof startGame === 'function' ? startGame : initMatch)(modo);
      return String(avBotNombre);
    });
    assert.equal(solo, 'null');
    assert.deepEqual(P.errores, []);
  });
}

test('ajedrez: el bot del Ranked conserva su nombre en la barra del tablero', async () => {
  const { P, fr, nombre } = await rankedSinRival('game-051', 'juego-local-37', () => buscarRanked());
  assert.ok(nombre, 'tiene que llegar AV_MATCH_BOT');
  assert.ok((await fr.evaluate(() => document.getElementById('name-top').textContent)).includes(nombre));
  // Girar el tablero vuelve a pintar las barras: antes se perdía el nombre ("IA Club (1350)")
  await fr.evaluate(() => { flipped = !flipped; actualizarBarrasJugadores(); });
  assert.ok((await fr.evaluate(() => document.getElementById('name-top').textContent)).includes(nombre), 'el nombre se perdió al repintar');
  assert.deepEqual(P.errores, []);
});
