// storage.js — Capa de datos AltoVicio V2
// ─────────────────────────────────────────────────────────────────────────────
// Usa Firestore como driver principal cuando el usuario está autenticado.
// Si no hay usuario autenticado, usa localStorage como fallback temporal.
// El resto de la app (main.js, juego.html) no sabe qué driver está activo.
// ─────────────────────────────────────────────────────────────────────────────

// ── Estructura base del usuario ───────────────────────────────────────────
const USUARIO_DEFAULT = {
  uid:                 "",
  nombre:              "",
  xp:                  0,
  nivel:               1,
  monedas:             0,
  avatar:              "😊",
  favoritos:           [],
  historial:           [],
  tiempo_jugado_total: 0,
  juegos_jugados:      0,
  logros:              [],
  ultima_sesion:       null,
  fecha_registro:      null,
};

// ── Firebase config ───────────────────────────────────────────────────────
const FB_CONFIG = {
  apiKey:            "AIzaSyACkFsE_0cBEsLEPQPc3GLeZD3KZ0i89RE",
  authDomain:        "gor2games-657f7.firebaseapp.com",
  databaseURL:       "https://gor2games-657f7-default-rtdb.firebaseio.com",
  projectId:         "gor2games-657f7",
  storageBucket:     "gor2games-657f7.firebasestorage.app",
  messagingSenderId: "91189543289",
  appId:             "1:91189543289:web:2a6ffc41710279febb6fa8"
};

// Si el SDK de Firebase no llegó a cargar (bloqueador de anuncios, red de colegio o
// empresa, sin conexión) la página tiene que seguir funcionando en modo invitado.
// Antes todo el sitio quedaba en blanco con "firebase is not defined".
const FIREBASE_OK = typeof firebase !== "undefined" && typeof firebase.initializeApp === "function";

let _auth, _db;
if (FIREBASE_OK) {
  // Inicializar Firebase (evitar duplicados si ya lo inicializaron Gartic o Impostor)
  if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
  // Las salas online (Impostor, Gartic) le crean una cuenta ANÓNIMA al invitado para poder
  // entrar. Para el portal ese jugador sigue siendo invitado: su progreso vive en el
  // navegador. Por eso toda la app ve la sesión a través de este filtro, que oculta las
  // cuentas anónimas (solo cuenta el login con Google).
  const real = firebase.auth();
  const soloGoogle = u => (u && !u.isAnonymous) ? u : null;
  _auth = {
    get currentUser() { return soloGoogle(real.currentUser); },
    onAuthStateChanged(cb) { return real.onAuthStateChanged(u => cb(soloGoogle(u))); },
    signInWithPopup(p) { return real.signInWithPopup(p); },
    signOut() { return real.signOut(); },
  };
  _db   = firebase.firestore();
} else {
  console.warn("[Storage] Firebase no está disponible: se usa solo el modo invitado.");
  _auth = {
    currentUser: null,
    onAuthStateChanged(cb) { setTimeout(() => cb(null), 0); return () => {}; },
    signInWithPopup() { return Promise.reject(Object.assign(new Error("Firebase no disponible"), { code: "firebase/no-disponible" })); },
    signOut() { return Promise.resolve(); },
  };
  _db = null;
}

// Promesa que se resuelve cuando Firebase Auth terminó de restaurar la sesión.
// Sin esto, currentUser es null durante los primeros ms de cada página y el
// driver elegido era localStorage aunque el usuario estuviera logueado.
const _authReady = new Promise(resolve => {
  const unsub = _auth.onAuthStateChanged(u => { unsub(); resolve(u); });
});

function _clone(o) {
  return (typeof structuredClone === "function") ? structuredClone(o) : JSON.parse(JSON.stringify(o));
}

function _nivelPorXP(xp) {
  return Math.min(Math.floor((xp || 0) / 1000) + 1, 10);
}

// V26.2: monedas, XP y nivel siempre numéricos. Un "120" guardado como texto hacía que sumar un premio
// lo pegara ("120" + 30 = "12030") y un NaN dejaba la cuenta sin poder comprar ni subir de nivel.
function _numero(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function _sanear(u) {
  u.monedas = _numero(u.monedas);
  u.xp = _numero(u.xp);
  const n = Number(u.nivel);
  if (typeof u.nivel !== "number" || !(n >= 1 && n <= 10)) u.nivel = _nivelPorXP(u.xp);
  return u;
}
// ¿Hay algo para perder en esta partida guardada? (invitado que jugó sin poner nombre, por ejemplo)
function _tieneProgreso(d) {
  if (!d || typeof d !== "object") return false;
  return !!d.nombre || _numero(d.xp) > 0 || _numero(d.monedas) > 0 || _numero(d.juegos_jugados) > 0
    || [d.favoritos, d.historial, d.accesorios_comprados, d.logros].some(l => Array.isArray(l) && l.length > 0)
    || [d.records, d.stats_juegos, d.items_juegos, d.ranked].some(o => o && typeof o === "object" && Object.keys(o).length > 0);
}

function _baseUsuario(user) {
  return {
    ...USUARIO_DEFAULT,
    uid:            user.uid,
    nombre:         user.displayName || "Jugador",
    fecha_registro: new Date().toISOString(),
  };
}

// Publica el resumen público (users/ + ranking/). No bloquea ni rompe el flujo.
function _publicarPerfil(usuario) {
  const user = _auth.currentUser;
  if (!user) return;
  _db.doc(`users/${user.uid}`).set({
    nombre:       usuario.nombre || '',
    nombre_lower: (usuario.nombre || '').toLowerCase(),
    nivel:        usuario.nivel  || 1,
    xp:           usuario.xp    || 0,
    avatar:       usuario.avatar || '😊',
    accesorios:   usuario.accesorios || null,
    fotoPerfil:   usuario.fotoPerfil || null,
    updatedAt:    firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).catch(() => {});
  _actualizarRanking(usuario).catch(() => {});
}

// ── Driver Firestore (V2) ─────────────────────────────────────────────────
const driverFirestore = {
  async leer() {
    const user = _auth.currentUser;
    if (!user) return { ...USUARIO_DEFAULT };
    // Si Firestore falla (offline, permisos) esto LANZA: nunca devolvemos un usuario
    // vacío, porque la siguiente escritura pisaría el XP/monedas reales.
    const doc = await _db.doc(`usuarios/${user.uid}`).get();
    if (!doc.exists) {
      const base = _baseUsuario(user);
      await _db.doc(`usuarios/${user.uid}`).set(base);
      return base;
    }
    return _sanear({ ...USUARIO_DEFAULT, ...doc.data() });
  },

  // Lectura-modificación-escritura ATÓMICA (transacción). Soporta varias pestañas.
  async actualizar(mutador) {
    const user = _auth.currentUser;
    if (!user) throw new Error("no-auth");
    const ref = _db.doc(`usuarios/${user.uid}`);
    const resultado = await _db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      const actual = snap.exists ? { ...USUARIO_DEFAULT, ...snap.data() } : _baseUsuario(user);
      const copia = _sanear(_clone(actual));
      const salida = mutador(copia);
      const nuevo = (salida && typeof salida === "object") ? salida : copia;
      nuevo.uid = user.uid;
      if (!nuevo.fecha_registro) nuevo.fecha_registro = new Date().toISOString();
      tx.set(ref, nuevo, { merge: true });
      return nuevo;
    });
    _publicarPerfil(resultado);
    return resultado;
  },

  async escribir(usuario) {
    const user = _auth.currentUser;
    if (!user) return false;
    try {
      // Siempre mantener uid sincronizado
      usuario.uid = user.uid;
      if (!usuario.fecha_registro) usuario.fecha_registro = new Date().toISOString();
      await _db.doc(`usuarios/${user.uid}`).set(usuario, { merge: true });
      _publicarPerfil(usuario);
      return true;
    } catch (e) {
      console.error("[Storage] Error escribiendo Firestore:", e);
      return false;
    }
  },

  async leerVisitas() {
    const user = _auth.currentUser;
    if (!user) return {};
    try {
      const doc = await _db.doc(`visitas/${user.uid}`).get();
      return doc.exists ? doc.data() : {};
    } catch (e) {
      return {};
    }
  },

  async escribirVisitas(visitas) {
    const user = _auth.currentUser;
    if (!user) return false;
    try {
      await _db.doc(`visitas/${user.uid}`).set(visitas);
      return true;
    } catch (e) {
      return false;
    }
  },

  async limpiar() {
    const user = _auth.currentUser;
    if (!user) return false;
    try {
      await _db.doc(`usuarios/${user.uid}`).delete();
      await _db.doc(`visitas/${user.uid}`).delete();
      await _db.doc(`ranking/${user.uid}`).delete();
      await _db.doc(`users/${user.uid}`).delete();
      return true;
    } catch (e) {
      return false;
    }
  }
};

