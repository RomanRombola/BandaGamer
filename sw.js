// Service worker de AltoVicio (V17): app instalable (Play Store con TWA) que funciona sin conexión.
//
// · Shell de la app y juegos (pages/games/, js/, css/, assets/): "primero la caché".
//   Se responde al instante con la copia guardada y, en segundo plano, se baja la versión nueva
//   para la próxima vez (stale-while-revalidate). Así Solo y Mismo Celular andan 100% sin internet.
// · El resto del sitio: "primero la red" (si no hay conexión, la copia guardada).
// · Firebase, Google Fonts y cualquier otro dominio NO se guardan: sin internet el portal entra
//   en modo invitado (storage.js ya lo soporta) y el Ranked avisa que necesita conexión.
//   Realtime Database (WebSocket / long-polling a *.firebaseio.com) y Auth (identitytoolkit,
//   securetoken, /__/auth/) ni pasan por la caché: el worker no los toca (ver NUNCA).
// · Las páginas con parámetros (?id=, ?avroom=, ?skin=) se guardan UNA vez, sin la query:
//   antes cada desafío o cada tablero dejaba una copia nueva en la caché.
// · Versionado: al activarse una versión nueva se borran todas las cachés "altovicio-*" viejas.
//
// Al publicar cambios de JS/CSS: subir CACHE y el ?v=N de PRECARGA junto con el de los HTML.
const CACHE = 'altovicio-v32';
const V = '?v=32';
const VT = '?v=20';   // portadas: el mismo ?v que usa js/games-data.js (si no, nunca coinciden con la caché)
const BASE = new URL('./', self.location).href;
const PRECARGA = [
  'index.html', 'pages/juego.html', 'pages/social.html', 'manifest.webmanifest',
  'css/styles.css' + V, 'js/games-data.js' + V, 'js/storage.js' + V, 'js/avatar.js' + V, 'js/main.js' + V,
  'js/social.js' + V, 'js/notifs.js' + V, 'js/av-portal.js' + V, 'js/pwa.js' + V,
  'pages/games/kit/bg-kit.js', 'pages/games/kit/bg-kit.css', 'pages/games/kit/bg-comida.js?v=1',
  // V21: marcos de Perfil & Social (el bot de Solo y la barra de jugadores los usan sin conexión)
  'assets/tienda/marcos/neon_ring.svg', 'assets/tienda/marcos/pixel_frame.svg', 'assets/tienda/marcos/fire_aura.svg', 'assets/tienda/marcos/gold_crown.svg',
  // Juegos de mesa con AltoVicio SDK: se guardan al instalar para jugar sin conexión
  'pages/games/cuatro-en-linea.html', 'pages/games/ludo.html', 'pages/games/generala.html',
  'pages/games/juego-local-37.html', 'pages/games/juego-local-40.html',
  'pages/games/ocho-loco.html', 'pages/games/batalla-naval.html', 'pages/games/damas.html',
  'pages/games/tutti-frutti.html', 'pages/games/2048.html',
  // V20: juegos arcade (AVKit V20, todo adentro de cada archivo)
  'pages/games/8bit-quest.html', 'pages/games/chip-tune-battle.html', 'pages/games/titan-clash.html',
  'pages/games/retro-racer.html', 'pages/games/bullet-hell.html', 'pages/games/apex-predator.html',
  'pages/games/rhythm-master.html', 'pages/games/cyber-breach.html',
  // V25: Reacción en Cadena y Mina de Cristales
  'pages/games/reaccion-en-cadena.html', 'pages/games/mina-de-cristales.html', 'pages/games/maraton-de-cuentas.html', 'pages/games/gran-ola.html', 'pages/games/enchufados.html',
  // V26: Operación 87 carga el AVKit desde kit/ (no lo lleva pegado): los dos archivos también se guardan
  'pages/games/operacion-87.html', 'pages/games/kit/avkit.js' + V, 'pages/games/kit/avkit.css' + V, 'assets/thumbs/cap-game-081.webp?v=29',   // el mismo ?v que en js/games-data.js
  'assets/logo/logo.svg', 'assets/logo/icon-192.png', 'assets/logo/icon-512.png',
  'assets/thumbs/hd-game-060.svg' + VT, 'assets/thumbs/hd-game-061.svg' + VT, 'assets/thumbs/hd-game-062.svg' + VT,
  'assets/thumbs/hd-game-063.svg' + VT, 'assets/thumbs/hd-game-064.svg' + VT, 'assets/thumbs/hd-game-065.svg' + VT,
  'assets/thumbs/hd-game-066.svg' + VT, 'assets/thumbs/hd-game-067.svg' + VT,
  // V26.2: portadas en WebP. El ?v tiene que ser el mismo que en js/games-data.js (lo revisa tests/estatico)
  'assets/thumbs/cap-game-051.webp?v=23', 'assets/thumbs/cap-game-054.webp?v=23',
  ...[76, 77, 78, 79, 80].map(n => 'assets/thumbs/cap-game-0' + n + '.webp?v=25'),
  ...[68, 69, 70, 71, 72, 73, 74, 75].map(n => 'assets/thumbs/hd-game-0' + n + '.svg' + VT),
].map(p => BASE + p);

