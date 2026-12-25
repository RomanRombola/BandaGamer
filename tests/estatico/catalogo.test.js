// Pruebas sin navegador ni Firebase: catálogo, caché de la app, kit de los juegos y estilo.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.resolve(__dirname, '..', '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const existe = f => fs.existsSync(path.join(RAIZ, f.split('?')[0]));

function catalogo() {
  const ctx = { window: {}, console };
  vm.createContext(ctx);
  vm.runInContext(leer('js/games-data.js') + ';this.__j = typeof juegos !== "undefined" ? juegos : window.juegos;', ctx);
  return JSON.parse(JSON.stringify(ctx.__j)); // fuera del vm (otro Array.prototype)
}
const JUEGOS = catalogo();

function sw() {
  const src = leer('sw.js');
  const ctx = { self: { addEventListener() {}, location: 'https://ejemplo.github.io/BandaGamer/sw.js' }, caches: {}, fetch() {}, URL, console };
  vm.createContext(ctx);
  vm.runInContext(src + ';this.__sw = { CACHE, V, VT, PRECARGA };', ctx);
  const r = JSON.parse(JSON.stringify(ctx.__sw));
  r.PRECARGA = r.PRECARGA.map(u => u.replace('https://ejemplo.github.io/BandaGamer/', ''));
  return r;
}

test('el catálogo carga y cada juego tiene lo básico', () => {
  assert.ok(Array.isArray(JUEGOS) && JUEGOS.length > 50, 'juegos[] vacío o roto');
  for (const j of JUEGOS) {
    assert.match(j.id, /^game-\d{3}$/, `id raro: ${j.id}`);
    for (const k of ['nombre', 'categoria', 'thumbnail', 'embed_url', 'descripcion', 'tipo'])
      assert.ok(j[k], `${j.id} no tiene ${k}`);
  }
});

test('ids y nombres de juegos sin repetir', () => {
  const ids = new Set(), nombres = new Map();
  for (const j of JUEGOS) {
    assert.ok(!ids.has(j.id), `id repetido: ${j.id}`);
    ids.add(j.id);
    const n = j.nombre.trim().toLowerCase();
    assert.ok(!nombres.has(n), `nombre repetido en el catálogo: "${j.nombre}" (${nombres.get(n)} y ${j.id})`);
    nombres.set(n, j.id);
  }
});

test('cada juego y cada portada existen', () => {
  for (const j of JUEGOS) {
    if (j.tipo === 'local') assert.ok(existe('pages/' + j.embed_url), `${j.id}: falta pages/${j.embed_url}`);
    if (!/^https?:/.test(j.thumbnail)) assert.ok(existe(j.thumbnail), `${j.id}: falta ${j.thumbnail}`);
  }
});

test('V23: los archivados apuntan a su versión nueva y nada usa la portada genérica de otro juego', () => {
  for (const j of JUEGOS.filter(x => x.archivado)) {
    const nueva = JUEGOS.find(x => x.id === j.archivado);
    assert.ok(nueva, `${j.id}: archivado apunta a ${j.archivado}, que no existe`);
    assert.ok(!nueva.archivado, `${j.id}: su versión nueva ${nueva.id} también está archivada`);
  }
  const portadas = new Map();
  for (const j of JUEGOS) {
    const p = j.thumbnail.split('?')[0];
    assert.ok(!portadas.has(p), `${j.id} usa la misma portada que ${portadas.get(p)}: ${p}`);
    portadas.set(p, j.id);
  }
});

test('V26: los retirados no son del SDK ni reemplazan a un archivado', () => {
  const ret = JUEGOS.filter(j => j.retirado);
  assert.equal(ret.length, 15);
  for (const j of ret) {
    assert.ok(!j.av, `${j.id}: un juego con Ranked no se puede retirar así (sigue en desafíos)`);
    assert.ok(!JUEGOS.some(x => x.archivado === j.id), `${j.id} es la versión nueva de un archivado`);
  }
});

