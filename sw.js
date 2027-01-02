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
const CACHE = 'altovicio-v46';
const V = '?v=46';
const VT = '?v=20';   // portadas: el mismo ?v que usa js/games-data.js (si no, nunca coinciden con la caché)
const BASE = new URL('./', self.location).href;
const PRECARGA = [
  'index.html', 'pages/juego.html', 'manifest.webmanifest',
  'css/styles.css' + V, 'js/games-data.js' + V, 'js/storage.js' + V, 'js/avatar.js' + V, 'js/main.js' + V,
  'js/social.js' + V, 'js/notifs.js' + V, 'js/av-portal.js' + V, 'js/hub.js' + V, 'css/hub.css' + V, 'js/tienda.js' + V, 'css/tienda.css' + V, 'js/nav.js' + V, 'css/nav.css' + V, 'js/pwa.js' + V,
  'pages/games/kit/bg-kit.js', 'pages/games/kit/bg-kit.css', 'pages/games/kit/bg-comida.js?v=2', 'pages/games/kit/musica.js' + V,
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
  // V30: Fútbol de Chapas
  'pages/games/futbol-chapas.html', 'assets/thumbs/cap-game-082.webp?v=37',
  'assets/logo/logo.svg', 'assets/logo/icon-192.png', 'assets/logo/icon-512.png',
  'assets/thumbs/cap-game-060.webp?v=45', 'assets/thumbs/cap-game-061.webp?v=45', 'assets/thumbs/cap-game-062.webp?v=46',
  'assets/thumbs/cap-game-063.webp?v=46', 'assets/thumbs/hd-game-064.svg' + VT, 'assets/thumbs/hd-game-065.svg' + VT,
  'assets/thumbs/hd-game-066.svg' + VT, 'assets/thumbs/hd-game-067.svg' + VT,
  // V26.2: portadas en WebP. El ?v tiene que ser el mismo que en js/games-data.js (lo revisa tests/estatico)
  'assets/thumbs/cap-game-051.webp?v=23', 'assets/thumbs/cap-game-054.webp?v=23',
  ...[76, 77, 78, 79, 80].map(n => 'assets/thumbs/cap-game-0' + n + '.webp?v=25'),
  ...[68, 69, 70, 71, 72, 73, 74, 75].map(n => 'assets/thumbs/hd-game-0' + n + '.svg' + VT),
].map(p => BASE + p);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRECARGA.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('altovicio-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// V26.4: las portadas de los juegos sin SDK no van en PRECARGA (harían más lenta la instalación): js/pwa.js manda
// "portadas" cuando la página ya cargó y acá se bajan de a una las que falten. La lista sale del catálogo guardado.
async function bajarPortadas() {
  const c = await caches.open(CACHE), cat = await c.match(BASE + 'js/games-data.js' + V);
  if (!cat) return;
  const filas = (await cat.text()).split('\n').filter(l => !/\b(retirado|archivado)\s*:/.test(l));
  for (const l of filas) {
    const m = l.match(/thumbnail\s*:\s*"(assets\/thumbs\/[^"]+)"/);
    if (m && !(await c.match(BASE + m[1]))) await c.add(BASE + m[1]).catch(() => {});
  }
}
let _portadas = null;
self.addEventListener('message', e => {
  if (e.data !== 'portadas') return;
  _portadas = _portadas || bajarPortadas().catch(() => {}).then(() => { _portadas = null; });
  e.waitUntil(_portadas);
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

// Sin copia guardada se muestra un aviso, tanto para un juego adentro del visor como para otra página (Social,
// Impostor…). Con index.html en su lugar los estilos relativos no cargaban: solo vale para el lobby.
const aviso = (texto, extra = '') => new Response(`<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title>
<style>body{margin:0;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;box-sizing:border-box;background:#0d111a;color:#fff;font-family:'Plus Jakarta Sans',system-ui,sans-serif;text-align:center}b{font:800 24px 'Outfit',system-ui,sans-serif}p{margin:0;color:#94a3b8;max-width:300px}button{min-height:48px;padding:0 26px;border:0;border-radius:14px;background:#f60;color:#fff;font:800 16px 'Outfit',system-ui,sans-serif}a{color:#cbd5e1;font-weight:700;padding:14px}</style>
<b>Sin conexión</b><p>${texto}</p><button onclick="location.reload()">Reintentar</button>${extra}</html>`,
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const juegoSinConexion = () => aviso('Este juego todavía no está guardado en tu celular. Abrilo una vez con internet y después lo jugás cuando quieras.');
const paginaSinConexion = () => aviso('Esta página necesita internet. Mientras tanto, podés jugar Solo o en el Mismo Celu.', `<a href="${BASE}index.html">Ir a los juegos</a>`);
const esLobby = url => /^(index\.html)?$/.test(url.slice(BASE.length).split(/[?#]/)[0]);
const esMarco = req => req.destination === 'iframe' || req.destination === 'frame';
const respaldo = req => esMarco(req) ? juegoSinConexion() : (req.mode !== 'navigate' ? null : (esLobby(req.url) ? caches.match(BASE + 'index.html') : paginaSinConexion()));

// Shell y juegos: la ruta sin el sitio base
function esShell(url) {
  const ruta = url.slice(BASE.length).split('?')[0];
  return ruta === '' || ruta === 'index.html' || ruta === 'pages/juego.html' || ruta === 'manifest.webmanifest'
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
