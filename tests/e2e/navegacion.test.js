// V29 · Barra de abajo, botón Atrás, amigos en el inicio, enlace de amigo, antigüedad y ▲/▼ del Billar.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { conJuego, abrir, prepararBase, prepararFirestore, esperar } = require('../lib/navegador');

let nav; const P = {}, U = {};
const lista = p => p.waitForFunction(() => Social.uid && document.getElementById('hdr-stats').style.display === 'flex', null, { timeout: 15000 });
async function entrar(p, n) {
  return p.evaluate(async nombre => {
    const c = firebase.auth.GoogleAuthProvider.credential(JSON.stringify({ sub: nombre + 'nav', email: nombre + '@test.com', email_verified: true, name: nombre }));
    return (await firebase.auth().signInWithCredential(c)).user.uid;
  }, n);
}
before(async () => {
  await prepararBase(); await prepararFirestore(); nav = await abrir();
  await Promise.all(['ana', 'beto', 'caro', 'dani'].map(async n => {
    const p = P[n] = await nav.pagina(n, { firestore: true });
    p.on('dialog', d => d.accept().catch(() => {}));
    await p.goto(nav.base + 'pages/social.html');
    U[n] = await entrar(p, n);
    await p.reload(); await lista(p);
  }));
});
after(async () => { if (nav) await nav.cerrar(); });
const S = (quien, fn, arg) => P[quien].evaluate(fn, arg);
const enlace = async (quien, de) => { await P[quien].goto(await S(de, () => Social.enlaceAmigo())); await lista(P[quien]); };
const solicitudes = (quien, n) => P[quien].waitForFunction(k => document.querySelectorAll('#requests-list [data-act="aceptar"]').length === k, n, { timeout: 8000 });

async function invitado(ancho, url = 'index.html') {
  const p = await nav.pagina('inv' + ancho, { viewport: { width: ancho, height: 780 } });
  await p.addInitScript(() => { localStorage.bandagamer_usuario_v2 = JSON.stringify({ nombre: 'Pepe', monedas: 500 }); });
  await p.goto(nav.base + url);
  await p.locator('#games-grid > *').first().waitFor({ state: 'attached' });
  return p;
}
const activa = p => p.evaluate(() => document.querySelector('.seccion.activa').id.replace('seccion-', '') + '/' + ((document.querySelector('#nav-abajo .activo') || {}).dataset || {}).nav);