// ── Driver localStorage (fallback para no autenticados) ───────────────────
const STORAGE_KEY = "bandagamer_usuario_v2";
const VISITAS_KEY = "bandagamer_visitas_v2";

const driverLocal = {
  leer() {
    return new Promise(resolve => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        resolve(raw ? _sanear({ ...USUARIO_DEFAULT, ...JSON.parse(raw) }) : { ...USUARIO_DEFAULT });
      } catch (e) {
        resolve({ ...USUARIO_DEFAULT });
      }
    });
  },
  escribir(u) {
    return new Promise(resolve => {
      try {
        if (!u.fecha_registro) u.fecha_registro = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        resolve(true);
      } catch (e) { resolve(false); }
    });
  },
  async actualizar(mutador) {
    const actual = await this.leer();
    const copia = _clone(actual);
    const salida = mutador(copia);
    const nuevo = (salida && typeof salida === "object") ? salida : copia;
    await this.escribir(nuevo);
    return nuevo;
  },
  leerVisitas() {
    return new Promise(resolve => {
      try {
        const raw = localStorage.getItem(VISITAS_KEY);
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) { resolve({}); }
    });
  },
  escribirVisitas(v) {
    return new Promise(resolve => {
      try { localStorage.setItem(VISITAS_KEY, JSON.stringify(v)); resolve(true); }
      catch (e) { resolve(false); }
    });
  },
  limpiar() {
    return new Promise(resolve => {
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(VISITAS_KEY);
        resolve(true);
      } catch (e) { resolve(false); }
    });
  }
};

// ── Selector de driver automático ─────────────────────────────────────────
function _driver() {
  return _auth.currentUser ? driverFirestore : driverLocal;
}
function _claveDriver() {
  return _auth.currentUser ? _auth.currentUser.uid : "local";
}

// ── Caché en memoria (SOLO para lecturas rápidas) ─────────────────────────
// Las escrituras ya no dependen de la caché: van por actualizarUsuario(),
// que lee y escribe de forma atómica. La caché está atada al usuario actual
// para no filtrar datos de una cuenta a otra al hacer login/logout.
let _cachedUser = null;
let _cachedKey  = null;
let _cacheTimestamp = 0;
const CACHE_TTL = 5000; // 5 segundos

function _setCache(u) {
  _cachedUser = _clone(u);
  _cachedKey = _claveDriver();
  _cacheTimestamp = Date.now();
}

function _invalidateCache() {
  _cachedUser = null;
  _cachedKey = null;
  _cacheTimestamp = 0;
}

// Al cambiar de sesión (login / logout) la caché deja de ser válida
_auth.onAuthStateChanged(() => { _invalidateCache(); });

// Cola de escrituras: se ejecutan de a una, en orden.
let _cola = Promise.resolve();
function _encolar(fn) {
  const corrida = _cola.then(fn);
  _cola = corrida.catch(() => {});
  return corrida;
}

// ── Progreso diario (bonus, misiones y topes de premios) ──────────────────
// Se guarda DENTRO del usuario (Firestore o localStorage del invitado), no en una clave
// suelta del navegador: antes el bonus se volvía a cobrar en otro dispositivo o en
// incógnito, y las misiones (que medían totales acumulados) se cobraban todos los días.
// El día es el del reloj local del jugador (antes era UTC: en Argentina cambiaba a las 21 h).
const LIMITES_DIARIOS = {
  partidas_premiadas: 40,   // partidas que dan +5 XP y +5 VicioCoins por día
  records_premiados:  10,   // récords que dan premio extra por día
};
const PREMIOS = {
  partida:       { xp: 5,  monedas: 5 },
  record:        { xp: 25, monedas: 20 },   // se suma a la partida: total +30 XP y +25 VicioCoins
  primer_record: { xp: 10, monedas: 20 },
  bonus_diario:  { xp: 25, monedas: 50 },
};
// ── Economía de los juegos AltoVicio SDK (Cuatro en Línea, Ludo, Generala...) ──
// Los juegos avisan {type:"AV_MATCH_END", payload:{gameId, mode, result}} y el portal decide
// el premio según ECONOMY_MODE. Para pasar a la etapa 2 alcanza con cambiar esta línea:
//   "LAUNCH_BOOST" → monedas generosas por jugar en cualquier modo (lanzamiento).
//   "PLATO_DAILY"  → monedas solo por ganar Ranked (tope diario); Solo y Local dan XP y estadísticas.
const ALTOVICIO_CONFIG = {
  ECONOMY_MODE: "LAUNCH_BOOST",
  LAUNCH_BOOST: {
    partidas_con_monedas: 30,   // por día; después solo XP
    premio: { win: { monedas: 30, xp: 20 }, draw: { monedas: 15, xp: 12 }, loss: { monedas: 10, xp: 8 } },
    multiplicador_ranked: 1.5,
  },
  PLATO_DAILY: {
    ranked_con_monedas: 3,      // victorias Ranked con premio por día
    monedas_ranked: 60,
    xp: { win: 15, draw: 8, loss: 5 },
    xp_ranked_extra: 15,
  },
  partidas_con_xp: 60,          // tope diario de partidas que dan XP (cualquier modo)
};
if (typeof window !== "undefined") window.ALTOVICIO_CONFIG = ALTOVICIO_CONFIG;

// tipo "diaria": se reinicia cada día y mide lo hecho HOY · tipo "unica": se cobra una sola vez
const MISIONES = [
  { id: "m_jugar1", tipo: "diaria", titulo: "Calentando motores", desc: "Jugá al menos 1 partida hoy",  meta: 1,   premio: 25, xp: 30, progreso: (u, d) => d.partidas },
  // V27: un juego del SDK distinto cada día, igual para todos (sale de la fecha). El inicio lo muestra con "Adelante".
  { id: "m_juegodia", tipo: "diaria", titulo: "Juego del día", juego: juegoDelDia, desc: d => { const j = juegoDelDia(d.fecha); return j ? `Terminá 1 partida de ${j.nombre}` : "Volvé mañana"; },
    meta: 1, premio: 30, xp: 30, progreso: (u, d) => { const j = juegoDelDia(d.fecha); return j ? Number(d.juegos[j.id]) || 0 : 0; } },
  { id: "m_fav3",   tipo: "unica",  titulo: "Curador del Vicio",  desc: "Marcá 3 juegos favoritos",     meta: 3,   premio: 40, xp: 30, progreso: (u)    => (u.favoritos || []).length },
  { id: "m_xp300",  tipo: "diaria", titulo: "Subiendo de Rango",  desc: "Ganá 300 XP hoy",              meta: 300, premio: 60, xp: 30, progreso: (u, d) => d.xp },
];

// Juego del SDK que toca ese día ("YYYY-MM-DD"), o null si el catálogo no está cargado
function juegoDelDia(fecha) {
  const l = typeof juegos === "undefined" ? [] : juegos.filter(j => j.av && !j.archivado && !j.retirado);
  const dia = Math.floor(Date.parse(fecha + "T00:00:00Z") / 86400000);
  return l.length && Number.isFinite(dia) ? l[(dia * 7) % l.length] : null;      // de a 7: dos días seguidos no tocan juegos vecinos
}

