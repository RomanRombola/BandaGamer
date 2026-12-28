// av-portal.js — Puente del portal con los juegos AltoVicio SDK (Cuatro en Línea, Ludo, Generala…)
// ─────────────────────────────────────────────────────────────────────────────
// Lo carga pages/juego.html y solo se activa en juegos con `av: true` en games-data.js.
//   · AV_MATCH_END   → Storage.premiarPartidaAV (economía según ALTOVICIO_CONFIG.ECONOMY_MODE)
//   · AV_EXIT_GAME   → vuelve al portal. El botón "Atrás" del navegador / Android pide confirmación.
//   · Tableros, dados y dorsos de cartas: van por URL (?skin=&dice=&card_back=) y en vivo
//     (AV_EQUIP_SKIN / AV_EQUIP_DICE / AV_EQUIP_CARD_BACK).
//     Se compran con VicioCoins (Storage.comprarItemJuego, igual que bg-buy) y se equipan acá.
//   · Ranked online: AV_FIND_MATCH → sala en Realtime Database /rooms/{roomId}.
//     AV_SEND_MOVE/ROLL/STATE/FLEET/SHOT/ANSWERS/SCORE/CHAPAS se guardan en /rooms/{roomId}/ev y les llegan
//     a los demás como AV_REMOTE_*. onDisconnect() marca al jugador desconectado y se reconecta solo.
//   · Ranking semanal (2048 Duelo, rankingSemanal: true): el mejor puntaje de la semana va a
//     /semanal/{juegoId}/{semana}/{uid} y el visor muestra el podio de amigos.
//   · V21 · Capa social: barra de jugadores con avatar y marco (HUD), emotes rápidos (💬, sincronizados en
//     /rooms/{roomId}/emotes), bot a los 6 s si nadie entra al Ranked (AV_MATCH_BOT: el juego arranca su
//     modo 1P, se paga como "solo"), salas privadas por código de 4 letras (/avCodigos) y la sección
//     "Perfil & Social" del panel Personalizar (marcos, banners y títulos del perfil).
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
  // V27: lo que se eligió en la ficha del juego (js/hub.js): { modo: "casual" | "ranked", n } o null (menú del juego)
  AV.arranque = null;
  const hub = m => { const h = window.AVHub; return h ? h[m].bind(h) : () => {}; };

  // ── Arranque ────────────────────────────────────────────────────────────
  AV.preparar = async function (j) {
    juego = j;
    document.body.classList.add("av-juego");
    if (juego.apaisado) document.body.classList.add("av-apaisado");   // V26: visor a pantalla completa también acostado
    try {
      const u = await Storage.getUsuario();
      equipo = Object.assign({}, ((u.equipo_juegos || {})[j.id]) || {});
      comprados = Storage.itemsDeJuego(u, j.id);
    } catch (e) { equipo = {}; comprados = []; }
    armarBotonPersonalizar();
    armarAtras();
    armarSocial();
    Pendiente.revisar().catch(() => {}).then(() => Victorias.arrancar());
  };

  // Agrega ?skin=&dice= con lo que el jugador tiene equipado
  AV.agregarParams = function (url) {
    const p = [];
    if (equipo.skin && ID_OK.test(equipo.skin)) p.push("skin=" + encodeURIComponent(equipo.skin));
    if (equipo.dice && ID_OK.test(equipo.dice)) p.push("dice=" + encodeURIComponent(equipo.dice));
    if (equipo.card_back && ID_OK.test(equipo.card_back)) p.push("card_back=" + encodeURIComponent(equipo.card_back));
    if (SALA_DESAFIO) p.push("desafio=1");          // el juego arranca solo el Ranked de 2
    else if (AV.arranque) p.push("modo=" + (AV.arranque.modo === "ranked" ? "ranked" : "casual"), "jugadores=" + Math.min(4, Math.max(2, AV.arranque.n | 0)));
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
      case "AV_FIND_MATCH": hub("quitarRespuestas")(); Rooms.buscar(Number(d.playersCount) || 2, 0, d.casual === true); break;
      case "AV_GET_RANKED": enviarInfoRanked(); break;
      case "AV_CANCEL_MATCH": {
        const buscaba = Rooms.estado === "buscando" || Rooms.estado === "esperando";
        Rooms.salir();
        if (buscaba && AV.arranque) hub("abrir")();        // se buscó desde la ficha: cancelar vuelve ahí
        break;
      }
      case "AV_EQUIP_ITEM": equiparDesdeJuego(d); break;
      case "AV_GAME_EVENT": eventoDelJuego(d); break;
      case "AV_SEND_EMOTE": AV.emote(Number(d.e)); break;
      default: if (TIPOS[d.type]) Rooms.enviar(d);
    }
  });

  // ── Economía ────────────────────────────────────────────────────────────
  let _ultimoFin = 0;
  // V26.2: el payload tiene que ser de este juego. Cada juego usa su id del SDK ("ocho_loco"): vale el id del catálogo,
  // el nombre del archivo (con - o _) o el campo sdk del catálogo cuando no coinciden (Cuatro en Línea = "connect4").
  const _plano = t => String(t == null ? "" : t).toLowerCase().replace(/[^a-z0-9]/g, "");
  AV.esDelJuego = function (gameId, j) {
    if (typeof gameId !== "string" || !gameId || !j) return false;
    const archivo = String(j.embed_url || "").split("/").pop().replace(/\.html.*$/, "");
    return [j.id, archivo, j.sdk].filter(Boolean).some(x => _plano(x) === _plano(gameId));
  };
  async function finDePartida(p) {
    if (!p || typeof p !== "object" || !AV.esDelJuego(p.gameId, juego)) { console.warn("[AV] AV_MATCH_END de otro juego: se ignora"); return; }
    if (!["win", "loss", "draw"].includes(p.result)) return;
    if (Date.now() - _ultimoFin < 1500) return;        // un solo premio por partida
    _ultimoFin = Date.now();
    if (HUD.modo === "online" || Bot.enPartida) hub("respuestas")();
    // V23: el juego manda "ranked" para cualquier partida online; el visor sabe si la sala era
    // Ranked pública (cambia el Elo) u Online Casual / sala con código / desafío (no lo toca).
    if (p.mode === "ranked") {
      const tipo = Rooms.tipoPartida, sala = Rooms.ref && Rooms.ref.key;
      // V26.4: sin una sala en juego no hay partida online que pagar (el bot reporta "solo" y la sala con código del ajedrez, "local")
      if (!tipo || !sala) { console.warn("[AV] resultado online sin sala: se ignora"); return; }
      const v = { room: sala, juegoId: juego.id, tipo, rivalElo: Rooms.rivalElo, result: p.result, score: p.score, uid: Rooms.uid, ignorar: Rooms.finesFalsos() };
      Rooms.tipoPartida = null;
      Rooms.terminar(p.result);
      Bot.alTerminar(p);
      if (p.result !== "loss") {
        // Ganar o empatar no se cobra solo con decirlo: queda pendiente hasta que el rival termine o abandone (ver Victorias)
        Storage.guardarVictoria(v);
        Pendiente.borrar(sala);
        return Victorias.vigilar(sala);
      }
      // Si se cierra la app ahora mismo, la derrota queda anotada y se aplica al volver
      if (tipo === "ranked") Pendiente.guardar({ room: sala, result: "loss", cerrada: true });
      return acreditar(v).catch(err => console.warn("[AV] premio:", err));
    }
    Bot.alTerminar(p);
    acreditar({ juegoId: juego.id, tipo: p.mode, result: p.result, score: p.score }).catch(err => console.warn("[AV] premio:", err));
  }

  // Da el premio de una partida. v: { juegoId, tipo ("ranked" | "casual" | "solo…" | "local"), result, score, room?, rivalElo? }
  // En Ranked va primero el Elo: la clave (la sala) hace que esa partida se cuente una sola vez.
  async function acreditar(v) {
    const j = v.juegoId === juego.id ? juego : ((typeof juegos !== "undefined" && juegos.find(x => x.id === v.juegoId)) || { id: v.juegoId, nombre: "" });
    let textoElo = "";
    if (v.tipo === "ranked" && !v.eloHecho) {
      const e = await Storage.actualizarElo(j.id, { rivalElo: v.rivalElo, result: v.result, clave: v.room });
      Pendiente.borrar(v.room);
      if (!e || !e.ok) return;
      v.eloHecho = true;
      textoElo = `📊 Elo ${e.elo} (${e.delta >= 0 ? "+" : ""}${e.delta}) ${e.liga.icono} ${e.liga.nombre}`;
      if (j === juego) post({ type: "AV_RANKED_INFO", elo: e.elo, delta: e.delta, liga: e.liga.nombre, icono: e.liga.icono, partidas: ((e.usuario.ranked || {})[j.id] || {}).partidas || 0 });
      if (e.subioLiga) setTimeout(() => toast(`${e.liga.icono} ¡Subiste a liga ${e.liga.nombre} en ${j.nombre}!`), 2600);
    }
    if (j.rankingSemanal) guardarSemanal(v.score, j.id);
    const r = await Storage.premiarPartidaAV(j.id, { mode: v.tipo, result: v.result });
    if (!r || !r.ok) return;
    const tit = (v.result === "win" ? "¡Victoria!" : (v.result === "draw" ? "Empate" : "Partida terminada")) + (j === juego ? "" : ` en ${j.nombre}`);
    let extra = "";
    if (r.modoEco === "PLATO_DAILY" && v.tipo === "ranked" && v.result === "win" && !r.monedas) extra = " · ya cobraste las 3 victorias Ranked de hoy";
    if (r.modoEco === "PLATO_DAILY" && v.tipo !== "ranked") extra = " · las VicioCoins se ganan en Ranked";
    // Sin "+0 XP · +0": si ya se cobró el tope del día, se dice eso
    if (!r.monedas && !r.xp && !extra) extra = r.modoEco === "PLATO_DAILY" ? "" : " · ya llegaste al tope de premios de hoy";
    const nj = r.nivelJuego;
    hub("premios")([tit + extra, r.xp && `⭐ +${r.xp} XP`, r.monedas && `🪙 +${r.monedas} VicioCoins`, textoElo,
      r.subioNivelJuego && `${nj.icono} Nivel ${nj.nivel} en ${j.nombre}: ${nj.rango}`, ...r.misiones.map(m => `🎯 Misión completada: ${m}. Cobrala en el inicio`)]);
    if (r.subioNivel) { try { mostrarOverlayNivel(NOMBRES_NIVEL[r.nuevoNivel] || ""); } catch (err) {} }
    try { actualizarPerfil(); cargarRanking(); } catch (err) {}
  }

  // ── V26.4 · Victorias pendientes ────────────────────────────────────────
  // Una victoria (o empate) online se paga recién cuando todos los rivales mandaron su resultado, salieron o llevan más
  // de AUSENCIA_MS sin conexión. Mientras el rival siga conectado se espera, sin plazo: puede estar jugando de verdad, o
  // con la app en segundo plano (si el celu la congela, Firebase corta esa conexión y ahí empieza a correr la ausencia).
  // Quedan guardadas en el dispositivo, así que se puede seguir jugando o cerrar la app: se revisan al abrir cualquier
  // juego. Si un rival también dice que ganó, no se paga (salvo que su aviso sea falso a la vista: Rooms.finesFalsos).
  const Victorias = AV.victorias = {
    en: {}, red: false, redDesde: 0, _con: null,
    async arrancar() {
      if (!Storage.victoriasPendientes().length) return;
      try {
        const uid = await Rooms.identidad();
        await Rooms.sincronizarHora(firebase.database());
        for (const v of Storage.victoriasPendientes()) if (!v.uid || v.uid === uid) this.vigilar(v.room);
      } catch (e) {}                                        // sin conexión: queda para la próxima
    },
    vigilar(room) {
      if (this.en[room]) return;
      const db = firebase.database();
      if (!this._con) {
        this._con = db.ref(".info/connected");
        this._con.on("value", s => { this.red = !!s.val(); this.redDesde = Date.now(); });
      }
      const x = this.en[room] = { ref: db.ref("rooms/" + room + "/players"), visto: {} };
      x.cb = x.ref.on("value", s => { x.ps = s.val(); x.leido = true; this.ver(room); }, () => {});
      x.tic = setInterval(() => this.ver(room), 1000);
      x.aviso = setTimeout(() => toast("Resultado anotado. El premio se acredita cuando tu rival termine o salga de la partida."), 3000);
    },
    soltar(room) {
      const x = this.en[room];
      if (!x) return;
      x.ref.off("value", x.cb); clearInterval(x.tic); clearTimeout(x.aviso);
      delete this.en[room];
    },
    // "vale" | "choque" | "espera"
    veredicto(v, x) {
      const yo = v.uid || Rooms.uid;
      // La sala ya no existe: no hay con qué comprobarlo. Sin mi asiento es lo mismo: lo único que se ve es mi propio aviso,
      // escrito sobre una sala borrada (así cobraba quien la borraba).
      if (!x.ps || !x.ps[yo] || typeof x.ps[yo].seat !== "number") return "choque";
      const rivales = Object.entries(x.ps).filter(([u]) => u !== yo).map(([u, p]) => Object.assign({}, p, { u }));
      const fin = p => (v.ignorar || []).includes(p.u) ? "loss" : p.fin;
      if (rivales.some(p => fin(p) === "win")) return "choque";
      const ausente = p => {
        if (p.online !== false) { delete x.visto[p.u]; return false; }
        const desde = Number(p.offAt) || (x.visto[p.u] = x.visto[p.u] || Rooms.hora());
        return this.red && Date.now() - this.redDesde > 3000 && Rooms.hora() - desde >= Rooms.AUSENCIA_MS + 1500;
      };
      return rivales.every(p => fin(p) || p.left || ausente(p)) ? "vale" : "espera";
    },
    ver(room) {
      const x = this.en[room];
      if (!x || !x.leido) return;
      const v = Storage.victoriasPendientes().find(k => k.room === room);
      if (!v) return this.soltar(room);
      const r = this.veredicto(v, x);
      if (r === "espera") return;
      this.soltar(room);
      if (!Storage.sacarVictoria(room)) return;             // ya la resolvió otra pestaña
      if (r === "choque") return toast("El resultado no coincide con el de tu rival: esta partida no da premios ni cambia el Elo.");
      acreditar(v).catch(err => { console.warn("[AV] premio:", err); Storage.guardarVictoria(v); });   // sin conexión: se reintenta al volver
    }
  };

  // ── V26.2 · Ranked pendiente ────────────────────────────────────────────
  // Una partida Ranked en curso queda anotada en este dispositivo (Storage.guardarRankedPendiente). Salir, cerrar la
  // pestaña o que se corte la app cuenta como derrota: ahora o la próxima vez que se entre. La clave es la sala, así
  // el Elo cambia una sola vez.
  const TAB = (() => { try { let t = sessionStorage.getItem("av_tab"); if (!t) sessionStorage.setItem("av_tab", t = Math.random().toString(36).slice(2)); return t; } catch (e) { return ""; } })();
  const Pendiente = {
    latido: null,
    empezar(room, rivalElo) {
      Storage.guardarRankedPendiente({ room, juegoId: juego.id, rivalElo, tab: TAB, vivo: Date.now(), cerrada: false, result: "" });
      clearInterval(this.latido);
      this.latido = setInterval(() => this.guardar({ room, vivo: Date.now() }), 10000);
    },
    guardar(d) { const p = Storage.rankedPendiente(); if (p && p.room === d.room) Storage.guardarRankedPendiente(d); },
    borrar(room) {
      clearInterval(this.latido); this.latido = null;
      const p = Storage.rankedPendiente();
      if (p && (!room || p.room === room)) Storage.guardarRankedPendiente(null);
    },
    // Salió de un Ranked en curso: se anota y se aplica. Si la página se cierra antes, lo aplica la próxima visita.
    abandonar(room) {
      clearInterval(this.latido); this.latido = null;
      this.guardar({ room, result: "loss", cerrada: true });
      return Storage.aplicarRankedPendiente().then(r => {
        if (r) toast(`🏳️ Abandonaste el Ranked: Elo ${r.elo} (${r.delta})`);
        return r;
      }).catch(() => null);
    },
    async revisar() {
      const p = Storage.rankedPendiente();
      if (!p) return;
      if (p.tab === TAB && !p.cerrada) Storage.guardarRankedPendiente({ room: p.room, cerrada: true });   // esta pestaña se recargó en plena partida
      // Victoria anotada por una versión anterior a la V26.4
      if (p.result === "win" || p.result === "draw") {
        Storage.guardarVictoria({ room: p.room, juegoId: p.juegoId, tipo: "ranked", rivalElo: p.rivalElo, result: p.result });
        return this.borrar(p.room);
      }
      const r = await Storage.aplicarRankedPendiente().catch(() => null);
      if (r) { toast(`🏳️ Tu último Ranked quedó abandonado: Elo ${r.elo} (${r.delta})`); return; }
      if (Storage.rankedPendiente()) setTimeout(() => { if (!this.latido) Storage.aplicarRankedPendiente().catch(() => {}); }, 95000);
    }
  };

  // V23: Elo y liga Ranked de este juego (el ajedrez lo muestra en su barra)
  async function enviarInfoRanked() {
    try {
      const u = await Storage.getUsuario();
      const r = ((u.ranked || {})[juego.id]) || {};
      const elo = Storage.eloDe(u, juego.id), liga = Storage.ligaDeElo(elo);
      post({ type: "AV_RANKED_INFO", elo, delta: 0, liga: liga.nombre, icono: liga.icono, partidas: Number(r.partidas) || 0 });
    } catch (e) {}
  }

  // ── Salir / botón Atrás ─────────────────────────────────────────────────
  let _saliendo = false;
  function salir() {
    if (_saliendo) return;
    if (window.AVHub && AVHub.enJuego()) { Rooms.salir(); return AVHub.abrir(); }     // V27: del juego se vuelve a su ficha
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
      const enRanked = Rooms.estado === "jugando" && !Rooms.terminada && Rooms.tipoPartida === "ranked";
      const h = window.AVHub, enFicha = h && h.abierto;
      if (enFicha ? !h.cerrarModal() : confirm(enRanked ? "¿Salir del Ranked? Cuenta como derrota y baja tu Elo." : "¿Salir del juego?")) {
        if (h && h.enJuego()) { history.pushState({ av: 1 }, ""); return salir(); }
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
  // V28: dados y mazos (COMPARTIDOS) valen en varios juegos y pueden estar en oferta
  const compartido = tipo => { const g = COMPARTIDOS[tipo]; return g && g.juegos.includes(juego.id) ? g : null; };
  const precioDe = (tipo, it) => compartido(tipo) ? Storage.precioTienda(tipo + "_" + it.id, it.precio) : { precio: it.precio, desc: 0 };
  function ponerPrecio(est, p) {
    est.textContent = "🪙 " + p.precio;
    if (p.desc) { const s = document.createElement("s"); s.textContent = p.base; est.append(" ", s); }
  }
  function aplicarEnVivo(tipo, id) { const m = EQUIPAR[tipo]; if (m) post({ type: m[0], [m[1]]: id }); }

  // El juego equipa una skin desde su propia tienda (después de comprarla con bg-buy)
  async function equiparDesdeJuego(d) {
    const tipo = String(d.tipo || ""), id = String(d.id || "");
    const it = ((juego.cosmeticos || {})[tipo] || []).find(x => x.id === id);
    if (!EQUIPAR[tipo] || !it) return;
    try {
      const u = await Storage.getUsuario();
      comprados = Storage.itemsDeJuego(u, juego.id);
      if (!tieneItem(tipo, it)) return;
      const r = await Storage.equiparItemJuego(juego.id, tipo, id, it.precio === 0);
      if (r.ok) equipo = r.equipo; else toast(r.error || "No se pudo equipar");
    } catch (err) { toast("No se pudo equipar. Revisá tu conexión."); }
  }

  // V27: la misma tienda, adentro de la ficha del juego (pestaña Comprar)
  AV.pintarTienda = function (caja) {
    const c = document.createElement("div"); c.id = "av-panel-cuerpo";
    caja.appendChild(c); pintarPanel();
  };
  AV.soltarPrueba = function () { if (HUD.prueba) { HUD.prueba = null; HUD.pintar(); } };
  AV.limpiarPartida = function () { Bot.enPartida = false; HUD.modo = "menu"; HUD.set([]); HUD.pillCodigo(null); };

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
    if (HUD.prueba) { HUD.prueba = null; HUD.pintar(); }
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
        if (!esEq && !tiene) ponerPrecio(est, precioDe(tipo, it)); else est.textContent = esEq ? "Equipado" : "Equipar";
        card.append(mues, nom, est);
        card.addEventListener("click", () => elegir(tipo, it, card));
        grid.appendChild(card);
      }
      const g = compartido(tipo);
      if (g) {
        const n = document.createElement("div"); n.className = "av-panel-sub";
        n.textContent = "Lo comprás una vez y sirve en " + g.juegos.map(id => (juegos.find(j => j.id === id) || {}).nombre).join(" y ") + ".";
        cuerpo.append(h, n, grid);
      } else cuerpo.append(h, grid);
    }
    pintarPerfilSocial(cuerpo, probando);
  }
  let _ocupado = false;
  async function elegir(tipo, it, card) {
    if (_ocupado) return;
    aplicarEnVivo(tipo, it.id);                          // vista previa en la partida
    if (equipado(tipo) === it.id) return pintarPanel();
    if (!tieneItem(tipo, it)) {
      // Primer toque: lo prueba. Segundo toque sobre el mismo: lo compra.
      if (!card.classList.contains("prob")) { pintarPanel({ tipo, id: it.id }); toast(`Probando ${it.nombre}. Tocalo de nuevo para comprarlo por ${precioDe(tipo, it).precio} 🪙`); return; }
      _ocupado = true;
      const visto = precioDe(tipo, it).precio;
      const r = await Storage.comprarItemJuego(juego.id, tipo + "_" + it.id, visto).catch(() => ({ ok: false, error: "No se pudo comprar" }));
      _ocupado = false;
      if (!r.ok) { toast(r.error || "No se pudo comprar"); pintarPanel({ tipo, id: it.id }); return; }
      comprados = r.items || comprados;
      $("perfil-monedas").textContent = (r.monedas || 0).toLocaleString();
      toast(`¡Compraste ${it.nombre}!`);
    }
    _ocupado = true;
    const r = await Storage.equiparItemJuego(juego.id, tipo, it.id, it.precio === 0).catch(() => ({ ok: false, error: "No se pudo equipar. Revisá tu conexión." }));
    _ocupado = false;
    if (r.ok) equipo = r.equipo;
    else { toast(r.error || "No se pudo equipar"); aplicarEnVivo(tipo, equipado(tipo)); }
    pintarPanel();
  }

  // ── V21 · Capa social ───────────────────────────────────────────────────
  const EMOTES = AV.EMOTES = ["¡Buena jugada!", "GG", "😱", "🔥", "😂", "⚡"];
  const BOT_ESPERA = 6000;
  const ALFA_COD = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";          // sin I, L, O, 0 ni 1 (se confunden)
  const CODIGO_OK = /^[A-HJKMNP-Z2-9]{4}$/;
  let _miUsuario = {};

  // Look compacto que viaja en /rooms/{id}/players/{uid}/look (lo ven los rivales en la barra de jugadores)
  function miLook() {
    const a = _miUsuario.accesorios || {};
    const l = {};
    for (const [k, slot] of [["e", "emoji"], ["m", "marco"], ["t", "titulo"], ["s", "sombrero"], ["l", "lentes"]]) {
      if (typeof a[slot] === "string" && ID_OK.test(a[slot])) l[k] = a[slot];
    }
    if (HUD.prueba) l[HUD.prueba.k] = HUD.prueba.id;
    return l;
  }
  // Look de otro jugador → accesorios para renderAvatar (solo ids con formato válido; el catálogo ignora el resto)
  function accDeLook(look) {
    const l = look && typeof look === "object" ? look : {};
    const ok = v => (typeof v === "string" && ID_OK.test(v)) ? v : undefined;
    const acc = { emoji: ok(l.e) || "e_smile", marco: ok(l.m) || "m_none", titulo: ok(l.t) || "t_none" };
    if (ok(l.s)) acc.sombrero = l.s;
    if (ok(l.l)) acc.lentes = l.l;
    return acc;
  }
  AV.refrescarLook = async function () {
    try { _miUsuario = await Storage.getUsuario(); } catch (e) {}
    if (Rooms.ref && Rooms.uid) Rooms.ref.child("players/" + Rooms.uid + "/look").set(miLook()).catch(() => {});
    HUD.pintar();
  };

  // Barra de jugadores (arriba, en la barra del visor): avatar con su marco, nombre y la burbuja del emote
  const HUD = AV.hud = {
    el: null, lista: [], modo: "menu", prueba: null,
    armar() {
      const top = document.querySelector(".jp-top");
      if (!top || $("av-hud")) return;
      this.el = document.createElement("div");
      this.el.id = "av-hud"; this.el.className = "av-hud"; this.el.setAttribute("aria-label", "Jugadores de la partida");
      const acciones = top.querySelector(".jp-acciones");
      top.insertBefore(this.el, acciones);
      this.set([]);
    },
    set(lista) { this.lista = lista.slice(0, 4); this.pintar(); },
    pintar() {
      if (!this.el) return;
      const hay = this.lista.length >= 2;
      document.body.classList.toggle("av-hud-on", hay);
      this.el.replaceChildren();
      for (const j of this.lista) {
        const chip = document.createElement("div");
        chip.className = "av-hud-j" + (j.yo ? " yo" : "") + (j.bot ? " bot" : "");
        chip.dataset.seat = j.seat;
        const av = document.createElement("span"); av.className = "av-hud-av";
        const acc = j.yo ? accDeLook(miLook()) : accDeLook(j.look);
        av.innerHTML = window.renderAvatar ? window.renderAvatar(acc.emoji, acc, 30, j.yo ? _miUsuario.fotoPerfil : "") : "🙂";
        const nom = document.createElement("span"); nom.className = "av-hud-n";
        nom.textContent = j.nombre + (j.bot ? " 🤖" : "");
        chip.append(av, nom);
        this.el.appendChild(chip);
      }
    },
    chipDe(seat) { return this.el && this.el.querySelector(`.av-hud-j[data-seat="${seat | 0}"]`); },
    burbuja(seat, i) {
      if (!EMOTES[i]) return;
      const ancla = (document.body.classList.contains("av-hud-on") && this.chipDe(seat)) || $("btn-av-emote");
      if (!ancla) return;
      ancla.querySelectorAll(".av-burbuja").forEach(b => b.remove());
      const b = document.createElement("span");
      b.className = "av-burbuja" + (EMOTES[i].length <= 2 ? " emoji" : "");
      b.textContent = EMOTES[i];
      ancla.appendChild(b);
      setTimeout(() => b.remove(), 2500);
      try { window.UISfx && UISfx.click && UISfx.click(); } catch (e) {}
    },
    pillCodigo(cod) {
      let p = $("av-pill-codigo");
      if (!cod) { if (p) p.remove(); return; }
      if (!p) {
        p = document.createElement("button");
        p.id = "av-pill-codigo"; p.className = "av-pill-codigo"; p.title = "Código de la sala (tocá para compartir)";
        p.addEventListener("click", () => compartirCodigo(p.dataset.cod));
        const acc = document.querySelector(".jp-acciones");
        if (acc) acc.prepend(p);
      }
      p.dataset.cod = cod; p.textContent = "🔑 " + cod;
    }
  };

  // Bot: perfil simulado (nombre, avatar y marco al azar) y reacciones con emotes en Solo
  const BOT_NOMBRES = ["Nico", "Luli", "Rama", "Sofi", "Tincho", "Cami", "Juli", "Pato", "Fede", "Mica", "Lauti", "Vale", "Santi", "Agus"];
  const BOT_LOOKS = {
    e: ["e_smile", "e_cool", "e_fire", "e_robot", "e_ninja", "e_skull", "e_dragon"],
    m: ["neon_ring", "pixel_frame", "fire_aura", "gold_crown", "m_none"],
    t: ["t_none", "t_estratega", "t_rey_ludo", "t_leyenda_retro", "t_tryhard"]
  };
  const azar = l => l[Math.floor(Math.random() * l.length)];
  const Bot = AV.bot = {
    perfil: null, enPartida: false, ultima: 0,
    nuevo() {
      this.perfil = { nombre: azar(BOT_NOMBRES) + "_" + (10 + Math.floor(Math.random() * 89)), look: { e: azar(BOT_LOOKS.e), m: azar(BOT_LOOKS.m), t: azar(BOT_LOOKS.t) } };
      return this.perfil;
    },
    activo() { return HUD.modo === "solo" && HUD.lista.some(j => j.bot); },
    decir(i, demora) {
      if (!this.activo()) return;
      const seat = (HUD.lista.find(j => j.bot) || {}).seat;
      setTimeout(() => { if (this.activo()) { this.ultima = Date.now(); HUD.burbuja(seat, i); } }, demora || (700 + Math.random() * 900));
    },
    // El jugador mandó un emote: el bot contesta casi siempre con algo acorde
    responder(i) {
      if (Math.random() < 0.25) return;
      const r = { 0: [1, 3], 1: [1], 2: [4, 5], 3: [2, 5], 4: [4, 2], 5: [3, 2] }[i] || [1];
      this.decir(azar(r));
    },
    // Momentos de la partida (carteles del juego): reacciona de vez en cuando, sin llenar la pantalla
    reaccionar(texto) {
      if (!this.activo() || Date.now() - this.ultima < 7000 || Math.random() > 0.4) return;
      const t = String(texto || "").toLowerCase();
      const bueno = /ganaste|vos|tu turno|tuyo|bien|récord|record|combo|perfect|generala|nivel|línea|linea|hundido|captura|comiste/.test(t);
      const malo = /perdiste|perdés|bot|ia|rival|cpu|te comi|te gan|game over|chocaste/.test(t);
      this.decir(bueno && !malo ? azar([0, 2, 3]) : malo ? azar([4, 5, 3]) : azar([3, 5, 2]));
    },
    alTerminar(p) {
      if (!this.activo()) { this.enPartida = false; return; }
      const r = p && p.result;
      this.decir(r === "win" ? azar([1, 0]) : r === "loss" ? azar([4, 5, 1]) : 2, 900);
      this.enPartida = false;
    }
  };

  // Emote propio (botón 💬 del visor o AV_SEND_EMOTE desde el juego)
  let _ultEmote = 0;
  AV.emote = function (i) {
    if (!Number.isInteger(i) || i < 0 || i >= EMOTES.length) return;
    if (Date.now() - _ultEmote < 2000) return;             // sin spam: 1 cada 2 s
    _ultEmote = Date.now();
    const yo = HUD.lista.find(j => j.yo);
    HUD.burbuja(yo ? yo.seat : 0, i);
    if (Rooms.ref && (Rooms.estado === "jugando" || Rooms.estado === "esperando")) {
      Rooms.ref.child("emotes").push({ by: Rooms.uid, seat: Rooms.seat | 0, e: i, at: firebase.database.ServerValue.TIMESTAMP }).catch(() => {});
    } else Bot.responder(i);
  };

  // Eventos del juego: arranque de partida (modo) y carteles (para que el bot reaccione)
  function eventoDelJuego(d) {
    const kind = String(d.kind || "");
    if (kind === "start") {
      hub("quitarRespuestas")();
      const modo = String(d.mode || "");
      if (modo === "ranked") return;                     // la barra la arma la sala (o el bot del Ranked)
      if (modo.startsWith("solo")) {
        const bot = Bot.enPartida && Bot.perfil ? Bot.perfil : (Bot.perfil || Bot.nuevo());
        HUD.modo = "solo";
        HUD.set([{ seat: 0, nombre: "Vos", yo: true }, { seat: 1, nombre: bot.nombre, look: bot.look, bot: true }]);
      } else { HUD.modo = modo === "local" ? "local" : "menu"; HUD.set([]); }
    } else if (kind === "banner" || kind === "cartel") {
      Bot.reaccionar(String(d.text || "").slice(0, 60));
    }
  }

  // Botones del visor: 💬 emotes y 🔑 sala privada por código
  function armarSocial() {
    Storage.getUsuario().then(u => { _miUsuario = u || {}; HUD.pintar(); }).catch(() => {});
    HUD.armar();
    const acciones = document.querySelector(".jp-acciones");
    if (!acciones || $("btn-av-emote")) return;
    const be = document.createElement("button");
    be.id = "btn-av-emote"; be.className = "jp-btn av-btn-emote"; be.title = "Reacciones rápidas"; be.textContent = "💬";
    be.addEventListener("click", ev => { ev.stopPropagation(); menuEmotes(); });
    const bs = document.createElement("button");
    bs.id = "btn-av-sala"; bs.className = "jp-btn jp-btn-txt"; bs.title = "Sala privada con código";
    bs.innerHTML = "🔑 <span>Sala</span>";
    bs.addEventListener("click", abrirSalaCodigo);
    acciones.prepend(be);
    acciones.insertBefore(bs, $("btn-av-personalizar") ? $("btn-av-personalizar").nextSibling : be);
  }
  function menuEmotes() {
    const viejo = $("av-emotes");
    if (viejo) { viejo.remove(); return; }
    const m = document.createElement("div");
    m.id = "av-emotes"; m.className = "av-emotes"; m.setAttribute("role", "menu");
    EMOTES.forEach((t, i) => {
      const b = document.createElement("button");
      b.className = "av-emote-op" + (t.length <= 2 ? " emoji" : ""); b.textContent = t; b.setAttribute("role", "menuitem");
      b.addEventListener("click", ev => { ev.stopPropagation(); m.remove(); AV.emote(i); });
      m.appendChild(b);
    });
    document.body.appendChild(m);
    const r = $("btn-av-emote").getBoundingClientRect();
    m.style.top = Math.round(r.bottom + 8) + "px";
    m.style.right = Math.max(8, Math.round(innerWidth - r.right)) + "px";
    setTimeout(() => document.addEventListener("click", function fuera(ev) {
      if (!m.contains(ev.target)) { m.remove(); document.removeEventListener("click", fuera); }
    }), 0);
  }

  // ── Sala privada por código (4 caracteres, sirve desde cualquier celu) ──
  // /avCodigos/{COD} = {room, gameId, host, t}; la sala es /rooms/{room} con privada:true y codigo.
  // Se entra con pages/juego.html?id=…&avroom={room}, el mismo camino que los desafíos de Social.
  function abrirSalaCodigo() {
    const viejo = $("av-sala"); if (viejo) viejo.remove();
    const f = document.createElement("div");
    f.id = "av-sala"; f.className = "av-panel-fondo";
    f.innerHTML = `<div class="av-panel av-sala" role="dialog" aria-label="Sala privada">
      <div class="av-panel-head"><b>Sala privada</b><button class="jp-btn" data-cerrar title="Cerrar">✕</button></div>
      <div class="av-panel-sub">Jugá con alguien en particular desde cualquier celu: uno crea la sala y el otro pone el código.</div>
      <button class="av-sala-crear" id="av-sala-crear">➕ Crear sala con código</button>
      <div class="av-sala-cod" id="av-sala-cod" hidden></div>
      <div class="av-panel-tit">Unirme con un código</div>
      <form class="av-sala-form" id="av-sala-form">
        <input id="av-sala-input" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" inputmode="text" aria-label="Código de 4 caracteres">
        <button type="submit">Unirme</button>
      </form>
      <div class="av-sala-msg" id="av-sala-msg"></div></div>`;
    f.querySelector("b").textContent = "Sala privada · " + juego.nombre;
    f.addEventListener("click", ev => { if (ev.target === f || ev.target.closest("[data-cerrar]")) f.remove(); });
    document.body.appendChild(f);
    const inp = $("av-sala-input"), msg = t => { $("av-sala-msg").textContent = t; };
    inp.addEventListener("input", () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4); });
    $("av-sala-form").addEventListener("submit", async ev => {
      ev.preventDefault();
      const cod = inp.value.trim().toUpperCase();
      if (!CODIGO_OK.test(cod)) return msg("El código tiene 4 letras o números (sin I, L, O, 0 ni 1).");
      msg("Buscando la sala…");
      const r = await AV.unirseConCodigo(cod).catch(e => ({ error: "No se pudo conectar. Revisá tu conexión." }));
      if (r && r.error) msg(r.error);
    });
    $("av-sala-crear").addEventListener("click", async () => {
      const b = $("av-sala-crear"); b.disabled = true; msg("Creando la sala…");
      const r = await AV.crearSalaCodigo().catch(() => ({ error: "No se pudo crear la sala. Revisá tu conexión." }));
      if (r.error) { b.disabled = false; return msg(r.error); }
      msg("");
      const box = $("av-sala-cod"); box.hidden = false; b.hidden = true;
      box.innerHTML = `<div class="av-sala-big"></div><div class="av-panel-sub">Pasale este código a tu rival. Vale por 3 horas.</div>
        <div class="av-sala-acc"><button data-compartir>📤 Compartir</button><button data-entrar class="pri">Entrar y esperar</button></div>`;
      box.querySelector(".av-sala-big").textContent = r.codigo;
      box.querySelector("[data-compartir]").addEventListener("click", () => compartirCodigo(r.codigo));
      box.querySelector("[data-entrar]").addEventListener("click", () => irASala(juego.id, r.room));
    });
  }
  function irASala(gameId, room) {
    _saliendo = true; Rooms.salir();
    location.href = "juego.html?id=" + encodeURIComponent(gameId) + "&avroom=" + encodeURIComponent(room);
  }
  function compartirCodigo(cod) {
    const txt = `¡Jugá ${juego.nombre} conmigo en AltoVicio! Entrá al juego, tocá 🔑 Sala y poné el código ${cod}`;
    if (navigator.share) navigator.share({ title: "AltoVicio", text: txt }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast("Código copiado: " + cod)).catch(() => toast("Código: " + cod));
    else toast("Código: " + cod);
  }
  AV.abrirSala = abrirSalaCodigo;
  AV.crearSalaCodigo = async function () {
    if (!navigator.onLine) return { error: "Sin conexión: la sala privada necesita internet." };
    const uid = await Rooms.identidad(), db = firebase.database();
    const room = db.ref("rooms").push().key;
    if (!(await Rooms.sincronizarHora(db))) return { error: "No se pudo conectar. Revisá tu conexión." };
    let codigo = null;
    for (let intento = 0; intento < 6 && !codigo; intento++) {
      let c = "";
      const r = new Uint32Array(4); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 1e9);
      for (const x of r) c += ALFA_COD[x % ALFA_COD.length];
      const ahora = Rooms.hora();
      const tx = await db.ref("avCodigos/" + c).transaction(cur => {
        if (cur && cur.room && ahora - (cur.t || 0) < 3 * 3600000) return;     // ocupado: otro código
        return { room, gameId: juego.id, host: uid, t: firebase.database.ServerValue.TIMESTAMP };
      });
      if (tx.committed) codigo = c;
    }
    if (!codigo) return { error: "No se pudo generar un código. Probá de nuevo." };
    await db.ref("rooms/" + room).set({ gameId: juego.id, n: 2, host: uid, status: "waiting", privada: true, codigo, seats: { 0: uid }, created: firebase.database.ServerValue.TIMESTAMP });
    return { codigo, room };
  };
  AV.unirseConCodigo = async function (cod) {
    if (!CODIGO_OK.test(cod)) return { error: "Código inválido." };
    if (!navigator.onLine) return { error: "Sin conexión: la sala privada necesita internet." };
    await Rooms.identidad();
    await Rooms.sincronizarHora(firebase.database());
    const v = (await firebase.database().ref("avCodigos/" + cod).get()).val();
    if (!v || typeof v.room !== "string" || !/^[\w-]{10,40}$/.test(v.room) || Rooms.hora() - (v.t || 0) > 3 * 3600000) return { error: "No hay ninguna sala con ese código (o ya venció)." };
    const destino = (typeof juegos !== "undefined" ? juegos : []).find(j => j.id === v.gameId && j.av);
    if (!destino) return { error: "Esa sala es de un juego que no está en esta versión." };
    irASala(destino.id, v.room);
    return {};
  };

  // Sección "Perfil & Social" del panel Personalizar: marcos, banners y títulos (social: true en avatar.js).
  // Primer toque: lo prueba en tu avatar de la barra. Segundo: lo compra (Storage.comprarAccesorio) y lo equipa.
  const SOCIAL_SLOTS = [["marcos", "marco", "m", "Marcos de avatar"], ["fondos", "fondo", null, "Banners de perfil"], ["titulos", "titulo", "t", "Títulos e insignias"]];
  function pintarPerfilSocial(cuerpo, probando) {
    const A = window.ACCESORIOS;
    if (!A) return;
    const h = document.createElement("div"); h.className = "av-panel-tit av-panel-tit-social"; h.textContent = "✨ Perfil & Social";
    const sub = document.createElement("div"); sub.className = "av-panel-sub";
    sub.textContent = "Se ven en tu perfil, en el chat de Social y en la barra de jugadores de cada partida.";
    cuerpo.append(h, sub);
    const comp = _miUsuario.accesorios_comprados || [], acc = _miUsuario.accesorios || {};
    for (const [lista, slot, k, titulo] of SOCIAL_SLOTS) {
      const items = (A[lista] || []).filter(it => it.social);
      if (!items.length) continue;
      const t = document.createElement("div"); t.className = "av-panel-sub av-sub-slot"; t.textContent = titulo;
      const grid = document.createElement("div"); grid.className = "av-panel-grid";
      for (const it of items) {
        const tiene = it.precio === 0 || comp.includes(it.id), esEq = acc[slot] === it.id;
        const card = document.createElement("button");
        card.className = "av-cos" + (esEq ? " eq" : "") + (probando && probando.perfil === it.id ? " prob" : "");
        const mues = document.createElement("div"); mues.className = "av-cos-muestra av-cos-perfil";
        if (slot === "marco" && window.renderAvatar) mues.innerHTML = window.renderAvatar(acc.emoji || "e_smile", { emoji: acc.emoji || "e_smile", marco: it.id }, 40, _miUsuario.fotoPerfil);
        else if (slot === "fondo") { mues.style.backgroundImage = `url("${window.urlItemTienda(it)}")`; mues.classList.add("banner"); }
        else if (window.renderTituloBadge) mues.innerHTML = window.renderTituloBadge({ titulo: it.id });
        const nom = document.createElement("div"); nom.className = "av-cos-nom"; nom.textContent = it.nombre;
        const est = document.createElement("div"); est.className = "av-cos-est";
        if (esEq || tiene) est.textContent = esEq ? "Equipado" : "Equipar";
        else if ((_miUsuario.nivel || 1) < it.reqNivel) est.textContent = `Nivel ${it.reqNivel}`;
        else ponerPrecio(est, Storage.precioTienda(it.id, it.precio));
        card.append(mues, nom, est);
        card.addEventListener("click", () => elegirPerfil(it, slot, k, card));
        grid.appendChild(card);
      }
      cuerpo.append(t, grid);
    }
  }
  async function elegirPerfil(it, slot, k, card) {
    if (_ocupado) return;
    const comp = _miUsuario.accesorios_comprados || [];
    const tiene = it.precio === 0 || comp.includes(it.id);
    if ((_miUsuario.accesorios || {})[slot] === it.id) return;
    if (!tiene && !card.classList.contains("prob")) {
      if (k) { HUD.prueba = { k, id: it.id }; HUD.pintar(); }
      pintarPanel({ perfil: it.id });
      toast(`Probando ${it.nombre}. Tocalo de nuevo para comprarlo por ${Storage.precioTienda(it.id, it.precio).precio} 🪙`);
      return;
    }
    _ocupado = true;
    const r = await (tiene ? Storage.equiparAccesorio(it.id) : Storage.comprarAccesorio(it.id, true)).catch(() => ({ ok: false, error: "No se pudo completar" }));
    _ocupado = false;
    HUD.prueba = null;
    if (!r.ok) { toast(r.error || "No se pudo completar"); pintarPanel(); return; }
    if (r.usuario) _miUsuario = r.usuario;
    if (!tiene) { toast(`¡Compraste ${it.nombre}!`); try { $("perfil-monedas").textContent = (r.monedas || 0).toLocaleString(); } catch (e) {} }
    try { Storage.publicarPerfil && Storage.publicarPerfil(); actualizarPerfil(); } catch (e) {}
    AV.refrescarLook();
    pintarPanel();
  }

  // ── Salas online: /rooms/{roomId} ───────────────────────────────────────
  const TIPOS = { AV_SEND_MOVE: "MOVE", AV_SEND_ROLL: "ROLL", AV_SEND_STATE: "STATE",
    AV_SEND_FLEET: "FLEET", AV_SEND_SHOT: "SHOT", AV_SEND_ANSWERS: "ANSWERS", AV_SEND_SCORE: "SCORE", AV_SEND_CHAPAS: "CHAPAS" };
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
    if (t === "CHAPAS") {
      // Fútbol de Chapas: primero el sello de la ronda (hash + huella de la mesa) y, con los dos sellos, la jugada y su sal
      if (!entero(d.ronda, 1, 99)) return null;
      if (typeof d.hash === "string" && /^[0-9a-f]{64}$/.test(d.hash)) return typeof d.huella === "string" && /^[0-9a-f]{8}$/.test(d.huella) ? { ronda: d.ronda, hash: d.hash, huella: d.huella } : null;
      if (typeof d.sal !== "string" || !/^[0-9a-f]{24}$/.test(d.sal) || typeof d.plan !== "string") return null;
      return /^(F[0-3]|([0-4],-?\d{1,3},-?\d{1,3}(;[0-4],-?\d{1,3},-?\d{1,3}){0,2})?)$/.test(d.plan) ? Object.assign({ ronda: d.ronda, plan: d.plan, sal: d.sal }, d.falta === true ? { falta: true } : {}) : null;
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
    privada: false, desafioJugado: false, codigo: null, botTimer: null,
    casual: false, miElo: 1000, elos: {}, tipoPartida: null, rivalElo: 1000,
    // V26.2: tiempos (propiedades para poder acortarlos en las pruebas)
    AUSENCIA_MS: 45000,          // desconectado más que esto = abandonó
    ESPERA_MAX_MS: 60000,        // tope de espera en la cola pública antes de pasar al bot
    VIGILAR_MS: 3000,
    desfase: 0, vuelta: 0, intento: 0, vigia: null, conectado: false, desdeSinRed: 0, statusSala: null, jugadores: [],

    async identidad() {
      if (typeof firebase === "undefined" || !firebase.auth || !firebase.database) throw new Error("sin-firebase");
      const auth = firebase.auth();
      await new Promise(r => { const un = auth.onAuthStateChanged(() => { un(); r(); }); });
      if (!auth.currentUser) await auth.signInAnonymously();
      return auth.currentUser.uid;
    },

    // V26.2: la cola, los códigos y las ausencias se miden con la hora del servidor. Un celu con el reloj corrido
    // veía vencida una sala recién creada (o eterna una abandonada).
    hora() { return Date.now() + this.desfase; },
    async sincronizarHora(db) {
      // Firebase publica la diferencia al conectarse: primero se espera la conexión (con tope)
      const hay = await new Promise(listo => {
        const c = db.ref(".info/connected");
        const fin = ok => { clearTimeout(t); c.off("value", ver); listo(ok); };
        const ver = s => { if (s.val()) fin(true); };
        const t = setTimeout(() => fin(false), 8000);
        c.on("value", ver);
      });
      const s = await db.ref(".info/serverTimeOffset").once("value").catch(() => null);
      const d = s ? Number(s.val()) : 0;
      this.desfase = Number.isFinite(d) ? d : 0;
      return hay;
    },

    error(msg) { this.estado = "libre"; post({ type: "AV_MATCH_ERROR", message: msg }); },

    // casual = Online Casual: otra cola (/avMatch/{juego}_{n}_c) y la sala no cambia el Elo
    async buscar(n, intento = 0, casual = false) {
      if (this.estado === "jugando" && this.terminada) this.salir();   // revancha: se suelta la sala anterior
      if (this.estado !== "libre") return;
      n = Math.min(4, Math.max(2, n | 0));
      if (!navigator.onLine) return this.error("Sin conexión: el modo online necesita internet. Probá Solo o Mismo Celular.");
      if (SALA_DESAFIO && !this.desafioJugado) return this.unirsePrivada(SALA_DESAFIO);
      this.estado = "buscando"; this.n = n; this.privada = false; this.codigo = null; this.casual = !!casual;
      this.intento = intento;
      if (!intento) this.esperaDesde = Date.now();
      // Cada búsqueda tiene su número: si se cancela y se vuelve a buscar, la vieja no toca a la nueva
      const vuelta = ++this.vuelta, sigo = () => this.estado === "buscando" && this.vuelta === vuelta;
      try {
        const uid = this.uid = await this.identidad();
        const db = this.db = firebase.database();
        const u = await Storage.getUsuario().catch(() => ({}));
        const nombre = String(u.nombre || "Jugador").slice(0, 24);
        this.miElo = Storage.eloDe(u, juego.id);
        const hay = await this.sincronizarHora(db);
        if (!sigo()) return;
        if (!hay) throw new Error("sin-conexion");
        const key = this.key = juego.id + "_" + n + (this.casual ? "_c" : "");
        const cola = db.ref("avMatch/" + key);
        const sirve = c => c && c.room && c.by !== uid && this.hora() - (c.t || 0) < 90000 && c.libres > 0;
        let listo = false;
        for (let vez = 0; vez < 8 && !listo; vez++) {
          if (vez) await new Promise(r => setTimeout(r, 250 + Math.random() * 250));
          const c = (await cola.get()).val();
          if (!sigo()) return;
          if (sirve(c)) {
            // V26.4: primero se reserva el asiento y recién después se toca la cola: las reglas solo dejan
            // sacar la entrada a quien ya está sentado en esa sala.
            const lugar = await this.sentarse(c.room, n, n - c.libres);
            if (!sigo()) { if (lugar > 0) db.ref("rooms/" + c.room + "/seats/" + lugar).remove().catch(() => {}); return; }
            if (lugar < 0) continue;                         // se llenó recién: enseguida desaparece de la cola
            this.entrar(c.room, lugar, nombre);
            cola.transaction(x => !x ? x : (x.room !== c.room ? undefined : (x.libres > 1 ? Object.assign({}, x, { libres: x.libres - 1 }) : null))).catch(() => {});
            listo = true;
          } else {
            const mia = db.ref("rooms").push().key;
            const sala = { gameId: juego.id, n, host: uid, status: "waiting", seats: { 0: uid }, created: firebase.database.ServerValue.TIMESTAMP };
            if (this.casual) sala.casual = true;
            await db.ref("rooms/" + mia).set(sala);
            const tx = await cola.transaction(x => sirve(x) ? undefined : { room: mia, by: uid, t: firebase.database.ServerValue.TIMESTAMP, libres: n - 1 });
            if (!sigo() || !tx.committed) {                  // canceló, o alguien abrió otra sala justo antes
              if (tx.committed) this.soltarCola(key, mia);
              db.ref("rooms/" + mia).remove().catch(() => {});
              if (!sigo()) return;
              continue;
            }
            cola.onDisconnect().remove().catch(() => {});
            this.latido = setInterval(() => cola.transaction(c => c && c.room !== mia ? undefined : (c ? Object.assign({}, c, { t: firebase.database.ServerValue.TIMESTAMP }) : c)).catch(() => {}), 30000);
            this.entrar(mia, 0, nombre);
            // V21: si en 6 s nadie entra, partida contra un bot (ver probarBot)
            this.botAt = Date.now() + BOT_ESPERA;
            this.botTimer = setTimeout(() => this.vigilar(), BOT_ESPERA);
            listo = true;
          }
        }
        if (!listo) { this.estado = "libre"; return intento < 3 ? this.buscar(n, intento + 1, casual) : this.pasarABot(); }
        if (this.estado === "esperando") this.vigia = setInterval(() => this.vigilar(), this.VIGILAR_MS);
      } catch (err) {
        if (this.vuelta !== vuelta) return;
        console.warn("[AV rooms]", err);
        this.error("No se pudo conectar al modo online. Revisá tu conexión.");
      }
    },

    // V22: el asiento se reserva en rooms/{id}/seats/{n}. Se prueba primero el que tocó en la cola y después los demás
    // (V26.2: puede haber quedado libre el de alguien que canceló). Devuelve el asiento, o -1.
    async sentarse(roomId, n, primero) {
      const espera = await this.db.ref("rooms/" + roomId + "/status").get().then(s => s.val() === "waiting").catch(() => false);
      if (!espera) return -1;
      const orden = [primero]; for (let s = 1; s < n; s++) if (s !== primero) orden.push(s);
      for (let vez = 0; vez < 2; vez++) {
        for (const s of orden) if (await this.db.ref("rooms/" + roomId + "/seats/" + s).set(this.uid).then(() => true, () => false)) return s;
        if (n > 2 && !vez) await new Promise(r => setTimeout(r, 400));   // el que cancela devuelve la cola un instante antes que el asiento
      }
      return -1;
    },

    // Saca mi entrada de la cola (solo si sigue siendo mía) y anula el onDisconnect que la borraría:
    // si no, al cerrar la app se borraba la entrada de otro jugador.
    soltarCola(key, room) {
      if (!key || !this.db) return Promise.resolve("ajena");
      const m = this.db.ref("avMatch/" + key);
      m.onDisconnect().cancel().catch(() => {});
      let r = "vacia";
      return m.transaction(c => {
        if (!c) { r = "vacia"; return c; }
        if (c.room !== room) { r = "ajena"; return; }
        r = "mia"; return null;
      }).then(() => r, () => "error");
    },

    // Sala privada creada por un desafío desde Social: el que desafía es el asiento 0
    async unirsePrivada(roomId) {
      this.estado = "buscando"; this.privada = true; this.key = null; this.casual = false;
      const vuelta = ++this.vuelta, sigo = () => this.estado === "buscando" && this.vuelta === vuelta;
      try {
        this.uid = await this.identidad();
        this.db = firebase.database();
        await this.sincronizarHora(this.db);
        const u = await Storage.getUsuario().catch(() => ({}));
        const nombre = String(u.nombre || "Jugador").slice(0, 24);
        const r = (await this.db.ref("rooms/" + roomId).get()).val();
        if (!sigo()) return;
        this.codigo = r && typeof r.codigo === "string" && CODIGO_OK.test(r.codigo) ? r.codigo : null;
        if (!r || r.gameId !== juego.id || !r.privada) return this.error(this.codigo || !r ? "Esta sala ya no existe. Pedí un código nuevo." : "Este desafío ya no existe. Pedile a tu amigo que te mande otro.");
        if (r.status === "done") return this.error(this.codigo ? "Esa sala ya se jugó. Creá una nueva con 🔑 Sala." : "Este desafío ya se jugó. Mandá uno nuevo desde Social.");
        const n = Math.min(4, Math.max(2, r.n | 0));
        const ps = r.players || {};
        // Salió con la partida empezada: ese abandono ya se contó, no se vuelve a entrar a la misma sala
        if (ps[this.uid] && ps[this.uid].left) return this.error("Saliste de esta partida. Creá una sala nueva para volver a jugar.");
        HUD.pillCodigo(this.codigo);
        let seat = -1;
        if (ps[this.uid]) seat = ps[this.uid].seat | 0;
        else if (r.host === this.uid) seat = 0;
        else {
          // V22: reservar el asiento es atómico (las reglas no dejan pisar uno tomado): si dos entran a la vez, cada uno queda en uno distinto
          const sillas = r.seats || {};
          for (let s = 1; s < n && seat < 0; s++) {
            if (sillas[s] && sillas[s] !== this.uid) continue;
            if (await this.db.ref("rooms/" + roomId + "/seats/" + s).set(this.uid).then(() => true, () => false)) seat = s;
          }
          if (!sigo()) return;
        }
        if (seat < 0) return this.error(this.codigo ? "La sala " + this.codigo + " ya está llena." : "La sala del desafío ya está llena.");
        this.n = n;
        this.entrar(roomId, seat, nombre);
      } catch (err) {
        if (this.vuelta !== vuelta) return;
        console.warn("[AV desafío]", err);
        this.error("No se pudo entrar al desafío. Revisá tu conexión.");
      }
    },

    entrar(roomId, seat, nombre) {
      const ref = this.ref = this.db.ref("rooms/" + roomId);
      this.seat = seat; this.estado = "esperando"; this.ultimos = {}; this.terminada = false; this.elos = {}; this.tipoPartida = null;
      this.jugadores = []; this.statusSala = "waiting"; this.desdeSinRed = 0; this.colaPerdida = 0; this.sinAnfitrion = 0; this.offVisto = {}; this.nombres = {};
      this.evs = {}; this.finVisto = {}; this.miUltimaJugada = 0; this.dudaSala = false;
      const yo = ref.child("players/" + this.uid);
      const datos = { seat, name: nombre, online: true, look: miLook() };
      if (!this.casual && !this.privada) datos.elo = Math.round(this.miElo) || 1000;   // V23: solo en el Ranked
      yo.set(datos).catch(e => {
        if (this.ref !== ref) return;
        console.warn("[AV rooms] no se pudo entrar a la sala:", e);
        if (this.privada) { this.salir(); this.error("No se pudo entrar a la sala. Probá de nuevo."); } else this.rebuscar();
      });
      // Presencia: se marca desconectado si se cae la conexión o se cierra la app,
      // y vuelve a "online" solo cuando Firebase se reconecta (por ej. al volver a abrir el celu).
      this.conRef = this.db.ref(".info/connected");
      this.conRef.on("value", s => this.alCambiarRed(!!s.val(), ref, yo));
      try { window.Social && Social.setJugando(juego.nombre, juego.id, null); } catch (e) {}
      ref.child("status").on("value", s => { if (this.ref !== ref) return; this.statusSala = s.val(); if (this.estado === "esperando") this.probarArranque(); });
      // Con su propia función: Victorias puede estar mirando la misma sala y salir() no tiene que cortarla
      this._cbJugadores = ref.child("players").on("value", s => { if (this.ref === ref) this.alCambiarJugadores(s.val() || {}); });
      this.asientos = {}; this.enEspera = [];
      ref.child("ev").on("child_added", s => {
        const ev = s.val();
        if (!ev || ev.by === this.uid || !TIPOS["AV_SEND_" + ev.t]) return;
        const e = this.evs[ev.by] = this.evs[ev.by] || { ult: 0 };
        e.ult = Math.max(e.ult, Number(ev.at) || 0);
        // V22: si todavía no se leyó a ese jugador, la jugada espera a la lista de jugadores
        if (!(ev.by in this.asientos)) { if (this.enEspera.length < 200) this.enEspera.push(ev); return; }
        this.aplicarEv(ev);
      });
      // V21: emotes de la sala (los viejos, de antes de entrar, no se muestran)
      // V22.1: "viejo" se mide con la hora del servidor (em.at es ServerValue.TIMESTAMP), no con el reloj del celu,
      // que puede estar corrido y repetir emotes viejos o tapar los nuevos. Firebase da la diferencia en .info/serverTimeOffset.
      const entrada = this.hora();
      ref.child("emotes").on("child_added", s => {
        const em = s.val();
        if (!em || em.by === this.uid || !Number.isInteger(em.e) || em.e < 0 || em.e >= EMOTES.length || this.asientos[em.by] !== em.seat) return;
        if (typeof em.at === "number" && em.at < entrada - 15000) return;
        HUD.burbuja(em.seat | 0, em.e);
        post({ type: "AV_EMOTE", seat: em.seat | 0, e: em.e, text: EMOTES[em.e] });
      });
      post({ type: "AV_MATCH_STATUS", text: this.textoEspera(1) });
    },

    // Mi conexión con la sala. offAt (hora del servidor) deja escrito desde cuándo falto: con eso todos los
    // celulares calculan el mismo plazo, y yo también me entero de si me pasé.
    async alCambiarRed(hay, ref, yo) {
      if (this.ref !== ref) return;
      this.conectado = hay;
      hub("red")(hay);
      if (this.estado === "jugando") post({ type: "AV_NET_STATUS", online: hay });
      if (!hay) { if (!this.desdeSinRed && this.jugadores.length) this.desdeSinRed = Date.now(); return; }
      let faltaba = this.desdeSinRed ? Date.now() - this.desdeSinRed : 0;
      this.desdeSinRed = 0;
      if (this.estado === "jugando" && !this.terminada) {
        const mio = await yo.get().then(s => s.val(), () => null);
        if (this.ref !== ref) return;
        if (mio && mio.online === false && mio.offAt > 0) faltaba = this.hora() - mio.offAt;
        if (faltaba >= this.AUSENCIA_MS) return this.meFui();
      }
      yo.onDisconnect().update({ online: false, offAt: firebase.database.ServerValue.TIMESTAMP }).catch(() => {});   // los dos juntos
      yo.update({ online: true, offAt: null }).catch(() => {});
    },

    // Volví después del plazo: para los demás ya abandoné. Se cuenta la derrota y el juego vuelve al menú.
    meFui() {
      this.salir();
      this.alMenu("Estuviste más de 45 segundos sin conexión: la partida se dio por abandonada.");
    },
    // Desapareció la sala entera con la partida abierta. No es un abandono del rival (ese deja su marca, o borra solo su
    // jugador): se cierra sin ganador, sin premio y sin tocar el Elo.
    // Se confirma a los 2 s: un borrado que el servidor rechaza también se ve así un instante, hasta que Firebase lo deshace.
    async salaBorrada() {
      const ref = this.ref;
      if (this.terminada || this.dudaSala) return;     // con resultado, lo resuelve Victorias
      this.dudaSala = true;
      await new Promise(r => setTimeout(r, 2000));
      if (this.ref !== ref || !this.dudaSala || this.terminada) return;
      Pendiente.borrar(this.ref.key);
      this.tipoPartida = null;
      this.salir();
      this.alMenu("La sala se cerró antes de terminar: la partida no cuenta.");
    },
    alMenu(texto) {
      HUD.modo = "menu"; HUD.set([]);
      toast(texto);
      if (window.AVHub && AVHub.enJuego()) return AVHub.abrir();
      const f = $("juego-iframe");
      if (f) f.src = f.src.replace(/([?&])desafio=1(&|$)/, "$1").replace(/[?&]$/, "");
    },

    // V22: solo pasa la jugada si el asiento es el de quien la mandó (las reglas también lo exigen)
    aplicarEv(ev) {
      if (this.asientos[ev.by] !== ev.seat) { console.warn("[AV rooms] jugada con asiento ajeno: se ignora"); return; }
      const d = limpiar(ev.t, ev.d);
      // hace: milisegundos desde que se jugó (hora del servidor), para que el reloj de turno sea el mismo en todos
      const hace = typeof ev.at === "number" ? Math.max(0, Math.round(this.hora() - ev.at)) : 0;
      if (d) { delete d.stateJson; post(Object.assign({ type: "AV_REMOTE_" + ev.t, seat: ev.seat, hace }, d)); }
    },

    alCambiarJugadores(ps) {
      if (this.estado === "jugando" && !(this.uid in ps)) return this.salaBorrada();   // a mi jugador solo lo puedo borrar yo
      this.dudaSala = false;
      const lista = this.jugadores = Object.entries(ps).map(([uid, p]) => ({ uid, seat: p.seat | 0, name: String(p.name || "Jugador").slice(0, 24), online: p.online !== false, offAt: Number(p.offAt) || 0, left: !!p.left, fin: p.fin, look: p.look, elo: Number(p.elo) }))
        .sort((a, b) => a.seat - b.seat);
      // En la espera un asiento puede cambiar de dueño: manda la lista actual. Con la partida empezada, el primero que se vio.
      if (this.estado === "esperando") this.asientos = {};
      for (const p of lista) { if (!(p.uid in this.asientos)) this.asientos[p.uid] = p.seat; this.nombres[p.uid] = p.name; if (p.fin === "win") this.finVisto[p.uid] = this.finVisto[p.uid] || this.hora(); }
      if (this.enEspera.length && this.estado !== "esperando") this.soltarEnEspera();
      if (this.estado === "esperando") {
        if (this.seat > 0 && !lista.length && !this.privada) return this.rebuscar();     // el anfitrión cerró la sala
        post({ type: "AV_MATCH_STATUS", text: this.textoEspera(this.presentes().length) });
        this.probarArranque();
      } else if (this.estado === "jugando") this.revisarRivales();
    },
    soltarEnEspera() {
      const pend = this.enEspera; this.enEspera = [];
      for (const ev of pend) (ev.by in this.asientos) ? this.aplicarEv(ev) : this.enEspera.push(ev);
    },

    // V26.2: para completar la sala solo cuentan los que están (no el que abandonó ni el que perdió la conexión)
    presentes() { return this.jugadores.filter(p => !p.left && p.online); },
    probarArranque() {
      if (this.estado !== "esperando") return;
      const aqui = this.presentes(), empezo = this.statusSala === "playing" && this.jugadores.length >= this.n;
      if (aqui.length < this.n && !empezo) return;
      const lista = empezo ? this.jugadores : aqui;
      this.estado = "jugando"; this.statusSala = "playing";
      this.pararEspera();
      if (this.key && this.seat === 0) this.soltarCola(this.key, this.ref.key);   // por si el último en entrar no llegó a sacarla
      // V30.1: lo marcan todos. Si dependiera del anfitrión, podría dejar la sala "en espera" para borrarla después
      this.ref.child("status").set("playing").catch(() => {});
      // Estado inicial de cada rival: sin esto se perdía el primer "se desconectó" / "abandonó"
      for (const p of lista) this.ultimos[p.uid] = "on";
      // V23: Ranked pública = cambia el Elo; Casual, sala con código y desafío, no
      const ranked = !this.casual && !this.privada;
      this.tipoPartida = ranked ? "ranked" : "casual";
      const rivales = lista.filter(p => p.uid !== this.uid && p.elo >= 100 && p.elo <= 4000).map(p => p.elo);
      this.rivalElo = rivales.length ? Math.round(rivales.reduce((a, b) => a + b, 0) / rivales.length) : 1000;
      if (ranked) Pendiente.empezar(this.ref.key, this.rivalElo);
      // seed: el mismo número para todos (Ahorcado lo usa para sortear las mismas palabras)
      post({ type: "AV_ROOM_READY", seat: this.seat, playersCount: this.n, names: lista.map(p => p.uid === this.uid ? "Vos" : p.name), seed: semilla(this.ref.key), privada: this.privada, casual: !ranked, ranked });
      if (ranked) toast(`🏆 Ranked · tu Elo ${Math.round(this.miElo)} vs ${this.rivalElo}`);
      HUD.modo = "online";
      HUD.set(lista.map(p => ({ seat: p.seat, nombre: p.uid === this.uid ? "Vos" : p.name, look: p.uid === this.uid ? miLook() : p.look, yo: p.uid === this.uid })));
      this.soltarEnEspera();
      this.vigia = setInterval(() => this.revisarRivales(), 1000);
      this.revisarRivales();
    },

    // Quién sigue en la partida. "Ausente" más de AUSENCIA_MS = abandonó, para todos los juegos; una reconexión corta no.
    revisarRivales() {
      if (this.estado !== "jugando") return;
      for (const uid of Object.keys(this.ultimos)) {
        if (uid === this.uid || this.ultimos[uid] === "fuera") continue;          // el que quedó afuera no vuelve a esta partida
        const p = this.jugadores.find(x => x.uid === uid);
        const seat = this.asientos[uid], nombre = this.nombres[uid] || "Tu rival";
        let ahora = !p || p.left ? "fuera" : (p.online ? "on" : "off");
        // V28: salió después de avisar que ganó o empató. Puede ser cierto y que acá falte procesar la última jugada: si se
        // diera por abandono, los dos dirían "gané" y no cobraría nadie. Se espera el mismo plazo que a una desconexión.
        const conResultado = ahora === "fuera" && p && !this.terminada && (p.fin === "win" || p.fin === "draw");
        if (conResultado) {
          this.offVisto[uid] = this.offVisto[uid] || this.hora();
          if (this.hora() - this.offVisto[uid] < this.AUSENCIA_MS) ahora = "off";
        } else if (ahora === "off") {
          const desde = p.offAt || (this.offVisto[uid] = this.offVisto[uid] || this.hora());
          // Si el que no tiene señal soy yo, no puedo saber si el otro volvió. Los 1,5 s de más son para que
          // quien vuelve justo en el límite se entere él primero.
          if (this.conectado && this.hora() - desde >= this.AUSENCIA_MS + 1500) ahora = "fuera";
        } else delete this.offVisto[uid];
        if (ahora === this.ultimos[uid]) continue;
        this.ultimos[uid] = ahora;
        if (ahora === "off") toast(conResultado ? `${nombre} salió de la partida. Confirmando el resultado…` : `${nombre} perdió la conexión. Esperando que vuelva…`);
        else if (ahora === "on") toast(`${nombre} volvió a la partida`);
        else toast(`${nombre} abandonó la partida`);
        post({ type: "AV_PEER_STATUS", seat, online: ahora === "on", left: ahora === "fuera" });
      }
    },

    textoEspera(k) {
      if (this.codigo) return k < this.n ? `Sala ${this.codigo} · Pasale el código a tu rival. Esperando…` : "¡Listo!";
      if (this.privada) return k < this.n ? "Esperando a tu amigo… Ya le llegó el desafío al chat." : "¡Listo!";
      return k <= 1 ? `Buscando rivales… ${k}/${this.n} · si nadie entra, en unos segundos jugás contra un bot` : `Buscando rivales… ${k}/${this.n}`;
    },

    pararEspera() {
      clearInterval(this.latido); this.latido = null;
      clearTimeout(this.botTimer); this.botTimer = null;
      clearInterval(this.vigia); this.vigia = null;
    },

    // V26.2: revisa la espera en la cola pública. Nunca se queda esperando sin límite: o entra gente, o se busca
    // otra sala, o se juega contra el bot.
    async vigilar() {
      if (this.estado !== "esperando" || !this.ref || this.privada || this._vigilando) return;
      const ref = this.ref, mia = ref.key, sigo = () => this.estado === "esperando" && this.ref === ref;
      this._vigilando = true;
      try {
        const total = Date.now() - this.esperaDesde;
        if (total >= this.ESPERA_MAX_MS) return this.pasarABot();
        if (this.seat > 0) {
          // Invitado: si el anfitrión no está, esa sala no va a empezar nunca
          if (this.presentes().some(p => p.seat === 0)) { this.sinAnfitrion = 0; return; }
          this.sinAnfitrion = this.sinAnfitrion || Date.now();
          if (Date.now() - this.sinAnfitrion >= 6000) this.rebuscar();
          return;
        }
        const solo = this.presentes().length <= 1;
        if (solo && Date.now() >= this.botAt && await this.probarBot(mia)) return;
        if (!sigo()) return;
        const c = await this.db.ref("avMatch/" + this.key).get().then(s => s.val(), () => undefined);
        if (!sigo() || c === undefined) return;
        if (c && c.room === mia) { this.colaPerdida = 0; return; }
        // Mi entrada ya no está: alguien tomó el último lugar y está llegando, o se perdió.
        this.db.ref("avMatch/" + this.key).onDisconnect().cancel().catch(() => {});
        this.colaPerdida = this.colaPerdida || Date.now();
        if (Date.now() - this.colaPerdida < 6000) return;
        if (this.presentes().length <= 1) return this.rebuscar();
        // Hay gente pero falta alguien (canceló el último): se vuelve a ofrecer el lugar
        if (!c) {
          const libres = this.n - this.jugadores.filter(p => !p.left).length;
          if (libres < 1) return;
          const m = this.db.ref("avMatch/" + this.key);
          const tx = await m.transaction(x => x ? undefined : { room: mia, by: this.uid, t: firebase.database.ServerValue.TIMESTAMP, libres }).catch(() => null);
          if (tx && tx.committed && sigo()) { this.colaPerdida = 0; m.onDisconnect().remove().catch(() => {}); }
        }
      } finally { this._vigilando = false; }
    },

    rebuscar() {
      const n = this.n, casual = this.casual, intento = this.intento + 1;
      this.salir();
      return intento > 2 ? this.pasarABot() : this.buscar(n, intento, casual);
    },

    // V21: 6 s solo en la sala → se suelta el lugar de /avMatch (solo si nadie lo tomó) y se juega contra un bot
    async probarBot(mia) {
      this.botTimer = null;
      if (this.estado !== "esperando" || !this.ref || this.ref.key !== mia || this.privada) return false;
      const n = this.n;
      let saque = false;
      try {
        await this.db.ref("avMatch/" + this.key).transaction(c => {
          saque = false;
          if (!c) return c;
          if (c.room === mia && c.libres === n - 1) { saque = true; return null; }
          return;
        });
      } catch (e) { saque = false; }
      if (!saque || this.estado !== "esperando" || !this.ref || this.ref.key !== mia) return false;   // alguien entró: sigue la sala real
      // Alguien puede haber reservado el asiento sin haber llegado a tocar la cola
      const sillas = (await this.ref.child("seats").get().catch(() => null));
      if (sillas && sillas.numChildren() > 1) return false;
      if (this.estado !== "esperando" || !this.ref || this.ref.key !== mia) return false;
      const ps = (await this.ref.child("players").get().catch(() => null));
      if (this.estado !== "esperando" || !this.ref || this.ref.key !== mia) return false;
      if (ps && ps.numChildren() > 1) return false;
      this.pasarABot();
      return true;
    },

    pasarABot() {
      const n = this.n;
      this.salir();                                   // borra la sala vacía (anfitrión) o libera el asiento (invitado)
      const bot = Bot.nuevo();
      Bot.enPartida = true;
      HUD.modo = "solo";
      HUD.set([{ seat: 0, nombre: "Vos", look: miLook(), yo: true }, { seat: 1, nombre: bot.nombre, look: bot.look, bot: true }]);
      post({ type: "AV_MATCH_BOT", playersCount: n, bot: { name: bot.nombre }, names: ["Vos", bot.nombre] });
      toast(`Nadie libre ahora: jugás contra ${bot.nombre} 🤖 (cuenta como partida Solo)`);
    },

    enviar(d) {
      if (this.estado !== "jugando" || !this.ref) return;
      const t = TIPOS[d.type];
      let datos = limpiar(t, d);
      if (!datos) return;
      if (t === "STATE") datos = { stateJson: datos.stateJson };
      this.miUltimaJugada = this.hora();
      this.ref.child("ev").push({ by: this.uid, seat: this.seat, t, d: datos, at: firebase.database.ServerValue.TIMESTAMP });
    },

    // result: lo que dice este celular ("win" | "loss" | "draw"). Queda en players/{uid}/fin para compararlo con el de los demás.
    terminar(result) {
      // La sala sigue abierta: la jugada ganadora puede llegar justo después de AV_MATCH_END
      if (this.ref && this.estado === "jugando") {
        this.ref.child("players/" + this.uid + "/fin").set(result || "loss").catch(() => {});
        this.ref.child("status").set("done").catch(() => {});
        this.terminada = true;
      }
      if (this.ref && this.codigo && this.seat === 0) {
        const key = this.ref.key;
        this.db.ref("avCodigos/" + this.codigo).transaction(c => (c && c.room === key) ? null : c).catch(() => {});
      }
      if (this.privada) this.desafioJugado = true;     // la revancha ya es por Ranked normal
    },

    // V26.4: rivales que dicen que ganaron pero se nota que no: después de su aviso la partida siguió (jugadas de
    // cualquiera de los dos), nunca jugaron nada, o abandonaron con la partida abierta. Su aviso no traba el premio propio.
    finesFalsos() {
      return this.jugadores.filter(p => p.uid !== this.uid && p.fin === "win").filter(p => {
        const e = this.evs[p.uid];
        return (!e && this.miUltimaJugada > 0) || this.ultimos[p.uid] === "fuera" || Math.max(e ? e.ult : 0, this.miUltimaJugada) > (this.finVisto[p.uid] || Infinity) + 3000;
      }).map(p => p.uid);
    },

    salir() {
      this.pararEspera();
      this.vuelta++;
      const ref = this.ref, estado = this.estado, abandona = estado === "jugando" && !this.terminada;
      this.estado = "libre";
      if (this.conRef) { this.conRef.off(); this.conRef = null; }
      hub("red")(true);
      if (!ref) return;
      ref.child("status").off(); ref.child("players").off("value", this._cbJugadores); ref.child("ev").off(); ref.child("emotes").off();
      const yo = ref.child("players/" + this.uid);
      const sinAviso = () => { yo.onDisconnect().cancel().catch(() => {}); };
      // En la espera, primero se anula: si no, onDisconnect volvería a crear players/{uid} = {online:false} en una sala vacía
      if (estado === "esperando") sinAviso();
      if (estado === "esperando" && this.seat === 0 && !this.privada) {
        this.soltarCola(this.key, ref.key);
        // Si justo se llenó, las reglas ya no dejan borrarla: queda anotado que me fui
        ref.remove().catch(() => yo.update({ left: true, online: false }).catch(() => {}));
      } else if (estado === "esperando") {
        // Privada: el desafío sigue abierto para cuando vuelva, solo saco mi lugar. Pública: además devuelvo el lugar
        // a la cola para que entre otro (antes la sala contaba un jugador que ya no estaba).
        const seat = this.seat;
        const soltar = () => {
          if (seat > 0) ref.child("seats/" + seat).remove().catch(() => {});
          yo.remove().catch(() => {});
        };
        if (this.privada) soltar();
        else {
          // Primero la cola y después el asiento: las reglas solo dejan devolver el lugar a quien está sentado
          const key = ref.key, n = this.n;
          yo.update({ left: true, online: false }).catch(() => {});
          this.db.ref("avMatch/" + this.key).transaction(c => {
            if (!c) return c;
            if (c.room !== key || !(c.libres < n - 1)) return;
            return Object.assign({}, c, { libres: c.libres + 1 });
          }).then(soltar, soltar);
        }
      } else {
        // V28: el aviso de desconexión se anula recién cuando "abandoné" quedó escrito. Al revés, si la app se cerraba en el
        // medio no quedaba ninguno de los dos: el rival me veía conectado para siempre y no ganaba nunca.
        yo.update({ left: true, online: false }).then(sinAviso, () => {});
        // Salir de un Ranked en curso es una derrota, salvo que ya se hubieran ido todos los demás
        if (abandona && this.tipoPartida === "ranked") {
          const quedaAlguien = Object.keys(this.ultimos).some(u => u !== this.uid && this.ultimos[u] !== "fuera");
          if (quedaAlguien) Pendiente.abandonar(ref.key); else Pendiente.borrar(ref.key);
        }
      }
      this.tipoPartida = null;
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
  async function guardarSemanal(score, juegoId) {
    score = Math.round(Number(score));
    if (!Number.isFinite(score) || score <= 0 || score > 10000000) return;
    try {
      const user = typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser;
      if (!user || user.isAnonymous || !firebase.database) return;       // solo cuentas de Google (los amigos)
      const u = await Storage.getUsuario().catch(() => ({}));
      const ref = firebase.database().ref("semanal/" + juegoId + "/" + AV.semana() + "/" + user.uid);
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
  // Volvió con "Atrás" y el navegador tenía la página guardada: la sala ya se soltó, se arranca de cero
  window.addEventListener("pageshow", e => { if (e.persisted && juego) location.reload(); });
})();