for (const ancho of [360, 390]) test(`barra de abajo a ${ancho} px: 5 pestañas de 48 px, sin scroll horizontal, y Atrás vuelve a Inicio`, async () => {
  const p = await invitado(ancho);
  const b = await p.evaluate(() => [...document.querySelectorAll('#nav-abajo .nb-tab')].map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height, r.bottom]; }));
  assert.equal(b.length, 5);
  for (const [w, h, abajo] of b) assert.ok(w >= 48 && h >= 48 && abajo <= 780, `${w}×${h}`);
  assert.equal(await activa(p), 'inicio/inicio');
  for (const s of ['tienda', 'ranking', 'perfil']) {
    await p.click(`#nav-abajo [data-nav="${s}"]`);
    assert.equal(await activa(p), `${s}/${s}`);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, s);
  }
  await p.goBack();
  await p.waitForFunction(() => document.getElementById('seccion-inicio').classList.contains('activa'), null, { timeout: 3000 });
  assert.equal(await activa(p), 'inicio/inicio', 'un solo Atrás alcanza');
  await p.click('#nav-abajo [data-nav="tienda"]'); await p.click('#nav-abajo [data-nav="inicio"]');
  await esperar(300);
  assert.equal(await activa(p), 'inicio/inicio');
  assert.equal(await p.evaluate(() => history.state), null, 'tocar Inicio no deja entradas de más');
  assert.equal(await p.evaluate(() => document.getElementById('av-amigos-panel').textContent), '', 'el invitado no ve la fila de amigos');
  await p.focus('#buscador');
  assert.equal(await p.locator('#nav-abajo').isVisible(), false, 'con el teclado abierto se esconde');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('?seccion=tienda abre la tienda, recargar la mantiene y en la compu la barra no se ve', async () => {
  const p = await invitado(1280, 'index.html?seccion=tienda');
  await p.waitForFunction(() => document.querySelectorAll('#tienda-grid .tienda-card').length > 3, null, { timeout: 10000 });
  assert.match(await activa(p), /^tienda/);
  assert.equal(await p.locator('#nav-abajo').isVisible(), false);
  assert.equal(await p.evaluate(() => location.search), '');
  await p.reload(); await p.locator('#tienda-grid .tienda-card').first().waitFor({ timeout: 10000 });
  assert.match(await activa(p), /^tienda/);
  await p.goBack(); await p.waitForFunction(() => document.getElementById('seccion-inicio').classList.contains('activa'));
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('el enlace pregunta y manda una solicitud: no crea la amistad', async () => {
  await enlace('beto', 'ana');
  await P.beto.locator('#enlace-ok').waitFor();
  assert.match(await S('beto', () => document.getElementById('enlace-cuerpo').textContent), /ana te invitó/);
  assert.equal(await S('beto', () => location.search), '', 'recargar no vuelve a preguntar');
  assert.equal(await S('beto', u => Social.estadoAmistad(u), U.ana), 'none', 'abrir el enlace no manda nada');
  await P.beto.click('#enlace-ok');
  await solicitudes('ana', 1);
  assert.equal(await S('beto', u => Social.estadoAmistad(u), U.ana), 'pending_out');
  // Ana abre el enlace de Beto: ya tiene su solicitud y la acepta
  await enlace('ana', 'beto');
  await P.ana.locator('#enlace-ok', { hasText: 'Aceptar' }).click();
  await P.beto.waitForFunction(() => _amigosListos && _amigos.length === 1, null, { timeout: 8000 });
  await P.beto.waitForFunction(() => /Amigos desde hoy/.test(document.getElementById('amigos-list').textContent), null, { timeout: 8000 });
});

test('el enlace respeta los bloqueos en los dos sentidos', async () => {
  await S('caro', u => Social.bloquear(u, 'dani'), U.dani);
  await enlace('dani', 'caro');
  await P.dani.click('#enlace-ok');
  await P.dani.waitForFunction(() => /no recibe solicitudes/.test(document.getElementById('toast').textContent), null, { timeout: 8000 });
  assert.equal(await S('dani', u => Social.estadoAmistad(u), U.caro), 'none');
  await enlace('caro', 'dani');
  await P.caro.locator('#enlace-ok', { hasText: 'Desbloquear' }).waitFor();
  assert.match((await S('caro', u => Social.enviarSolicitud(u), U.dani)).error, /bloqueada/);
  await solicitudes('dani', 0);
});

test('enlace propio, inválido o de una cuenta que no existe: solo avisa', async () => {
  for (const [id, r] of [[U.dani, /tu propio enlace/], ['noexiste123456', /no es válido/], ['<img src=x>', /no es válido/]]) {
    await P.dani.goto(nav.base + 'pages/social.html?amigo=' + encodeURIComponent(id));
    await P.dani.waitForFunction(x => new RegExp(x).test(document.getElementById('toast').textContent), r.source, { timeout: 15000 });
    assert.equal(await P.dani.locator('#enlace-modal').isVisible(), false);
  }
});

test('abrir el enlace sin sesión: al entrar con Google se retoma', async () => {
  const p = await nav.pagina('eva', { firestore: true });
  await p.goto(nav.base + 'pages/social.html?amigo=' + U.dani);
  await p.getByText('te mostramos quién te invitó').waitFor();
  await p.getByText('Ir al inicio').click();
  await p.locator('#login-screen').waitFor({ timeout: 10000 });
  await entrar(p, 'eva');
  await p.locator('#enlace-ok', { hasText: 'Mandar solicitud' }).waitFor({ timeout: 15000 });
  assert.match(await p.locator('#enlace-cuerpo').textContent(), /dani te invitó/);
  await p.context().close();
});

test('inicio: En línea y Favoritos, y desde ahí al chat y al desafío', async () => {
  const p = P.ana;
  await p.goto(nav.base + 'index.html');
  const amigo = p.locator('.na-amigo');
  await amigo.waitFor({ timeout: 15000 });
  await p.waitForFunction(() => /beto/.test(document.querySelector('.na-fila').textContent), null, { timeout: 8000 });
  assert.match(await p.locator('.na-fila').textContent(), /En línea/);
  // Beto entra a un juego con sala: aparece "Unirse"
  await S('beto', () => Social.setJugando('Billar 8', 'game-055', 'ABCD'));
  await p.waitForFunction(() => /Billar 8/.test(document.querySelector('.na-fila').textContent), null, { timeout: 8000 });
  await amigo.click();
  assert.equal(await p.locator('.na-accion', { hasText: 'Unirse' }).getAttribute('href'), 'pages/juego.html?id=game-055&room=ABCD');
  assert.match(await p.locator('.na-hoja').textContent(), /Amigos desde hoy/);
  for (const h of await p.evaluate(() => [...document.querySelectorAll('.na-accion, .na-cerrar, .na-tab, .na-invitar, .na-amigo')].map(e => Math.min(e.getBoundingClientRect().height, e.getBoundingClientRect().width)))) assert.ok(h >= 48, `${h}`);
  await p.locator('.na-accion', { hasText: 'Marcar como favorito' }).click();
  await p.locator('.na-tab', { hasText: 'Favoritos 1' }).click();
  await S('beto', () => Social.goOffline());
  await p.waitForFunction(() => /betoDesconectado/.test(document.querySelector('.na-fila').textContent), null, { timeout: 8000 });
  await p.locator('.na-tab', { hasText: 'En línea' }).click();
  assert.match(await p.locator('.na-fila').textContent(), /Ningún amigo en línea/);
  await p.locator('.na-tab', { hasText: 'Favoritos' }).click();
  await amigo.click(); await p.locator('.na-accion', { hasText: 'Chatear' }).click();
  await p.waitForFunction(() => document.getElementById('chat-partner-name') && document.getElementById('chat-partner-name').textContent === 'beto', null, { timeout: 15000 });
  await p.goto(nav.base + 'pages/social.html#desafiar=' + U.beto).catch(() => {}); await p.reload();
  await p.waitForFunction(() => document.getElementById('desafio-modal').classList.contains('show') && document.getElementById('desafio-nombre').textContent === 'beto', null, { timeout: 15000 });
  assert.deepEqual(p.errores, []);
});

test('Social en el celu: barra, botones de 48 px y sin scroll horizontal', async () => {
  const p = P.beto; await p.setViewportSize({ width: 360, height: 780 });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await p.evaluate(() => document.querySelector('#nav-abajo .activo').dataset.nav), 'social');
  assert.ok((await p.locator('#btn-enlace').boundingBox()).height >= 48);
  await p.locator('#nav-abajo [data-nav="tienda"]').click();
  await p.waitForFunction(() => document.getElementById('seccion-tienda') && document.getElementById('seccion-tienda').classList.contains('activa'), null, { timeout: 15000 });
});

test('compartir copia el enlace si el celu no tiene menú de compartir', async () => {
  const p = P.caro;
  await p.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__c = t; } }, configurable: true }); });
  await p.evaluate(() => Nav.compartir());
  assert.match(await p.evaluate(() => window.__c), new RegExp('/pages/social\\.html\\?amigo=' + U.caro + '$'));
});

