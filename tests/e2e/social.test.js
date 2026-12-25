// V26.3 · Social de punta a punta con Firestore en el emulador: chat entre amigos, bloquear y grupos.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { abrir, prepararBase, prepararFirestore, esperar } = require('../lib/navegador');

let nav; const P = {}, U = {};
before(async () => {
  await prepararBase(); await prepararFirestore(); nav = await abrir();
  await Promise.all(['ana', 'beto', 'caro'].map(async n => {
    const p = P[n] = await nav.pagina(n, { firestore: true });
    p.on('dialog', d => d.accept().catch(() => {}));
    await p.goto(nav.base + 'pages/social.html');
    U[n] = await p.evaluate(async nombre => {
      const c = firebase.auth.GoogleAuthProvider.credential(JSON.stringify({ sub: nombre + 'soc', email: nombre + '@test.com', email_verified: true, name: nombre }));
      return (await firebase.auth().signInWithCredential(c)).user.uid;
    }, n);
    await p.reload();
    await p.waitForFunction(() => Social.uid && document.getElementById('hdr-stats').style.display === 'flex', null, { timeout: 15000 });
  }));
});
after(async () => { if (nav) await nav.cerrar(); });

const S = (quien, fn, arg) => P[quien].evaluate(fn, arg);
async function amigar(a, b) {
  assert.equal((await S(a, u => Social.enviarSolicitud(u), U[b])).ok, true);
  await S(b, u => Social.aceptarSolicitud(u), U[a]);
}
const escribir = (de, para, t) => S(de, async ([u, x]) => { try { await Social.enviarMensaje(u, x); return 'ok'; } catch (e) { return e.message; } }, [U[para], t]);

test('chat, desafío e invitación: entre amigos andan; entre desconocidos, no', async () => {
  assert.equal(await escribir('ana', 'beto', 'hola'), 'Solo podés escribirle a tus amigos');
  const r = await S('ana', u => Social.desafiar(u, 'game-060', 'Cuatro en Línea'), U.beto);
  assert.equal(r.ok, false); assert.match(r.error, /amigos/);
  await amigar('ana', 'beto');
  assert.equal(await escribir('ana', 'beto', 'hola'), 'ok');
  assert.equal((await S('ana', u => Social.desafiar(u, 'game-060', 'Cuatro en Línea'), U.beto)).ok, true);
  assert.equal((await S('ana', u => Social.invitarAJuego(u, 'game-060', 'Cuatro en Línea'), U.beto)).ok, true);
  await P.beto.waitForFunction(() => _chatsCache.length === 1 && document.getElementById('invites-badge').textContent === '1');
});

test('dejar de ser amigos: la charla se lee, pero no se puede escribir', async () => {
  await P.beto.waitForFunction(() => _amigosListos && _amigos.length === 1);
  await S('beto', () => document.querySelector('#chat-list .chat-item').click());
  await P.beto.waitForFunction(() => /hola/.test(document.getElementById('chat-messages').textContent));
  assert.equal(await S('beto', () => getComputedStyle(document.getElementById('chat-input-row')).display), 'flex');
  await S('ana', u => Social.eliminarAmigo(u), U.beto);
  await P.beto.waitForFunction(() => getComputedStyle(document.getElementById('chat-no-amigos')).display !== 'none');
  assert.equal(await S('beto', () => getComputedStyle(document.getElementById('chat-input-row')).display), 'none');
  assert.match(await S('beto', () => document.getElementById('chat-messages').textContent), /hola/);
  await S('beto', () => { closeChatWindow(); });
  assert.match(await S('beto', () => document.getElementById('chat-list').textContent), /ana/i, 'muestra el nombre, no el código de la cuenta');
});

test('bloquear y desbloquear desde la página', async () => {
  await amigar('ana', 'beto');
  await P.beto.waitForFunction(() => _amigos.length === 1);
  await S('beto', () => { document.querySelector('#chat-list .chat-item').click(); document.getElementById('chat-bloquear').click(); });
  await P.beto.waitForFunction(() => /Bloqueados \(1\)/.test(document.getElementById('bloqueados-list').textContent) && !_amigos.length);
  assert.equal(await S('beto', () => document.querySelectorAll('#chat-list .chat-item').length), 0, 'la charla se oculta');
  await P.beto.waitForFunction(() => getComputedStyle(document.getElementById('invites-badge')).display === 'none');
  assert.equal(await escribir('ana', 'beto', 'che'), 'Solo podés escribirle a tus amigos');
  assert.match((await S('ana', u => Social.enviarSolicitud(u), U.beto)).error || '', /no recibe solicitudes/);
  await S('beto', () => { document.querySelector('#bloqueados-list details').open = true; document.querySelector('#bloqueados-list [data-act="desbloquear"]').click(); });
  await P.beto.waitForFunction(() => !document.getElementById('bloqueados-list').textContent);
  await amigar('ana', 'beto');
  assert.equal(await escribir('ana', 'beto', 'volvimos'), 'ok');
});