// ── V27: nivel y rango por juego ──
// Se calcula siempre desde usuario.stats_juegos (cualquier modo), no se guarda: vale también para lo jugado antes.
// No tiene nada que ver con el Elo Ranked ni con el nivel general de la cuenta.
const XP_JUEGO = { win: 20, draw: 12, loss: 8 };
const RANGOS_JUEGO = [
  { nombre: "Principiante", icono: "🌱", desde: 1 },
  { nombre: "Aficionado",   icono: "🎯", desde: 5 },
  { nombre: "Hábil",        icono: "⚡", desde: 10 },
  { nombre: "Experto",      icono: "🔥", desde: 15 },
  { nombre: "Maestro",      icono: "👑", desde: 25 },
];
// Pasar del nivel N al N+1 cuesta 40·N XP (2 victorias el primero, 4 el segundo…)
function nivelJuego(u, juegoId) {
  const s = ((u && u.stats_juegos) || {})[juegoId] || {}, n = k => Math.max(0, Math.floor(Number(s[k]) || 0));
  const xp = n("ganadas") * XP_JUEGO.win + n("empatadas") * XP_JUEGO.draw + n("perdidas") * XP_JUEGO.loss;
  let nivel = 1, resto = xp;
  while (resto >= 40 * nivel) { resto -= 40 * nivel; nivel++; }
  const rango = RANGOS_JUEGO.filter(r => nivel >= r.desde).pop();
  return { xp, nivel, actual: resto, meta: 40 * nivel, rango: rango.nombre, icono: rango.icono, partidas: n("jugadas"), victorias: n("ganadas") };
}

