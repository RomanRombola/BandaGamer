// Service worker de AltoVicio (V16): app instalable (Play Store con TWA) que funciona sin conexión.
//
// · Shell de la app y juegos (pages/games/, js/, css/, assets/): "primero la caché".
//   Se responde al instante con la copia guardada y, en segundo plano, se baja la versión nueva
//   para la próxima vez (stale-while-revalidate). Así Solo y Mismo Celular andan 100% sin internet.
// · El resto del sitio: "primero la red" (si no hay conexión, la copia guardada).
// · Firebase, Google Fonts y cualquier otro dominio NO se guardan: sin internet el portal entra
//   en modo invitado (storage.js ya lo soporta) y el Ranked avisa que necesita conexión.
//
// Al publicar cambios de JS/CSS: subir CACHE y el ?v=N de PRECARGA junto con el de los HTML.
const CACHE = 'altovicio-v16';
const V = '?v=16';
const BASE = new URL('./', self.location).href;
const PRECARGA = [
  'index.html', 'pages/juego.html', 'manifest.webmanifest',
  'css/styles.css' + V, 'js/games-data.js' + V, 'js/storage.js' + V, 'js/avatar.js' + V, 'js/main.js' + V,
  'js/social.js' + V, 'js/notifs.js' + V, 'js/av-portal.js' + V,
  'pages/games/kit/bg-kit.js', 'pages/games/kit/bg-kit.css',
  // Juegos de mesa con AltoVicio SDK: se guardan al instalar para jugar sin conexión
  'pages/games/cuatro-en-linea.html', 'pages/games/ludo.html', 'pages/games/generala.html',
  'pages/games/juego-local-37.html', 'pages/games/juego-local-40.html',
  'assets/logo/logo.svg', 'assets/logo/icon-192.png', 'assets/logo/icon-512.png',
  'assets/thumbs/hd-game-060.svg' + V, 'assets/thumbs/hd-game-061.svg' + V, 'assets/thumbs/hd-game-062.svg' + V,
].map(p => BASE + p);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRECARGA.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('altovicio-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const guardar = (req, res) => {
  if (res && res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {}); }
  return res;
};
const sinConexion = () => new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

// Shell y juegos: la ruta sin el sitio base
function esShell(url) {
  const ruta = url.slice(BASE.length).split('?')[0];
  return ruta === '' || ruta === 'index.html' || ruta === 'pages/juego.html' || ruta === 'manifest.webmanifest'
    || /^(js|css|assets)\//.test(ruta) || /^pages\/games\//.test(ruta);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;      // solo este sitio
  // Las páginas y los juegos llevan parámetros (?id=, ?skin=, ?preview=): se buscan sin ellos.
  // Los JS/CSS versionados (?v=N) se buscan exactos.
  const sinQuery = req.mode === 'navigate' || /\/pages\/games\/[^?]*\.html/.test(req.url);
  const opciones = { ignoreSearch: sinQuery };

  if (esShell(req.url)) {
    e.respondWith(caches.match(req, opciones).then(guardada => {
      const red = fetch(req).then(res => guardar(req, res)).catch(() => null);
      if (guardada) { e.waitUntil(red); return guardada; }
      return red.then(res => res || (req.mode === 'navigate' ? caches.match(BASE + 'index.html') : null)).then(r => r || sinConexion());
    }));
    return;
  }

  e.respondWith(fetch(req).then(res => guardar(req, res))
    .catch(() => caches.match(req, opciones)
      .then(r => r || (req.mode === 'navigate' ? caches.match(BASE + 'index.html') : undefined))
      .then(r => r || sinConexion())));
});
