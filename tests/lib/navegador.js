// Navegador para las pruebas: Chromium con Firebase apuntando a los emuladores.
// La página pide el SDK compat a gstatic; acá se sirve el de node_modules (más un parche
// que llama useEmulator) para que las pruebas anden igual sin red y nunca toquen la base real.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { iniciar } = require('./servidor');

const NM = path.join(__dirname, '..', 'node_modules', 'firebase');
const DB_HOST = '127.0.0.1:9000';
const NS = 'gor2games-657f7-default-rtdb'; // el namespace que usa la página (databaseURL del proyecto)
const PARCHE = {
  database: `;(function(){var o=firebase.database,h=false;var f=function(){var d=o.apply(this,arguments);if(!h){h=true;d.useEmulator('127.0.0.1',9000);}return d;};Object.keys(o).forEach(function(k){f[k]=o[k];});f.ServerValue=o.ServerValue;firebase.database=f;})();`,
  // Solo con pagina(nombre, { firestore: true }): en el resto de las pruebas Firestore queda cortado
  firestore: `;(function(){var o=firebase.firestore,h=false;var f=function(){var d=o.apply(this,arguments);if(!h){h=true;d.useEmulator('127.0.0.1',8080);}return d;};Object.keys(o).forEach(function(k){f[k]=o[k];});f.FieldValue=o.FieldValue;f.Timestamp=o.Timestamp;firebase.firestore=f;})();`,
  auth: `;(function(){var o=firebase.auth,h=false;var f=function(){var a=o.apply(this,arguments);if(!h){h=true;a.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});}return a;};Object.keys(o).forEach(function(k){f[k]=o[k];});f.GoogleAuthProvider=o.GoogleAuthProvider;firebase.auth=f;})();`,
};
const ADMIN = { Authorization: 'Bearer owner' };
const esperar = ms => new Promise(r => setTimeout(r, ms));

// Lee o escribe la base del emulador como administrador (sin reglas).
const dbUrl = p => `http://${DB_HOST}/${p}.json?ns=${NS}`;
async function leer(p) { return (await fetch(dbUrl(p), { headers: ADMIN })).json(); }
async function escribir(p, valor, metodo = 'PUT') {
  return (await fetch(dbUrl(p), { method: metodo, headers: ADMIN, body: JSON.stringify(valor) })).json();
}

// Carga las reglas del repo en el namespace de la página y borra los datos.
async function prepararBase() {
  const reglas = fs.readFileSync(path.join(__dirname, '..', '..', 'firebase', 'database.rules.json'), 'utf8');
  const r = await fetch(`http://${DB_HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: ADMIN, body: reglas });
  if (!r.ok) throw new Error('No se pudieron cargar las reglas en el emulador: ' + (await r.text()));
  await fetch(dbUrl(''), { method: 'DELETE', headers: ADMIN });
}

// Lo mismo con Firestore, en el proyecto que usa la página.
const FS = 'http://127.0.0.1:8080';
async function prepararFirestore() {
  const content = fs.readFileSync(path.join(__dirname, '..', '..', 'firebase', 'firestore.rules'), 'utf8');
  const r = await fetch(`${FS}/emulator/v1/projects/gor2games-657f7:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }) });
  if (!r.ok) throw new Error('No se pudieron cargar las reglas de Firestore: ' + (await r.text()));
  await fetch(`${FS}/emulator/v1/projects/gor2games-657f7/databases/(default)/documents`, { method: 'DELETE' });
}

// Errores de consola que no son fallas del sitio (Firestore no tiene emulador en estas pruebas, etc.).
const RUIDO = /Failed to load resource|firestore|net::|ERR_|Service Worker|favicon|getRanking|insufficient|permission_denied|PERMISSION_DENIED/i;

async function abrir() {
  const servidor = await iniciar();
  const browser = await chromium.launch();
  const contextos = [];
  async function pagina(nombre, { firestore = false, ...opciones } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', ...opciones });
    await ctx.route(u => u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'), r => {
      const f = r.request().url().split('/').pop().split('?')[0];
      const mod = (f.match(/firebase-(\w+)-compat/) || [])[1];
      const archivo = path.join(NM, f);
      let body = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8') : '';
      if (PARCHE[mod] && (mod !== 'firestore' || firestore)) body += PARCHE[mod];
      r.fulfill({ status: 200, contentType: 'application/javascript', body });
    });
    // Nada de red de verdad: fuentes, Firestore y APIs de Google se cortan.
    await ctx.route(u => u.protocol === 'https:' && !/^www\.gstatic\.com$/.test(u.hostname) && /(^|\.)(googleapis\.com|gstatic\.com|google\.com|google-analytics\.com|googletagmanager\.com)$/.test(u.hostname), r => r.abort());
    const pg = await ctx.newPage();
    pg.errores = [];
    pg.on('pageerror', e => pg.errores.push(`${nombre}: ${e.message}`));
    pg.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) pg.errores.push(`${nombre}: ${m.text().slice(0, 200)}`); });
    contextos.push(ctx);
    return pg;
  }
  async function cerrar() {
    for (const c of contextos) await c.close().catch(() => {});
    await browser.close();
    await servidor.cerrar();
  }
  return { base: servidor.base, pagina, cerrar };
}

// Escucha los postMessage que recibe un frame (juego dentro del visor).
async function espiar(frame) {
  await frame.evaluate(() => { window.__m = []; addEventListener('message', e => window.__m.push(e.data)); });
}
const mensajes = (frame, tipo) => frame.evaluate(t => window.__m.filter(m => m && m.type === t), tipo);

// Abre un juego dentro de una página que hace de visor: anota lo que manda el juego y le puede mandar AV_*.
// Sirve para probar las reglas de cada juego sin emparejar de verdad. params: "?desafio=1", etc.
async function conJuego(nav, archivo, params = '') {
  const p = await nav.pagina(archivo);
  await p.route('**/__visor__.html', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body style="margin:0"><script>window.__r=[];addEventListener('message',e=>__r.push(e.data));</script>
    <iframe id="j" style="border:0;width:100vw;height:100vh" src="/pages/games/${archivo}${params}"></iframe>` }));
  p.on('dialog', d => d.accept().catch(() => {}));
  await p.goto(new URL('/__visor__.html', nav.base).href);
  const f = await (await p.waitForSelector('#j')).contentFrame();
  await f.waitForLoadState('load');
  return {
    p, f,
    mandar: d => p.evaluate(m => document.getElementById('j').contentWindow.postMessage(m, '*'), d),
    recibidos: tipo => p.evaluate(t => __r.filter(m => m && m.type === t), tipo),
    esperarMensaje: async (tipo, ms = 8000) => { await p.waitForFunction(t => __r.some(m => m && m.type === t), tipo, { timeout: ms }); return p.evaluate(t => __r.filter(m => m && m.type === t), tipo); },
  };
}

module.exports = { conJuego, abrir, prepararBase, prepararFirestore, leer, escribir, esperar, espiar, mensajes, NS };