function _hoyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function _ayerLocal() {
  const d = new Date(); d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// ── V23: Ranked con Elo y ligas, uno por juego (usuario.ranked[juegoId]) ──
// Solo lo cambian las partidas Ranked públicas contra personas. Solo, Mismo Celu, Online Casual,
// salas con código, desafíos y el bot de 6 s nunca tocan el Elo.
const ELO_INICIAL = 1000;
const LIGAS = [
  { id: "bronce",   nombre: "Bronce",   min: 0,    icono: "🥉" },
  { id: "plata",    nombre: "Plata",    min: 1100, icono: "🥈" },
  { id: "oro",      nombre: "Oro",      min: 1250, icono: "🥇" },
  { id: "platino",  nombre: "Platino",  min: 1400, icono: "💠" },
  { id: "diamante", nombre: "Diamante", min: 1550, icono: "💎" },
  { id: "maestro",  nombre: "Maestro",  min: 1700, icono: "👑" },
];
function ligaDeElo(elo) {
  let i = 0;
  for (let k = 0; k < LIGAS.length; k++) if (elo >= LIGAS[k].min) i = k;
  return Object.assign({ indice: i }, LIGAS[i]);
}
// Copas = ligas alcanzadas: en cada juego, cuántas ligas subiste desde Bronce con tu mejor Elo.
function _copasDe(u) {
  let c = 0;
  for (const r of Object.values((u && u.ranked) || {})) if (r && typeof r === "object") c += ligaDeElo(Number(r.mejor) || ELO_INICIAL).indice;
  return c;
}
if (typeof window !== "undefined") { window.LIGAS = LIGAS; window.ligaDeElo = ligaDeElo; }

// Devuelve (y si hace falta crea/reinicia) el bloque diario del usuario. Muta u.
function _diarioDe(u) {
  const hoy = _hoyLocal();
  if (!u.diario || typeof u.diario !== "object" || u.diario.fecha !== hoy) {
    u.diario = { fecha: hoy, partidas: 0, xp: 0, partidas_premiadas: 0, records_premiados: 0, bonus: false, reclamadas: [], av_partidas: 0, av_con_monedas: 0, av_ranked_ganadas: 0, av_monedas: 0, juegos: {} };
  }
  const d = u.diario;
  if (!Array.isArray(d.reclamadas)) d.reclamadas = [];
  if (!d.juegos || typeof d.juegos !== "object") d.juegos = {};      // V27: partidas del SDK terminadas hoy, por juego
  for (const k of ["partidas", "xp", "partidas_premiadas", "records_premiados", "av_partidas", "av_con_monedas", "av_ranked_ganadas", "av_monedas"]) d[k] = Number(d[k]) || 0;
  return d;
}
// Suma XP dentro de un mutador (actualiza nivel y el contador diario). Devuelve si subió de nivel.
function _sumarXPEn(u, cantidad) {
  const antes = u.nivel || 1;
  u.xp = (u.xp || 0) + cantidad;
  u.nivel = _nivelPorXP(u.xp);
  _diarioDe(u).xp += cantidad;
  return u.nivel > antes;
}

// Progreso del día de la economía de los juegos AltoVicio SDK, para el widget del lobby.
function _resumenEconomia(d) {
  const c = ALTOVICIO_CONFIG;
  if (c.ECONOMY_MODE === "PLATO_DAILY") {
    return { modo: "PLATO_DAILY", actual: Math.min(d.av_ranked_ganadas, c.PLATO_DAILY.ranked_con_monedas), meta: c.PLATO_DAILY.ranked_con_monedas,
             monedasHoy: d.av_monedas, partidasHoy: d.av_partidas, premio: c.PLATO_DAILY.monedas_ranked };
  }
  return { modo: "LAUNCH_BOOST", actual: Math.min(d.av_con_monedas, c.LAUNCH_BOOST.partidas_con_monedas), meta: c.LAUNCH_BOOST.partidas_con_monedas,
           monedasHoy: d.av_monedas, partidasHoy: d.av_partidas, premio: c.LAUNCH_BOOST.premio.win.monedas };
}

// ── Ranking global ────────────────────────────────────────────────────────
// Escribe un resumen del usuario en /ranking para el leaderboard público.
async function _actualizarRanking(u) {
  const user = _auth.currentUser;
  if (!user) return;
  await _db.doc(`ranking/${user.uid}`).set({
    uid:        user.uid,
    nombre:     u.nombre,
    avatar:     u.avatar || '😊',
    accesorios: u.accesorios || null,       // sin esto el ranking mostraba a todos con el avatar por defecto
    fotoPerfil: u.fotoPerfil || null,
    xp:         u.xp,
    nivel:      u.nivel,
    juegos_jugados: u.juegos_jugados || 0,
    // V23: métricas de cuenta para las pestañas del Ranking Global
    ranked_victorias: Number(u.ranked_victorias) || 0,
    racha_mejor:      Number(u.racha_mejor) || 0,
    copas:            _copasDe(u),
    ultima_sesion:  u.ultima_sesion || null,
  }, { merge: true });
}

// ── API pública ───────────────────────────────────────────────────────────
const Storage = (() => {

  // Lectura para mostrar en pantalla. Nunca lanza: si falla devuelve la última
  // copia conocida (o un usuario vacío SOLO para dibujar, nunca para escribir).
  async function getUsuario() {
    await _authReady;
    try { await _cola; } catch (e) {}          // esperar escrituras en curso
    const ahora = Date.now();
    if (_cachedUser && _cachedKey === _claveDriver() && (ahora - _cacheTimestamp) < CACHE_TTL) {
      return _clone(_cachedUser);
    }
    try {
      const u = await _driver().leer();
      _setCache(u);
      return _clone(u);
    } catch (e) {
      console.error("[Storage] Error leyendo usuario:", e);
      if (_cachedUser && _cachedKey === _claveDriver()) return _clone(_cachedUser);
      return { ...USUARIO_DEFAULT };
    }
  }

  // Lectura-modificación-escritura atómica y serializada.
  //   await Storage.actualizarUsuario(u => { u.monedas += 5; });
  // Si la lectura falla, LANZA y no escribe nada (no se pisan datos reales).
  async function actualizarUsuario(mutador) {
    await _authReady;
    return _encolar(async () => {
      const nuevo = await _driver().actualizar(mutador);
      _setCache(nuevo);
      return _clone(nuevo);
    });
  }

  // Compatibilidad: guarda el objeto completo. Preferir actualizarUsuario().
  async function setUsuario(usuario) {
    await _authReady;
    return _encolar(async () => {
      const ok = await _driver().escribir(usuario);
      if (ok) _setCache(usuario); else _invalidateCache();
      return ok;
    });
  }

  async function resetUsuario() {
    await _authReady;
    const ok = await _encolar(() => _driver().limpiar());
    _invalidateCache();
    return ok;
  }

  async function toggleFavorito(juegoId) {
    const u = await actualizarUsuario(u => {
      u.favoritos = Array.isArray(u.favoritos) ? u.favoritos : [];
      const idx = u.favoritos.indexOf(juegoId);
      if (idx === -1) u.favoritos.push(juegoId);
      else u.favoritos.splice(idx, 1);
    });
    return u.favoritos.includes(juegoId);
  }

  async function esFavorito(juegoId) {
    const u = await getUsuario();
    return (u.favoritos || []).includes(juegoId);
  }

  async function registrarVisita(juegoId) {
    try {
      await _authReady;
      const visitas = await _driver().leerVisitas();
      visitas[juegoId] = (visitas[juegoId] || 0) + 1;
      await _driver().escribirVisitas(visitas);

      await actualizarUsuario(u => {
        // Dedup: quitar el juego del historial si ya estaba, y ponerlo al frente
        u.historial = (u.historial || []).filter(id => id !== juegoId);
        u.historial.unshift(juegoId);
        if (u.historial.length > 20) u.historial.length = 20;
        u.juegos_jugados = (u.juegos_jugados || 0) + 1;
        u.ultima_sesion  = new Date().toISOString();
        // V26.2: abrir un juego no es jugarlo. La misión "Jugá 1 partida" se cuenta al terminar una
        // (premiarPartida y premiarPartidaAV).
      });
    } catch (e) {
      console.warn("[Storage] Error al registrar visita:", e);
    }
  }

  async function getVisitas() {
    await _authReady;
    try { return await _driver().leerVisitas(); } catch (e) { return {}; }
  }

  async function getContadorVisitas(juegoId) {
    const visitas = await getVisitas();
    return visitas[juegoId] || 0;
  }

  async function getMasJugados(limite = 5) {
    const visitas = await getVisitas();
    return Object.entries(visitas)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limite)
      .map(([id]) => id);
  }

  async function getHistorial(limite = 5) {
    const u = await getUsuario();
    return (u.historial || []).slice(0, limite);
  }

  async function sumarXP(cantidad) {
    cantidad = Number(cantidad);
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      return { usuario: await getUsuario(), subioNivel: false, nuevoNivel: null };
    }
    let subioNivel = false;
    const usuario = await actualizarUsuario(u => { subioNivel = _sumarXPEn(u, cantidad); });
    if (subioNivel) invalidarCacheRanking();
    return { usuario, subioNivel, nuevoNivel: usuario.nivel };
  }

  // ── Premios diarios ──────────────────────────────────────────────────────
  // Todos validan y cobran dentro de la misma transacción: no se puede cobrar dos veces
  // aunque haya dos pestañas abiertas ni pasando otro premio desde la consola.
  async function getEstadoDiario() {
    const u = await getUsuario();
    const d = _diarioDe(u);
    const misiones = MISIONES.map(m => {
      const actual = Math.min(Number(m.progreso(u, d)) || 0, m.meta);
      const reclamada = m.tipo === "unica" ? (u.misiones_unicas || []).includes(m.id) : d.reclamadas.includes(m.id);
      const j = m.juego ? m.juego(d.fecha) : null;
      return { id: m.id, tipo: m.tipo, titulo: m.titulo, desc: typeof m.desc === "function" ? m.desc(d) : m.desc, juegoId: j ? j.id : null, meta: m.meta, premio: m.premio, actual, reclamada, lista: actual >= m.meta && !reclamada };
    });
    return { usuario: u, bonusReclamado: !!d.bonus, misiones, limites: LIMITES_DIARIOS, diario: d, economia: _resumenEconomia(d) };
  }

  async function reclamarBonusDiario() {
    let error = null, subioNivel = false;
    const usuario = await actualizarUsuario(u => {
      error = null;
      const d = _diarioDe(u);
      if (d.bonus) { error = "Ya reclamaste el bonus de hoy"; return; }
      d.bonus = true;
      u.monedas = (u.monedas || 0) + PREMIOS.bonus_diario.monedas;
      subioNivel = _sumarXPEn(u, PREMIOS.bonus_diario.xp);
    });
    if (subioNivel) invalidarCacheRanking();
    return { ok: !error, error, usuario, subioNivel, nuevoNivel: usuario.nivel, premio: PREMIOS.bonus_diario };
  }

  async function reclamarMision(id) {
    const m = MISIONES.find(x => x.id === id);
    if (!m) return { ok: false, error: "Misión inválida" };
    let error = null, subioNivel = false, rachaNueva = false;
    const usuario = await actualizarUsuario(u => {
      error = null; rachaNueva = false;
      const d = _diarioDe(u);
      u.misiones_unicas = Array.isArray(u.misiones_unicas) ? u.misiones_unicas : [];
      const ya = m.tipo === "unica" ? u.misiones_unicas.includes(m.id) : d.reclamadas.includes(m.id);
      if (ya) { error = "Ya reclamaste esta misión"; return; }
      if ((Number(m.progreso(u, d)) || 0) < m.meta) { error = "Todavía no completaste la misión"; return; }
      if (m.tipo === "unica") u.misiones_unicas.push(m.id); else d.reclamadas.push(m.id);
      // V23: racha = días seguidos con al menos una misión diaria cobrada
      if (m.tipo === "diaria" && u.racha_ultimo !== d.fecha) {
        u.racha = u.racha_ultimo === _ayerLocal() ? (Number(u.racha) || 0) + 1 : 1;
        u.racha_ultimo = d.fecha;
        u.racha_mejor = Math.max(Number(u.racha_mejor) || 0, u.racha);
        rachaNueva = true;
      }
      u.monedas = (u.monedas || 0) + m.premio;
      subioNivel = _sumarXPEn(u, m.xp);
    });
    if (subioNivel || rachaNueva) { invalidarCacheRanking(); publicarPerfil(); }
    return { ok: !error, error, usuario, subioNivel, nuevoNivel: usuario.nivel, premio: m.premio, xp: m.xp, racha: usuario.racha || 0 };
  }

  // Premio por partida terminada (y extra si fue récord), con tope diario.
  async function premiarPartida({ esRecord = false, primerRecord = false } = {}) {
    let xp = 0, monedas = 0, subioNivel = false;
    const usuario = await actualizarUsuario(u => {
      const d = _diarioDe(u);
      xp = 0; monedas = 0;
      d.partidas++;
      if (d.partidas_premiadas < LIMITES_DIARIOS.partidas_premiadas) {
        d.partidas_premiadas++;
        xp += PREMIOS.partida.xp; monedas += PREMIOS.partida.monedas;
      }
      if (esRecord && d.records_premiados < LIMITES_DIARIOS.records_premiados) {
        d.records_premiados++;
        const p = primerRecord ? PREMIOS.primer_record : PREMIOS.record;
        xp += p.xp; monedas += p.monedas;
      }
      u.monedas = (u.monedas || 0) + monedas;
      subioNivel = xp > 0 && _sumarXPEn(u, xp);
    });
    if (subioNivel) invalidarCacheRanking();
    return { xp, monedas, subioNivel, nuevoNivel: usuario.nivel, usuario };
  }

  // Fin de partida de un juego AltoVicio SDK (AV_MATCH_END). Aplica ECONOMY_MODE.
  // juegoId = id del catálogo (game-060...). Devuelve lo ganado y las estadísticas nuevas.
  // Misiones listas para cobrar en este momento (para avisar la que se completa con una partida)
  const _misionesListas = (u, d) => MISIONES.filter(m => (Number(m.progreso(u, d)) || 0) >= m.meta
    && !(m.tipo === "unica" ? (u.misiones_unicas || []) : d.reclamadas).includes(m.id)).map(m => m.id);
  const _MODOS_AV = ["ranked", "casual", "local", "solo", "solo_hard", "solo_easy"];
  async function premiarPartidaAV(juegoId, { mode, result } = {}) {
    if (!/^[\w-]{1,40}$/.test(String(juegoId))) return { ok: false, error: "Juego inválido" };
    if (!_MODOS_AV.includes(mode)) return { ok: false, error: "Modo inválido" };
    if (!["win", "loss", "draw"].includes(result)) return { ok: false, error: "Resultado inválido" };
    const cfg = ALTOVICIO_CONFIG, modoEco = cfg.ECONOMY_MODE === "PLATO_DAILY" ? "PLATO_DAILY" : "LAUNCH_BOOST";
    let xp = 0, monedas = 0, subioNivel = false, stats = null, victorias = 0, completadas = [], nivelAntes = null;
    const usuario = await actualizarUsuario(u => {
      const d = _diarioDe(u), yaListas = _misionesListas(u, d);
      nivelAntes = nivelJuego(u, juegoId);
      xp = 0; monedas = 0;
      d.partidas++; d.av_partidas++;
      d.juegos[juegoId] = (Number(d.juegos[juegoId]) || 0) + 1;
      const ranked = mode === "ranked";
      if (modoEco === "LAUNCH_BOOST") {
        const c = cfg.LAUNCH_BOOST, p = c.premio[result];
        if (d.av_con_monedas < c.partidas_con_monedas) {
          d.av_con_monedas++;
          monedas = Math.round(p.monedas * (ranked ? c.multiplicador_ranked : 1));
        }
        xp = p.xp;
      } else {
        const c = cfg.PLATO_DAILY;
        xp = c.xp[result] + (ranked ? c.xp_ranked_extra : 0);
        if (ranked && result === "win" && d.av_ranked_ganadas < c.ranked_con_monedas) { monedas = c.monedas_ranked; d.av_ranked_ganadas++; }
      }
      if (d.av_partidas > cfg.partidas_con_xp) xp = 0;
      d.av_monedas += monedas;
      u.monedas = (u.monedas || 0) + monedas;
      subioNivel = xp > 0 && _sumarXPEn(u, xp);
      // Estadísticas de perfil por juego
      const todas = u.stats_juegos = (u.stats_juegos && typeof u.stats_juegos === "object") ? u.stats_juegos : {};
      const st = todas[juegoId] = Object.assign({ jugadas: 0, ganadas: 0, perdidas: 0, empatadas: 0, ranked_ganadas: 0 }, todas[juegoId] || {});
      st.jugadas++;
      if (result === "win") st.ganadas++; else if (result === "loss") st.perdidas++; else st.empatadas++;
      if (ranked && result === "win") st.ranked_ganadas++;
      stats = { ...st };
      victorias = st.ganadas;
      // Récord "victorias" (para el ranking del juego), sin premio de récord
      const recs = u.records = (u.records && typeof u.records === "object") ? u.records : {};
      const rj = recs[juegoId] = (recs[juegoId] && typeof recs[juegoId] === "object") ? recs[juegoId] : {};
      if (victorias > 0) rj.victorias = victorias;
      completadas = _misionesListas(u, d).filter(id => !yaListas.includes(id));
    });
    const nj = nivelJuego(usuario, juegoId);
    if (subioNivel) invalidarCacheRanking();
    if (result === "win" && victorias > 0 && _auth.currentUser) enviarPuntajeRanking(juegoId, "victorias", victorias, "desc", usuario).catch(() => {});
    return { ok: true, xp, monedas, subioNivel, nuevoNivel: usuario.nivel, usuario, stats, modoEco, economia: _resumenEconomia(_diarioDe(_clone(usuario))),
             nivelJuego: nj, subioNivelJuego: nj.nivel > nivelAntes.nivel, misiones: MISIONES.filter(m => completadas.includes(m.id)).map(m => m.titulo) };
  }

  // V23: Elo Ranked de un juego tras una partida Ranked pública contra personas.
  // rivalElo = promedio del Elo de los rivales (lo publica cada uno en rooms/{id}/players/{uid}/elo).
  // K = 40 las primeras 10 partidas (calibración) y 24 después. Nunca baja de 100.
  function eloDe(u, juegoId) {
    const r = ((u && u.ranked) || {})[juegoId];
    return r && Number.isFinite(Number(r.elo)) ? Number(r.elo) : ELO_INICIAL;
  }
  async function actualizarElo(juegoId, { rivalElo, result, clave } = {}) {
    if (!/^[\w-]{1,40}$/.test(String(juegoId))) return { ok: false, error: "Juego inválido" };
    if (!["win", "loss", "draw"].includes(result)) return { ok: false, error: "Resultado inválido" };
    let rival = Math.round(Number(rivalElo));
    if (!Number.isFinite(rival) || rival < 100 || rival > 4000) rival = ELO_INICIAL;
    let antes = ELO_INICIAL, despues = ELO_INICIAL, delta = 0, ligaAntes = null, repetida = false;
    const usuario = await actualizarUsuario(u => {
      // V26.2: clave = id de la sala. La misma partida nunca cambia el Elo dos veces (abandono + vuelta, dos pestañas)
      repetida = !_anotarClave(u, clave);
      if (repetida) return;
      const todos = u.ranked = (u.ranked && typeof u.ranked === "object") ? u.ranked : {};
      const r = todos[juegoId] = Object.assign({ elo: ELO_INICIAL, mejor: ELO_INICIAL, partidas: 0, victorias: 0 }, todos[juegoId] || {});
      antes = Number(r.elo) || ELO_INICIAL;
      ligaAntes = ligaDeElo(antes);
      const esperado = 1 / (1 + Math.pow(10, (rival - antes) / 400));
      const puntos = result === "win" ? 1 : (result === "draw" ? 0.5 : 0);
      const k = r.partidas < 10 ? 40 : 24;
      delta = Math.round(k * (puntos - esperado));
      if (result === "win" && delta < 1) delta = 1;
      if (result === "loss" && delta > -1) delta = -1;
      despues = Math.max(100, antes + delta);
      delta = despues - antes;
      r.elo = despues; r.mejor = Math.max(Number(r.mejor) || ELO_INICIAL, despues);
      r.partidas = (Number(r.partidas) || 0) + 1;
      if (result === "win") { r.victorias = (Number(r.victorias) || 0) + 1; u.ranked_victorias = (Number(u.ranked_victorias) || 0) + 1; }
    });
    if (repetida) return { ok: false, repetida: true, error: "Esa partida ya se contó", usuario };
    const liga = ligaDeElo(despues);
    if (_auth.currentUser) {
      enviarPuntajeRanking(juegoId, "ranked", despues, "desc", usuario, { siempre: true }).catch(() => {});
      invalidarCacheRanking(); publicarPerfil();
    }
    return { ok: true, antes, elo: despues, delta, liga, subioLiga: liga.indice > ligaAntes.indice, bajoLiga: liga.indice < ligaAntes.indice, usuario };
  }

  // ── V26.2 · Abandono de un Ranked ───────────────────────────────────────
  // Mientras se juega un Ranked, el visor deja anotada la partida en este dispositivo (RANKED_KEY). Si el jugador
  // sale, cierra la pestaña o se corta la app, se cuenta como derrota: en el momento o la próxima vez que entre.
  const RANKED_KEY = "altovicio_ranked_pendiente";
  const RANKED_VIVO_MS = 90000;   // el visor renueva "vivo" cada 10 s: pasado este tiempo, esa pestaña ya no existe
  function _anotarClave(u, clave) {
    if (typeof clave !== "string" || !/^[\w-]{1,60}$/.test(clave)) return true;      // sin clave: como siempre
    const l = u.ranked_cerradas = Array.isArray(u.ranked_cerradas) ? u.ranked_cerradas : [];
    if (l.includes(clave)) return false;
    l.push(clave);
    if (l.length > 30) l.splice(0, l.length - 30);
    return true;
  }
  function rankedPendiente() {
    try {
      const p = JSON.parse(localStorage.getItem(RANKED_KEY) || "null");
      return p && typeof p === "object" && typeof p.room === "string" && /^[\w-]{1,40}$/.test(String(p.juegoId)) ? p : null;
    } catch (e) { return null; }
  }
  // null borra; un objeto se suma a lo que haya de esa misma sala
  function guardarRankedPendiente(p) {
    try {
      if (!p) return localStorage.removeItem(RANKED_KEY);
      const cur = rankedPendiente();
      localStorage.setItem(RANKED_KEY, JSON.stringify(Object.assign({}, cur && cur.room === p.room ? cur : {}, p, { cuenta: _claveDriver() })));
    } catch (e) {}
  }
  // V26.4 · Victorias online que esperan el resultado del rival (ver Victorias en js/av-portal.js). Varias a la vez.
  const VICTORIAS_KEY = "altovicio_victorias_pendientes";
  function _todasLasVictorias() {
    try {
      const l = JSON.parse(localStorage.getItem(VICTORIAS_KEY) || "[]");
      const semana = Date.now() - 7 * 86400000;
      return (Array.isArray(l) ? l : []).filter(v => v && /^[\w-]{10,40}$/.test(String(v.room)) && /^[\w-]{1,40}$/.test(String(v.juegoId))
        && ["win", "draw"].includes(v.result) && ["ranked", "casual"].includes(v.tipo) && v.t > semana);
    } catch (e) { return []; }
  }
  function _escribirVictorias(l) { try { l.length ? localStorage.setItem(VICTORIAS_KEY, JSON.stringify(l.slice(-20))) : localStorage.removeItem(VICTORIAS_KEY); } catch (e) {} }
  function victoriasPendientes() { return _todasLasVictorias().filter(v => v.cuenta === _claveDriver()); }
  function guardarVictoria(v) { _escribirVictorias(_todasLasVictorias().filter(x => x.room !== v.room).concat(Object.assign({ t: Date.now() }, v, { cuenta: _claveDriver() }))); }
  // true si estaba: así, con dos pestañas abiertas, la cobra una sola
  function sacarVictoria(room) {
    const l = _todasLasVictorias(), q = l.filter(x => x.room !== room);
    _escribirVictorias(q);
    return q.length < l.length;
  }

  // Aplica la derrota pendiente UNA sola vez. No da monedas ni XP. Sin conexión queda guardada para después.
  async function aplicarRankedPendiente() {
    await _authReady;
    const p = rankedPendiente();
    if (!p || p.cuenta !== _claveDriver() || p.result === "win" || p.result === "draw") return null;
    if (!p.cerrada && Date.now() - (Number(p.vivo) || 0) < RANKED_VIVO_MS) return null;   // se está jugando en otra pestaña
    const r = await actualizarElo(p.juegoId, { rivalElo: p.rivalElo, result: "loss", clave: p.room });
    if (r.ok) {
      await actualizarUsuario(u => {
        const todas = u.stats_juegos = (u.stats_juegos && typeof u.stats_juegos === "object") ? u.stats_juegos : {};
        const st = todas[p.juegoId] = Object.assign({ jugadas: 0, ganadas: 0, perdidas: 0, empatadas: 0, ranked_ganadas: 0 }, todas[p.juegoId] || {});
        st.jugadas++; st.perdidas++;
      });
    }
    const cur = rankedPendiente();
    if (cur && cur.room === p.room) guardarRankedPendiente(null);
    return r.ok ? Object.assign({ juegoId: p.juegoId }, r) : null;
  }

  // ── V28: cosméticos compartidos y ofertas ──
  // COMPARTIDOS (js/games-data.js): los dados y los mazos se compran una vez y valen en todos los juegos del grupo. Cada compra
  // sigue guardada en items_juegos del juego donde se hizo; "lo tengo" mira la unión de los juegos del grupo.
  const _grupos = () => typeof COMPARTIDOS === "undefined" ? {} : COMPARTIDOS;
  const _tipoDe = item => (/^(skin|dice|card_back)_([\w-]+)$/.exec(String(item)) || []);
  function _grupoDe(juegoId, tipo) { const g = _grupos()[tipo]; return g && g.juegos.includes(juegoId) ? g : null; }
  function itemsDeJuego(u, juegoId) {
    const todos = (u && u.items_juegos) || {}, l = id => Array.isArray(todos[id]) ? todos[id] : [];
    const r = new Set(l(juegoId));
    for (const [tipo, g] of Object.entries(_grupos())) {
      if (g.juegos.includes(juegoId)) for (const id of g.juegos) for (const it of l(id)) if (_tipoDe(it)[1] === tipo) r.add(it);
    }
    return [...r];
  }

  // Ofertas de la semana: salen de la fecha (el lunes, hora local), así son las mismas para todos sin guardar nada.
  // La clave es el id del accesorio (avatar.js) o "dice_<id>" / "card_back_<id>".
  // Los tableros quedan afuera: varios juegos los venden también adentro, con el precio de lista a la vista.
  const OFERTAS_POR_SEMANA = 6;
  function semanaTienda(d = new Date()) {
    const l = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);
    return `${l.getFullYear()}-${String(l.getMonth() + 1).padStart(2, "0")}-${String(l.getDate()).padStart(2, "0")}`;
  }
  let _ofertas = { semana: "", lista: [] };
  function ofertas(semana = semanaTienda()) {
    if (_ofertas.semana === semana) return _ofertas.lista;
    const pool = [];
    for (const [lista, items] of Object.entries((typeof window !== "undefined" && window.ACCESORIOS) || {})) {
      if (Array.isArray(items)) for (const it of items) if (!it.legacy && it.precio >= 100) pool.push({ clave: it.id, tipo: lista, base: it.precio, nivel: it.reqNivel || 1 });
    }
    if (!pool.length) return [];                        // sin avatar.js todavía: no se guarda una lista a medias
    for (const [tipo, g] of Object.entries(_grupos())) for (const it of g.items) if (it.precio >= 100) pool.push({ clave: tipo + "_" + it.id, tipo, base: it.precio, nivel: 1 });
    let s = 7; for (const c of semana) s = (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0;
    const azar = n => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) % n; };
    const r = [];
    while (r.length < OFERTAS_POR_SEMANA) {
      // Las tres primeras, al alcance de una cuenta nueva (nivel 1 o 2). Nunca dos del mismo tipo.
      const l = pool.filter(p => !r.some(o => o.tipo === p.tipo) && (r.length >= 3 || p.nivel <= 2));
      if (!l.length) break;
      const it = l[azar(l.length)], desc = [20, 30, 40][azar(3)];
      r.push({ clave: it.clave, tipo: it.tipo, base: it.base, desc, precio: Math.floor(it.base * (100 - desc) / 1000) * 10 });
    }
    _ofertas = { semana, lista: r };
    return r;
  }
  // Precio de hoy: { precio, base, desc }. Es el que se muestra y el que se cobra.
  function precioTienda(clave, base) {
    return ofertas().find(o => o.clave === clave) || { clave, precio: base, base, desc: 0 };
  }

  // Cosmético equipado de un juego (tablero/dados). Solo si ya es tuyo o es gratis (precio 0).
  async function equiparItemJuego(juegoId, tipo, itemId, gratis = false) {
    if (!/^[\w-]{1,40}$/.test(String(juegoId)) || !/^[\w-]{1,40}$/.test(String(itemId)) || !["skin", "dice", "card_back"].includes(tipo)) return { ok: false, error: "Ítem inválido" };
    let error = null;
    const usuario = await actualizarUsuario(u => {
      error = null;
      const lista = itemsDeJuego(u, juegoId);
      // Ajedrez y Ahorcado guardan sus compras sin prefijo ("neon" en vez de "skin_neon")
      if (!gratis && !lista.includes(tipo + "_" + itemId) && !lista.includes(itemId)) { error = "Todavía no lo compraste"; return; }
      const eq = u.equipo_juegos = (u.equipo_juegos && typeof u.equipo_juegos === "object") ? u.equipo_juegos : {};
      eq[juegoId] = Object.assign({}, eq[juegoId] || {}, { [tipo]: itemId });
    });
    return { ok: !error, error, equipo: ((usuario.equipo_juegos || {})[juegoId]) || {} };
  }

  // Compra de un cosmético propio de un juego (tacos del pool, piezas del ajedrez...).
  // El juego lo pide por postMessage {type:"bg-buy"}; acá se cobra en VicioCoins y se guarda en
  // usuario.items_juegos[juegoId]. El juego nunca toca las monedas.
  // Si el ítem está en el catálogo del portal, se cobra el precio de hoy del catálogo (con la oferta), no el que mande quien
  // pide la compra. "precio" es el que vio el jugador: si el de hoy es mayor (terminó la oferta), no se cobra.
  function _itemDelCatalogo(juegoId, itemId) {
    const [, tipo, id] = _tipoDe(itemId);
    if (!tipo) return null;
    const g = _grupoDe(juegoId, tipo), j = typeof juegos === "undefined" ? null : juegos.find(x => x.id === juegoId);
    const it = (g ? g.items : ((j && j.cosmeticos) || {})[tipo] || []).find(x => x.id === id);
    return it ? (g ? precioTienda(itemId, it.precio) : { precio: it.precio }) : null;
  }
  const PRECIO_CAMBIO = "La oferta terminó y el precio cambió. Mirá el precio nuevo antes de comprar";
  async function comprarItemJuego(juegoId, itemId, precio) {
    precio = Math.round(Number(precio));
    if (!/^[\w-]{1,40}$/.test(String(juegoId)) || !/^[\w-]{1,40}$/.test(String(itemId))) return { ok: false, error: "Ítem inválido" };
    if (!Number.isFinite(precio) || precio < 0 || precio > 5000) return { ok: false, error: "Precio inválido" };
    const cat = _itemDelCatalogo(juegoId, itemId);
    let error = null, ya = false;
    const usuario = await actualizarUsuario(u => {
      error = null; ya = false;
      const todos = u.items_juegos = (u.items_juegos && typeof u.items_juegos === "object") ? u.items_juegos : {};
      const lista = todos[juegoId] = Array.isArray(todos[juegoId]) ? todos[juegoId] : [];
      if (itemsDeJuego(u, juegoId).includes(itemId)) { ya = true; return; }
      if (lista.length >= 200) { error = "Demasiados ítems"; return; }
      if (cat && precio < cat.precio) { error = PRECIO_CAMBIO; return; }
      const cobrar = cat ? cat.precio : precio;
      if ((u.monedas || 0) < cobrar) { error = "No tenés suficientes VicioCoins"; return; }
      u.monedas = (u.monedas || 0) - cobrar;
      lista.push(itemId);
    });
    return { ok: !error, error, yaLoTenia: ya, monedas: usuario.monedas || 0, items: itemsDeJuego(usuario, juegoId) };
  }

  // V28: equipa un dado o un mazo en todos los juegos del grupo (tienda del inicio)
  async function equiparCompartido(tipo, id) {
    const g = _grupos()[tipo], it = g && g.items.find(x => x.id === id);
    if (!it) return { ok: false, error: "Ítem inválido" };
    let error = null;
    const usuario = await actualizarUsuario(u => {
      error = null;
      if (it.precio !== 0 && !itemsDeJuego(u, g.juegos[0]).includes(tipo + "_" + id)) { error = "Todavía no lo compraste"; return; }
      const eq = u.equipo_juegos = (u.equipo_juegos && typeof u.equipo_juegos === "object") ? u.equipo_juegos : {};
      for (const j of g.juegos) eq[j] = Object.assign({}, eq[j] || {}, { [tipo]: id });
    });
    return { ok: !error, error, usuario };
  }

  // Antes de V28 el mismo dado se pagaba en cada juego. Deja una sola compra y devuelve el precio de lista de las otras.
  // Al sacar la repetida no se puede cobrar dos veces: vale igual si se corre de nuevo o en dos pestañas.
  function _sacarRepetidos(u) {
    let monedas = 0; const nombres = [], todos = u.items_juegos || {};
    for (const [tipo, g] of Object.entries(_grupos())) for (const it of g.items) {
      const con = g.juegos.filter(j => Array.isArray(todos[j]) && todos[j].includes(tipo + "_" + it.id));
      for (const j of con.slice(1)) { todos[j] = todos[j].filter(x => x !== tipo + "_" + it.id); monedas += it.precio; if (!nombres.includes(it.nombre)) nombres.push(it.nombre); }
    }
    u.monedas = (u.monedas || 0) + monedas;
    return { monedas, nombres };
  }
  async function devolverRepetidos() {
    await _authReady;
    let r = _sacarRepetidos(_clone(await getUsuario()));
    if (r.monedas) await actualizarUsuario(u => { r = _sacarRepetidos(u); });
    return r;
  }

  // V21: accesorios del perfil (marcos, banners, títulos…) comprados desde el visor de un juego
  // o con bg-buy "perfil_<id>". Mismas reglas que la tienda del lobby: precio y nivel salen del
  // catálogo (ACCESORIOS en js/avatar.js), nunca del que pide la compra.
  const SLOT_DE_LISTA = { sombreros: "sombrero", lentes: "lentes", bigotes: "bigote", marcos: "marco", efectos: "efecto",
    mascotas: "mascota", titulos: "titulo", burbujas: "burbuja", emojis: "emoji", caras: "cara", cuellos: "cuello",
    espaldas: "espalda", pins: "pin", fondos: "fondo" };
  function accesorioDelCatalogo(id) {
    const A = (typeof window !== "undefined" && window.ACCESORIOS) || {};
    for (const [lista, items] of Object.entries(A)) {
      if (!SLOT_DE_LISTA[lista] || !Array.isArray(items)) continue;
      const it = items.find(a => a.id === id);
      if (it) return { it, slot: SLOT_DE_LISTA[lista] };
    }
    return null;
  }
  // visto: precio que vio el jugador (opcional). Si el de hoy es mayor, no se cobra.
  async function comprarAccesorio(id, equipar = true, visto = null) {
    const r = accesorioDelCatalogo(String(id || ""));
    if (!r) return { ok: false, error: "Accesorio inválido" };
    const { it, slot } = r, { precio } = precioTienda(it.id, it.precio);
    if (it.legacy) return { ok: false, error: "Ese ítem ya no está a la venta" };
    let error = null, ya = false;
    const usuario = await actualizarUsuario(u => {
      error = null; ya = false;
      u.accesorios_comprados = Array.isArray(u.accesorios_comprados) ? u.accesorios_comprados : [];
      if (it.precio === 0 || u.accesorios_comprados.includes(it.id)) ya = true;
      else {
        if ((u.nivel || 1) < (it.reqNivel || 1)) { error = `Requiere nivel ${it.reqNivel}`; return; }
        if (visto !== null && visto < precio) { error = PRECIO_CAMBIO; return; }
        if ((u.monedas || 0) < precio) { error = "No tenés suficientes VicioCoins"; return; }
        u.monedas = (u.monedas || 0) - precio;
        u.accesorios_comprados.push(it.id);
      }
      if (equipar) u.accesorios = Object.assign({}, window.ACCESORIOS_DEFAULT || {}, u.accesorios || {}, { [slot]: it.id });
    });
    return { ok: !error, error, yaLoTenia: ya, slot, item: it, monedas: usuario.monedas || 0, usuario };
  }
  async function equiparAccesorio(id) {
    const r = accesorioDelCatalogo(String(id || ""));
    if (!r) return { ok: false, error: "Accesorio inválido" };
    let error = null;
    const usuario = await actualizarUsuario(u => {
      error = null;
      if (r.it.precio !== 0 && !(u.accesorios_comprados || []).includes(r.it.id)) { error = "Todavía no lo compraste"; return; }
      u.accesorios = Object.assign({}, window.ACCESORIOS_DEFAULT || {}, u.accesorios || {}, { [r.slot]: r.it.id });
    });
    return { ok: !error, error, slot: r.slot, usuario };
  }

  async function sumarMonedas(cantidad) {
    cantidad = Number(cantidad);
    if (!Number.isFinite(cantidad) || cantidad === 0) return await getUsuario();
    return await actualizarUsuario(u => {
      u.monedas = Math.max(0, (u.monedas || 0) + cantidad);
    });
  }

  async function sumarTiempoJugado(segundos) {
    segundos = Number(segundos);
    if (!Number.isFinite(segundos) || segundos <= 0) return await getUsuario();
    return await actualizarUsuario(u => {
      u.tiempo_jugado_total = (u.tiempo_jugado_total || 0) + segundos;
    });
  }

  async function desbloquearLogro(logroId) {
    let nuevo = false;
    await actualizarUsuario(u => {
      u.logros = Array.isArray(u.logros) ? u.logros : [];
      if (!u.logros.includes(logroId)) { u.logros.push(logroId); nuevo = true; }
    });
    return nuevo;
  }

  async function tieneLogro(logroId) {
    const u = await getUsuario();
    return (u.logros || []).includes(logroId);
  }

  // Devuelve los top N jugadores del ranking global.
  // Caché local de 3 minutos para no hacer query en cada apertura.
  const _rankingCache = {};   // por métrica: { data, ts }
  const RANKING_TTL = 3 * 60 * 1000;

  // V23: el Ranking Global ordena por una métrica de cuenta: "xp" (nivel), "ranked_victorias",
  // "racha_mejor" (racha de misiones diarias) o "copas" (ligas alcanzadas en el Ranked).
  const METRICAS_RANKING = ["xp", "ranked_victorias", "racha_mejor", "copas"];
  async function getRankingGlobal(limite = 50, metrica = "xp") {
    if (!_db) return [];
    if (!METRICAS_RANKING.includes(metrica)) metrica = "xp";
    const ahora = Date.now();
    const c = _rankingCache[metrica];
    if (c && (ahora - c.ts) < RANKING_TTL) return c.data.slice(0, limite);
    try {
      const snap = await _db.collection("ranking")
        .orderBy(metrica, "desc")
        .limit(Math.max(limite, 50))
        .get();
      const lista = snap.docs.map(d => d.data()).filter(p => metrica === "xp" || (Number(p[metrica]) || 0) > 0);
      _rankingCache[metrica] = { data: lista, ts: ahora };
      return lista.slice(0, limite);
    } catch (e) {
      console.warn("[Storage] Error leyendo ranking:", e);
      return ((c && c.data) || []).slice(0, limite);
    }
  }

  // Fuerza actualización del ranking (llamar después de subir de nivel)
  function invalidarCacheRanking() {
    for (const k of Object.keys(_rankingCache)) delete _rankingCache[k];
  }

  // Devuelve el perfil público de cualquier usuario por uid.
  async function getPerfilPublico(uid) {
    if (!_db) return null;
    try {
      const doc = await _db.doc(`ranking/${uid}`).get();
      return doc.exists ? doc.data() : null;
    } catch (e) {
      return null;
    }
  }

  // Migra el progreso de invitado (localStorage) a Firestore cuando el usuario entra con Google.
  // Solo se ejecuta si la cuenta de Google todavía no tiene datos. Antes buscaba únicamente la
  // clave V1 ("gor2games_usuario") y el progreso del invitado actual (bandagamer_usuario_v2)
  // se perdía al conectar la cuenta.
  async function migrarLocalAFirestore() {
    const user = _auth.currentUser;
    if (!user || !_db) return;
    try {
      const docFirestore = await _db.doc(`usuarios/${user.uid}`).get();
      if (docFirestore.exists) return;

      let clave = null, localData = null;
      for (const k of [STORAGE_KEY, "gor2games_usuario"]) {
        try {
          const d = JSON.parse(localStorage.getItem(k) || "null");
          if (_tieneProgreso(d)) { clave = k; localData = d; break; }
        } catch (e) {}
      }
      if (!localData) return;

      const merged = {
        ...USUARIO_DEFAULT,
        ...localData,
        uid:    user.uid,
        nombre: localData.nombre || user.displayName || "Jugador",
        fecha_registro: localData.fecha_registro || new Date().toISOString(),
      };
      delete merged.esInvitado;
      _sanear(merged);
      merged.nivel = _nivelPorXP(merged.xp);
      await _db.doc(`usuarios/${user.uid}`).set(merged);

      if (clave === STORAGE_KEY) {
        try {
          const visitas = JSON.parse(localStorage.getItem(VISITAS_KEY) || "null");
          if (visitas && typeof visitas === "object") await _db.doc(`visitas/${user.uid}`).set(visitas, { merge: true });
        } catch (e) {}
        // El progreso ya vive en la cuenta: si no se borra, reaparecía como invitado al cerrar sesión
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(VISITAS_KEY);
      }
      _invalidateCache();
      console.log("[Storage] Progreso de invitado migrado a la cuenta de Google.");
    } catch (e) {
      console.warn("[Storage] Error en migración:", e);
    }
  }

  // ── Récords por juego ─────────────────────────────────────────────────────
  // Se guardan en el usuario: u.records = { 'game-017': { default: 12345, sprint: 65432 } }
  // orden 'desc' = más alto es mejor (puntos) · 'asc' = más bajo es mejor (tiempos, movimientos)
  function _modoValido(m) { return String(m || 'default').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'default'; }

  async function registrarPuntaje(juegoId, modo, puntaje, orden = 'desc') {
    puntaje = Math.round(Number(puntaje));
    if (!juegoId || !Number.isFinite(puntaje) || puntaje <= 0) return { isRecord: false, prev: null, best: null };
    modo = _modoValido(modo);
    let prev = null, isRecord = false;
    const usuario = await actualizarUsuario(u => {
      u.records = (u.records && typeof u.records === "object") ? u.records : {};
      const r = (u.records[juegoId] && typeof u.records[juegoId] === "object") ? u.records[juegoId] : {};
      prev = Number.isFinite(r[modo]) ? r[modo] : null;
      isRecord = prev == null || (orden === "asc" ? puntaje < prev : puntaje > prev);
      if (isRecord) r[modo] = puntaje;
      u.records[juegoId] = r;
      u.partidas_puntuadas = (u.partidas_puntuadas || 0) + 1;
    });
    return { isRecord, prev, best: isRecord ? puntaje : prev, usuario };
  }

  async function getRecords(juegoId) {
    const u = await getUsuario();
    return (u.records && u.records[juegoId]) || {};
  }

  // ── Ranking por juego ─────────────────────────────────────────────────────
  // Firestore: leaderboards/{juegoId}__{modo}/scores/{uid}  (lectura pública, cada uno escribe el suyo)
  function _board(juegoId, modo) { return `leaderboards/${juegoId}__${_modoValido(modo)}/scores`; }

  // { siempre: true }: guarda el puntaje aunque sea peor (el Elo Ranked también baja).
  async function enviarPuntajeRanking(juegoId, modo, puntaje, orden = "desc", perfil = {}, { siempre = false } = {}) {
    const user = _auth.currentUser;
    if (!user || !Number.isFinite(puntaje) || puntaje <= 0) return false;
    const ref = _db.doc(`${_board(juegoId, modo)}/${user.uid}`);
    try {
      await _db.runTransaction(async tx => {
        const s = await tx.get(ref);
        const prev = s.exists ? s.data().score : null;
        if (!siempre && prev != null && (orden === "asc" ? puntaje >= prev : puntaje <= prev)) return;   // no empeorar
        tx.set(ref, {
          uid: user.uid,
          nombre: String(perfil.nombre || "Jugador").slice(0, 24),
          avatar: perfil.avatar || "😊",
          accesorios: perfil.accesorios || null,
          nivel: perfil.nivel || 1,
          score: puntaje,
          at: firebase.firestore.FieldValue.serverTimestamp(),
        });
      });
      return true;
    } catch (e) {
      console.warn("[Storage] enviarPuntajeRanking:", e.message);
      return false;
    }
  }

  async function getRankingJuego(juegoId, modo, orden = "desc", limite = 20) {
    if (!_db) return [];
    try {
      const snap = await _db.collection(_board(juegoId, modo)).orderBy("score", orden).limit(limite).get();
      return snap.docs.map(d => d.data());
    } catch (e) {
      console.warn("[Storage] getRankingJuego:", e.message);
      return [];
    }
  }

  async function getPuntajesDe(juegoId, modo, uids) {
    if (!_db) return [];
    const res = await Promise.all((uids || []).map(uid =>
      _db.doc(`${_board(juegoId, modo)}/${uid}`).get().then(s => s.exists ? s.data() : null).catch(() => null)));
    return res.filter(Boolean);
  }

  // Publica el perfil (users/ + ranking/) al iniciar sesión, para que los usuarios
  // viejos que nunca volvieron a escribir su perfil aparezcan en la búsqueda social.
  async function publicarPerfil() {
    await _authReady;
    if (!_auth.currentUser) return;
    try {
      const u = await getUsuario();
      // getUsuario puede devolver un usuario vacío si Firestore falló: nunca publicar eso
      if (u && u.uid === _auth.currentUser.uid && u.nombre) _publicarPerfil(u);
    } catch (e) { }
  }

  return {
    getEstadoDiario,
    reclamarBonusDiario,
    reclamarMision,
    premiarPartida,
    premiarPartidaAV,
    actualizarElo,
    rankedPendiente,
    guardarRankedPendiente,
    victoriasPendientes,
    guardarVictoria,
    sacarVictoria,
    aplicarRankedPendiente,
    eloDe,
    LIGAS,
    nivelJuego,
    ligaDeElo,
    ELO_INICIAL,
    comprarItemJuego,
    equiparItemJuego,
    itemsDeJuego,
    equiparCompartido,
    devolverRepetidos,
    ofertas,
    precioTienda,
    semanaTienda,
    comprarAccesorio,
    equiparAccesorio,
    accesorioDelCatalogo,
    CONFIG: ALTOVICIO_CONFIG,
    MISIONES,
    LIMITES_DIARIOS,
    PREMIOS,
    FIREBASE_OK,
    registrarPuntaje,
    getRecords,
    enviarPuntajeRanking,
    getRankingJuego,
    getPuntajesDe,
    publicarPerfil,
    getUsuario,
    actualizarUsuario,
    setUsuario,
    resetUsuario,
    toggleFavorito,
    esFavorito,
    registrarVisita,
    getVisitas,
    getContadorVisitas,
    getMasJugados,
    getHistorial,
    sumarXP,
    sumarMonedas,
    sumarTiempoJugado,
    desbloquearLogro,
    tieneLogro,
    getRankingGlobal,
    invalidarCacheRanking,
    getPerfilPublico,
    migrarLocalAFirestore,
    USUARIO_DEFAULT,
    // Promesa que resuelve cuando Auth restauró la sesión (usuario o null)
    authListo: _authReady,
    // Exponer auth para que main.js pueda escuchar cambios de sesión
    auth: _auth,
  };

})();
