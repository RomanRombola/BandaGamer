// Tienda del inicio (V28). Antes estaba en js/main.js.
// Junta los accesorios del avatar (js/avatar.js), los dados y mazos compartidos (COMPARTIDOS) y los tableros de cada juego
// (cosmeticos.skin en js/games-data.js). Acá no se decide ningún precio: se muestra Storage.precioTienda() y cobra Storage.
// Usa de js/main.js: mostrarToast, UISfx, actualizarPerfil, esc.
(() => {
  // key = lugar en usuario.accesorios · plural = lista en ACCESORIOS
  const SLOTS = [
    { key: "marco",    plural: "marcos",    label: "Marcos" },
    { key: "fondo",    plural: "fondos",    label: "Fondos de perfil" },
    { key: "sombrero", plural: "sombreros", label: "Cabeza" },
    { key: "lentes",   plural: "lentes",    label: "Ojos" },
    { key: "cara",     plural: "caras",     label: "Cara" },
    { key: "bigote",   plural: "bigotes",   label: "Boca" },
    { key: "cuello",   plural: "cuellos",   label: "Cuello" },
    { key: "espalda",  plural: "espaldas",  label: "Espalda" },
    { key: "pin",      plural: "pins",      label: "Pins" },
    { key: "efecto",   plural: "efectos",   label: "Auras" },
    { key: "mascota",  plural: "mascotas",  label: "Mascotas" },
    { key: "titulo",   plural: "titulos",   label: "Títulos" },
    { key: "burbuja",  plural: "burbujas",  label: "Burbujas de Chat" },
    { key: "emoji",    plural: "emojis",    label: "Avatares Base" },
  ];
  const CATS = [
    { key: "ofertas", label: "🔥 Ofertas" }, { key: "colecciones", label: "Colecciones" }, { key: "compartidos", label: "🎲 Dados y mazos" },
    { key: "tableros", label: "Tableros" }, { key: "social", label: "✨ Perfil & Social" }, ...SLOTS, { key: "todos", label: "Todos los accesorios" },
  ];
  // Ítems del mismo tema. La clave es el id del accesorio, o "dice_<id>" / "card_back_<id>".
  const COLECCIONES = [
    { nombre: "Neón", icono: "💡", items: ["neon_ring", "mk_neon_cian", "mk_neon_doble", "mk_circuito", "bn_neon_grid", "fd_electrico", "pet_cat", "chat_cyber", "card_back_neon_pink"] },
    { nombre: "Oro y realeza", icono: "👑", items: ["gold_crown", "mk_oro_fino", "mk_rosado_diamante", "mk_flores_doradas", "s_corona_real", "k_medalla", "p_brillo", "chat_gold", "dice_gold", "card_back_gold_vip"] },
    { nombre: "Fuego", icono: "🔥", items: ["fire_aura", "mk_fuego", "ef_fire", "fd_volcan", "chat_fire", "e_fire", "pet_drag"] },
    { nombre: "Espacio", icono: "🪐", items: ["mk_planeta", "mk_nebulosa", "mk_orbitas", "mk_constelaciones", "mk_luna", "mk_polvo_estelar", "fd_galaxia", "ef_stars", "pet_alien", "e_supreme"] },
    { nombre: "Retro", icono: "🕹️", items: ["pixel_frame", "mk_pixel", "bn_arcade_sunset", "fd_arcade", "t_leyenda_retro", "s_auriculares", "e_robot"] },
    { nombre: "Magia", icono: "🔮", items: ["s_sombrero_bruja", "p_varita", "p_gema_violeta", "mk_runas", "mk_halo_violeta", "fd_magia", "w_alas_murcielago"] },
    { nombre: "Naturaleza", icono: "🌿", items: ["s_corona_flores", "s_flor", "p_hoja", "p_trebol", "mk_ramas", "mk_enredadera", "mk_ramas_secas", "mk_laureles", "fd_selva", "fd_sabana"] },
    { nombre: "Mar y hielo", icono: "🌊", items: ["mk_ola", "mk_burbujas", "mk_hielo", "p_gota", "fd_oceano", "fd_hielo"] },
    { nombre: "Piratas y vaqueros", icono: "🏴‍☠️", items: ["l_parche", "fd_piratas", "w_espadas", "s_vaquero", "p_placa", "k_sheriff", "fd_oeste"] },
  ];
  window.TIENDA_COLECCIONES = COLECCIONES;      // lo revisa tests/estatico

  let cat = "ofertas", busca = "", prueba = null, u = null, ocupado = false;
  const caja = () => document.getElementById("tienda-grid");
  const plano = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const nombreJuego = id => (juegos.find(j => j.id === id) || {}).nombre || "";

  // ── Ítems: una sola forma para los tres tipos ─────────────────────────────
  // { clave, clase: "acc" | "comp" | "tab", it, tipo?, slot?, juego?, donde }
  let _todo = null;
  function todo() {
    if (_todo) return _todo;
    _todo = [];
    for (const s of SLOTS) for (const it of ACCESORIOS[s.plural] || []) _todo.push({ clave: it.id, clase: "acc", it, slot: s.key, donde: s.label });
    for (const [tipo, g] of Object.entries(COMPARTIDOS)) for (const it of g.items)
      _todo.push({ clave: tipo + "_" + it.id, clase: "comp", it, tipo, donde: g.nombre + " · " + g.juegos.map(nombreJuego).join(" y ") });
    for (const j of juegos.filter(enCatalogo)) for (const it of (j.cosmeticos || {}).skin || [])
      _todo.push({ clave: j.id + ":" + it.id, clase: "tab", it, juego: j, donde: ((j.cosmeticosNombres || {}).skin || "Tablero") + " · " + j.nombre });
    for (const x of _todo) x.texto = plano([x.it.nombre || x.it.texto || "Sin título", x.donde, x.it.rareza].join(" "));
    return _todo;
  }
  const porClave = c => todo().find(x => x.clave === c);
  const acc = () => ({ ...ACCESORIOS_DEFAULT, ...(u.accesorios || {}) });
  const precio = x => x.clase === "tab" ? { precio: x.it.precio, base: x.it.precio, desc: 0 } : Storage.precioTienda(x.clave, x.it.precio);
  const equipoDe = (id, tipo, items) => ((u.equipo_juegos || {})[id] || {})[tipo] || items[0].id;
  function tiene(x) {
    if (x.it.precio === 0) return true;
    if (x.clase === "acc") return (u.accesorios_comprados || []).includes(x.it.id);
    if (x.clase === "comp") return Storage.itemsDeJuego(u, COMPARTIDOS[x.tipo].juegos[0]).includes(x.clave);
    const l = Storage.itemsDeJuego(u, x.juego.id);          // Ajedrez y Ahorcado guardan sus compras sin prefijo
    return l.includes("skin_" + x.it.id) || l.includes(x.it.id);
  }
  function equipado(x) {
    if (x.clase === "acc") return acc()[x.slot] === x.it.id;
    if (x.clase === "comp") return COMPARTIDOS[x.tipo].juegos.every(id => equipoDe(id, x.tipo, COMPARTIDOS[x.tipo].items) === x.it.id);
    return equipoDe(x.juego.id, "skin", x.juego.cosmeticos.skin) === x.it.id;
  }
  // Lo que ya no se vende aparece solo si lo tenés
  const seVe = x => !x.it.legacy || tiene(x);

  // ── Dibujo ────────────────────────────────────────────────────────────────
  function muestra(x) {
    const it = x.it, rar = it.rareza || "comun";
    if (x.clase !== "acc") return `<div class="av-cos-muestra av-cos-${x.clase === "tab" ? "skin" : x.tipo} td-muestra">${it.colores.map((c, i) => `<i${i ? "" : ' class="base"'} style="background:${c}"></i>`).join("")}</div>`;
    const mock = { ...acc(), [x.slot]: it.id };
    if (x.slot === "titulo") return `<div class="td-texto">${it.texto ? renderTituloBadge(mock) : "<span>Ninguno</span>"}</div>`;
    if (x.slot === "burbuja") return `<div class="td-texto"><div class="td-burbuja" style="${it.css}">¡Hola amigos!</div></div>`;
    if (x.slot === "fondo") { const f = urlFondoPerfil(mock); return `<div class="tienda-fondo-prev" style="${f ? `background-image:url('${f}')` : ""}">${f ? "" : "<span>Sin fondo</span>"}</div>`; }
    // Ítem ilustrado: el dibujo grande; "Probar" lo pone en tu avatar
    if (it.img && x.slot !== "marco") return `<div class="tienda-item-arte rareza-bg-${rar}"><img src="${urlItemTienda(it)}" alt="" loading="lazy" decoding="async"></div>`;
    const suelto = ["efecto", "mascota", "emoji"].includes(x.slot) ? mock : { ...ACCESORIOS_DEFAULT, emoji: acc().emoji, [x.slot]: it.id };
    return `<div class="tienda-av-prev rareza-bg-${rar}">${renderAvatar(u.avatar || "e_smile", suelto, x.slot === "marco" ? 70 : 62, u.fotoPerfil)}</div>`;
  }
  function carta(x, conLugar) {
    const it = x.it, p = precio(x), mio = tiene(x), eq = equipado(x), nivel = it.reqNivel || 1, bloq = !mio && (u.nivel || 1) < nivel;
    const falta = p.precio - (u.monedas || 0), b = (clase, txt, accion) => `<button class="av-btn ${clase}" ${accion ? `data-accion="${accion}"` : "disabled"}>${txt}</button>`;
    const boton = eq ? b("av-btn-equipado", "Equipado")
      : mio ? b("av-btn-equipar", "Equipar", "equipar")
      : bloq ? b("av-btn-bloqueado", "Nivel " + nivel)
      : falta > 0 ? b("av-btn-comprar av-sin-fondos", `Te faltan ${falta} 🪙`)
      : b("av-btn-comprar", "Comprar", "comprar");
    const costo = mio || it.precio === 0 ? "" : `<div class="td-precio">🪙 ${p.precio}${p.desc ? ` <s>${p.base}</s> <b>-${p.desc}%</b>` : ""}</div>`;
    return `<div class="tienda-card ${eq ? "tienda-card-equipado" : ""} ${bloq ? "tienda-card-bloqueado" : ""}" data-clave="${x.clave}">
      ${it.rareza ? `<span class="rareza-tag rareza-${it.rareza}">${it.rareza}</span>` : ""}
      ${muestra(x)}
      <div class="tienda-avatar-nombre">${esc(it.nombre || it.texto || "Sin título")}</div>
      ${conLugar ? `<div class="td-donde">${esc(x.donde)}</div>` : ""}
      ${costo}${boton}
      ${x.clase === "acc" && !eq ? b("av-btn-probar", "Probar en mi avatar", "probar") : ""}
    </div>`;
  }
  const grilla = (l, conLugar) => `<div class="tienda-grid">${l.map(x => carta(x, conLugar)).join("")}</div>`;
  const seccion = (tit, sub, cuerpo) => `<section class="td-sec"><h3>${tit}</h3>${sub ? `<p>${sub}</p>` : ""}${cuerpo}</section>`;

  function pintarLista() {
    const el = document.getElementById("td-lista");
    if (!el) return;
    const vis = todo().filter(seVe), acces = k => vis.filter(x => x.slot === k);
    const q = plano(busca).split(/\s+/).filter(Boolean);
    let h;
    if (q.length) {
      const l = vis.filter(x => q.every(w => x.texto.includes(w)));
      h = l.length ? seccion(l.length === 1 ? "1 resultado" : l.length + " resultados", "", grilla(l, true))
        : seccion("No encontramos nada", "Probá con otra palabra: el nombre del ítem, su rareza o el juego.", "");
    } else if (cat === "ofertas") {
      h = seccion("Ofertas de la semana", "Las mismas para todos. Cambian cada lunes.", grilla(Storage.ofertas().map(o => porClave(o.clave)).filter(Boolean), true));
    } else if (cat === "colecciones") {
      h = COLECCIONES.map(c => {
        const l = c.items.map(porClave).filter(Boolean), n = l.filter(tiene).length;
        return `<details class="td-col" data-col="${c.nombre}" ${abiertas.has(c.nombre) ? "open" : ""}><summary><span>${c.icono} ${c.nombre}</span><b>${n === l.length ? "✓ Completa" : `${n} de ${l.length}`}</b></summary>${abiertas.has(c.nombre) ? grilla(l, true) : ""}</details>`;
      }).join("");
    } else if (cat === "compartidos") {
      h = Object.entries(COMPARTIDOS).map(([tipo, g]) => seccion(g.nombre, `Se compran una vez y sirven en ${g.juegos.map(nombreJuego).join(" y ")}.`, grilla(vis.filter(x => x.tipo === tipo)))).join("");
    } else if (cat === "tableros") {
      h = juegos.filter(j => enCatalogo(j) && (j.cosmeticos || {}).skin).map(j => seccion(esc(j.nombre), "", grilla(vis.filter(x => x.juego === j)))).join("");
    } else if (cat === "social") {
      h = [["marco", "Marcos de avatar", "Se ven en el chat y en las partidas."], ["fondo", "Banners de perfil", ""], ["titulo", "Títulos e insignias", ""]]
        .map(([k, t, s]) => seccion(t, s, grilla(acces(k).filter(x => x.it.social)))).join("");
    } else {
      h = SLOTS.filter(s => cat === "todos" || s.key === cat).map(s => seccion(s.label, "", grilla(acces(s.key)))).join("");
    }
    el.innerHTML = h;
  }
  const abiertas = new Set();

  function pintarEstudio() {
    const look = { ...acc(), ...(prueba || {}) }, fondo = urlFondoPerfil(look);
    const rango = (campo, txt, min, max, val) => `<label class="plato-slider-row"><span>${txt}</span><input type="range" min="${min}" max="${max}" value="${val}" data-calibrar="${campo}"></label>`;
    document.getElementById("td-estudio").innerHTML = `
      <div class="plato-stage-box" style="${fondo ? `background-image:linear-gradient(180deg,rgba(13,17,26,0.15),rgba(13,17,26,0.88)),url('${fondo}');background-size:cover;background-position:center` : ""}">
        <div id="studio-avatar-stage">${renderAvatar(u.avatar || "e_smile", look, 96, u.fotoPerfil)}</div>
        <div class="td-nombre">${esc(u.nombre || "Jugador")}</div>
        <div>${renderTituloBadge(look) || '<span class="td-donde">Sin título equipado</span>'}</div>
        ${prueba ? '<button class="av-btn av-btn-probar" data-accion="soltar">Volver a lo mío</button>' : ""}
      </div>
      <div class="plato-controls-box">
        <div><div class="td-nombre">Tu avatar</div><div class="td-donde">Probá cualquier ítem antes de comprarlo. Lo que equipás lo ven tus amigos y el ranking.</div></div>
        <details class="td-ajustes" ${ajustes ? "open" : ""}><summary>Ajustar accesorios</summary>
          <div class="plato-sliders">
            ${rango("offsetY", `Posición vertical (${look.offsetY || 0}px)`, -20, 20, look.offsetY || 0)}
            ${rango("scale", `Tamaño (${look.scale || 100}%)`, 75, 135, look.scale || 100)}
          </div>
          <button class="av-btn av-btn-probar" data-accion="restaurar">Sacarme todo</button>
        </details>
        <div class="plato-chat-preview" style="${getChatBubbleCSS(look)}">Así se ve tu burbuja en el chat</div>
      </div>`;
  }
  let ajustes = false;

  async function renderizarTienda() {
    const c = caja();
    if (!c) return;
    u = await Storage.getUsuario();
    if (!document.getElementById("td-lista")) {
      c.innerHTML = `<div class="plato-studio" id="td-estudio"></div>
        <input id="td-buscar" type="search" placeholder="Buscar: corona, neón, épico, Ludo…" aria-label="Buscar en la tienda" autocomplete="off" maxlength="40">
        <div class="plato-cat-tabs" id="td-cats">${CATS.map(x => `<button class="plato-tab-btn" data-cat="${x.key}">${x.label}</button>`).join("")}</div>
        <div id="td-lista"></div>`;
      c.addEventListener("click", alTocar);
      c.addEventListener("change", ev => { const k = ev.target.dataset.calibrar; if (k) calibrar(k, ev.target.value); });
      // "toggle" no burbujea: se escucha en la captura
      c.addEventListener("toggle", ev => {
        if (ev.target.classList.contains("td-ajustes")) ajustes = ev.target.open;
        const k = ev.target.dataset.col;
        if (!k || ev.target.open === abiertas.has(k)) return;
        ev.target.open ? abiertas.add(k) : abiertas.delete(k);
        pintarLista();
      }, true);
      let espera;
      document.getElementById("td-buscar").addEventListener("input", ev => { busca = ev.target.value; clearTimeout(espera); espera = setTimeout(() => { marcarCat(); pintarLista(); }, 150); });
    }
    document.getElementById("tienda-monedas").textContent = (u.monedas || 0).toLocaleString();
    marcarCat(); pintarEstudio(); pintarLista();
  }
  function marcarCat() { document.querySelectorAll("#td-cats [data-cat]").forEach(b => b.classList.toggle("activo", !busca.trim() && b.dataset.cat === cat)); }

  // ── Acciones ──────────────────────────────────────────────────────────────
  function alTocar(ev) {
    const b = ev.target.closest("[data-cat], [data-accion]");
    if (!b) return;
    if (b.dataset.cat) {
      cat = b.dataset.cat; busca = ""; document.getElementById("td-buscar").value = "";
      marcarCat(); pintarLista();
      return;
    }
    const a = b.dataset.accion;
    if (a === "restaurar") return restaurar();
    if (a === "soltar") { prueba = null; return pintarEstudio(); }
    const x = porClave(b.closest("[data-clave]").dataset.clave);
    if (!x) return;
    if (a === "probar") {
      prueba = { ...(prueba || {}), [x.slot]: x.it.id };
      UISfx.equip(); pintarEstudio();
      // En el celular el estudio queda arriba: llevar la vista hasta el avatar
      document.getElementById("studio-avatar-stage").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    accion(x, a === "comprar");
  }
  // Compra y equipa, o solo equipa. El precio que se cobra lo decide Storage; "visto" evita cobrar más de lo que se mostró.
  async function accion(x, comprar) {
    if (ocupado) return;
    ocupado = true;
    const visto = precio(x).precio, it = x.it;
    let r;
    try {
      if (x.clase === "acc") r = comprar ? await Storage.comprarAccesorio(it.id, true, visto) : await Storage.equiparAccesorio(it.id);
      else {
        const juegoId = x.clase === "tab" ? x.juego.id : COMPARTIDOS[x.tipo].juegos[0];
        r = comprar ? await Storage.comprarItemJuego(juegoId, x.clase === "tab" ? "skin_" + it.id : x.clave, visto) : { ok: true };
        if (r.ok) r = x.clase === "tab" ? await Storage.equiparItemJuego(juegoId, "skin", it.id, it.precio === 0) : await Storage.equiparCompartido(x.tipo, it.id);
      }
    } catch (e) { console.error(e); r = { ok: false, error: "No se pudo completar. Revisá tu conexión." }; }
    ocupado = false;
    if (!r.ok) mostrarToast(r.error || "No se pudo completar", "❌");
    else {
      if (x.clase === "acc") { prueba = null; Storage.publicarPerfil(); }
      comprar ? UISfx.coin() : UISfx.equip();
      mostrarToast(comprar ? `¡Compraste y equipaste ${it.nombre || it.texto}!` : `${it.nombre || it.texto || "Sin título"} equipado`, comprar ? "🎉" : "✅");
    }
    await actualizarPerfil();
    await renderizarTienda();
  }
  async function guardarLook(fn) {
    prueba = null;
    try { await Storage.actualizarUsuario(x => { x.accesorios = fn(x.accesorios || {}); }); }
    catch (e) { mostrarToast("No se pudo guardar. Revisá tu conexión.", "❌"); return false; }
    Storage.publicarPerfil();
    await actualizarPerfil();
    await renderizarTienda();
    return true;
  }
  async function restaurar() { if (await guardarLook(() => ({ ...ACCESORIOS_DEFAULT }))) mostrarToast("Accesorios restaurados", "✅"); }
  function calibrar(campo, valor) { return guardarLook(a => ({ ...ACCESORIOS_DEFAULT, ...a, [campo]: Number(valor) || 0 })); }

  // Quien pagó el mismo dado en dos juegos (antes de V28) recupera la segunda compra
  window.devolverRepetidos = () => Storage.devolverRepetidos().then(r => {
    if (!r.monedas) return;
    mostrarToast(`Te devolvimos ${r.monedas} VicioCoins: ${r.nombres.join(" y ")} ahora sirve en todos sus juegos y lo habías pagado más de una vez`, "🪙");
    return actualizarPerfil();
  }).catch(() => {});
  window.renderizarTienda = renderizarTienda;
})();