test('V26.4 · un perfil que llega tarde no devuelve a la lista a quien ya no es amigo', async () => {
  await S('ana', u => Social.eliminarAmigo(u), U.beto);
  await P.beto.waitForFunction(() => !_amigos.length);
  await S('beto', () => { window._perfil = Social.getPerfil; Social.getPerfil = async u => { const p = await _perfil(u); await new Promise(r => setTimeout(r, 1500)); return p; }; });
  await amigar('ana', 'beto');
  await P.beto.waitForFunction(() => _amigos.length === 1);
  await S('beto', u => Social.eliminarAmigo(u), U.ana);
  await P.beto.waitForFunction(() => !_amigos.length);
  await esperar(2200);
  assert.equal(await S('beto', () => _amigos.length), 0);
  await S('beto', () => { Social.getPerfil = _perfil; });
  await amigar('ana', 'beto');
  await P.beto.waitForFunction(() => _amigos.length === 1 && _amigos[0].nombre);
});

test('grupos: agregar, sacar, traspaso al irse la dueña y borrado con el último', async () => {
  const malo = await S('ana', u => Social.crearGrupo('Barrio', '👥', [u]), U.caro);
  assert.match(malo.error, /amigos/);
  const g = await S('ana', u => Social.crearGrupo('Barrio', '👥', [u]), U.beto);
  assert.equal(g.ok, true);
  assert.match((await S('beto', ([id, u]) => Social.agregarAlGrupo(id, [u]), [g.id, U.caro])).error, /amigos/);
  await amigar('beto', 'caro');
  assert.equal((await S('beto', ([id, u]) => Social.agregarAlGrupo(id, [u]), [g.id, U.caro])).ok, true);
  assert.match((await S('beto', ([id, u]) => Social.sacarDelGrupo(id, u), [g.id, U.caro])).error, /quien maneja/);
  // La dueña la saca desde el modal de miembros
  await P.ana.waitForFunction(() => _grupos.length === 1 && _grupos[0].members.length === 3);
  await S('ana', () => { abrirGrupo(_grupos[0].id); abrirMiembros(); });
  assert.equal(await S('ana', () => document.querySelectorAll('[data-act="sacar-miembro"]').length), 2);
  await S('ana', u => document.querySelector(`[data-act="sacar-miembro"][data-uid="${u}"]`).click(), U.caro);
  await P.caro.waitForFunction(() => _grupos.length === 0);
  assert.equal((await S('beto', ([id, u]) => Social.agregarAlGrupo(id, [u]), [g.id, U.caro])).ok, true);
  // Se va la dueña: queda Beto a cargo
  await S('ana', () => salirGrupo());
  await P.ana.waitForFunction(() => _grupos.length === 0);
  await P.beto.waitForFunction(() => _grupos.length === 1 && _grupos[0].owner === Social.uid);
  // Salen los dos que quedan a la vez: el grupo y los mensajes desaparecen
  await Promise.all(['beto', 'caro'].map(q => S(q, id => Social.salirDelGrupo(id), g.id)));
  const doc = async ruta => (await fetch(`http://127.0.0.1:8080/v1/projects/gor2games-657f7/databases/(default)/documents/${ruta}`, { headers: { Authorization: 'Bearer owner' } })).json();
  assert.equal((await doc('groups/' + g.id)).error.code, 404);
  assert.deepEqual((await doc(`groups/${g.id}/messages`)).documents || [], []);
});

test('V26.4 · grupos: los mensajes de una persona bloqueada no se ven, tampoco los que ya estaban en pantalla', async () => {
  await amigar('ana', 'beto').catch(() => {});
  const gid = (await S('ana', u => Social.crearGrupo('Bloqueos', '👥', [u]), U.beto)).id;
  await P.beto.waitForFunction(g => _grupos.some(x => x.id === g), gid);
  await S('beto', g => abrirGrupo(g), gid);
  await S('ana', g => Social.enviarMensajeGrupo(g, 'hola de ana'), gid);
  const ve = () => P.beto.waitForFunction(() => /hola de ana/.test(document.getElementById('grp-messages').textContent));
  await ve();
  await S('beto', u => Social.bloquear(u, 'ana'), U.ana);
  await P.beto.waitForFunction(() => !/hola de ana/.test(document.getElementById('grp-messages').textContent));
  assert.doesNotMatch(await S('beto', () => document.getElementById('grp-list').textContent), /hola de ana/, 'tampoco en la lista de grupos');
  await S('beto', u => Social.desbloquear(u), U.ana);
  await ve();
  await amigar('ana', 'beto');      // bloquear cortó la amistad
  await S('beto', () => cerrarGrupo());
  for (const q of ['beto', 'ana']) assert.ok(!(await S(q, g => Social.salirDelGrupo(g), gid) || {}).error);
  await P.beto.waitForFunction(() => !_grupos.length);
});

