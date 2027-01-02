// hub.js — Ficha de cada juego AltoVicio SDK dentro del visor (V27)
// ─────────────────────────────────────────────────────────────────────────────
// pages/juego.html la muestra antes de cargar el juego: JUGAR / COMPRAR / RANKING / CÓMO JUGAR, con el nivel del
// jugador en ese juego (Storage.nivelJuego). El juego recién se carga al elegir, con ?modo=casual|ranked&jugadores=N
// (lo agrega AVPortal.agregarParams) o sin nada para ver su propio menú.
// No aparece si se entra por ?avroom= (desafío o código), ?room= (sala con código del ajedrez) o ?directo=1.
// También arma los avisos del visor: aro de carga, reconexión, premios apilados y respuestas rápidas del final.
// La lógica de salas, premios y Elo sigue en js/av-portal.js y js/storage.js: acá solo hay pantalla.
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  // el("button", "clase", "texto", hijos…): todo texto entra con textContent (AGENTS.md §7)
  function el(tag, clase, texto, ...hijos) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null && texto !== "") e.textContent = texto;
    e.append(...hijos);
    if (tag === "button") e.type = "button";
    return e;
  }
  const num = n => (Number(n) || 0).toLocaleString("es-AR");

  // Juegos con mesas online de 3 y 4. Los demás son siempre de 2.
  const MESAS = { "game-061": [2, 3, 4], "game-062": [2, 3, 4], "game-063": [2, 3, 4], "game-066": [2, 3, 4] };

  const COMO_JUGAR = {
    "game-051": ["Tocá una pieza para ver sus jugadas y después la casilla de destino.", "Gana quien da jaque mate. Son tablas por ahogado, triple repetición, 50 jugadas sin capturas ni peones, o si no quedan piezas para dar mate.", "Online cada jugador tiene 10 minutos en total: si se te acaban, perdés.", "Contra la IA hay 4 niveles."],
    "game-054": ["Adiviná la palabra letra por letra. Con 6 errores se pierde.", "La categoría y la pista ayudan; pedir una pista cuesta puntos.", "En el duelo online los dos adivinan las mismas 5 palabras: gana quien suma más puntos."],
    "game-060": ["Tocá una columna para soltar tu ficha: cae hasta el lugar libre de más abajo.", "Gana quien conecta 4 en línea: horizontal, vertical o diagonal.", "Si se llena el tablero sin 4 en línea, es empate."],
    "game-061": ["Con un 6 sacás una ficha de la base. Un 6 también te da otra tirada.", "Si caés sobre un rival, vuelve a su base y tirás de nuevo. En las casillas seguras no se puede comer.", "Se llega a la meta con el número justo.", "Gana quien lleva primero todas sus fichas al centro."],
    "game-062": ["En tu turno tirás los 5 dados hasta 3 veces. Tocá los que querés guardar entre tiro y tiro.", "Después anotás en una casilla libre: cada una se usa una sola vez, aunque valga 0.", "Escalera 20, full 30, póker 40 y generala 50. Si sale servida, en el primer tiro, suma más.", "La generala doble vale 100. Gana quien suma más puntos."],
    "game-063": ["Jugá una carta del mismo color o del mismo número que la de la mesa.", "Si no tenés, robás una. 🚫 saltea al que sigue, ⇄ cambia el sentido, y +2 y +4 lo hacen robar.", "Los comodines se juegan siempre y elegís el color.", "Gana quien se queda sin cartas.", "En El Taller, para jugar solo, hay reglas nuevas y frascos de tinta para repintar una carta."],
    "game-064": ["Ubicá tus 5 barcos: tocá uno, giralo si hace falta y tocá el mapa.", "Después disparan por turnos. Si acertás, seguís tirando.", "Gana quien hunde primero toda la flota rival."],
    "game-065": ["Las fichas avanzan en diagonal. Para comer, saltás por encima de la rival.", "Si podés comer, es obligatorio, y si podés seguir comiendo, seguís.", "Al llegar al otro lado la ficha se corona: la dama se mueve toda la diagonal.", "Gana quien deja al rival sin fichas o sin jugadas."],
    "game-066": ["Sale una letra: completá nombre, animal, país, color y comida con palabras que empiecen con ella.", "Con las 5 completas podés tocar ¡BASTA! A los demás les quedan 5 segundos.", "Una respuesta única vale 100 puntos y una repetida, 50.", "Al final de la ronda se pueden impugnar respuestas."],
    "game-067": ["Deslizá para mover todas las fichas. Dos iguales que se chocan se suman.", "Solo: llegá a la ficha 2048.", "En el duelo los dos reciben las mismas fichas durante 2 minutos: gana quien suma más."],
    "game-068": ["◀ ▶ para moverte, ▲ para saltar y ✦ para disparar (mantenelo apretado).", "Las cajas azules dan armas y las rosas, una vida. Llegá a la bandera verde.", "Duelo: el mismo mundo para los dos durante 2 minutos. Gana quien suma más."],
    "game-069": ["Los dos eligen a la vez y se revela junto: Atacar, Defender o Especial.", "Defender frena el ataque y contraataca. El Especial cuesta 2 de energía y rompe la guardia, pero un ataque lo interrumpe.", "Ganás 1 de energía por ronda. Online tenés 20 segundos para elegir."],
    "game-070": ["Elegí una torre abajo y tocá el pasto para ponerla. Tocala de nuevo para mejorarla o venderla.", "Cañón: rápido. Mortero: daño en área. Escarcha: frena.", "Cada 5 oleadas viene un Titán: si llega abajo, perdés 5 vidas.", "Duelo: el mismo mapa y las mismas oleadas durante 2 minutos y medio."],
    "game-071": ["El auto acelera solo: ◀ ▶ para doblar, turbo para gastar nitro y freno para no chocar.", "Pasar muy cerca de otro auto suma combo y recarga nitro. Con 3 choques se termina.", "Duelo: 90 segundos por la misma ruta."],
    "game-072": ["Arrastrá el dedo en cualquier parte: la nave lo sigue y dispara sola.", "Solo el puntito blanco del centro recibe daño. Rozar las balas da puntos.", "Un toque corto tira una bomba que borra las balas. Cada 5 oleadas hay un jefe."],
    "game-073": ["Arrastrá el dedo como una palanca para nadar. Un toque corto embiste.", "Comé a las criaturas más chicas y escapá de las rojas.", "Si la barra de hambre llega a cero, perdés vida.", "Duelo: 90 segundos. Gana quien suma más."],
    "game-074": ["Tocá el carril cuando la nota pasa por la línea. Cuanto más justo, más puntos.", "Cada 10 aciertos seguidos sube el multiplicador, hasta ×4.", "Si fallás muchas, se corta la canción. Sale mejor con sonido."],
    "game-075": ["Empezás en tu PC. Tocá un nodo conectado a uno tuyo para hackearlo.", "Los datos ($) dan puntos y bajan el rastreo. Los virus rojos borran tus nodos: tocalos para destruirlos con un EMP.", "Hackeá el CORE para pasar de red. Si el rastreo llega al 100%, perdés."],
    "game-076": ["Tocá una casilla vacía o tuya para sumarle un átomo.", "Explota con 2 en las esquinas, 3 en los bordes y 4 en el medio: reparte uno a cada vecina y las hace tuyas.", "Las explosiones se encadenan. Gana quien queda solo en el tablero."],
    "game-077": ["Deslizá un cristal hacia el de al lado para unir 3 o más iguales.", "Con 4 en línea se forma un rayo; en L o T, una bomba; con 5 en línea, un prisma.", "Cada cadena multiplica los puntos.", "Duelo: la misma mina para los dos durante 2 minutos."],
    "game-078": ["Tocá el resultado correcto. Contestar rápido suma más, y cada 5 seguidas sube el multiplicador, hasta ×3.", "El símbolo ▢ es el número que falta.", "En el duelo los dos reciben las mismas cuentas durante 90 segundos; errar resta 50 puntos."],
    "game-079": ["Mantené apretado cuando la ola baja y soltá cuando sube: salís volando.", "Si caés justo en una bajada es ¡Perfecta! y sube el combo.", "Un toque corto en el aire hace un giro. Si tocás el agua en medio del giro, te caés.", "Duelo: 90 segundos en el mismo mar."],
    "game-080": ["Arrastrá el cable de un enchufe hasta el otro del mismo color y dibujo.", "Los cables no se cruzan. Hay que unir todos los pares y cubrir todas las casillas.", "La pista tiende un cable correcto y resta 30 puntos.", "Duelo: los mismos tableros para los dos durante 2 minutos."],
    "game-081": ["La palanca mueve y apunta en 8 direcciones. Abajo es cuerpo a tierra.", "Llevás dos armas: repetir una la mejora hasta nivel 3.", "El especial ⚡ se carga con cada enemigo y golpea toda la pantalla.", "Son 4 misiones con jefe. Duelo: 2 minutos y medio, gana quien suma más."],
    "game-082": ["Elegí una formación. Después de cada gol se elige de nuevo.", "En cada jugada podés mover hasta 3 chapas: estirá una hacia atrás y soltá. La flecha marca la dirección y el círculo, hasta dónde llega.", "Los dos arman su jugada a la vez y en secreto; al tocar Listo se mueve todo junto.", "Gana el primero en hacer 3 goles. A las 20 jugadas, el que va ganando."],
  };

  const Hub = window.AVHub = {
    COMO_JUGAR, MESAS, juego: null, cargar: null, abierto: false, usado: false, raiz: null, tab: "jugar", u: null,

    corresponde() {
      const q = new URLSearchParams(location.search);
      return !AVPortal.salaDesafio && !q.get("room") && !q.get("directo");
    },
    enJuego() { return this.usado && !this.abierto; },

    iniciar(juego, cargar) {
      this.juego = juego; this.cargar = cargar; this.usado = true;
      this.raiz = el("section", "hub"); this.raiz.id = "hub";
      const foto = el("img", "hub-foto"); foto.src = "../" + juego.thumbnail; foto.alt = "";
      const nivel = el("div", "hub-nivel"); nivel.id = "hub-nivel";
      const tabs = el("div", "hub-tabs"); tabs.setAttribute("role", "tablist");
      for (const [id, txt] of [["jugar", "Jugar"], ["comprar", "Comprar"], ["ranking", "Ranking"], ["como", "Cómo jugar"]]) {
        if (id === "comprar" && !juego.cosmeticos) continue;
        const b = el("button", "hub-tab", txt); b.dataset.tab = id; b.setAttribute("role", "tab");
        b.addEventListener("click", () => this.ver(id));
        tabs.append(b);
      }
      const cuerpo = el("div", "hub-cuerpo"); cuerpo.id = "hub-cuerpo";
      this.raiz.append(el("div", "hub-cab", "", foto, nivel), tabs, cuerpo);
      document.querySelector(".jp-grid").before(this.raiz);
      this.mostrar();
    },

    // Vuelve a la ficha desde el juego (Salir, Atrás o cancelar la búsqueda)
    abrir() {
      if (!this.usado || this.abierto) return;
      // Un iframe nuevo: vaciar el que hay sumaría una entrada al historial y rompería el botón Atrás
      const v = $("juego-iframe"), n = v.cloneNode(false);
      n.removeAttribute("src"); v.replaceWith(n);
      AVPortal.arranque = null; AVPortal.limpiarPartida();
      this.quitarAvisos();
      this.mostrar();
    },
    mostrar() {
      this.abierto = true;
      document.body.classList.add("hub-abierto");
      this.pintarNivel(); this.ver("jugar");
      window.scrollTo(0, 0);
    },

    // modo: "casual" | "ranked" | null (el menú del juego: solo, mismo celu, niveles)
    jugar(modo, n) {
      if (modo && !navigator.onLine) return this.aviso("Sin conexión: para jugar online necesitás internet. Probá Solo o en el mismo celu.");
      this.cerrarModal(); this.soltarPestana();
      AVPortal.arranque = modo ? { modo, n: n || 2 } : null;
      this.abierto = false;
      document.body.classList.remove("hub-abierto");
      this.aro();
      this.cargar();
    },
    aviso(t) { try { toastJuego(t); } catch (e) {} },

    // ── Pestañas ──────────────────────────────────────────────────────────
    soltarPestana() {
      const rk = $("tab-ranking"), am = $("tab-amigos");
      if (rk && am && this.raiz.contains(rk)) am.before(rk);        // el ranking vuelve al panel del visor
      if (this.tab === "comprar") AVPortal.soltarPrueba();
    },
    ver(id) {
      this.soltarPestana();
      this.tab = id;
      this.raiz.querySelectorAll(".hub-tab").forEach(b => { const on = b.dataset.tab === id; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      const c = $("hub-cuerpo"); c.replaceChildren();
      if (id === "jugar") this.pintarJugar(c);
      else if (id === "comprar") AVPortal.pintarTienda(c);
      else if (id === "ranking") c.append($("tab-ranking"));
      else c.append(el("ol", "hub-como", "", ...(COMO_JUGAR[this.juego.id] || []).map(t => el("li", "", t))));
    },

    pintarJugar(c) {
      const boton = (clase, icono, tit, sub, alTocar) => {
        const s = el("span", "hub-op-sub", sub);
        const b = el("button", "hub-op " + clase, "", el("span", "hub-op-ico", icono), el("span", "hub-op-txt", "", el("b", "", tit), s));
        b.addEventListener("click", alTocar);
        return b;
      };
      const mesas = MESAS[this.juego.id], gente = mesas ? "De 2 a 4 jugadores" : "1 contra 1";
      const ranked = boton("ranked", "🏆", "Ranked", this.textoElo(), () => this.confirmar("ranked"));
      ranked.querySelector(".hub-op-sub").id = "hub-elo";
      const info = el("button", "hub-info", "i"); info.title = "Cómo funciona el Ranked"; info.setAttribute("aria-label", "Cómo funciona el Ranked");
      info.addEventListener("click", () => this.explicarRanked());
      const js = this.juego.jugadores || [], solo = js.some(t => /Local|2-4P/.test(t)) ? "Solo o en el mismo celu" : "Solo";
      c.append(
        boton("rapida", "⚡", "Partida rápida", gente + " · no cambia tu Elo", () => this.confirmar("casual")),
        el("div", "hub-fila", "", ranked, info),
        boton("", "🎮", solo, "Todos los modos del juego · sin internet", () => this.jugar(null)),
        boton("", "🔑", "Sala con código", "Jugá con quien quieras: uno crea y el otro pone el código", () => AVPortal.abrirSala()),
        boton("", "👥", "Desafiar a un amigo", "Le llega la invitación al chat de Social", () => { location.href = "social.html"; }));
    },
    textoElo() {
      if (!this.u) return "Elo y ligas";
      const elo = Storage.eloDe(this.u, this.juego.id), l = Storage.ligaDeElo(elo);
      return `Elo ${elo} · ${l.icono} ${l.nombre}`;
    },

    async pintarNivel() {
      const c = $("hub-nivel");
      if (!this.u) c.replaceChildren(el("div", "esq esq-a"), el("div", "esq esq-b"), el("div", "esq esq-c"));   // hasta leer la cuenta no se muestran ceros
      const u = await Storage.getUsuario().catch(() => null);
      if (!u) return;
      this.u = u;
      const n = Storage.nivelJuego(u, this.juego.id), barra = el("i");
      barra.style.width = Math.round(n.actual / n.meta * 100) + "%";
      const dato = (v, t) => el("div", "hub-dato", "", el("b", "", v), el("span", "", t));
      c.replaceChildren(
        el("div", "hub-rango", "", el("span", "hub-rango-ico", n.icono), el("div", "", "", el("b", "", n.rango), el("span", "", "Nivel " + n.nivel))),
        el("div", "hub-barra", "", barra),
        el("div", "hub-xp", `${num(n.actual)} / ${num(n.meta)} XP para el nivel ${n.nivel + 1}`),
        el("div", "hub-datos", "", dato(num(n.partidas), "Partidas"), dato(num(n.victorias), "Victorias"), dato("🪙 " + num(u.monedas), "VicioCoins")));
      const e = $("hub-elo"); if (e) e.textContent = this.textoElo();
    },

    // ── Ventanas ──────────────────────────────────────────────────────────
    modal(titulo, cuerpo, botones) {
      this.cerrarModal();
      const caja = el("div", "av-panel hub-modal", "", el("h2", "", titulo), ...cuerpo, el("div", "hub-modal-bot", "", ...botones));
      caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "true"); caja.setAttribute("aria-label", titulo);
      const f = el("div", "av-panel-fondo", "", caja); f.id = "hub-modal";
      f.addEventListener("click", e => { if (e.target === f) this.cerrarModal(); });
      f.addEventListener("keydown", e => { if (e.key === "Escape") this.cerrarModal(); });
      document.body.append(f);
      botones[botones.length - 1].focus();
    },
    // Cierra lo que haya abierto arriba de la ficha. true = había algo (el botón Atrás no sale de la página)
    cerrarModal() {
      const m = $("hub-modal") || $("av-sala");
      if (m) m.remove();
      return !!m;
    },
    botonCerrar(t) { const b = el("button", "hub-b", t || "Cerrar"); b.addEventListener("click", () => this.cerrarModal()); return b; },

    confirmar(modo) {
      const ranked = modo === "ranked", mesas = MESAS[this.juego.id] || [2];
      let n = mesas[0];
      const cuerpo = [el("p", "", ranked ? "Contra jugadores al azar. Ganar sube tu Elo; perder o abandonar lo baja." : "Contra jugadores al azar. No cambia tu Elo.")];
      if (mesas.length > 1) {
        const fila = el("div", "hub-mesas");
        for (const k of mesas) {
          const b = el("button", "hub-b" + (k === n ? " on" : ""), k + " jugadores"); b.dataset.n = k;
          b.addEventListener("click", () => { n = k; fila.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); });
          fila.append(b);
        }
        cuerpo.push(fila);
      }
      cuerpo.push(el("p", "hub-nota", "Si en unos segundos no aparece nadie, jugás contra un bot y cuenta como Solo."));
      const si = el("button", "hub-b pri", "Unirse"); si.addEventListener("click", () => this.jugar(modo, n));
      this.modal(ranked ? "🏆 Ranked" : "⚡ Partida rápida", cuerpo, [this.botonCerrar(), si]);
    },

    explicarRanked() {
      const ligas = el("ul", "hub-ligas", "", ...Storage.LIGAS.map((l, i) => el("li", "", "", el("span", "", `${l.icono} ${l.nombre}`), el("b", "", i ? "desde " + num(l.min) : "menos de " + num(Storage.LIGAS[1].min)))));
      this.modal("Cómo funciona el Ranked", [
        el("p", "", `Cada juego tiene su propio Elo. Arrancás con ${num(Storage.eloDe({}, ""))}: ganar lo sube, y más si el rival tenía más Elo que vos.`),
        el("p", "", "Salir en plena partida o estar más de 45 segundos sin conexión cuenta como derrota."),
        el("p", "", "Partida rápida, salas con código, desafíos, bots, solo y mismo celu nunca lo cambian."), ligas], [this.botonCerrar("Entendido")]);
    },

    // ── Avisos del visor ──────────────────────────────────────────────────
    quitarAvisos() { for (const id of ["av-aro", "av-red", "av-rapidas"]) { const e = $(id); if (e) e.remove(); } document.body.classList.remove("av-rapidas-on"); clearTimeout(this._red); clearTimeout(this._rap); },

    // Aro hasta que carga el juego (sin porcentaje: no hay uno real para mostrar)
    aro() {
      const viejo = $("av-aro"); if (viejo) viejo.remove();
      const txt = el("span", "", "PREPARANDO PARTIDA…");
      const a = el("div", "av-aro", "", el("i"), txt); a.id = "av-aro"; a.setAttribute("role", "status");
      $("juego-frame-wrap").append(a);
      const lento = setTimeout(() => { txt.textContent = navigator.onLine ? "Está tardando más de lo normal…" : "Sin conexión: este juego todavía no se guardó en tu equipo."; }, 10000);
      $("juego-iframe").addEventListener("load", () => { clearTimeout(lento); a.remove(); }, { once: true });
    },

    // Se cortó mi conexión en plena búsqueda o partida
    red(hay) {
      clearTimeout(this._red);
      const viejo = $("av-red"); if (viejo) viejo.remove();
      if (hay) return;
      this._red = setTimeout(() => {
        const a = el("div", "av-red", "", el("i"), el("span", "", "Conectándose al servidor…")); a.id = "av-red"; a.setAttribute("role", "status");
        document.body.append(a);
      }, 1500);                                                   // los cortes de un instante no se muestran
    },

    // Premios de a uno, apilados: ¡Victoria!, +XP, +VicioCoins, Elo, misión…
    premios(lista) { lista.filter(Boolean).forEach((t, i) => setTimeout(() => this.aviso(t), i * 350)); },

    // Respuestas rápidas al terminar contra alguien: los mismos 6 emotes de la sala
    respuestas() {
      this.quitarRespuestas();
      const caja = el("div", "av-rapidas"); caja.id = "av-rapidas"; caja.setAttribute("aria-label", "Respuestas rápidas");
      AVPortal.EMOTES.forEach((t, i) => {
        const b = el("button", "", i === 0 ? "👏" : t); b.title = t; b.setAttribute("aria-label", t);
        b.addEventListener("click", () => { AVPortal.emote(i); this.quitarRespuestas(); });
        caja.append(b);
      });
      document.body.append(caja); document.body.classList.add("av-rapidas-on");
      this._rap = setTimeout(() => this.quitarRespuestas(), 12000);
    },
    quitarRespuestas() { clearTimeout(this._rap); const r = $("av-rapidas"); if (r) r.remove(); document.body.classList.remove("av-rapidas-on"); },
  };
})();