// V26.4: portadas de los juegos sin SDK. Se bajan en segundo plano después de activar el worker (sin frenar la instalación)
// con el mismo ?v que usa js/games-data.js para que el lobby las muestre sin conexión.
const PORTADAS_FONDO = [
  'assets/thumbs/cap-game-011.webp?v=23', 'assets/thumbs/cap-game-012.webp?v=23', 'assets/thumbs/cap-game-013.webp?v=23',
  'assets/thumbs/cap-game-014.webp?v=23', 'assets/thumbs/cap-game-015.webp?v=24', 'assets/thumbs/cap-game-016.webp?v=23',
  'assets/thumbs/cap-game-017.webp?v=29', 'assets/thumbs/cap-game-018.webp?v=23', 'assets/thumbs/cap-game-019.webp?v=29',
  'assets/thumbs/cap-game-020.webp?v=24', 'assets/thumbs/cap-game-022.webp?v=24', 'assets/thumbs/cap-game-023.webp?v=24',
  'assets/thumbs/cap-game-024.webp?v=24', 'assets/thumbs/cap-game-025.webp?v=23', 'assets/thumbs/cap-game-026.webp?v=29',
  'assets/thumbs/cap-game-027.webp?v=23', 'assets/thumbs/cap-game-028.webp?v=29', 'assets/thumbs/cap-game-029.webp?v=23',
  'assets/thumbs/cap-game-030.webp?v=23', 'assets/thumbs/cap-game-031.webp?v=23', 'assets/thumbs/cap-game-032.webp?v=23',
  'assets/thumbs/cap-game-033.webp?v=23', 'assets/thumbs/cap-game-034.webp?v=23', 'assets/thumbs/cap-game-035.webp?v=23',
  'assets/thumbs/cap-game-036.webp?v=23', 'assets/thumbs/cap-game-037.webp?v=29', 'assets/thumbs/cap-game-038.webp?v=29',
  'assets/thumbs/cap-game-039.webp?v=29', 'assets/thumbs/cap-game-040.webp?v=29', 'assets/thumbs/cap-game-041.webp?v=23',
  'assets/thumbs/cap-game-042.webp?v=29', 'assets/thumbs/cap-game-043.webp?v=23', 'assets/thumbs/cap-game-044.webp?v=23',
  'assets/thumbs/cap-game-045.webp?v=23', 'assets/thumbs/cap-game-046.webp?v=23', 'assets/thumbs/cap-game-047.webp?v=23',
  'assets/thumbs/cap-game-048.webp?v=23', 'assets/thumbs/cap-game-049.webp?v=23', 'assets/thumbs/cap-game-050.webp?v=23',
  'assets/thumbs/cap-game-052.webp?v=23', 'assets/thumbs/cap-game-053.webp?v=23', 'assets/thumbs/cap-game-055.webp?v=29',
  'assets/thumbs/cap-game-056.webp?v=29', 'assets/thumbs/cap-game-057.webp?v=23', 'assets/thumbs/cap-game-058.webp?v=23',
  'assets/thumbs/cap-game-059.webp?v=23',
].map(p => BASE + p);

let _portadasListas = false;
function guardarPortadasEnSegundoPlano() {
  if (_portadasListas || typeof caches === 'undefined' || !caches.open) return Promise.resolve();
  _portadasListas = true;
  return caches.open(CACHE).then(async c => {
    for (let i = 0; i < PORTADAS_FONDO.length; i += 6) {
      await Promise.all(PORTADAS_FONDO.slice(i, i + 6).map(u => c.match(u).then(ya => ya || c.add(u).catch(() => {}))));
    }
  }).catch(() => { _portadasListas = false; });
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRECARGA.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('altovicio-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => { guardarPortadasEnSegundoPlano(); }));
});