test('juegos AltoVicio SDK: modos, cosméticos y precarga sin conexión', () => {
  const { PRECARGA, VT } = sw();
  for (const j of JUEGOS.filter(x => x.av)) {
    const skins = (j.cosmeticos || {}).skin || [];
    assert.ok(skins.length, `${j.id}: sin cosmeticos.skin`);
    assert.equal(skins[0].precio, 0, `${j.id}: el primer tablero tiene que ser gratis`);
    const ids = skins.map(s => s.id);
    assert.equal(new Set(ids).size, ids.length, `${j.id}: skins repetidas`);
    assert.ok(PRECARGA.includes('pages/' + j.embed_url), `${j.id}: ${j.embed_url} no está en PRECARGA (sw.js)`);
    if (/hd-game-0(6|7)\d\.svg/.test(j.thumbnail)) assert.ok(j.thumbnail.endsWith(VT), `${j.id}: la portada no usa ${VT} como sw.js`);
  }
});

test('AVKit: las skins del juego coinciden con el catálogo y el kit está al día', () => {
  const kitJs = leer('pages/games/kit/avkit.js').replace(/\n+$/, '');
  const kitCss = leer('pages/games/kit/avkit.css').replace(/\n+$/, '');
  const conKit = fs.readdirSync(path.join(RAIZ, 'pages/games')).filter(f => f.endsWith('.html'))
    .filter(f => leer('pages/games/' + f).includes('/*AVKIT:JS*/'));
  assert.ok(conKit.length >= 8, 'no se encontraron los juegos con AVKit');
  const skinsIguales = (f, bloque) => {
    const j = JUEGOS.find(x => x.embed_url === 'games/' + f);
    assert.ok(j, `${f} no está en el catálogo`);
    const enJuego = [...bloque.matchAll(/\{\s*id:\s*'([\w-]+)',\s*nombre:\s*'[^']*',\s*precio:\s*(\d+)/g)].map(m => m[1] + ':' + m[2]);
    assert.deepEqual(enJuego, j.cosmeticos.skin.map(s => s.id + ':' + s.precio), `${f}: AV_CONFIG.skins (id y precio) distinto de cosmeticos.skin`);
  };
  // V26: juegos que cargan el kit con <script src="kit/avkit.js"> (sin pegarlo): el ?v= es el de sw.js
  const { V, PRECARGA } = sw();
  const enlazados = fs.readdirSync(path.join(RAIZ, 'pages/games')).filter(f => f.endsWith('.html') && /src="kit\/avkit\.js/.test(leer('pages/games/' + f)));
  assert.ok(enlazados.includes('operacion-87.html'));
  for (const f of enlazados) {
    const src = leer('pages/games/' + f);
    for (const k of ['kit/avkit.js', 'kit/avkit.css']) {
      assert.ok(src.includes(`"${k}${V}"`), `${f}: ${k} tiene que ir con ${V}, como en sw.js`);
      assert.ok(PRECARGA.includes(`pages/games/${k}${V}`), `falta ${k}${V} en PRECARGA`);
    }
    skinsIguales(f, src.slice(src.indexOf('const AV_CONFIG'), src.indexOf('src="kit/avkit.js')));
  }
  for (const f of conKit) {
    const src = leer('pages/games/' + f);
    const js = src.split('/*AVKIT:JS*/')[1].split('/*AVKIT:JS:FIN*/')[0];
    const css = src.split('/*AVKIT:CSS*/')[1].split('/*AVKIT:CSS:FIN*/')[0];
    assert.equal(js.trim(), kitJs.trim(), `${f}: el AVKit pegado no es el de pages/games/kit/avkit.js (correr inyectar-avkit.py)`);
    assert.equal(css.trim(), kitCss.trim(), `${f}: el CSS del AVKit no es el de avkit.css (correr inyectar-avkit.py)`);
    skinsIguales(f, src.slice(src.indexOf('const AV_CONFIG'), src.indexOf('/*AVKIT:JS*/')));
  }
});

test('el ?v= de JS/CSS es el mismo en index, visor, Social y sw.js', () => {
  const { V, CACHE } = sw();
  const n = V.replace('?v=', '');
  assert.equal(CACHE, 'altovicio-v' + n, 'CACHE y V de sw.js no coinciden');
  for (const f of ['index.html', 'pages/juego.html', 'pages/social.html']) {
    const vs = new Set([...leer(f).matchAll(/(?:js|css)\/[\w.-]+\.(?:js|css)\?v=(\d+)/g)].map(m => m[1]));
    assert.deepEqual([...vs], [n], `${f} usa ?v=${[...vs].join(',')} y sw.js ?v=${n}`);
  }
});

test('todo lo de PRECARGA existe y las portadas guardadas son las del catálogo', () => {
  const portadas = new Set(JUEGOS.map(j => j.thumbnail));
  for (const u of sw().PRECARGA) if (/thumbs\/cap-/.test(u)) assert.ok(portadas.has(u), `sw.js guarda ${u}, pero el catálogo pide otro ?v=`);
  for (const u of sw().PRECARGA) assert.ok(existe(u), `sw.js precarga algo que no existe: ${u}`);
});

test('reglas de Firebase: JSON válido y con las salas', () => {
  const r = JSON.parse(leer('firebase/database.rules.json')).rules;
  for (const k of ['rooms', 'avMatch', 'avCodigos', 'semanal', 'gartic', 'gor2phone', 'impost', 'chessRooms', 'gameRooms'])
    assert.ok(r[k], `falta la regla de /${k}`);
});

test('estilo: sin Orbitron, Rajdhani ni scanlines', () => {
  const archivos = ['index.html', 'pages/juego.html', 'pages/social.html',
    ...fs.readdirSync(path.join(RAIZ, 'css')).map(f => 'css/' + f),
    ...fs.readdirSync(path.join(RAIZ, 'pages/games')).filter(f => f.endsWith('.html')).map(f => 'pages/games/' + f)];
  for (const f of archivos) assert.doesNotMatch(leer(f), /Orbitron|Rajdhani/, `${f} usa una fuente prohibida`);
});

test('las claves de localStorage de las cuentas no cambiaron', () => {
  const s = leer('js/storage.js');
  assert.ok(s.includes('bandagamer_usuario_v2') && s.includes('bandagamer_visitas_v2'), 'se renombró una clave de localStorage (se perderían cuentas)');
});

test('V26.2: el gameId de cada juego del SDK es el suyo en el catálogo (si no, el visor no premia)', () => {
  const plano = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const mal = [];
  for (const j of JUEGOS.filter(x => x.av)) {
    const m = leer('pages/' + j.embed_url).match(/gameId:\s*['"]([\w-]+)['"]/);
    const archivo = j.embed_url.split('/').pop().replace(/\.html.*$/, '');
    if (!m || ![j.id, archivo, j.sdk].filter(Boolean).some(x => plano(x) === plano(m[1]))) mal.push(`${j.id}: ${m && m[1]}`);
  }
  assert.deepEqual(mal, []);
});

test('V26.2: la portada de cada juego que abre sin conexión también está guardada', () => {
  const { PRECARGA } = sw();
  assert.deepEqual(JUEGOS.filter(j => j.av && !PRECARGA.includes(j.thumbnail)).map(j => j.thumbnail), []);
});

test('V28: dados, mazos y colecciones apuntan a cosas que existen', () => {
  const { COMPARTIDOS, enCatalogo, juegos } = require('../../js/games-data.js');
  const claves = new Set();
  for (const [tipo, g] of Object.entries(COMPARTIDOS)) {
    assert.equal(g.items[0].precio, 0, `${tipo}: el primero tiene que ser gratis`);
    g.items.forEach(it => claves.add(tipo + '_' + it.id));
    for (const id of g.juegos) {
      const j = juegos.find(x => x.id === id);
      assert.ok(j && enCatalogo(j), `${tipo}: ${id} no está en el catálogo`);
      if (j.av) assert.deepEqual(j.cosmeticos[tipo], g.items, `${id}: tiene que usar la lista compartida`);
      const src = leer('pages/' + j.embed_url);
      for (const it of g.items.slice(1)) assert.match(src, new RegExp(`\\b${it.id}\\b`), `${j.embed_url} no tiene el tema ${it.id}`);
    }
    for (const j of juegos.filter(x => (x.cosmeticos || {})[tipo])) assert.ok(g.juegos.includes(j.id), `${j.id} vende ${tipo} pero no está en COMPARTIDOS`);
  }
  const ctx = { document: {}, URL, console }; ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(leer('js/avatar.js') + ';' + leer('js/tienda.js'), ctx);
  for (const l of Object.values(ctx.ACCESORIOS)) if (Array.isArray(l)) l.forEach(it => { if (!it.legacy) claves.add(it.id); });
  assert.ok(ctx.TIENDA_COLECCIONES.length >= 5);
  for (const c of ctx.TIENDA_COLECCIONES) for (const k of c.items) assert.ok(claves.has(k), `colección ${c.nombre}: ${k} no existe o ya no se vende`);
});
