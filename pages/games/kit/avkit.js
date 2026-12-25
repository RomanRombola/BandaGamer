    /**
     * =========================================================================
     * AVKIT V20 · bloque común de los juegos arcade de AltoVicio.
     * Fuente: pages/games/kit/avkit.js (+ avkit.css). Se copia igual dentro de cada juego con
     *   python3 pages/games/kit/inyectar-avkit.py
     * para que cada juego siga siendo UN solo archivo que funciona sin internet.
     * Antes de este bloque el juego declara `const AV_CONFIG = { gameId, temas, skins }`.
     *  · AltoVicioSDK: skins por variables CSS (?skin= y AV_EQUIP_SKIN), AV_MATCH_END con score, sonido.
     *  · AVJuego: barra superior, menú (1P Clásico / Duelo Ranked), fin de partida, duelo por puntaje
     *    (AV_SEND_SCORE / AV_REMOTE_SCORE), tienda de skins con bg-buy y bucle a 60 pasos por segundo.
     *  · AltoVicioGamepad: botones táctiles multitouch, arrastre relativo al dedo y toques sobre el lienzo.
     *  · avLienzo(canvas, W, H): canvas nítido que entra en cualquier pantalla, con coordenadas lógicas.
     * =========================================================================
     */
    const AltoVicioSDK = {
      gameId: AV_CONFIG.gameId,
      soundEnabled: true,
      themes: AV_CONFIG.temas,
      skinActual: null,

      applySkin(id) {
        if (!this.themes[id]) id = Object.keys(this.themes)[0];
        const raiz = document.documentElement.style;
        Object.values(this.themes).forEach(t => Object.keys(t).forEach(k => raiz.removeProperty(k)));
        Object.entries(this.themes[id]).forEach(([k, v]) => raiz.setProperty(k, v));
        this.skinActual = id;
        if (typeof AVJuego !== 'undefined') AVJuego._skinAplicada(id);
      },

      // score: el portal lo guarda en el ranking semanal de amigos (rankingSemanal: true en el catálogo)
      reportMatchEnd({ mode, playersCount, result, score }) {
        if (IS_PREVIEW) return;
        const payload = { gameId: this.gameId, mode, playersCount, result, timestamp: Date.now() };
        if (typeof score === 'number' && Number.isFinite(score)) payload.score = Math.max(0, Math.round(score));
        if (window.parent !== window) window.parent.postMessage({ type: 'AV_MATCH_END', payload }, '*');
        if (typeof window.onAltoVicioMatchEnd === 'function') window.onAltoVicioMatchEnd(payload);
      },

      beep() { /* lo reemplaza el sintetizador de abajo */ }
    };
    const URLQ = new URLSearchParams(location.search);
    const IS_PREVIEW = URLQ.get('preview') === '1';
    const EN_PORTAL = window.parent !== window;
    const ES_DESAFIO = EN_PORTAL && !IS_PREVIEW && URLQ.get('desafio') === '1';
    if (IS_PREVIEW) { AltoVicioSDK.soundEnabled = false; document.documentElement.classList.add('av-preview'); }
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

    const AVAudio = {
      ctx: null, master: null, ruido: null,
      init() {
        if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return this.ctx; }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        // Compresor suave: varios sonidos juntos no saturan el parlante del celular
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 4;
        this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
        this.master.connect(comp); comp.connect(this.ctx.destination);
        const n = this.ctx.sampleRate * 0.5;
        this.ruido = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
        const d = this.ruido.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        return this.ctx;
      },
      // Nota con envolvente (ataque corto, caída exponencial) y deslizamiento opcional
      tono({ f = 440, f2 = null, dur = 0.12, tipo = 'sine', vol = 0.2, t = 0, ataque = 0.005 }) {
        const c = this.ctx, t0 = c.currentTime + t;
        const o = c.createOscillator(), g = c.createGain();
        o.type = tipo; o.frequency.setValueAtTime(f, t0);
        if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(this.master);
        o.start(t0); o.stop(t0 + dur + 0.02);
      },
      // Golpe de ruido filtrado (madera, dados, impactos)
      golpe({ dur = 0.06, frec = 1800, q = 1, vol = 0.25, t = 0, tipo = 'bandpass' }) {
        const c = this.ctx, t0 = c.currentTime + t;
        const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = this.ruido; fl.type = tipo; fl.frequency.value = frec; fl.Q.value = q;
        g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        s.connect(fl); fl.connect(g); g.connect(this.master);
        s.start(t0, Math.random() * 0.3); s.stop(t0 + dur + 0.02);
      },
      play(nombre) {
        if (!this.init()) return;
        const T = (o) => this.tono(o), G = (o) => this.golpe(o);
        switch (nombre) {
          case 'drop':       // ficha que cae por la columna y golpea
            T({ f: 900, f2: 260, dur: 0.16, tipo: 'triangle', vol: 0.12 });
            G({ dur: 0.07, frec: 420, q: 2, vol: 0.35, t: 0.15, tipo: 'lowpass' });
            T({ f: 140, f2: 80, dur: 0.12, vol: 0.25, t: 0.15 });
            break;
          case 'dice': {     // dado que rebota: golpes cada vez más seguidos y suaves
            let t = 0, gap = 0.11, v = 0.32;
            for (let i = 0; i < 5; i++) { G({ dur: 0.035, frec: 2200 + Math.random() * 1200, q: 3, vol: v, t }); t += gap; gap *= 0.68; v *= 0.72; }
            break;
          }
          case 'step':       T({ f: 520 + Math.random() * 60, dur: 0.05, tipo: 'triangle', vol: 0.1 }); G({ dur: 0.02, frec: 3000, vol: 0.06 }); break;
          case 'six':        T({ f: 880, dur: 0.09, tipo: 'triangle', vol: 0.14 }); T({ f: 1320, dur: 0.14, tipo: 'triangle', vol: 0.12, t: 0.08 }); break;
          case 'capture':    // golpe + barrida hacia abajo
            G({ dur: 0.12, frec: 600, q: 0.8, vol: 0.4, tipo: 'lowpass' });
            T({ f: 520, f2: 110, dur: 0.32, tipo: 'square', vol: 0.08 });
            T({ f: 260, f2: 60, dur: 0.3, tipo: 'sine', vol: 0.22, t: 0.02 });
            break;
          case 'home':       [660, 880, 1100].forEach((f, i) => T({ f, dur: 0.16, tipo: 'triangle', vol: 0.13, t: i * 0.07 })); break;
          case 'select':     T({ f: 700, dur: 0.04, tipo: 'triangle', vol: 0.1 }); break;
          case 'turn':       T({ f: 587, dur: 0.12, tipo: 'sine', vol: 0.14 }); T({ f: 880, dur: 0.2, tipo: 'sine', vol: 0.12, t: 0.1 }); break;
          case 'score':      T({ f: 784, dur: 0.1, tipo: 'triangle', vol: 0.14 }); T({ f: 1175, dur: 0.18, tipo: 'triangle', vol: 0.12, t: 0.07 }); break;
          case 'zero':       T({ f: 330, f2: 220, dur: 0.22, tipo: 'sine', vol: 0.14 }); break;
          case 'big':        // jugada grande: fanfarria corta
            [523, 659, 784, 1047].forEach((f, i) => T({ f, dur: 0.2, tipo: 'square', vol: 0.06, t: i * 0.06 }));
            [523, 659, 784].forEach(f => T({ f: f * 2, dur: 0.5, tipo: 'triangle', vol: 0.07, t: 0.26 }));
            break;
          case 'win':        // acorde ascendente (Do mayor) que termina sostenido
            [523, 659, 784, 1047].forEach((f, i) => T({ f, dur: 0.22, tipo: 'triangle', vol: 0.16, t: i * 0.11 }));
            [523, 659, 784, 1047].forEach(f => T({ f, dur: 0.9, tipo: 'sine', vol: 0.09, t: 0.46, ataque: 0.03 }));
            break;
          case 'lose':       // derrota suave: dos notas menores que bajan, sin estridencia
            T({ f: 440, f2: 415, dur: 0.35, tipo: 'sine', vol: 0.12 });
            T({ f: 349, f2: 330, dur: 0.6, tipo: 'sine', vol: 0.11, t: 0.3, ataque: 0.03 });
            break;
          case 'draw':       T({ f: 523, dur: 0.25, tipo: 'sine', vol: 0.12 }); T({ f: 523, dur: 0.4, tipo: 'sine', vol: 0.1, t: 0.25 }); break;
          case 'card':       // carta que se desliza y cae sobre la mesa
            G({ dur: 0.09, frec: 3200, q: 0.7, vol: 0.18, tipo: 'highpass' });
            G({ dur: 0.04, frec: 900, q: 1.5, vol: 0.22, t: 0.08 });
            break;
          case 'deal':       G({ dur: 0.05, frec: 2600, q: 0.8, vol: 0.14, tipo: 'highpass' }); break;
          case 'shot':       // cañonazo
            G({ dur: 0.25, frec: 300, q: 0.7, vol: 0.45, tipo: 'lowpass' });
            T({ f: 160, f2: 50, dur: 0.3, vol: 0.25 });
            break;
          case 'splash':     G({ dur: 0.35, frec: 1400, q: 0.5, vol: 0.2, t: 0.05 }); T({ f: 900, f2: 300, dur: 0.18, vol: 0.05, t: 0.05 }); break;
          case 'explosion':
            G({ dur: 0.5, frec: 500, q: 0.4, vol: 0.5, tipo: 'lowpass' });
            T({ f: 120, f2: 35, dur: 0.5, tipo: 'sawtooth', vol: 0.1 });
            G({ dur: 0.2, frec: 2500, q: 0.6, vol: 0.15, t: 0.04 });
            break;
          case 'merge':      T({ f: 600, f2: 900, dur: 0.09, tipo: 'triangle', vol: 0.11 }); break;
          case 'slide':      G({ dur: 0.05, frec: 1600, q: 0.6, vol: 0.08 }); break;
          case 'tick':       T({ f: 1200, dur: 0.03, tipo: 'square', vol: 0.04 }); break;
          case 'spin':       T({ f: 380 + Math.random() * 300, dur: 0.035, tipo: 'triangle', vol: 0.08 }); break;
          case 'basta':      [784, 988, 1175].forEach((f, i) => T({ f, dur: 0.14, tipo: 'square', vol: 0.07, t: i * 0.05 })); G({ dur: 0.15, frec: 500, vol: 0.3, tipo: 'lowpass' }); break;
          case 'error':      T({ f: 200, f2: 150, dur: 0.12, tipo: 'square', vol: 0.06 }); break;
          default:           T({ f: 440, dur: 0.07, tipo: 'sine', vol: 0.1 });
        }
      }
    };
    // El navegador solo deja sonar después de un toque: se "despierta" el audio con el primero
    ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (AltoVicioSDK.soundEnabled) AVAudio.init(); }, { once: true, passive: true }));
    AltoVicioSDK.sfx = function (nombre) {
      if (!this.soundEnabled) return;
      try { AVAudio.play(nombre); } catch (_) {}
    };
    // Compatibilidad: beep(freq, dur) sigue existiendo, pero usa el mismo AudioContext
    AltoVicioSDK.beep = function (freq = 440, duration = 0.07) {
      if (!this.soundEnabled) return;
      try { if (AVAudio.init()) AVAudio.tono({ f: freq, dur: duration, tipo: 'triangle', vol: 0.12 }); } catch (_) {}
    };

    // V21: el juego le cuenta al portal los momentos de la partida (arranque y carteles): con eso arma la
    // barra de jugadores y el bot de Solo reacciona con emotes. avEmote(i) manda una de las 6 reacciones del visor.
    function avEvento(kind, datos) {
      try { if (IS_PREVIEW || window.parent === window) return; window.parent.postMessage(Object.assign({ type: 'AV_GAME_EVENT', kind }, datos || {}), '*'); } catch (e) {}
    }
    function avEmote(i) { if (window.parent !== window) window.parent.postMessage({ type: 'AV_SEND_EMOTE', e: i | 0 }, '*'); }
    // Ranked sin rival a los 6 s: duelo contra un puntaje simulado (o el modo vs IA si el juego tiene su propio Ranked)
    function avContraBot(d) {
      const nombre = String((d && d.bot && d.bot.name) || 'Bot').slice(0, 24);
      if (AVJuego.cfg && AVJuego.cfg.empezarRanked) return AVJuego.empezar(AVJuego.cfg.modoBot || 'solo');
      AVRoom.seat = 0; AVRoom.n = 2; AVRoom.names = ['Vos', nombre];
      AVJuego._cuentaRegresiva(() => AVJuego._arrancar('ranked', avRandom((Math.random() * 4294967296) >>> 0)));
    }
    // Banner de turno (Pass & Play): aparece arriba del tablero y se va solo
    function avBanner(texto, color) {
      avEvento('banner', { text: String(texto).slice(0, 60) });
      if (typeof IS_PREVIEW !== 'undefined' && IS_PREVIEW) return;
      let b = document.getElementById('avTurnBanner');
      if (!b) {
        b = document.createElement('div');
        b.id = 'avTurnBanner';
        b.innerHTML = '<i></i><span></span>';
        document.body.appendChild(b);
      }
      b.querySelector('span').textContent = texto;
      b.style.setProperty('--banner-color', color || 'var(--accent, #38bdf8)');
      b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    }
    // Confeti de victoria
    function avConfeti(n = 60) {
      if (typeof IS_PREVIEW !== 'undefined' && IS_PREVIEW) return;
      const colores = ['#facc15', '#38bdf8', '#f472b6', '#34d399', '#fb923c', '#ffffff'];
      for (let i = 0; i < n; i++) {
        const c = document.createElement('i');
        c.className = 'av-confeti';
        c.style.left = (Math.random() * 100) + 'vw';
        c.style.background = colores[i % colores.length];
        c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
        c.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
        c.style.animationDelay = (Math.random() * 0.35) + 's';
        c.style.animationDuration = (1.1 + Math.random() * 0.8) + 's';
        document.body.appendChild(c);
        setTimeout(() => c.remove(), 2600);
      }
    }
    // Resultado: sonido + confeti + vibración según cómo terminó
    function avFinal(resultado) {
      if (typeof IS_PREVIEW !== 'undefined' && IS_PREVIEW) return;
      AltoVicioSDK.sfx(resultado === 'win' ? 'win' : resultado === 'draw' ? 'draw' : 'lose');
      if (resultado === 'win') { avConfeti(); if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 90]); }
    }


    // Partículas en un punto (un elemento o {x, y} en pantalla)
    function avBurst(ref, colores, n = 16) {
      if (IS_PREVIEW || !ref) return;
      let x, y;
      if (ref.getBoundingClientRect) { const r = ref.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
      else { x = ref.x; y = ref.y; }
      colores = colores || ['#facc15', '#38bdf8', '#ffffff'];
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i');
        const ang = Math.random() * Math.PI * 2, dist = 30 + Math.random() * 60;
        p.className = 'av-chispa';
        p.style.left = x + 'px'; p.style.top = y + 'px';
        p.style.background = colores[i % colores.length];
        p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
        p.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 700);
      }
    }
    // Cartel grande que aparece y se va ("¡BASTA!", "¡2048!", "+4")
    function avCartel(texto, color) {
      avEvento('cartel', { text: String(texto).slice(0, 60) });
      if (IS_PREVIEW) return;
      const c = document.createElement('div');
      c.className = 'av-cartel'; c.textContent = texto;
      c.style.setProperty('--cartel-color', color || '#facc15');
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 1300);
    }
    let _avToastT = null;
    function avToast(texto) {
      let t = document.getElementById('avToast');
      if (!t) { t = document.createElement('div'); t.id = 'avToast'; document.body.appendChild(t); }
      t.textContent = texto; t.classList.add('show');
      clearTimeout(_avToastT); _avToastT = setTimeout(() => t.classList.remove('show'), 2800);
    }

    // Sala Ranked: el portal arma /rooms/{roomId} y reenvía las jugadas (AV_SEND_* → AV_REMOTE_*)
    const AVRoom = {
      seat: 0, n: 2, names: null, seed: 0, activo: false, onReady: null, handlers: {}, onPeer: null,
      casual: false,   // V23: Online Casual (otra cola, no cambia el Elo) o Ranked (Elo y ligas)
      on(tipo, fn) { this.handlers[tipo] = fn; return this; },
      send(tipo, datos) { if (EN_PORTAL && this.activo) window.parent.postMessage(Object.assign({ type: tipo }, datos), '*'); },
      buscar(playersCount, onReady) {
        if (!EN_PORTAL) { avToast('El Ranked se juega desde AltoVicio con internet. Probá Solo o Mismo Celu.'); return; }
        this.onReady = onReady; this.activo = false;
        this._espera(true, 'Buscando rival…');
        window.parent.postMessage({ type: 'AV_FIND_MATCH', gameId: AltoVicioSDK.gameId, playersCount, casual: this.casual === true }, '*');
      },
      cancelar() {
        this._espera(false); this.onReady = null; this.activo = false;
        if (EN_PORTAL) window.parent.postMessage({ type: 'AV_CANCEL_MATCH' }, '*');
      },
      salir() { if (this.activo || this.onReady) this.cancelar(); },
      nombre(seat) { return (this.names && this.names[seat]) || ('Rival ' + seat); },
      _espera(mostrar, texto) {
        let o = document.getElementById('avWait');
        if (!o) {
          o = document.createElement('div'); o.id = 'avWait';
          o.innerHTML = '<div class="av-wait-box"><div class="av-wait-spin"></div><b id="avWaitTit">Ranked</b><p id="avWaitText"></p><button type="button" id="avWaitCancel">Cancelar</button></div>';
          document.body.appendChild(o);
          o.querySelector('#avWaitCancel').onclick = () => this.cancelar();
        }
        if (texto != null) o.querySelector('#avWaitText').textContent = texto;
        o.querySelector('#avWaitTit').textContent = this.casual ? 'Online Casual' : 'Ranked';
        o.classList.toggle('show', !!mostrar);
      },
      init() {
        window.addEventListener('message', (e) => {
          const d = e.data;
          if (!d || typeof d !== 'object' || e.source !== window.parent || typeof d.type !== 'string') return;
          if (d.type === 'AV_ROOM_READY' && this.onReady) {
            this.seat = Number(d.seat) || 0; this.n = Number(d.playersCount) || 2; this.seed = Number(d.seed) >>> 0;
            this.names = Array.isArray(d.names) ? d.names.map(x => String(x).slice(0, 24)) : null;
            this.activo = true; this.bot = false; this._espera(false);
            const cb = this.onReady; this.onReady = null; cb();
          } else if (d.type === 'AV_MATCH_BOT' && this.onReady) {
            // V21: nadie entró al Ranked en 6 s → partida contra la IA del juego (el portal la paga como Solo)
            this._espera(false); this.onReady = null; this.activo = false; this.bot = true;
            avContraBot(d);
          } else if (d.type === 'AV_MATCH_ERROR') {
            this._espera(false); this.onReady = null; this.activo = false;
            avToast(String(d.message || 'No se pudo entrar al Ranked'));
          } else if (d.type === 'AV_MATCH_STATUS') {
            this._espera(true, String(d.text || ''));
          } else if (d.type === 'AV_PEER_STATUS') {
            if (this.activo && this.onPeer) this.onPeer(Number(d.seat) || 0, !!d.online, !!d.left);
          } else if (d.type.startsWith('AV_REMOTE_') && this.activo && this.handlers[d.type]) {
            this.handlers[d.type](d);
          }
        });
      }
    };
    AVRoom.init();
    // Generador con semilla (el mismo en todos los celulares de la sala)
    function avRandom(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    // ── Sonidos arcade (V20) ─────────────────────────────────────────────────
    (function () {
      const base = AVAudio.play.bind(AVAudio);
      AVAudio.play = function (nombre, extra) {
        if (!this.init()) return;
        const T = (o) => this.tono(o), G = (o) => this.golpe(o);
        switch (nombre) {
          case 'jump':    T({ f: 330, f2: 760, dur: 0.14, tipo: 'square', vol: 0.06 }); break;
          case 'laser':   T({ f: 1500, f2: 420, dur: 0.09, tipo: 'square', vol: 0.035 }); break;
          case 'hit':     G({ dur: 0.06, frec: 1300, q: 1.2, vol: 0.22 }); T({ f: 300, f2: 120, dur: 0.08, tipo: 'square', vol: 0.05 }); break;
          case 'hurt':    T({ f: 240, f2: 90, dur: 0.25, tipo: 'sawtooth', vol: 0.09 }); G({ dur: 0.12, frec: 700, vol: 0.2, tipo: 'lowpass' }); break;
          case 'coin':    T({ f: 988, dur: 0.06, tipo: 'square', vol: 0.05 }); T({ f: 1319, dur: 0.14, tipo: 'square', vol: 0.05, t: 0.06 }); break;
          case 'power':   [523, 659, 784, 1047, 1319].forEach((f, i) => T({ f, dur: 0.08, tipo: 'square', vol: 0.045, t: i * 0.045 })); break;
          case 'dash':    G({ dur: 0.18, frec: 2400, q: 0.5, vol: 0.18, tipo: 'highpass' }); T({ f: 200, f2: 600, dur: 0.15, tipo: 'sawtooth', vol: 0.04 }); break;
          case 'hack':    T({ f: 1800 + Math.random() * 800, dur: 0.025, tipo: 'square', vol: 0.03 }); break;
          case 'alarm':   T({ f: 880, f2: 660, dur: 0.22, tipo: 'square', vol: 0.05 }); T({ f: 880, f2: 660, dur: 0.22, tipo: 'square', vol: 0.05, t: 0.25 }); break;
          case 'shield':  T({ f: 400, f2: 900, dur: 0.25, tipo: 'sine', vol: 0.12 }); G({ dur: 0.2, frec: 3000, q: 4, vol: 0.06 }); break;
          case 'special': [262, 330, 392, 523].forEach((f, i) => T({ f, f2: f * 1.5, dur: 0.16, tipo: 'sawtooth', vol: 0.05, t: i * 0.06 })); G({ dur: 0.4, frec: 400, vol: 0.35, tipo: 'lowpass', t: 0.24 }); break;
          case 'nitro':   G({ dur: 0.5, frec: 900, q: 0.4, vol: 0.2, tipo: 'bandpass' }); T({ f: 120, f2: 380, dur: 0.45, tipo: 'sawtooth', vol: 0.05 }); break;
          case 'brake':   G({ dur: 0.25, frec: 4200, q: 6, vol: 0.06 }); break;
          case 'count':   T({ f: 660, dur: 0.12, tipo: 'square', vol: 0.06 }); break;
          case 'go':      T({ f: 1320, dur: 0.3, tipo: 'square', vol: 0.06 }); break;
          case 'kick':    T({ f: 150, f2: 45, dur: 0.18, tipo: 'sine', vol: 0.28 }); break;
          case 'hat':     G({ dur: 0.03, frec: 8000, q: 0.8, vol: 0.05, tipo: 'highpass' }); break;
          case 'bass':    T({ f: extra || 110, dur: 0.2, tipo: 'triangle', vol: 0.12 }); break;
          case 'miss':    T({ f: 180, f2: 140, dur: 0.07, tipo: 'square', vol: 0.03 }); break;
          case 'note': {  // nota musical del ritmo: extra = frecuencia
            const f = extra || 440;
            T({ f, dur: 0.16, tipo: 'square', vol: 0.045 }); T({ f: f * 2, dur: 0.08, tipo: 'triangle', vol: 0.03 });
            break;
          }
          default: base(nombre);
        }
      };
      AltoVicioSDK.sfx = function (nombre, extra) {
        if (!this.soundEnabled) return;
        try { AVAudio.play(nombre, extra); } catch (_) {}
      };
    })();

    // Vibración corta (se apaga con el sonido y en la vista previa)
    function avVibrar(patron) {
      if (IS_PREVIEW || !AltoVicioSDK.soundEnabled || !navigator.vibrate) return;
      try { navigator.vibrate(patron); } catch (_) {}
    }

    // ── Lienzo: tamaño lógico fijo (W×H), escalado a la pantalla y nítido en pantallas retina ──
    function avLienzo(canvas, W, H) {
      const ctx = canvas.getContext('2d');
      const caja = canvas.parentElement;
      const L = { canvas, ctx, W, H, escala: 1 };
      function ajustar() {
        const r = caja.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const esc = Math.min(r.width / W, r.height / H);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.style.width = Math.floor(W * esc) + 'px';
        canvas.style.height = Math.floor(H * esc) + 'px';
        canvas.width = Math.round(W * esc * dpr);
        canvas.height = Math.round(H * esc * dpr);
        ctx.setTransform(esc * dpr, 0, 0, esc * dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
        L.escala = esc;
        if (L.alAjustar) L.alAjustar();
      }
      if (window.ResizeObserver) new ResizeObserver(ajustar).observe(caja);
      window.addEventListener('resize', ajustar);
      ajustar();
      // De pantalla (clientX/Y) a coordenadas del juego, en cualquier resolución
      L.punto = (cx, cy) => {
        const r = canvas.getBoundingClientRect();
        return { x: (cx - r.left) * W / r.width, y: (cy - r.top) * H / r.height };
      };
      L.ajustar = ajustar;
      return L;
    }

    // ── AltoVicioGamepad: controles táctiles ─────────────────────────────────
    const AltoVicioGamepad = {
      estado: {}, _pulsos: {}, _alPresionar: null,
      presionado(id) { return !!this.estado[id]; },
      // true una sola vez por cada toque (saltar, disparar, cambiar de arma)
      pulso(id) { const v = !!this._pulsos[id]; this._pulsos[id] = false; return v; },
      reset() { this.estado = {}; this._pulsos = {}; document.querySelectorAll('.avgp-btn.on').forEach(b => b.classList.remove('on')); },
      _set(id, v) {
        if (v && !this.estado[id]) { this._pulsos[id] = true; avVibrar(8); if (this._alPresionar) this._alPresionar(id); }
        this.estado[id] = v;
      },
      // Botonera abajo de la pantalla (no tapa el juego). grupos: [{lado:'izq'|'der'|'centro', botones:[{id, txt, clase}]}]
      // Varios dedos a la vez; se puede deslizar el dedo de un botón al otro (cruceta).
      botonera(el, grupos) {
        el.classList.add('avgp');
        el.innerHTML = grupos.map(g => `<div class="avgp-grupo avgp-${g.lado}">${g.botones.map(b =>
          `<div class="avgp-btn ${b.clase || ''}" data-gp="${b.id}"><span>${b.txt}</span>${b.sub ? `<small>${b.sub}</small>` : ''}</div>`).join('')}</div>`).join('');
        const dedos = new Map();   // pointerId → id del botón
        const pintar = () => {
          const activos = new Set(dedos.values());
          el.querySelectorAll('.avgp-btn').forEach(b => b.classList.toggle('on', activos.has(b.dataset.gp)));
        };
        const bajo = (x, y) => { const t = document.elementFromPoint(x, y); const b = t && t.closest && t.closest('.avgp-btn'); return b && el.contains(b) ? b.dataset.gp : null; };
        const recalcular = () => {
          const activos = new Set(dedos.values());
          el.querySelectorAll('.avgp-btn').forEach(b => this._set(b.dataset.gp, activos.has(b.dataset.gp)));
          pintar();
        };
        el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} dedos.set(e.pointerId, bajo(e.clientX, e.clientY)); recalcular(); });
        el.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId)) return; const id = bajo(e.clientX, e.clientY); if (id !== dedos.get(e.pointerId)) { dedos.set(e.pointerId, id); recalcular(); } });
        const fin = e => { if (dedos.delete(e.pointerId)) recalcular(); };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, fin));
        el.addEventListener('contextmenu', e => e.preventDefault());
        return el;
      },
      // Teclado de la compu: {ArrowLeft: 'izq', ' ': 'saltar'}
      teclado(mapa) {
        const k = e => mapa[e.key] || mapa[e.key.toLowerCase()];
        window.addEventListener('keydown', e => { const id = k(e); if (id) { e.preventDefault(); if (!e.repeat) this._set(id, true); } });
        window.addEventListener('keyup', e => { const id = k(e); if (id) this._set(id, false); });
      },
      // Arrastre relativo: el objeto se mueve lo mismo que el dedo (×sens) desde donde estaba,
      // así el dedo nunca tapa la nave. Sirve tocar en cualquier parte de la zona.
      arrastre(el, lienzo, { pos, mover, sens = 1.35, alTocar, soltar }) {
        let id = null, ini = null, obj = null, t0 = 0, recorrido = 0;
        el.style.touchAction = 'none';
        el.addEventListener('pointerdown', e => {
          if (id !== null) return;
          id = e.pointerId; t0 = performance.now(); recorrido = 0;
          ini = lienzo.punto(e.clientX, e.clientY); obj = Object.assign({}, pos());
          try { el.setPointerCapture(id); } catch (_) {}
        });
        el.addEventListener('pointermove', e => {
          if (e.pointerId !== id) return;
          const p = lienzo.punto(e.clientX, e.clientY);
          recorrido = Math.max(recorrido, Math.hypot(p.x - ini.x, p.y - ini.y));
          mover(obj.x + (p.x - ini.x) * sens, obj.y + (p.y - ini.y) * sens);
        });
        const fin = e => {
          if (e.pointerId !== id) return;
          id = null;
          if (soltar) soltar();
          // Toque corto y quieto: acción extra (embestida, bomba…)
          if (alTocar && performance.now() - t0 < 220 && recorrido < 8) alTocar();
        };
        ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, fin));
      },
      // Toques directos sobre el lienzo en coordenadas del juego (multitouch)
      toques(el, lienzo, { abajo, mover, arriba }) {
        el.style.touchAction = 'none';
        el.addEventListener('pointerdown', e => { e.preventDefault(); const p = lienzo.punto(e.clientX, e.clientY); if (abajo) abajo(p.x, p.y, e.pointerId); });
        if (mover) el.addEventListener('pointermove', e => { const p = lienzo.punto(e.clientX, e.clientY); mover(p.x, p.y, e.pointerId); });
        ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, e => { if (arriba) arriba(e.pointerId); }));
      }
    };

    // ── AVJuego: marco común (menú, duelo Ranked, fin, tienda, bucle) ────────────
    const AVJuego = {
      cfg: null, modo: null, corriendo: false, _bucle: null, _items: [], _monedas: null,
      duelo: null,

      iniciar(cfg) {
        this.cfg = Object.assign({ modos: null, duelo: { segundos: 120 } }, cfg);
        this._armarDOM();
        AltoVicioSDK.applySkin(this._skinInicial());
        // Cosméticos desde el portal (vista previa del panel "Personalizar")
        window.addEventListener('message', e => {
          const d = e.data;
          if (!d || typeof d !== 'object' || e.source !== window.parent) return;
          if (d.type === 'AV_EQUIP_SKIN') AltoVicioSDK.applySkin(d.skinId);
          else if (d.type === 'bg-hello-ack') { this._items = Array.isArray(d.items) ? d.items : []; this._monedas = d.coins; this._validarSkin(); }
          else if (d.type === 'bg-buy-result') this._compra(d);
        });
        if (EN_PORTAL) window.parent.postMessage({ type: 'bg-hello' }, '*');
        AVRoom.on('AV_REMOTE_SCORE', d => this._scoreRival(d));
        AVRoom.onPeer = (seat, online, left) => this._peer(seat, online, left);
        if (IS_PREVIEW) this.empezar('preview');
        else if (ES_DESAFIO) this.empezar('ranked');
        else if (EN_PORTAL && /^(casual|ranked)$/.test(URLQ.get('modo'))) this.empezar(URLQ.get('modo'));   // V27: elegido en la ficha del juego
        else this.menu();
      },

      _armarDOM() {
        const c = this.cfg;
        const top = document.createElement('header');
        top.className = 'top-bar av-top';
        top.innerHTML = `<button class="av-tb" id="avSalir">← Salir</button>
          <div class="av-titulo"><b>${c.titulo}</b><span id="avChip"></span></div>
          <button class="av-tb" id="avSonido" aria-label="Sonido">🔊</button>`;
        // V23: adentro del visor el nombre ya está arriba (o la barra de jugadores): no se repite
        if (EN_PORTAL) top.classList.add('av-en-portal');
        document.body.prepend(top);
        const modos = c.modos || [
          { id: 'solo', icono: '🕹️', titulo: '1P Clásico', desc: c.metaTexto ? 'Meta: ' + c.metaTexto : 'Superá tu récord' },
          { id: 'ranked', icono: '🏆', titulo: 'Duelo Ranked', desc: `Elo y ligas · misma partida para los dos · ${Math.round(c.duelo.segundos / 60 * 10) / 10} min` },
          { id: 'casual', icono: '🌐', titulo: 'Duelo Casual', desc: 'Rival al azar · no cambia tu Elo · récord semanal' }
        ];
        const menu = document.createElement('div');
        menu.id = 'avMenu'; menu.className = 'av-capa';
        menu.innerHTML = `<div class="av-card">
            <div class="av-logo">${c.icono || '🎮'}</div>
            <h1>${c.titulo}</h1>
            <p class="av-sub">${c.subtitulo || ''}</p>
            <p class="av-record">Tu récord: <b id="avMejor">0</b></p>
            ${modos.map(m => `<button class="av-modo ${m.id === 'ranked' ? 'rk' : ''}" data-modo="${m.id}"><i>${m.icono}</i><div><strong>${m.titulo}</strong><span>${m.desc}</span></div></button>`).join('')}
            <div class="av-fila">
              <button class="av-sec" id="avBtnSkins">🎨 Skins</button>
              <button class="av-sec" id="avBtnAyuda">❔ Cómo se juega</button>
            </div>
            <p class="av-ayuda" id="avAyuda" hidden>${c.ayuda || ''}</p>
          </div>`;
        document.body.appendChild(menu);
        const fin = document.createElement('div');
        fin.id = 'avFin'; fin.className = 'av-capa';
        fin.innerHTML = `<div class="av-card av-fin">
            <div class="av-fin-spin" id="avFinSpin" hidden></div>
            <h2 id="avFinTit"></h2>
            <div class="av-fin-pts" id="avFinPts"></div>
            <p id="avFinDesc"></p>
            <button class="av-prim" id="avOtra">Jugar de nuevo</button>
            <button class="av-sec" id="avAlMenu">Cambiar modo</button>
          </div>`;
        document.body.appendChild(fin);
        const sk = document.createElement('div');
        sk.id = 'avSkins'; sk.className = 'av-capa';
        sk.innerHTML = `<div class="av-card"><h2>🎨 Skins</h2><p class="av-sub" id="avSkinsSub">Tocá una para probarla.</p><div class="av-skins" id="avSkinsLista"></div><button class="av-prim" id="avSkinsListo">Listo</button></div>`;
        document.body.appendChild(sk);

        menu.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => { AltoVicioSDK.sfx('select'); this.empezar(b.dataset.modo); });
        document.getElementById('avBtnAyuda').onclick = () => { const a = document.getElementById('avAyuda'); a.hidden = !a.hidden; };
        document.getElementById('avBtnSkins').onclick = () => this._abrirSkins();
        document.getElementById('avSkinsListo').onclick = () => this._cerrarSkins();
        document.getElementById('avOtra').onclick = () => this.empezar(this.modo === 'preview' ? 'solo' : (this.modo === 'ranked' && AVRoom.casual ? 'casual' : this.modo));
        document.getElementById('avAlMenu').onclick = () => this.menu();
        document.getElementById('avSalir').onclick = () => this.salir();
        document.getElementById('avSonido').onclick = e => {
          AltoVicioSDK.soundEnabled = !AltoVicioSDK.soundEnabled;
          e.currentTarget.textContent = AltoVicioSDK.soundEnabled ? '🔊' : '🔇';
          if (this.cfg.alSonido) this.cfg.alSonido(AltoVicioSDK.soundEnabled);
        };
      },

      _capa(id) { ['avMenu', 'avFin', 'avSkins'].forEach(x => document.getElementById(x).classList.toggle('show', x === id)); },
      mejor() { try { return Number(localStorage.getItem('av_best_' + AV_CONFIG.gameId)) || 0; } catch (_) { return 0; } },
      _guardarMejor(n) { try { if (n > this.mejor()) localStorage.setItem('av_best_' + AV_CONFIG.gameId, String(n)); } catch (_) {} },

      menu() {
        this._parar(); this._pararDuelo();
        AVRoom.salir();
        this.modo = null;
        document.getElementById('avMejor').textContent = this.mejor().toLocaleString('es-AR');
        this._chip('');
        this._capa('avMenu');
        if (this.cfg.alMenu) this.cfg.alMenu();
      },

      salir() {
        if (this.corriendo && this.modo !== 'preview' && !confirm('¿Abandonar la partida?')) return;
        this._parar(); this._pararDuelo();
        if (EN_PORTAL) window.parent.postMessage({ type: 'AV_EXIT_GAME' }, '*');
        else this.menu();
      },

      empezar(modo) {
        // V23: 'casual' es el mismo duelo online, por la cola casual (el portal no toca el Elo)
        if ((modo === 'ranked' || modo === 'casual') && !IS_PREVIEW) {
          AVRoom.casual = modo === 'casual'; modo = 'ranked';
          if (this.cfg.empezarRanked) { this.modo = 'ranked'; return this.cfg.empezarRanked(); }   // juego con su propio Ranked (el menú queda hasta que aparece el rival)
          AVRoom.buscar(2, () => { this._rivalSeFue = false; this._enCuenta = true; this._cuentaRegresiva(() => { this._enCuenta = false; this._arrancar('ranked', avRandom(AVRoom.seed || 1)); if (this._rivalSeFue) this._peer(1 - AVRoom.seat, false, true); }); });
          return;
        }
        if (this.cfg.empezarModo && this.cfg.empezarModo(modo) === true) { this._capa(null); this.modo = modo; return; }
        this._arrancar(modo, modo === 'preview' ? Math.random : avRandom((Math.random() * 4294967296) >>> 0));
      },

      _cuentaRegresiva(listo) {
        this._capa(null);
        let n = 3;
        const paso = () => {
          if (n > 0) { avCartel(String(n), '#38bdf8'); AltoVicioSDK.sfx('count'); n--; setTimeout(paso, 700); }
          else { avCartel('¡YA!', '#22c55e'); AltoVicioSDK.sfx('go'); listo(); }
        };
        paso();
      },

      _arrancar(modo, rnd) {
        this._parar(); this._pararDuelo();
        this.modo = modo;
        this.corriendo = true;
        this._puntos = 0;
        this._capa(null);
        AltoVicioGamepad.reset();
        if (modo === 'ranked') {
          this.duelo = { rival: 0, rivalDone: false, yoDone: false, rivalSeFue: false, t0: performance.now(), envio: 0, envioT: null, esperaT: null, cerrado: false };
          this._relojDuelo();
          if (AVRoom.bot) this._botDuelo();
        } else this.duelo = null;
        avEvento('start', { mode: modo === 'ia' ? 'solo' : modo });
        this.cfg.empezar(modo, rnd);
      },

      // Bucle fijo de 60 pasos por segundo (igual en celulares de 60 y de 120 Hz)
      bucle(actualizar, dibujar) {
        const paso = 1000 / 60;
        let ant = performance.now(), acum = 0, vivo = true;
        const cuadro = (t) => {
          if (!vivo) return;
          acum += Math.min(250, t - ant); ant = t;
          let n = 0;
          while (acum >= paso && n < 5) { if (this.corriendo) actualizar(); acum -= paso; n++; }
          if (n === 5) acum = 0;
          dibujar();
          requestAnimationFrame(cuadro);
        };
        requestAnimationFrame(cuadro);
        this._bucle = { parar() { vivo = false; } };
      },

      // Frena el juego (bucle y sonidos). El duelo sigue esperando al rival si hace falta.
      _parar() {
        this.corriendo = false;
        if (this._bucle) { this._bucle.parar(); this._bucle = null; }
        if (this.cfg && this.cfg.detener) this.cfg.detener();
      },
      _pararDuelo() {
        const d = this.duelo;
        if (!d) return;
        d.cerrado = true;
        clearInterval(d.reloj); clearInterval(d.botT); clearTimeout(d.envioT); clearTimeout(d.esperaT);
      },
      // V21: rival simulado (bot del Ranked). Toma tu ritmo de puntos y le suma o resta hasta un 18%:
      // a veces gana, a veces pierde. Si terminás antes, completa su tiempo de golpe (como haría un rival real).
      _botDuelo() {
        const d = this.duelo, total = this.cfg.duelo.segundos, f = 0.82 + Math.random() * 0.36;
        let ritmo = 0, fin = 0;
        d.botT = setInterval(() => {
          if (d.cerrado) return clearInterval(d.botT);
          const t = (performance.now() - d.t0) / 1000;
          if (!d.yoDone && t > 2) ritmo = ritmo ? ritmo * 0.7 + (this._puntos / t) * 0.3 : this._puntos / t;
          const proy = Math.round(Math.max(ritmo, 0.5) * f * Math.min(t, total) * (0.96 + Math.random() * 0.08));
          if (d.yoDone && !fin) fin = performance.now() + 1500 + Math.random() * 1500;
          const listo = t >= total || (fin && performance.now() >= fin);
          const score = listo && d.yoDone ? Math.round(Math.max(ritmo, 0.5) * f * total) : proy;
          this._scoreRival({ seat: AVRoom.seat === 0 ? 1 : 0, score, done: !!listo });
          if (listo) clearInterval(d.botT);
        }, 1000);
      },

      _chip(html) { document.getElementById('avChip').innerHTML = html; },

      // ── Duelo por puntaje: mismo mundo (semilla de la sala) y mismo tiempo para los dos ──
      _relojDuelo() {
        const d = this.duelo, total = this.cfg.duelo.segundos;
        const pintar = () => {
          const resta = Math.max(0, Math.ceil(total - (performance.now() - d.t0) / 1000));
          this._chip(`<em class="${resta <= 10 ? 'urg' : ''}">⏱ ${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}</em><em class="rv">${esc(AVRoom.nombre(1 - AVRoom.seat))}: ${d.rival.toLocaleString('es-AR')}</em>`);
          if (resta <= 0 && this.corriendo) { this._parar(); this.termino({ score: this._puntos, motivo: 'tiempo' }); }
        };
        d.pintar = pintar;
        pintar();
        d.reloj = setInterval(pintar, 500);
      },
      puntos(n) {
        this._puntos = Math.max(0, Math.floor(n));
        const d = this.duelo;
        if (this.modo !== 'ranked' || !d || d.yoDone) return;
        const ahora = Date.now();
        if (ahora - d.envio > 1500) { d.envio = ahora; AVRoom.send('AV_SEND_SCORE', { score: this._puntos, done: false }); }
        else if (!d.envioT) d.envioT = setTimeout(() => { d.envioT = null; d.envio = Date.now(); if (!d.yoDone) AVRoom.send('AV_SEND_SCORE', { score: this._puntos, done: false }); }, 1500);
      },
      _scoreRival(m) {
        const d = this.duelo;
        if (this.modo !== 'ranked' || !d || d.cerrado || m.seat === AVRoom.seat) return;
        d.rival = Math.max(d.rival, Math.floor(Number(m.score) || 0));
        if (m.done && !d.rivalDone) { d.rivalDone = true; if (!d.yoDone) avToast(`${AVRoom.nombre(1 - AVRoom.seat)} terminó con ${d.rival.toLocaleString('es-AR')} puntos`); }
        if (d.pintar && !d.yoDone) d.pintar();
        this._esperaRival();
        if (d.yoDone && d.rivalDone) this._cerrarDuelo();
      },
      _peer(seat, online, left) {
        // V26.2: se fue durante la cuenta regresiva (el duelo todavía no existe): se cierra apenas arranca
        if (left && this._enCuenta && seat !== AVRoom.seat) { this._rivalSeFue = true; return; }
        const d = this.duelo;
        if (this.modo !== 'ranked' || !d || d.cerrado || seat === AVRoom.seat) return;
        if (left) { d.rivalSeFue = true; if (!d.yoDone) { this._parar(); d.yoDone = true; AVRoom.send('AV_SEND_SCORE', { score: this._puntos, done: true }); } this._cerrarDuelo(); }
        else if (!online) avToast('Tu rival perdió la conexión…');
      },

      // El juego avisa que la partida terminó (murió, se acabó la canción, etc.)
      // { score, gano (solo: llegó a la meta), detalle }
      termino({ score, gano = false, detalle = '', motivo = '' }) {
        if (this.modo === null) return;
        score = Math.max(0, Math.floor(score || 0));
        this._puntos = score;
        const yaParado = !this.corriendo;
        this.corriendo = false;
        if (!yaParado) setTimeout(() => this._parar(), 0);
        if (this.modo === 'preview') { setTimeout(() => { if (this.modo === 'preview') this._arrancar('preview', Math.random); }, 1500); return; }
        const nuevoRecord = score > this.mejor();
        this._guardarMejor(score);
        if (this.modo === 'ranked') {
          const d = this.duelo;
          if (!d || d.yoDone) return;
          d.yoDone = true; d.detalle = detalle;
          clearTimeout(d.envioT);
          AVRoom.send('AV_SEND_SCORE', { score, done: true });
          if (motivo !== 'tiempo') avCartel('¡FIN!', '#f472b6');
          if (d.rivalDone || d.rivalSeFue) return this._cerrarDuelo();
          this._esperaRival(true);
          // Si el rival no termina (se colgó), cuenta su último puntaje
          const resta = Math.max(0, this.cfg.duelo.segundos - (performance.now() - d.t0) / 1000);
          d.esperaT = setTimeout(() => this._cerrarDuelo(true), (resta + 20) * 1000);
          return;
        }
        const result = gano ? 'win' : 'loss';
        this._mostrarFin({
          tit: gano ? '¡Meta cumplida!' : (nuevoRecord ? '¡Nuevo récord!' : 'Fin de la partida'),
          pts: score, desc: (detalle ? detalle + ' · ' : '') + (this.cfg.metaTexto ? (gano ? 'Llegaste a la meta: ' : 'Meta: ') + this.cfg.metaTexto : ''),
          result: nuevoRecord && !gano ? 'record' : result
        });
        avFinal(gano || nuevoRecord ? 'win' : 'loss');
        AltoVicioSDK.reportMatchEnd({ mode: 'solo', playersCount: 1, result, score });
      },

      _esperaRival(mostrar) {
        const d = this.duelo;
        if (!d || !d.yoDone || d.cerrado) return;
        if (mostrar) {
          document.getElementById('avFinSpin').hidden = false;
          document.getElementById('avFinTit').textContent = 'Esperando a tu rival…';
          document.getElementById('avOtra').hidden = true;
          document.getElementById('avAlMenu').hidden = true;
          this._capa('avFin');
        }
        document.getElementById('avFinPts').textContent = this._puntos.toLocaleString('es-AR');
        document.getElementById('avFinDesc').textContent = `${AVRoom.nombre(1 - AVRoom.seat)} va ${d.rival.toLocaleString('es-AR')} puntos`;
      },

      _cerrarDuelo(porTiempo) {
        const d = this.duelo;
        if (!d || d.cerrado) return;
        this._pararDuelo();
        const yo = this._puntos, nom = AVRoom.nombre(1 - AVRoom.seat);
        const result = d.rivalSeFue ? 'win' : yo > d.rival ? 'win' : yo < d.rival ? 'loss' : 'draw';
        this._mostrarFin({
          tit: d.rivalSeFue ? '¡Ganaste! Tu rival abandonó' : result === 'win' ? '¡Ganaste el duelo!' : result === 'loss' ? `Ganó ${nom}` : '¡Empate!',
          pts: yo,
          desc: d.rivalSeFue ? '' : `Vos ${yo.toLocaleString('es-AR')} · ${nom} ${d.rival.toLocaleString('es-AR')}` + (porTiempo ? ' (sin respuesta del rival: cuenta su último puntaje)' : ''),
          result
        });
        avFinal(result);
        // Contra el bot del Ranked se paga como Solo (sin el ×1,5 ni victorias Ranked)
        AltoVicioSDK.reportMatchEnd({ mode: AVRoom.bot ? 'solo' : 'ranked', playersCount: 2, result, score: yo });
      },

      // Fin de partida de un juego con su propio Ranked (Chip-Tune Battle)
      _mostrarFin({ tit, pts, desc, result }) {
        document.getElementById('avFinSpin').hidden = true;
        document.getElementById('avOtra').hidden = false;
        document.getElementById('avAlMenu').hidden = false;
        document.getElementById('avFinTit').textContent = tit;
        document.getElementById('avFinPts').textContent = pts == null ? '' : Number(pts).toLocaleString('es-AR');
        document.getElementById('avFinDesc').textContent = desc || '';
        const card = document.querySelector('#avFin .av-card');
        card.dataset.res = result || '';
        this._chip('');
        this._capa('avFin');
      },

      // ── Skins: vista previa, compra con bg-buy (VicioCoins del portal) y equipado ──
      _skinInicial() {
        const url = URLQ.get('skin');
        if (url && AltoVicioSDK.themes[url]) return url;
        try { const g = localStorage.getItem('av_skin_' + AV_CONFIG.gameId); if (g && this._tengo(g)) return g; } catch (_) {}
        return AV_CONFIG.skins[0].id;
      },
      _tengo(id) {
        const s = AV_CONFIG.skins.find(x => x.id === id);
        return !!s && (s.precio === 0 || this._items.includes('skin_' + id) || this._items.includes(id));
      },
      _validarSkin() { if (!this._tengo(AltoVicioSDK.skinActual) && !URLQ.get('skin')) AltoVicioSDK.applySkin(AV_CONFIG.skins[0].id); if (document.getElementById('avSkins').classList.contains('show')) this._pintarSkins(); },
      _skinAplicada(id) { this._colores = {}; if (this.cfg && this.cfg.alCambiarSkin) this.cfg.alCambiarSkin(id); },
      _equipada: null, _probando: null,
      _abrirSkins() {
        this._equipada = AltoVicioSDK.skinActual; this._probando = null;
        this._pintarSkins();
        this._capa('avSkins');
      },
      _pintarSkins() {
        const lista = document.getElementById('avSkinsLista');
        document.getElementById('avSkinsSub').textContent = EN_PORTAL
          ? (this._monedas != null ? `Tenés ${Number(this._monedas).toLocaleString('es-AR')} 🪙 · Tocá una para probarla` : 'Tocá una para probarla')
          : 'Probalas acá; se compran jugando desde AltoVicio.';
        lista.innerHTML = '';
        AV_CONFIG.skins.forEach(s => {
          const b = document.createElement('button');
          const tengo = this._tengo(s.id), puesta = this._equipada === s.id, prob = this._probando === s.id;
          b.className = 'av-skin' + (puesta ? ' eq' : '') + (prob ? ' prob' : '');
          b.innerHTML = `<div class="av-skin-mues">${s.colores.map(c => `<i style="background:${c}"></i>`).join('')}</div><b></b><span></span>`;
          b.querySelector('b').textContent = s.nombre;
          b.querySelector('span').textContent = puesta ? 'Puesta' : tengo ? 'Usar' : prob ? `Comprar 🪙 ${s.precio}` : `🪙 ${s.precio}`;
          b.onclick = () => this._tocarSkin(s);
          lista.appendChild(b);
        });
      },
      _tocarSkin(s) {
        AltoVicioSDK.sfx('select');
        AltoVicioSDK.applySkin(s.id);
        if (this._tengo(s.id)) { this._equipar(s.id); return this._pintarSkins(); }
        if (this._probando !== s.id) { this._probando = s.id; return this._pintarSkins(); }
        if (!EN_PORTAL) { avToast('Las skins se compran con VicioCoins desde AltoVicio'); return; }
        window.parent.postMessage({ type: 'bg-buy', item: 'skin_' + s.id, price: s.precio }, '*');
      },
      _compra(d) {
        if (Array.isArray(d.items)) this._items = d.items;
        if (d.coins != null) this._monedas = d.coins;
        const id = String(d.item || '').replace(/^skin_/, '');
        if (d.ok) { AltoVicioSDK.sfx('power'); avToast('¡Skin comprada!'); this._equipar(id); AltoVicioSDK.applySkin(id); }
        else { AltoVicioSDK.sfx('error'); avToast(d.error || 'No se pudo comprar'); }
        this._pintarSkins();
      },
      _equipar(id) {
        this._equipada = id; this._probando = null;
        try { localStorage.setItem('av_skin_' + AV_CONFIG.gameId, id); } catch (_) {}
        if (EN_PORTAL) window.parent.postMessage({ type: 'AV_EQUIP_ITEM', tipo: 'skin', id }, '*');
      },
      _cerrarSkins() {
        if (AltoVicioSDK.skinActual !== this._equipada) AltoVicioSDK.applySkin(this._equipada);   // lo probado y no comprado vuelve atrás
        this._capa('avMenu');
      },

      // Color de una variable CSS del tema (para dibujar en el canvas)
      _colores: {},
      color(v, def) {
        if (!(v in this._colores)) this._colores[v] = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
        return this._colores[v] || def || '#fff';
      }
    };
