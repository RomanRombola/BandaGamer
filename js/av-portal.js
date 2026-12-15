// av-portal.js — Puente del portal con los juegos AltoVicio SDK (Cuatro en Línea, Ludo, Generala…)
// ─────────────────────────────────────────────────────────────────────────────
// Lo carga pages/juego.html y solo se activa en juegos con `av: true` en games-data.js.
//   · AV_MATCH_END   → Storage.premiarPartidaAV (economía según ALTOVICIO_CONFIG.ECONOMY_MODE)
//   · AV_EXIT_GAME   → vuelve al portal. El botón "Atrás" del navegador / Android pide confirmación.
//   · Tableros, dados y dorsos de cartas: van por URL (?skin=&dice=&card_back=) y en vivo
//     (AV_EQUIP_SKIN / AV_EQUIP_DICE / AV_EQUIP_CARD_BACK).
//     Se compran con VicioCoins (Storage.comprarItemJuego, igual que bg-buy) y se equipan acá.
//   · Ranked online: AV_FIND_MATCH → sala en Realtime Database /rooms/{roomId}.
//     AV_SEND_MOVE/ROLL/STATE/FLEET/SHOT/ANSWERS/SCORE se guardan en /rooms/{roomId}/ev y les llegan
//     a los demás como AV_REMOTE_*. onDisconnect() marca al jugador desconectado y se reconecta solo.
//   · Ranking semanal (2048 Duelo, rankingSemanal: true): el mejor puntaje de la semana va a
//     /semanal/{juegoId}/{semana}/{uid} y el visor muestra el podio de amigos.
// Todo texto de otros jugadores se pinta con textContent (AGENTS.md §7).
(function () {
  "use strict";
  const AV = window.AVPortal = {};
  let juego = null, iframe = null, equipo = {}, comprados = [];

  const $ = id => document.getElementById(id);
  const toast = m => { try { toastJuego(m); } catch (e) { console.log(m); } };
  // El iframe se busca siempre: un juego puede no haber mandado nada todavía (vista previa del panel apenas abre)
  const post = msg => { try { iframe = $("juego-iframe") || iframe; iframe && iframe.contentWindow && iframe.contentWindow.postMessage(msg, "*"); } catch (e) {} };
  const ID_OK = /^[\w-]{1,40}$/;
  // Desafío de un amigo (Social): pages/juego.html?id=…&avroom={roomId}. La sala privada ya existe.
  const SALA_DESAFIO = (() => { const r = new URLSearchParams(location.search).get("avroom"); return r && /^[\w-]{10,40}$/.test(r) ? r : null; })();
  AV.salaDesafio = SALA_DESAFIO;

  // ── Arranque ────────────────────────────────────────────────────────────
  AV.preparar = async function (j) {
    juego = j;
    document.body.classList.add("av-juego");
    try {
      const u = await Storage.getUsuario();
      equipo = Object.assign({}, ((u.equipo_juegos || {})[j.id]) || {});
      comprados = ((u.items_juegos || {})[j.id]) || [];
    } catch (e) { equipo = {}; comprados = []; }
    armarBotonPersonalizar();
    armarAtras();
  };

  // Agrega ?skin=&dice= con lo que el jugador tiene equipado
  AV.agregarParams = function (url) {
    const p = [];
    if (equipo.skin && ID_OK.test(equipo.skin)) p.push("skin=" + encodeURIComponent(equipo.skin));
    if (equipo.dice && ID_OK.test(equipo.dice)) p.push("dice=" + encodeURIComponent(equipo.dice));
    if (equipo.card_back && ID_OK.test(equipo.card_back)) p.push("card_back=" + encodeURIComponent(equipo.card_back));
    if (SALA_DESAFIO) p.push("desafio=1");          // el juego arranca solo el Ranked de 2
    return p.length ? url + (url.includes("?") ? "&" : "?") + p.join("&") : url;
  };

  // ── Mensajes del juego ──────────────────────────────────────────────────
  window.addEventListener("message", e => {
    iframe = $("juego-iframe");
    if (!juego || !iframe || e.source !== iframe.contentWindow) return;
    const d = e.data;
    if (!d || typeof d !== "object" || typeof d.type !== "string" || !d.type.startsWith("AV_")) return;
    try { marcarActividad(); } catch (err) {}
    switch (d.type) {
      case "AV_MATCH_END": finDePartida(d.payload || {}); break;
      case "AV_EXIT_GAME": salir(); break;
      case "AV_FIND_MATCH": Rooms.buscar(Number(d.playersCount) || 2); break;
      case "AV_CANCEL_MATCH": Rooms.salir(); break;
      case "AV_EQUIP_ITEM": equiparDesdeJuego(d); break;
      default: if (TIPOS[d.type]) Rooms.enviar(d);
    }
  });

  // ── Economía ────────────────────────────────────────────────────────────
  let _ultimoFin = 0;
  async function finDePartida(p) {
    if (Date.now() - _ultimoFin < 1500) return;        // un solo premio por partida
    _ultimoFin = Date.now();
    if (p.mode === "ranked") Rooms.terminar();
    if (juego.rankingSemanal) guardarSemanal(p.score);
    let r;
    try { r = await Storage.premiarPartidaAV(juego.id, { mode: p.mode, result: p.result }); }
    catch (err) { console.warn("[AV] premio:", err); return; }
    if (!r || !r.ok) return;
    const partes = [];
    if (r.monedas) partes.push("+" + r.monedas + " 🪙");
    if (r.xp) partes.push("+" + r.xp + " XP");
    const tit = p.result === "win" ? "¡Victoria!" : (p.result === "draw" ? "Empate" : "Partida terminada");
    let extra = "";
    if (r.modoEco === "PLATO_DAILY" && p.mode === "ranked" && p.result === "win" && !r.monedas) extra = " · ya cobraste las 3 victorias Ranked de hoy";
    if (r.modoEco === "PLATO_DAILY" && p.mode !== "ranked") extra = " · las VicioCoins se ganan en Ranked";
    toast(`${tit} ${partes.join("  ")}${extra}`);
    if (r.subioNivel) { try { mostrarOverlayNivel(NOMBRES_NIVEL[r.nuevoNivel] || ""); } catch (err) {} }
    try { actualizarPerfil(); cargarRanking(); } catch (err) {}
  }

  // ── Salir / botón Atrás ─────────────────────────────────────────────────
  let _saliendo = false;
  function salir() {
    if (_saliendo) return;
    _saliendo = true;
    Rooms.salir();
    const vieneDelPortal = document.referrer && new URL(document.referrer).origin === location.origin;
    if (vieneDelPortal && history.state && history.state.av) history.go(-2);
    else if (vieneDelPortal && history.length > 1) history.back();
    else location.href = "../index.html";
  }
  // El "Atrás" de Android / del navegador no saca al jugador de golpe en medio de una partida:
  // se guarda una entrada extra en el historial y, al tocar Atrás, se pregunta.
  function armarAtras() {
    if (!(history.state && history.state.av)) history.pushState({ av: 1 }, "");
    window.addEventListener("popstate", () => {
      if (_saliendo) return;
      if (confirm("¿Salir del juego?")) {
        _saliendo = true; Rooms.salir();
        if (document.referrer && new URL(document.referrer).origin === location.origin) history.back();
        else location.href = "../index.html";
      } else history.pushState({ av: 1 }, "");
    });
  }

  // ── Tableros y dados (tienda del juego) ─────────────────────────────────
  function armarBotonPersonalizar() {
    const cos = juego.cosmeticos;
    if (!cos || $("btn-av-personalizar")) return;
    const b = document.createElement("button");
    b.id = "btn-av-personalizar"; b.className = "jp-btn jp-btn-txt"; b.title = "Tableros y dados";
    b.innerHTML = "🎨 <span>Personalizar</span>";
    b.addEventListener("click", abrirPanel);
    const acciones = document.querySelector(".jp-acciones");
    if (acciones) acciones.prepend(b);
  }

  const TITULOS = { skin: "Tablero", dice: "Dados", card_back: "Dorso de cartas" };
  const EQUIPAR = { skin: ["AV_EQUIP_SKIN", "skinId"], dice: ["AV_EQUIP_DICE", "diceId"], card_back: ["AV_EQUIP_CARD_BACK", "cardBackId"] };
  // Ajedrez y Ahorcado también venden sus temas en su propia tienda (bg-buy, id sin prefijo)
  function tieneItem(tipo, it) { return it.precio === 0 || comprados.includes(tipo + "_" + it.id) || comprados.includes(it.id); }
  function equipado(tipo) { const l = juego.cosmeticos[tipo] || []; return equipo[tipo] || (l[0] && l[0].id); }
  function aplicarEnVivo(tipo, id) { const m = EQUIPAR[tipo]; if (m) post({ type: m[0], [m[1]]: id }); }

  // El juego equipa una skin desde su propia tienda (después de comprarla con bg-buy)
  async function equiparDesdeJuego(d) {
    const tipo = String(d.tipo || ""), id = String(d.id || "");
    const it = ((juego.cosmeticos || {})[tipo] || []).find(x => x.id === id);
    if (!EQUIPAR[tipo] || !it) return;
    try {
      const u = await Storage.getUsuario();
      comprados = ((u.items_juegos || {})[juego.id]) || comprados;
      if (!tieneItem(tipo, it)) return;
      const r = await Storage.equiparItemJuego(juego.id, tipo, id, it.precio === 0);
      if (r.ok) equipo = r.equipo;
    } catch (err) {}
  }

  function abrirPanel() {
    cerrarPanel();
    const fondo = document.createElement("div");
    fondo.id = "av-panel"; fondo.className = "av-panel-fondo";
    fondo.innerHTML = `<div class="av-panel" role="dialog" aria-label="Personalizar">
      <div class="av-panel-head"><b>Personalizar ${""}</b><button class="jp-btn" data-cerrar title="Cerrar">✕</button></div>
      <div class="av-panel-sub">Tocá un diseño para probarlo en la partida. Se compra con VicioCoins.</div>
      <div id="av-panel-cuerpo"></div></div>`;
    fondo.querySelector("b").textContent = "Personalizar " + juego.nombre;
    fondo.addEventListener("click", ev => { if (ev.target === fondo || ev.target.closest("[data-cerrar]")) cerrarPanel(); });
    document.body.appendChild(fondo);
    pintarPanel();
  }
  function cerrarPanel() {
    const p = $("av-panel");
    if (!p) return;
    p.remove();
    // Lo que se estaba probando vuelve a lo equipado
    for (const tipo of Object.keys(juego.cosmeticos || {})) aplicarEnVivo(tipo, equipado(tipo));
  }
  function pintarPanel(probando) {
    const cuerpo = $("av-panel-cuerpo");
    if (!cuerpo) return;
    cuerpo.innerHTML = "";
    for (const [tipo, lista] of Object.entries(juego.cosmeticos)) {
      const h = document.createElement("div"); h.className = "av-panel-tit"; h.textContent = (juego.cosmeticosNombres || {})[tipo] || TITULOS[tipo] || tipo;
      const grid = document.createElement("div"); grid.className = "av-panel-grid";
      for (const it of lista) {
        const tiene = tieneItem(tipo, it), esEq = equipado(tipo) === it.id;
        const card = document.createElement("button");
        card.className = "av-cos" + (esEq ? " eq" : "") + (probando && probando.tipo === tipo && probando.id === it.id ? " prob" : "");
        const mues = document.createElement("div"); mues.className = "av-cos-muestra av-cos-" + tipo;
        it.colores.forEach((c, i) => { const s = document.createElement("i"); s.style.background = c; if (i === 0) s.className = "base"; mues.appendChild(s); });
        const nom = document.createElement("div"); nom.className = "av-cos-nom"; nom.textContent = it.nombre;
        const est = document.createElement("div"); est.className = "av-cos-est";
        est.textContent = esEq ? "Equipado" : (tiene ? "Equipar" : `🪙 ${it.precio}`);
        card.append(mues, nom, est);
        card.addEventListener("click", () => elegir(tipo, it, card));
        grid.appendChild(card);
      }
      cuerpo.append(h, grid);
    }
  }
  let _ocupado = false;
  async function elegir(tipo, it, card) {
    if (_ocupado) return;
    aplicarEnVivo(tipo, it.id);                          // vista previa en la partida
    if (equipado(tipo) === it.id) return pintarPanel();
    if (!tieneItem(tipo, it)) {
      // Primer toque: lo prueba. Segundo toque sobre el mismo: lo compra.
      if (!card.classList.contains("prob")) { pintarPanel({ tipo, id: it.id }); toast(`Probando ${it.nombre}. Tocalo de nuevo para comprarlo por ${it.precio} 🪙`); return; }
      _ocupado = true;
      const r = await Storage.comprarItemJuego(juego.id, tipo + "_" + it.id, it.precio).catch(() => ({ ok: false, error: "No se pudo comprar" }));
      _ocupado = false;
      if (!r.ok) { toast(r.error || "No se pudo comprar"); pintarPanel({ tipo, id: it.id }); return; }
      comprados = r.items || comprados;
      $("perfil-monedas").textContent = (r.monedas || 0).toLocaleString();
      toast(`¡Compraste ${it.nombre}!`);
    }
    _ocupado = true;
    const r = await Storage.equiparItemJuego(juego.id, tipo, it.id, it.precio === 0).catch(() => ({ ok: false }));
    _ocupado = false;
    if (r.ok) equipo = r.equipo;
    pintarPanel();
  }

  // ── Salas online: /rooms/{roomId} ───────────────────────────────────────
  const TIPOS = { AV_SEND_MOVE: "MOVE", AV_SEND_ROLL: "ROLL", AV_SEND_STATE: "STATE",
    AV_SEND_FLEET: "FLEET", AV_SEND_SHOT: "SHOT", AV_SEND_ANSWERS: "ANSWERS", AV_SEND_SCORE: "SCORE" };
  const CATS_TUTTI = ["nombre", "animal", "pais", "color", "comida"];
  const entero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  // Solo viaja lo que cada mensaje necesita, validado (vale para lo que se manda y lo que llega)
  function limpiar(t, d) {
    if (!d || typeof d !== "object") return null;
    if (t === "MOVE") {
      if (entero(d.col, 0, 6)) return { col: d.col };
      if (entero(d.tokenIdx, 0, 3)) return { tokenIdx: d.tokenIdx };
      // Chip-Tune Battle: acción de la ronda (0 atacar, 1 defender, 2 especial)
      if (entero(d.accion, 0, 2) && entero(d.ronda, 1, 500)) return { accion: d.accion, ronda: d.ronda };
      const m = d.move;                                   // Ajedrez: {fr, fc, tr, tc, promo?}
      if (m && typeof m === "object" && [m.fr, m.fc, m.tr, m.tc].every(v => entero(v, 0, 7))) {
        const mv = { fr: m.fr, fc: m.fc, tr: m.tr, tc: m.tc };
        if (typeof m.promo === "string" && /^[qrbn]$/.test(m.promo)) mv.promo = m.promo;
        return { move: mv };
      }
      return null;
    }
    if (t === "ROLL") return entero(d.value, 1, 6) ? { value: d.value } : null;
    if (t === "FLEET") {
      // Batalla Naval: al empezar solo viaja el hash de la flota; al terminar, la flota (64 dígitos) y la sal
      if (typeof d.hash === "string" && /^[0-9a-f]{64}$/.test(d.hash)) return { hash: d.hash };
      if (typeof d.board === "string" && /^[0-5]{64}$/.test(d.board) && typeof d.salt === "string" && /^[0-9a-z]{8,32}$/.test(d.salt)) return { board: d.board, salt: d.salt };
      return null;
    }
    if (t === "SHOT") {
      // Disparo {r, c} o respuesta del que lo recibe {r, c, res: 0 agua | 1 tocado | 2 hundido, sunk: barco}
      if (!entero(d.r, 0, 7) || !entero(d.c, 0, 7)) return null;
      const o = { r: d.r, c: d.c };
      if (d.res !== undefined) { if (!entero(d.res, 0, 2)) return null; o.res = d.res; if (entero(d.sunk, 1, 5)) o.sunk = d.sunk; }
      return o;
    }
    if (t === "ANSWERS") {
      // Tutti Frutti: las 5 respuestas de la ronda (texto corto, se muestran con esc() en el juego)
      if (!entero(d.round, 1, 10) || !d.answers || typeof d.answers !== "object") return null;
      const a = {};
      for (const k of CATS_TUTTI) a[k] = String(d.answers[k] == null ? "" : d.answers[k]).slice(0, 40);
      return { round: d.round, answers: a };
    }
    if (t === "SCORE") {
      // 2048 Duelo: puntaje en vivo y el final (done)
      if (!entero(d.score, 0, 10000000)) return null;
      return { score: d.score, done: d.done === true };
    }
    if (t === "STATE") {
      // Viaja como texto JSON: Realtime Database borra los null y las listas vacías y
      // deformaría la planilla (por ejemplo, las casillas de Generala sin anotar).
      try {
        const j = typeof d.stateJson === "string" ? d.stateJson : JSON.stringify(d.state);
        return j && j.length < 20000 ? { state: JSON.parse(j), stateJson: j } : null;
      } catch (e) { return null; }
    }
    return null;
  }

  const Rooms = AV.rooms = {
    db: null, uid: null, ref: null, seat: null, n: 0, key: null, estado: "libre", latido: null, conRef: null, ultimos: {},
    privada: false, desafioJugado: false,

    async identidad() {
      if (typeof firebase === "undefined" || !firebase.auth || !firebase.database) throw new Error("sin-firebase");
      const auth = firebase.auth();
      await new Promise(r => { const un = auth.onAuthStateChanged(() => { un(); r(); }); });
      if (!auth.currentUser) await auth.signInAnonymously();
      return auth.currentUser.uid;
    },

    error(msg) { this.estado = "libre"; post({ type: "AV_MATCH_ERROR", message: msg }); },

    async buscar(n, intento = 0) {
      if (this.estado === "jugando" && this.terminada) this.salir();   // revancha: se suelta la sala anterior
      if (this.estado !== "libre") return;
      n = Math.min(4, Math.max(2, n | 0));
      if (!navigator.onLine) return this.error("Sin conexión: el Ranked necesita internet. Probá Solo o Mismo Celular.");
      if (SALA_DESAFIO && !this.desafioJugado) return this.unirsePrivada(SALA_DESAFIO);
      this.estado = "buscando"; this.n = n; this.privada = false;
      try {
        this.uid = await this.identidad();
        this.db = firebase.database();
        const u = await Storage.getUsuario().catch(() => ({}));
        const nombre = String(u.nombre || "Jugador").slice(0, 24);
        this.key = juego.id + "_" + n;
        // Mi sala, por si me toca ser anfitrión
        const mia = this.db.ref("rooms").push().key;
        await this.db.ref("rooms/" + mia).set({ gameId: juego.id, n, host: this.uid, status: "waiting", created: firebase.database.ServerValue.TIMESTAMP });
        let tomada = null, asiento = 0;
        const uid = this.uid, ahora = Date.now();
        const tx = await this.db.ref("avMatch/" + this.key).transaction(cur => {
          tomada = null; asiento = 0;
          if (cur && cur.room && cur.by !== uid && ahora - (cur.t || 0) < 90000 && cur.libres > 0) {
            tomada = cur.room; asiento = n - cur.libres;
            return cur.libres > 1 ? Object.assign({}, cur, { libres: cur.libres - 1 }) : null;
          }
          return { room: mia, by: uid, t: ahora, libres: n - 1 };
        });
        if (this.estado !== "buscando") { this.db.ref("rooms/" + mia).remove(); return; }   // canceló mientras tanto
        if (!tx.committed) throw new Error("no-commit");
        if (tomada) {
          await this.db.ref("rooms/" + mia).remove();
          const ok = await this.db.ref("rooms/" + tomada + "/status").get().then(s => s.val() === "waiting").catch(() => false);
          if (!ok) { this.estado = "libre"; return intento < 3 ? this.buscar(n, intento + 1) : this.error("No se encontró sala. Probá de nuevo."); }
          this.entrar(tomada, asiento, nombre);
        } else {
          const m = this.db.ref("avMatch/" + this.key);
          m.onDisconnect().remove();
          this.latido = setInterval(() => m.transaction(c => (c && c.room === mia) ? Object.assign({}, c, { t: Date.now() }) : c), 30000);
          this.entrar(mia, 0, nombre);
        }
      } catch (err) {
        console.warn("[AV rooms]", err);
        this.error("No se pudo conectar al Ranked. Revisá tu conexión.");
      }
    },

    // Sala privada creada por un desafío desde Social: el que desafía es el asiento 0
    async unirsePrivada(roomId) {
      this.estado = "buscando"; this.privada = true; this.key = null;
      try {
        this.uid = await this.identidad();
        this.db = firebase.database();
        const u = await Storage.getUsuario().catch(() => ({}));
        const nombre = String(u.nombre || "Jugador").slice(0, 24);
        const r = (await this.db.ref("rooms/" + roomId).get()).val();
        if (this.estado !== "buscando") return;
        if (!r || r.gameId !== juego.id || !r.privada) return this.error("Este desafío ya no existe. Pedile a tu amigo que te mande otro.");
        if (r.status === "done") return this.error("Este desafío ya se jugó. Mandá uno nuevo desde Social.");
        const n = Math.min(4, Math.max(2, r.n | 0));
        const ps = r.players || {};
        let seat = -1;
        if (ps[this.uid]) seat = ps[this.uid].seat | 0;
        else if (r.host === this.uid) seat = 0;
        else {
          const ocupados = new Set(Object.values(ps).map(p => p.seat | 0));
          for (let s = 1; s < n; s++) if (!ocupados.has(s)) { seat = s; break; }
        }
        if (seat < 0) return this.error("La sala del desafío ya está llena.");
        this.n = n;
        this.entrar(roomId, seat, nombre);
      } catch (err) {
        console.warn("[AV desafío]", err);
        this.error("No se pudo entrar al desafío. Revisá tu conexión.");
      }
    },

    entrar(roomId, seat, nombre) {
      this.ref = this.db.ref("rooms/" + roomId);
      this.seat = seat; this.estado = "esperando"; this.ultimos = {}; this.terminada = false;
      const yo = this.ref.child("players/" + this.uid);
      yo.set({ seat, name: nombre, online: true });
      // Presencia: se marca desconectado si se cae la conexión o se cierra la app,
      // y vuelve a "online" solo cuando Firebase se reconecta (por ej. al volver a abrir el celu).
      this.conRef = this.db.ref(".info/connected");
      this.conRef.on("value", s => {
        if (!s.val() || !this.ref) return;
        yo.child("online").onDisconnect().set(false);
        yo.child("online").set(true);
      });
      try { window.Social && Social.setJugando(juego.nombre, juego.id, null); } catch (e) {}
      this.ref.child("players").on("value", s => this.alCambiarJugadores(s.val() || {}));
      this.ref.child("ev").on("child_added", s => {
        const ev = s.val();
        if (!ev || ev.by === this.uid || !TIPOS["AV_SEND_" + ev.t]) return;
        const d = limpiar(ev.t, ev.d);
        if (d) { delete d.stateJson; post(Object.assign({ type: "AV_REMOTE_" + ev.t, seat: ev.seat }, d)); }
      });
      post({ type: "AV_MATCH_STATUS", text: this.textoEspera(1) });
    },

    alCambiarJugadores(ps) {
      const lista = Object.entries(ps).map(([uid, p]) => ({ uid, seat: p.seat | 0, name: String(p.name || "Jugador").slice(0, 24), online: p.online !== false, left: !!p.left }))
        .sort((a, b) => a.seat - b.seat);
      if (this.estado === "esperando") {
        post({ type: "AV_MATCH_STATUS", text: this.textoEspera(lista.length) });
        if (lista.length >= this.n) {
          this.estado = "jugando";
          clearInterval(this.latido); this.latido = null;
          if (this.key) { try { this.db.ref("avMatch/" + this.key).onDisconnect().cancel(); } catch (e) {} }
          if (this.seat === 0) this.ref.child("status").set("playing");
          // seed: el mismo número para todos (Ahorcado lo usa para sortear las mismas palabras)
          // Estado inicial de cada rival: sin esto se perdía el primer "se desconectó" / "abandonó"
          for (const p of lista) this.ultimos[p.uid] = p.left ? "fuera" : (p.online ? "on" : "off");
          post({ type: "AV_ROOM_READY", seat: this.seat, playersCount: this.n, names: lista.map(p => p.uid === this.uid ? "Vos" : p.name), seed: semilla(this.ref.key), privada: this.privada });
        }
        return;
      }
      if (this.estado !== "jugando") return;
      for (const p of lista) {
        if (p.uid === this.uid) continue;
        const antes = this.ultimos[p.uid];
        const ahora = p.left ? "fuera" : (p.online ? "on" : "off");
        if (antes && antes !== ahora) {
          if (ahora === "off") toast(`${p.name} perdió la conexión. Esperando que vuelva…`);
          else if (ahora === "on") toast(`${p.name} volvió a la partida`);
          else toast(`${p.name} abandonó la partida`);
          post({ type: "AV_PEER_STATUS", seat: p.seat, online: ahora === "on", left: ahora === "fuera" });
        }
        this.ultimos[p.uid] = ahora;
      }
    },

    textoEspera(k) {
      return this.privada ? (k < this.n ? "Esperando a tu amigo… Ya le llegó el desafío al chat." : "¡Listo!") : `Buscando rivales… ${k}/${this.n}`;
    },

    enviar(d) {
      if (this.estado !== "jugando" || !this.ref) return;
      const t = TIPOS[d.type];
      let datos = limpiar(t, d);
      if (!datos) return;
      if (t === "STATE") datos = { stateJson: datos.stateJson };
      this.ref.child("ev").push({ by: this.uid, seat: this.seat, t, d: datos, at: firebase.database.ServerValue.TIMESTAMP });
    },

    terminar() {
      // La sala sigue abierta: la jugada ganadora puede llegar justo después de AV_MATCH_END
      if (this.ref && this.estado === "jugando") { this.ref.child("status").set("done").catch(() => {}); this.terminada = true; }
      if (this.privada) this.desafioJugado = true;     // la revancha ya es por Ranked normal
    },

    salir() {
      clearInterval(this.latido); this.latido = null;
      const ref = this.ref, estado = this.estado;
      this.estado = "libre";
      if (this.conRef) { this.conRef.off(); this.conRef = null; }
      if (!ref) return;
      ref.child("players").off(); ref.child("ev").off();
      // Si no, onDisconnect volvería a crear players/{uid} = {online:false} en una sala vacía
      try { ref.child("players/" + this.uid + "/online").onDisconnect().cancel(); } catch (e) {}
      if (estado === "esperando" && this.privada) {
        // El desafío sigue abierto para cuando vuelva: solo saco mi lugar
        ref.child("players/" + this.uid).remove().catch(() => {});
      } else if (estado === "esperando" && this.seat === 0) {
        const key = ref.key;
        this.db.ref("avMatch/" + this.key).transaction(c => (c && c.room === key) ? null : c).catch(() => {});
        ref.remove().catch(() => {});
      } else {
        ref.child("players/" + this.uid).update({ left: true, online: false }).catch(() => {});
      }
      this.ref = null;
    },
  };

  // ── Ranking semanal (2048 Duelo) ────────────────────────────────────────
  // Semana ISO "2026-W51": el lunes empieza una nueva.
  AV.semana = function (fecha) {
    const d = new Date(Date.UTC((fecha || new Date()).getFullYear(), (fecha || new Date()).getMonth(), (fecha || new Date()).getDate()));
    const dia = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dia);
    const ini = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const n = Math.ceil(((d - ini) / 86400000 + 1) / 7);
    return d.getUTCFullYear() + "-W" + String(n).padStart(2, "0");
  };
  async function guardarSemanal(score) {
    score = Math.round(Number(score));
    if (!Number.isFinite(score) || score <= 0 || score > 10000000) return;
    try {
      const user = typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser;
      if (!user || user.isAnonymous || !firebase.database) return;       // solo cuentas de Google (los amigos)
      const u = await Storage.getUsuario().catch(() => ({}));
      const ref = firebase.database().ref("semanal/" + juego.id + "/" + AV.semana() + "/" + user.uid);
      let mejoro = false;
      await ref.transaction(cur => {
        if (cur && Number(cur.score) >= score) { mejoro = false; return; }
        mejoro = true;
        return { score, name: String(u.nombre || "Jugador").slice(0, 24), t: firebase.database.ServerValue.TIMESTAMP };
      });
      if (mejoro) { toast(`🏅 Nuevo mejor puntaje de la semana: ${score.toLocaleString()}`); try { window.cargarPodioSemanal && cargarPodioSemanal(); } catch (e) {} }
    } catch (err) { console.warn("[AV semanal]", err); }
  }

  function semilla(txt) {
    let h = 2166136261;
    for (const ch of String(txt)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Al volver a abrir la app (celular minimizado) se fuerza la reconexión
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Rooms.db && Rooms.ref) { try { Rooms.db.goOnline(); } catch (e) {} }
  });
  window.addEventListener("pagehide", () => Rooms.salir());
})();
