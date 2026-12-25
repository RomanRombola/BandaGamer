// nav.js — V29: navegación del celu y amigos en el inicio.
// ─────────────────────────────────────────────────────────────────────────────
//  · Barra de abajo (Inicio, Tienda, Social, Ranking, Perfil) en index.html y pages/social.html. En la compu no se ve.
//  · Botón Atrás: desde una sección vuelve a Inicio en vez de cerrar la app. "?seccion=tienda" abre esa sección.
//  · Fila de amigos del inicio: "En línea" y "Favoritos". Tocar a alguien: unirse, chatear o desafiar.
//  · Enlace de amigo (pages/social.html?amigo=UID): Nav.compartir(). Abrirlo NO agrega a nadie: Social muestra quién es
//    y recién al tocar el botón se manda una solicitud, que la otra persona acepta o no.
// Requiere social.js. main.js llama Nav.entrar() al mostrar la interfaz y Nav.seccion(s) en cada cambio de sección.
// ─────────────────────────────────────────────────────────────────────────────
const Nav = window.Nav = (() => {
  const enSocial = /\/social\.html$/.test(location.pathname);
  const SECCIONES = ['inicio', 'favoritos', 'ranking', 'logros', 'tienda', 'perfil'];
  const TABS = [
    ['inicio', 'Inicio', '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>'],
    ['tienda', 'Tienda', '<path d="M5 8.5h14l1 11.5H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4"/>'],
    ['social', 'Social', '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.4-4 3-6 6.5-6s6.1 2 6.5 6M15.5 5.3a3.5 3.5 0 0 1 0 6.4M18 14.6c2 .9 3.2 2.7 3.5 5.4"/>'],
    ['ranking', 'Ranking', '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4c0 3 1.3 4.8 3.8 5M16.5 5.5H20c0 3-1.3 4.8-3.8 5M12 14v3.5M8 20.5h8"/>'],
    ['perfil', 'Perfil', '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c.7-4.3 3.7-6.5 8-6.5s7.3 2.2 8 6.5"/>'],
  ];
  const PENDIENTE = 'altovicio_amigo_pendiente';       // enlace abierto sin sesión: se retoma al entrar con Google (24 h)
  const ID_OK = /^[\w-]{6,128}$/;
  const crear = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };
  const aviso = (t, icono) => typeof mostrarToast === 'function' ? mostrarToast(t, icono) : (typeof toast === 'function' && toast(t, 'success'));

  // ── Barra ───────────────────────────────────────────────────────────────
  function montar(activa) {
    if (document.getElementById('nav-abajo')) return;
    const nav = crear('nav'); nav.id = 'nav-abajo'; nav.setAttribute('aria-label', 'Secciones');
    TABS.forEach(([id, nombre, dibujo]) => {
      const aca = !enSocial && id !== 'social';
      const b = crear(aca ? 'button' : 'a', 'nb-tab');
      if (aca) { b.type = 'button'; b.dataset.seccion = id; }          // main.js les pone el click a todos los [data-seccion]
      else b.href = id === 'social' ? (enSocial ? '#amigos' : 'pages/social.html') : (id === 'inicio' ? '../' : '../?seccion=' + id);
      b.dataset.nav = id;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${dibujo}</svg>`;
      b.append(crear('span', '', nombre));
      if (id === 'social') {
        const otro = document.querySelector('[data-social-badge]');
        const g = crear('i', 'nb-aviso', otro ? otro.textContent : '0'); g.dataset.socialBadge = '';
        g.style.display = otro ? otro.style.display : 'none';
        b.append(g);
      }
      nav.append(b);
    });
    document.body.append(nav);
    document.body.classList.add('con-nav');
    marcar(activa);
    // Con el teclado abierto la barra quedaría arriba de las teclas, tapando el chat
    const escribe = e => e.target.matches && e.target.matches('textarea, input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=file])');
    document.addEventListener('focusin', e => { if (escribe(e)) document.body.classList.add('nav-teclado'); });
    document.addEventListener('focusout', e => { if (escribe(e)) document.body.classList.remove('nav-teclado'); });
  }
  function marcar(id) {
    document.querySelectorAll('#nav-abajo [data-nav]').forEach(b => {
      b.classList.toggle('activo', b.dataset.nav === id);
      if (b.dataset.nav === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  // ── Secciones e historial ───────────────────────────────────────────────
  // Hay como mucho una entrada extra en el historial: la sección abierta arriba de Inicio.
  const enHistorial = () => (history.state && history.state.seccion) || null;
  function seccionInicial() {
    const q = new URLSearchParams(location.search).get('seccion');
    if (SECCIONES.includes(q)) { history.replaceState(null, '', location.pathname); return q; }
    const h = enHistorial();
    return SECCIONES.includes(h) ? h : 'inicio';
  }
  function seccion(s) {
    marcar(s);
    if (s === 'inicio') { if (enHistorial()) history.back(); }
    else if (enHistorial()) history.replaceState({ seccion: s }, '');
    else history.pushState({ seccion: s }, '');
  }
  if (!enSocial) window.addEventListener('popstate', () => {
    const s = enHistorial() || 'inicio', el = document.getElementById('seccion-' + s);
    if (el && !el.classList.contains('activa') && typeof mostrarSeccion === 'function') mostrarSeccion(s);
  });

  // ── Amigos en el inicio ─────────────────────────────────────────────────
  const A = { uid: null, lista: null, presencia: {}, listo: false, vista: 'linea', perfiles: new Map(), soltar: null, espera: 0, cuadro: 0, claves: '' };
  function amigos(uid) {
    if (!uid || A.uid === uid || typeof Social === 'undefined' || !document.getElementById('av-amigos-panel')) return;
    A.uid = uid;
    dibujar();
    Social.onAmigos(lista => {
      A.lista = lista;
      const claves = lista.map(a => a.uid).sort().join();
      if (claves !== A.claves || !lista.length) {          // marcar un favorito no reinicia las presencias
        A.claves = claves; A.presencia = {}; A.listo = !lista.length;
        if (A.soltar) { A.soltar(); A.soltar = null; }
        clearTimeout(A.espera);
        if (lista.length) {
          A.espera = setTimeout(() => { A.listo = true; pintar(); }, 3000);
          A.soltar = Social.onPresenciaAmigos(lista.map(a => a.uid), p => {
            A.presencia = p;
            if (Object.keys(p).length >= lista.length) A.listo = true;
            pintar();
          });
        }
      }
      pintar();
    });
  }
  const estadoDe = u => { const p = A.presencia[u] || {}; return p.jugandoA && p.online ? 2 : (p.online ? 1 : 0); };
  function perfil(uid) {
    if (!A.perfiles.has(uid)) {
      A.perfiles.set(uid, null);
      Social.getPerfil(uid).then(p => { A.perfiles.set(uid, p || {}); pintar(); }).catch(() => A.perfiles.set(uid, {}));
    }
    return A.perfiles.get(uid) || {};
  }
  function pintar() { cancelAnimationFrame(A.cuadro); A.cuadro = requestAnimationFrame(dibujar); }
  function dibujar() {
    const caja = document.getElementById('av-amigos-panel');
    if (!caja) return;
    const todos = A.lista || [];
    const enLinea = todos.filter(a => estadoDe(a.uid)).sort((a, b) => estadoDe(b.uid) - estadoDe(a.uid) || !!b.fav - !!a.fav);
    const favs = todos.filter(a => a.fav).sort((a, b) => estadoDe(b.uid) - estadoDe(a.uid));
    const lista = A.vista === 'fav' ? favs : enLinea;
    const cab = crear('div', 'na-cab');
    [['linea', 'En línea', enLinea.length], ['fav', 'Favoritos', favs.length]].forEach(([id, t, n]) => {
      const b = crear('button', 'na-tab' + (A.vista === id ? ' on' : ''), n ? `${t} ${n}` : t);
      b.type = 'button'; b.dataset.vista = id; b.setAttribute('aria-pressed', A.vista === id);
      b.onclick = () => { A.vista = id; dibujar(); };
      cab.append(b);
    });
    const inv = crear('button', 'na-invitar', '+ Invitar'); inv.type = 'button'; inv.onclick = compartir;
    cab.append(inv);
    const fila = crear('div', 'na-fila');
    if (!lista.length) {
      fila.append(crear('p', 'na-vacio', A.lista && !todos.length ? 'Todavía no tenés amigos acá. Tocá "+ Invitar" y mandales tu enlace.'
        : A.lista && A.vista === 'fav' ? 'Marcá amigos con ♡ en Social y aparecen acá.'
        : A.listo ? 'Ningún amigo en línea ahora.' : 'Buscando amigos en línea…'));
    }
    lista.slice(0, 30).forEach(a => {
      const p = perfil(a.uid), pr = A.presencia[a.uid] || {}, e = estadoDe(a.uid);
      const b = crear('button', 'na-amigo e' + e); b.type = 'button'; b.dataset.uid = a.uid;
      const av = crear('span', 'na-avatar'); av.innerHTML = Social.avatarHTML(p, 48); av.append(crear('i', 'na-punto'));
      b.append(av, crear('b', '', p.nombre || '…'), crear('small', '', e === 2 ? pr.jugandoA : (e ? 'En línea' : 'Desconectado')));
      b.onclick = () => abrirAmigo(a.uid);
      fila.append(b);
    });
    const antes = caja.querySelector('.na-fila'), corrido = antes ? antes.scrollLeft : 0;
    caja.replaceChildren(cab, fila);
    fila.scrollLeft = corrido;
  }
  function abrirAmigo(uid) {
    const p = perfil(uid), pr = A.presencia[uid] || {}, e = estadoDe(uid), a = (A.lista || []).find(x => x.uid === uid);
    if (!a) return;
    const fondo = crear('div', 'av-panel-fondo'), hoja = crear('div', 'av-panel na-hoja');
    const cerrar = () => fondo.remove();
    const cab = crear('div', 'av-panel-head'); cab.append(crear('b', '', p.nombre || 'Jugador'));
    const x = crear('button', 'na-cerrar', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.onclick = cerrar; cab.append(x);
    const sub = crear('p', 'av-panel-sub', [e === 2 ? 'Jugando a ' + pr.jugandoA : (e ? 'En línea' : 'Desconectado'), Social.antiguedad(a.since)].filter(Boolean).join(' · '));
    hoja.append(cab, sub);
    const accion = (texto, url, clase) => { const l = crear('a', 'na-accion ' + (clase || ''), texto); l.href = url; hoja.append(l); };
    const id = encodeURIComponent(uid);
    const conSala = e === 2 && pr.roomId && /^game-\d+$/.test(pr.juegoId || '');
    if (conSala) accion('Unirse a la partida', `pages/juego.html?id=${pr.juegoId}&room=${encodeURIComponent(pr.roomId)}`, 'pri');
    accion('Desafiar', 'pages/social.html#desafiar=' + id, conSala ? '' : 'pri');
    accion('Chatear', 'pages/social.html#chat=' + id);
    const f = crear('button', 'na-accion', a.fav ? '♥ Quitar de favoritos' : '♡ Marcar como favorito'); f.type = 'button';
    f.onclick = () => { cerrar(); Social.favorito(uid, !a.fav).catch(() => aviso('No se pudo guardar el favorito', '⚠️')); };
    hoja.append(f);
    fondo.append(hoja); fondo.onclick = ev => { if (ev.target === fondo) cerrar(); };
    document.body.append(fondo);
  }

  // ── Enlace de amigo ─────────────────────────────────────────────────────
  async function compartir() {
    const url = typeof Social !== 'undefined' && Social.enlaceAmigo();
    if (!url) return aviso('Entrá con Google para tener tu enlace', '🔒');
    const texto = 'Agregame en AltoVicio y jugamos';
    if (navigator.share) {
      try { await navigator.share({ title: 'AltoVicio', text: texto, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }          // cerró el menú de compartir
    }
    try { await navigator.clipboard.writeText(`${texto}: ${url}`); aviso('Enlace copiado: pegalo en WhatsApp o donde quieras', '🔗'); }
    catch (e) { prompt('Copiá tu enlace:', url); }
  }
  function guardarPendiente(uid) { if (ID_OK.test(uid)) try { localStorage.setItem(PENDIENTE, JSON.stringify({ uid, t: Date.now() })); } catch (e) {} }
  function sacarPendiente() {
    try {
      const p = JSON.parse(localStorage.getItem(PENDIENTE) || 'null');
      localStorage.removeItem(PENDIENTE);
      return p && ID_OK.test(p.uid) && Date.now() - p.t < 864e5 ? p.uid : null;
    } catch (e) { return null; }
  }

  // index.html, al mostrar la interfaz (cuenta de Google o invitado)
  function entrar(uid) {
    montar('inicio');
    if (!uid) return;
    const p = sacarPendiente();
    if (p) { location.replace('pages/social.html?amigo=' + encodeURIComponent(p)); return; }
    amigos(uid);
  }
  if (enSocial) montar('social');
  return { entrar, seccion, seccionInicial, compartir, guardarPendiente, ID_OK };
})();