test('antigüedad de la amistad', async () => {
  const r = await S('caro', () => [0, 1, 12, 29, 30, 75, 364, 365, 800, -5].map(d => Social.antiguedad({ toMillis: () => 1e12 - d * 864e5 }, 1e12)).concat(Social.antiguedad(null), Social.antiguedad('x')));
  assert.deepEqual(r, ['Amigos desde hoy', 'Amigos hace 1 día', 'Amigos hace 12 días', 'Amigos hace 29 días', 'Amigos hace 1 mes', 'Amigos hace 2 meses', 'Amigos hace 11 meses', 'Amigos hace 1 año', 'Amigos hace 2 años', 'Amigos desde hoy', '', '']);
});

for (const [w, h] of [[360, 740], [740, 360]]) test(`Billar ${w}×${h}: ▲/▼ mueven apenas la puntería y mantener apretado repite`, async () => {
  // El juego guarda todo en su módulo: se le agrega una ventanita para leer el ángulo
  const conVentanita = { base: nav.base, pagina: async n => {
    const pg = await nav.pagina(n, { viewport: { width: w, height: h } });
    await pg.route('**/juego-local-41.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(__dirname, '../../pages/games/juego-local-41.html'), 'utf8')
      .replace('const canControl =', 'window.__t = { G, puede: () => canControl() }; const canControl =') }));
    return pg;
  } };
  const { p, f } = await conJuego(conVentanita, 'juego-local-41.html');
  await f.click('#btnCpu');
  await f.waitForFunction(() => __t.puede(), null, { timeout: 8000 });
  const ang = () => f.evaluate(() => __t.G.aim.angle);
  const caja = async id => { const b = await f.locator(id).boundingBox(); assert.ok(b.width >= 48 && b.height >= 48 && b.x >= 0 && b.x + b.width <= w && b.y + b.height <= h, id + JSON.stringify(b)); };
  await caja('#fineUp'); await caja('#fineDown');
  const a0 = await ang();
  await f.click('#fineUp'); const a1 = await ang();
  assert.ok(Math.abs(Math.abs(a1 - a0) - 0.001) < 1e-9);
  await f.click('#fineDown'); assert.ok(Math.abs(await ang() - a0) < 1e-9, 'uno deshace al otro');
  await f.hover('#fineDown'); await p.mouse.down(); await esperar(900); await p.mouse.up();
  const a2 = await ang(); assert.ok(Math.abs(a2 - a0) > 0.004);
  await esperar(250); assert.equal(await ang(), a2, 'al soltar para');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});
