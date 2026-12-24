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

  // ── Arranque ────────────────────────────────────────────────────────────
  AV.preparar = async function (j) {
    juego = j;
    document.body.classList.add("av-juego");
    if (juego.apaisado) document.body.classList.add("av-apaisado");   // V26: visor a pantalla completa también acostado
    try {
      const u = await Storage.getUsuario();
      equipo = Object.assign({}, ((u.equipo_juegos || {})[j.id]) || {});
      comprados = ((u.items_juegos || {})[j.id]) || [];
    } catch (e) { equipo = {}; comprados = []; }
    armarBotonPersonalizar();
    armarAtras();
    armarSocial();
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
      case "AV_FIND_MATCH": Rooms.buscar(Number(d.playersCount) || 2, 0, d.casual === true); break;
      case "AV_GET_RANKED": enviarInfoRanked(); break;
      case "AV_CANCEL_MATCH": Rooms.salir(); break;
      case "AV_EQUIP_ITEM": equiparDesdeJuego(d); break;
      case "AV_GAME_EVENT": eventoDelJuego(d); break;
      case "AV_SEND_EMOTE": AV.emote(Number(d.e)); break;
      default: if (TIPOS[d.type]) Rooms.enviar(d);
    }
  });

  // ── Economía ────────────────────────────────────────────────────────────
  let _ultimoFin = 0;
  async function finDePartida(p) {
    if (Date.now() - _ultimoFin < 1500) return;        // un solo premio por partida
    _ultimoFin = Date.now();
    // V23: el juego manda "ranked" para cualquier partida online; el visor sabe si la sala era
    // Ranked pública (cambia el Elo) u Online Casual / sala con código / desafío (no lo toca).
    let elo = null;
    if (p.mode === "ranked") {
      const tipo = Rooms.tipoPartida, rivalElo = Rooms.rivalElo;
      Rooms.tipoPartida = null;
      Rooms.terminar();
      if (tipo === "ranked") elo = { rivalElo };
      else p = Object.assign({}, p, { mode: "casual" });
    }
    Bot.alTerminar(p);
    if (juego.rankingSemanal) guardarSemanal(p.score);
    let r;
    try { r = await Storage.premiarPartidaAV(juego.id, { mode: p.mode, result: p.result }); }
    catch (err) { console.warn("[AV] premio:", err); return; }
    if (!r || !r.ok) return;
    let textoElo = "";
    if (elo) {
      try {
        const e = await Storage.actualizarElo(juego.id, { rivalElo: elo.rivalElo, result: p.result });
        if (e && e.ok) {
          textoElo = `  ·  Elo ${e.elo} (${e.delta >= 0 ? "+" : ""}${e.delta}) ${e.liga.icono} ${e.liga.nombre}`;
          post({ type: "AV_RANKED_INFO", elo: e.elo, delta: e.delta, liga: e.liga.nombre, icono: e.liga.icono, partidas: ((e.usuario.ranked || {})[juego.id] || {}).partidas || 0 });
          if (e.subioLiga) setTimeout(() => toast(`${e.liga.icono} ¡Subiste a liga ${e.liga.nombre} en ${juego.nombre}!`), 2600);
        }
      } catch (err) { console.warn("[AV] elo:", err); }
    }
    const partes = [];
    if (r.monedas) partes.push("+" + r.monedas + " 🪙");
    if (r.xp) partes.push("+" + r.xp + " XP");
    const tit = p.result === "win" ? "¡Victoria!" : (p.result === "draw" ? "Empate" : "Partida terminada");
    let extra = "";
    if (r.modoEco === "PLATO_DAILY" && p.mode === "ranked" && p.result === "win" && !r.monedas) extra = " · ya cobraste las 3 victorias Ranked de hoy";
    if (r.modoEco === "PLATO_DAILY" && p.mode !== "ranked") extra = " · las VicioCoins se ganan en Ranked";
    // Sin "+0 XP · +0": si ya se cobró el tope del día, se dice eso
    if (!partes.length && !extra) extra = r.modoEco === "PLATO_DAILY" ? "" : " · ya llegaste al tope de premios de hoy";
    toast(`${tit} ${partes.join("  ")}${extra}${textoElo}`);
    if (r.subioNivel) { try { mostrarOverlayNivel(NOMBRES_NIVEL[r.nuevoNivel] || ""); } catch (err) {} }
    try { actualizarPerfil(); cargarRanking(); } catch (err) {}
  }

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
        est.textContent = esEq ? "Equipado" : (tiene ? "Equipar" : `🪙 ${it.precio}`);
        card.append(mues, nom, est);
        card.addEventListener("click", () => elegir(tipo, it, card));
        grid.appendChild(card);
      }
      cuerpo.append(h, grid);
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
  AV.crearSalaCodigo = async function () {
    if (!navigator.onLine) return { error: "Sin conexión: la sala privada necesita internet." };
    const uid = await Rooms.identidad(), db = firebase.database();
    const room = db.ref("rooms").push().key;
    let codigo = null;
    for (let intento = 0; intento < 6 && !codigo; intento++) {
      let c = "";
      const r = new Uint32Array(4); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 1e9);
      for (const x of r) c += ALFA_COD[x % ALFA_COD.length];
      const ahora = Date.now();
      const tx = await db.ref("avCodigos/" + c).transaction(cur => {
        if (cur && cur.room && ahora - (cur.t || 0) < 3 * 3600000) return;     // ocupado: otro código
        return { room, gameId: juego.id, host: uid, t: ahora };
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
    const v = (await firebase.database().ref("avCodigos/" + cod).get()).val();
    if (!v || typeof v.room !== "string" || !/^[\w-]{10,40}$/.test(v.room) || Date.now() - (v.t || 0) > 3 * 3600000) return { error: "No hay ninguna sala con ese código (o ya venció)." };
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
        est.textContent = esEq ? "Equipado" : (tiene ? "Equipar" : ((_miUsuario.nivel || 1) < it.reqNivel ? `Nivel ${it.reqNivel}` : `🪙 ${it.precio}`));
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
      toast(`Probando ${it.nombre}. Tocalo de nuevo para comprarlo por ${it.precio} 🪙`);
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
    privada: false, desafioJugado: false, codigo: null, botTimer: null,
    casual: false, miElo: 1000, elos: {}, tipoPartida: null, rivalElo: 1000,

    async identidad() {
      if (typeof firebase === "undefined" || !firebase.auth || !firebase.database) throw new Error("sin-firebase");
      const auth = firebase.auth();
      await new Promise(r => { const un = auth.onAuthStateChanged(() => { un(); r(); }); });
      if (!auth.currentUser) await auth.signInAnonymously();
      return auth.currentUser.uid;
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
      try {
        this.uid = await this.identidad();
        this.db = firebase.database();
        const u = await Storage.getUsuario().catch(() => ({}));
        const nombre = String(u.nombre || "Jugador").slice(0, 24);
        this.miElo = Storage.eloDe(u, juego.id);
        this.key = juego.id + "_" + n + (this.casual ? "_c" : "");
        // Mi sala, por si me toca ser anfitrión
        const mia = this.db.ref("rooms").push().key;
        const sala = { gameId: juego.id, n, host: this.uid, status: "waiting", seats: { 0: this.uid }, created: firebase.database.ServerValue.TIMESTAMP };
        if (this.casual) sala.casual = true;
        await this.db.ref("rooms/" + mia).set(sala);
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
          // V22: el asiento se reserva en rooms/{id}/seats/{n}; si ya estaba tomado, se busca otra sala
          const sentado = ok && await this.db.ref("rooms/" + tomada + "/seats/" + asiento).set(uid).then(() => true, () => false);
          if (!sentado) { this.estado = "libre"; return intento < 3 ? this.buscar(n, intento + 1, casual) : this.error("No se encontró sala. Probá de nuevo."); }
          this.entrar(tomada, asiento, nombre);
        } else {
          const m = this.db.ref("avMatch/" + this.key);
          m.onDisconnect().remove();
          this.latido = setInterval(() => m.transaction(c => (c && c.room === mia) ? Object.assign({}, c, { t: Date.now() }) : c), 30000);
          this.entrar(mia, 0, nombre);
          // V21: si en 6 s nadie entra, partida contra un bot (ver probarBot)
          this.botAt = Date.now() + BOT_ESPERA;
          this.botTimer = setTimeout(() => this.probarBot(mia), BOT_ESPERA);
        }
      } catch (err) {
        console.warn("[AV rooms]", err);
        this.error("No se pudo conectar al modo online. Revisá tu conexión.");
      }
    },

    // Sala privada creada por un desafío desde Social: el que desafía es el asiento 0
    async unirsePrivada(roomId) {
      this.estado = "buscando"; this.privada = true; this.key = null; this.casual = false;
      try {
        this.uid = await this.identidad();
        this.db = firebase.database();
        const u = await Storage.getUsuario().catch(() => ({}));
        const nombre = String(u.nombre || "Jugador").slice(0, 24);
        const r = (await this.db.ref("rooms/" + roomId).get()).val();
        if (this.estado !== "buscando") return;
        this.codigo = r && typeof r.codigo === "string" && CODIGO_OK.test(r.codigo) ? r.codigo : null;
        if (!r || r.gameId !== juego.id || !r.privada) return this.error(this.codigo || !r ? "Esta sala ya no existe. Pedí un código nuevo." : "Este desafío ya no existe. Pedile a tu amigo que te mande otro.");
        if (r.status === "done") return this.error(this.codigo ? "Esa sala ya se jugó. Creá una nueva con 🔑 Sala." : "Este desafío ya se jugó. Mandá uno nuevo desde Social.");
        HUD.pillCodigo(this.codigo);
        const n = Math.min(4, Math.max(2, r.n | 0));
        const ps = r.players || {};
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
          if (this.estado !== "buscando") return;
        }
        if (seat < 0) return this.error(this.codigo ? "La sala " + this.codigo + " ya está llena." : "La sala del desafío ya está llena.");
        this.n = n;
        this.entrar(roomId, seat, nombre);
      } catch (err) {
        console.warn("[AV desafío]", err);
        this.error("No se pudo entrar al desafío. Revisá tu conexión.");
      }
    },

    entrar(roomId, seat, nombre) {
      this.ref = this.db.ref("rooms/" + roomId);
      this.seat = seat; this.estado = "esperando"; this.ultimos = {}; this.terminada = false; this.elos = {}; this.tipoPartida = null;
      const yo = this.ref.child("players/" + this.uid);
      const datos = { seat, name: nombre, online: true, look: miLook() };
      if (!this.casual && !this.privada) datos.elo = Math.round(this.miElo) || 1000;   // V23: solo en el Ranked
      yo.set(datos);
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
      this.asientos = {}; this.enEspera = [];
      this.ref.child("ev").on("child_added", s => {
        const ev = s.val();
        if (!ev || ev.by === this.uid || !TIPOS["AV_SEND_" + ev.t]) return;
        // V22: si todavía no se leyó a ese jugador, la jugada espera a la lista de jugadores
        if (!(ev.by in this.asientos)) { if (this.enEspera.length < 200) this.enEspera.push(ev); return; }
        this.aplicarEv(ev);
      });
      // V21: emotes de la sala (los viejos, de antes de entrar, no se muestran)
      // V22.1: "viejo" se mide con la hora del servidor (em.at es ServerValue.TIMESTAMP), no con el reloj del celu,
      // que puede estar corrido y repetir emotes viejos o tapar los nuevos. Firebase da la diferencia en .info/serverTimeOffset.
      const entrada = Date.now();
      let desfase = 0;
      this.db.ref(".info/serverTimeOffset").once("value", s => { desfase = Number(s.val()) || 0; });
      this.ref.child("emotes").on("child_added", s => {
        const em = s.val();
        if (!em || em.by === this.uid || !Number.isInteger(em.e) || em.e < 0 || em.e >= EMOTES.length || this.asientos[em.by] !== em.seat) return;
        if (typeof em.at === "number" && em.at < entrada + desfase - 15000) return;
        HUD.burbuja(em.seat | 0, em.e);
        post({ type: "AV_EMOTE", seat: em.seat | 0, e: em.e, text: EMOTES[em.e] });
      });
      post({ type: "AV_MATCH_STATUS", text: this.textoEspera(1) });
    },

    // V22: solo pasa la jugada si el asiento es el de quien la mandó (las reglas también lo exigen)
    aplicarEv(ev) {
      if (this.asientos[ev.by] !== ev.seat) { console.warn("[AV rooms] jugada con asiento ajeno: se ignora"); return; }
      const d = limpiar(ev.t, ev.d);
      if (d) { delete d.stateJson; post(Object.assign({ type: "AV_REMOTE_" + ev.t, seat: ev.seat }, d)); }
    },

    alCambiarJugadores(ps) {
      const lista = Object.entries(ps).map(([uid, p]) => ({ uid, seat: p.seat | 0, name: String(p.name || "Jugador").slice(0, 24), online: p.online !== false, left: !!p.left, look: p.look, elo: Number(p.elo) }))
        .sort((a, b) => a.seat - b.seat);
      for (const p of lista) if (!(p.uid in this.asientos)) this.asientos[p.uid] = p.seat;
      if (this.enEspera.length) {
        const pend = this.enEspera; this.enEspera = [];
        for (const ev of pend) (ev.by in this.asientos) ? this.aplicarEv(ev) : this.enEspera.push(ev);
      }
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
          clearTimeout(this.botTimer); this.botTimer = null;
          // V23: Ranked pública = cambia el Elo; Casual, sala con código y desafío, no
          const ranked = !this.casual && !this.privada;
          this.tipoPartida = ranked ? "ranked" : "casual";
          const rivales = lista.filter(p => p.uid !== this.uid && p.elo >= 100 && p.elo <= 4000).map(p => p.elo);
          this.rivalElo = rivales.length ? Math.round(rivales.reduce((a, b) => a + b, 0) / rivales.length) : 1000;
          post({ type: "AV_ROOM_READY", seat: this.seat, playersCount: this.n, names: lista.map(p => p.uid === this.uid ? "Vos" : p.name), seed: semilla(this.ref.key), privada: this.privada, casual: !ranked, ranked });
          if (ranked) toast(`🏆 Ranked · tu Elo ${Math.round(this.miElo)} vs ${this.rivalElo}`);
          HUD.modo = "online";
          HUD.set(lista.map(p => ({ seat: p.seat, nombre: p.uid === this.uid ? "Vos" : p.name, look: p.uid === this.uid ? miLook() : p.look, yo: p.uid === this.uid })));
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
      if (this.codigo) return k < this.n ? `Sala ${this.codigo} · Pasale el código a tu rival. Esperando…` : "¡Listo!";
      if (this.privada) return k < this.n ? "Esperando a tu amigo… Ya le llegó el desafío al chat." : "¡Listo!";
      return k <= 1 ? `Buscando rivales… ${k}/${this.n} · si nadie entra, en unos segundos jugás contra un bot` : `Buscando rivales… ${k}/${this.n}`;
    },

    // V21: 6 s solo en la sala → se suelta el lugar de /avMatch (solo si nadie lo tomó) y se juega contra un bot
    async probarBot(mia) {
      this.botTimer = null;
      if (this.estado !== "esperando" || !this.ref || this.ref.key !== mia || this.privada) return;
      let saque = false;
      try {
        const n = this.n;
        await this.db.ref("avMatch/" + this.key).transaction(c => {
          saque = false;
          if (c && c.room === mia && c.libres === n - 1) { saque = true; return null; }
          return c;
        });
      } catch (e) { saque = false; }
      if (!saque || this.estado !== "esperando" || !this.ref || this.ref.key !== mia) return;   // alguien entró: sigue la sala real
      const ps = (await this.ref.child("players").get().catch(() => null));
      if (ps && ps.numChildren() > 1) return;
      const n = this.n;
      this.salir();                                   // borra la sala vacía (anfitrión esperando)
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
      this.ref.child("ev").push({ by: this.uid, seat: this.seat, t, d: datos, at: firebase.database.ServerValue.TIMESTAMP });
    },

    terminar() {
      // La sala sigue abierta: la jugada ganadora puede llegar justo después de AV_MATCH_END
      if (this.ref && this.estado === "jugando") { this.ref.child("status").set("done").catch(() => {}); this.terminada = true; }
      if (this.ref && this.codigo && this.seat === 0) {
        const key = this.ref.key;
        this.db.ref("avCodigos/" + this.codigo).transaction(c => (c && c.room === key) ? null : c).catch(() => {});
      }
      if (this.privada) this.desafioJugado = true;     // la revancha ya es por Ranked normal
    },

    salir() {
      clearInterval(this.latido); this.latido = null;
      clearTimeout(this.botTimer); this.botTimer = null;
      const ref = this.ref, estado = this.estado;
      this.estado = "libre";
      if (this.conRef) { this.conRef.off(); this.conRef = null; }
      if (!ref) return;
      ref.child("players").off(); ref.child("ev").off(); ref.child("emotes").off();
      // Si no, onDisconnect volvería a crear players/{uid} = {online:false} en una sala vacía
      try { ref.child("players/" + this.uid + "/online").onDisconnect().cancel(); } catch (e) {}
      if (estado === "esperando" && this.privada) {
        // El desafío sigue abierto para cuando vuelva: solo saco mi lugar
        ref.child("players/" + this.uid).remove().catch(() => {});
        if (this.seat > 0) ref.child("seats/" + this.seat).remove().catch(() => {});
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