// Nunca se cachea ni se intercepta: Firebase (Realtime Database, Auth, Firestore), APIs de Google
// y las rutas reservadas de Firebase Hosting (/__/auth/, /__/firebase/) por si el sitio se muda ahí.
const NUNCA = /(firebaseio\.com|firebasedatabase\.app|googleapis\.com|identitytoolkit|securetoken|firebaseapp\.com|gstatic\.com)|\/__\//;

// clave: la URL sin query para páginas y juegos (se buscan con ignoreSearch)
const guardar = (req, res, clave) => {
  if (res && res.ok && res.type === 'basic' && res.status === 200 && !/no-store/.test(res.headers.get('Cache-Control') || '')) {
    const copia = res.clone();
    caches.open(CACHE).then(c => c.put(clave || req, copia)).catch(() => {});
  }
  return res;
};
const sinConexion = () => new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

// Sin copia guardada: la raíz abre el lobby, pero cualquier subpágina (p. ej. pages/social.html si no estuviera en caché)
// o un juego adentro del visor (iframe) muestra un aviso "Sin conexión" en vez de servir index.html con rutas relativas rotas.
const paginaSinConexion = (enMarco) => new Response(`<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title>
<style>body{margin:0;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;box-sizing:border-box;background:#0d111a;color:#fff;font-family:'Plus Jakarta Sans',system-ui,sans-serif;text-align:center}b{font:800 24px 'Outfit',system-ui,sans-serif}p{margin:0;color:#94a3b8;max-width:320px}button,a{min-height:48px;padding:0 26px;border:0;border-radius:14px;background:#f60;color:#fff;font:800 16px 'Outfit',system-ui,sans-serif;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer}a.sec{background:#1e293b}</style>
<b>Sin conexión</b><p>${enMarco ? 'Este juego todavía no está guardado en tu celular. Abrilo una vez con internet y después lo jugás cuando quieras.' : 'Esta página necesita conexión o abrirse una vez con internet para quedar guardada.'}</p><button onclick="location.reload()">Reintentar</button>${enMarco ? '' : `<a class="sec" href="${BASE}index.html">Ir al inicio</a>`}</html>`,
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const esMarco = req => req.destination === 'iframe' || req.destination === 'frame';
function respaldo(req) {
  if (esMarco(req)) return paginaSinConexion(true);
  if (req.mode !== 'navigate') return null;
  const ruta = req.url.startsWith(BASE) ? req.url.slice(BASE.length).split('?')[0].split('#')[0] : '';
  if (ruta === '' || ruta === 'index.html') return caches.match(BASE + 'index.html').then(r => r || paginaSinConexion(false));
  return paginaSinConexion(false);
}

// Shell y juegos: la ruta sin el sitio base
function esShell(url) {
  const ruta = url.slice(BASE.length).split('?')[0];
  return ruta === '' || ruta === 'index.html' || ruta === 'pages/juego.html' || ruta === 'pages/social.html' || ruta === 'manifest.webmanifest'
    || /^(js|css|assets)\//.test(ruta) || /^pages\/games\//.test(ruta);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE) || NUNCA.test(req.url)) return;   // solo este sitio
  if (req.headers.has('range')) return;                                 // audio/video por partes: directo a la red
  // Las páginas y los juegos llevan parámetros (?id=, ?skin=, ?preview=): se buscan sin ellos.
  // Los JS/CSS versionados (?v=N) se buscan exactos.
  const sinQuery = req.mode === 'navigate' || /^[^?#]*\.html([?#]|$)/.test(req.url);
  const opciones = { ignoreSearch: sinQuery };
  const clave = sinQuery ? req.url.split('?')[0].split('#')[0] : req;

  if (esShell(req.url)) {
    e.respondWith(caches.match(req, opciones).then(guardada => {
      const red = fetch(req).then(res => guardar(req, res, clave)).catch(() => null);
      if (guardada) { e.waitUntil(red); return guardada; }
      return red.then(res => res || respaldo(req)).then(r => r || sinConexion());
    }));
    return;
  }

  e.respondWith(fetch(req).then(res => guardar(req, res, clave))
    .catch(() => caches.match(req, opciones)
      .then(r => r || respaldo(req))
      .then(r => r || sinConexion())));
});
