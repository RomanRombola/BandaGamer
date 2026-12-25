// AltoVicio — registro del service worker y aviso de versión nueva (V22.1).
//
// Lo cargan index.html, pages/juego.html y pages/social.html (antes cada una registraba sw.js por su cuenta).
// sw.js sirve el shell desde la caché y baja lo nuevo por detrás: después de publicar, la página abierta
// sigue siendo la vieja. Cuando el service worker nuevo toma el control, se muestra un cartel con
// "Actualizar". No se recarga solo: cortaría una partida online o un chat a la mitad.
(function () {
  if (!("serviceWorker" in navigator)) return;
  const sw = new URL("../sw.js", (document.currentScript && document.currentScript.src) || location.href).href;
  let controlada = !!navigator.serviceWorker.controller;   // la primera instalación no es una "versión nueva"
  let registro = null, avisado = false, ultimoChequeo = Date.now();

  function aviso() {
    if (avisado || !document.body) return;
    avisado = true;
    const st = document.createElement("style");
    st.textContent = `
      .av-version { position: fixed; left: 16px; right: 16px; margin: 0 auto; top: max(10px, env(safe-area-inset-top));
        z-index: 99999; display: flex; align-items: center; gap: 8px; max-width: 440px; box-sizing: border-box;
        background: var(--color-surface-2, #1c2536); color: #fff; border: 1px solid rgba(255,102,0,.45); border-radius: 14px;
        padding: 6px 6px 6px 14px; box-shadow: 0 10px 25px rgba(0,0,0,.45);
        font: 700 13px/1.3 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; }
      .av-version span { flex: 1; min-width: 0; }
      .av-version button { min-height: 48px; border: 0; border-radius: 10px; cursor: pointer; font: inherit; }
      .av-version .av-version-ok { background: var(--color-primary, #ff6600); color: #fff; padding: 0 14px; font-family: 'Outfit', system-ui, sans-serif; font-weight: 800; }
      .av-version .av-version-x { min-width: 48px; background: transparent; color: rgba(255,255,255,.7); font-size: 18px; }`;
    document.head.appendChild(st);
    const c = document.createElement("div");
    c.className = "av-version";
    c.setAttribute("role", "status");
    c.innerHTML = '<span>Hay una versión nueva de AltoVicio</span>'
      + '<button type="button" class="av-version-ok">Actualizar</button>'
      + '<button type="button" class="av-version-x" aria-label="Ahora no">✕</button>';
    c.querySelector(".av-version-ok").addEventListener("click", () => location.reload());
    c.querySelector(".av-version-x").addEventListener("click", () => c.remove());
    document.body.appendChild(c);
  }

  navigator.serviceWorker.addEventListener("controllerchange", () => { if (controlada) aviso(); controlada = true; });

  addEventListener("load", () => {
    navigator.serviceWorker.register(sw).then(r => { registro = r; }).catch(() => {});
  });

  // V26.4: con todo ya cargado, el service worker guarda las portadas que falten para ver el catálogo sin conexión
  navigator.serviceWorker.ready.then(r => setTimeout(() => {
    const red = navigator.connection || {};
    if (navigator.onLine && !red.saveData && r.active) r.active.postMessage("portadas");
  }, 4000)).catch(() => {});

  // La app instalada puede quedar abierta días: al volver a ella se busca versión nueva (como mucho cada 30 min)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !registro || Date.now() - ultimoChequeo < 30 * 60 * 1000) return;
    ultimoChequeo = Date.now();
    registro.update().catch(() => {});
  });
})();