test('la ventana de chat y los botones entran en 360 px', async () => {
  await P.beto.setViewportSize({ width: 360, height: 740 });
  await S('beto', () => { switchTab('chat'); document.querySelector('#chat-list .chat-item').click(); });
  await esperar(300);
  const afuera = () => S('beto', () => [...document.querySelectorAll('body *')].filter(e => e.checkVisibility() && e.id !== 'toast' && e.getBoundingClientRect().right > innerWidth + 1).map(e => `${e.tagName}#${e.id}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`));
  assert.deepEqual(await afuera(), []);
  await S('beto', () => { closeChatWindow(); switchTab('amigos'); });
  assert.deepEqual(await afuera(), []);
  assert.equal((await S('beto', u => Social.crearGrupo('Los del barrio de siempre', '👥', [u]), U.caro)).ok, true);
  await P.beto.waitForFunction(() => _grupos.length === 1);
  await S('beto', () => abrirGrupo(_grupos[0].id));
  await esperar(300);
  assert.deepEqual(await afuera(), []);
  if (process.env.CAPTURA) { await P.beto.screenshot({ path: process.env.CAPTURA + '/grupo.png' }); await S('beto', () => { abrirMiembros(); }); await P.beto.screenshot({ path: process.env.CAPTURA + '/miembros.png' }); await S('beto', () => { cerrarMiembros(); switchTab('chat'); document.querySelector('#chat-list .chat-item').click(); }); await esperar(400); await P.beto.screenshot({ path: process.env.CAPTURA + '/chat.png' }); }
  for (const n of ['ana', 'beto', 'caro']) assert.deepEqual(P[n].errores, []);
});

test('V27: amigos favoritos arriba y burbuja del chat visible para el otro', async () => {
  if (!(await S('ana', u => _amigos.some(a => a.uid === u), U.beto))) await amigar('ana', 'beto');
  if (!(await S('ana', u => _amigos.some(a => a.uid === u), U.caro))) await amigar('ana', 'caro');
  await P.ana.waitForFunction(() => document.querySelectorAll('.fav-btn').length >= 2);
  const orden = () => S('ana', () => [...document.querySelectorAll('.fav-btn')].map(b => b.dataset.uid));
  const ultimo = (await orden()).pop();
  await S('ana', u => document.querySelector(`.fav-btn[data-uid="${u}"]`).click(), ultimo);
  await P.ana.waitForFunction(u => { const b = document.querySelector('.fav-btn'); return b && b.dataset.uid === u && b.textContent === '♥'; }, ultimo);
  await P.ana.reload(); await P.ana.waitForFunction(u => { const b = document.querySelector('.fav-btn'); return b && b.dataset.uid === u && b.textContent === '♥'; }, ultimo);
  await S('ana', u => document.querySelector(`.fav-btn[data-uid="${u}"]`).click(), ultimo);
  await P.ana.waitForFunction(() => !document.querySelector('.fav-btn.on'));
  // Un id inventado en el perfil no mete CSS propio: sale siempre del catálogo
  assert.equal(await escribir('beto', 'ana', 'miren mi burbuja'), 'ok');
  await P.ana.waitForFunction(u => _amigosListos && _amigos.some(a => a.uid === u), U.beto);
  const estilo = async burbuja => {
    await S('ana', ([u, b]) => { openChatWindow(u, 'beto', '😊'); _amigos.find(a => a.uid === u).accesorios = { burbuja: b }; }, [U.beto, burbuja]);
    await P.ana.waitForFunction(() => /miren mi burbuja/.test(document.getElementById('chat-messages').textContent));
    return S('ana', () => [...document.querySelectorAll('#chat-messages .msg.theirs')].pop().getAttribute('style') || '');
  };
  assert.match(await estilo('chat_gold'), /#ffb800/);
  assert.doesNotMatch(await estilo('x;position:fixed"onclick="1'), /fixed|onclick/);
});
