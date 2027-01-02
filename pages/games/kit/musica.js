/* AltoVicio · Musica (V31): la banda de los juegos. Sin archivos de audio: todo se sintetiza con WebAudio.
   Cada juego declara su canción y elige estilo e instrumentos, así ninguno suena igual a otro.

   Musica.tocar({
     bpm: 112, swing: .12, pasos: 16,                 // pasos por compás (16 = semicorcheas; 12 = 6/8 o tresillos)
     forma: 'AABA',
     partes: { A: { acordes: ['Em7', 'A7'], melodia: 'E4:4 G4:2 _:2 …' }, B: { … } },
     capas: {
       bateria: { K: 'x...x...', S: '....x...', H: 'x.x.x.x.' },
       bajo:    { ins: 'bajo', pat: '1..1..5.', oct: 2, vol: .8 },     // 1 3 5 7 = nota del acorde, 8 = octava, - sostiene
       acordes: { ins: 'rhodes', pat: '..x...x.', oct: 4, vol: .4 },
       arpegio: { ins: 'marimba', pat: '1.2.3.2.', oct: 5, vol: .3, desde: 2 },
       melodia: { ins: 'flauta', vol: .5, eco: .3 },
     } });
   `desde: n` = la capa suena solo cuando Musica.nivel(n) o más: la música crece con la partida.
   Un patrón de 16 pasos por compás puede tener varios compases: se repite solo. */
(function (g) {
  'use strict';
  const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const TIPO = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 10, 14], m9: [0, 3, 10, 14], sus: [0, 5, 7], sus2: [0, 2, 7], 5: [0, 7, 12], dim: [0, 3, 6, 9], aug: [0, 4, 8], mM7: [0, 3, 7, 11] };
  const alt = s => s === '#' ? 1 : s === 'b' ? -1 : 0;
  const midi = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return m ? NOTA[m[1]] + alt(m[2]) + (+m[3] + 1) * 12 : null; };
  const acorde = s => { const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s); if (!m || !TIPO[m[3]]) throw new Error('acorde ' + s); const r = (NOTA[m[1]] + alt(m[2]) + 12) % 12; return { r, t: TIPO[m[3]], b: m[4] ? (NOTA[m[4]] + alt(m[5]) + 12) % 12 : r }; };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const melodia = s => { const o = []; let p = 0; for (const x of s.trim().split(/\s+/)) { if (x === '|') continue; const [n, d] = x.split(':'); const l = +d || 1; if (n !== '_') { const m = midi(n); if (m == null) throw new Error('nota ' + x); o[p] = { m, l }; } p += l; } o.n = p; return o; };

  // De dónde sale el audio. Con BG Kit se conecta solo.
  let con = g.BG && g.BG.sfx ? { ctx: () => g.BG.preview ? null : g.BG.sfx.ctx(), bus: () => g.BG.sfx.musicBus, callar: () => g.BG.paused || g.BG.sfx.muted || g.BG.sfx.musicOff } : null;
  let ruido = null, eco = null, ecoDe = null;
  function cables(a, bus) {
    if (ecoDe === bus) return; ecoDe = bus;
    ruido = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Sala chica: una respuesta de 1,3 s hecha con ruido que se apaga
    const n = Math.floor(a.sampleRate * 1.3), ir = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    eco = a.createConvolver(); eco.buffer = ir; const v = a.createGain(); v.gain.value = .9; eco.connect(v); v.connect(bus);
  }
  function osc(a, tipo, f, t, fin, sal, det) { const o = a.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(sal); o.start(t); o.stop(fin); return o; }
  function vol(a, sal, v, t, at, dur, cola) { const k = a.createGain(); k.gain.setValueAtTime(.0001, t); k.gain.linearRampToValueAtTime(v, t + at); if (cola === 'sos') { k.gain.setValueAtTime(v, Math.max(t + at, t + dur - .05)); k.gain.linearRampToValueAtTime(.0001, t + dur + .06); } else k.gain.exponentialRampToValueAtTime(.0001, t + dur); k.connect(sal); return k; }
  function filtro(a, sal, f1, f2, t, seg, q) { const k = a.createBiquadFilter(); k.type = 'lowpass'; k.Q.value = q || 1; k.frequency.setValueAtTime(f1, t); k.frequency.exponentialRampToValueAtTime(Math.max(60, f2), t + seg); k.connect(sal); return k; }
  function fm(a, f, razon, ind, t, dur, sal) { const m = a.createOscillator(), mg = a.createGain(), o = a.createOscillator(); m.frequency.value = f * razon; mg.gain.setValueAtTime(f * ind, t); mg.gain.exponentialRampToValueAtTime(f * .02, t + dur * .7); m.connect(mg); mg.connect(o.frequency); o.frequency.value = f; o.connect(sal); m.start(t); o.start(t); m.stop(t + dur + .05); o.stop(t + dur + .05); }
  function vibra(a, o, t, dur, hzv, prof) { const l = a.createOscillator(), k = a.createGain(); l.frequency.value = hzv; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(prof, t + Math.min(.35, dur)); l.connect(k); k.connect(o.detune); l.start(t); l.stop(t + dur + .1); }
  const INS = {
    bajo(a, f, t, d, v, s) { const D = Math.min(d, .9), e = vol(a, s, v * .62, t, .008, D + .08, 'sos'), l = filtro(a, e, 900, 240, t, .22, 4); osc(a, 'sawtooth', f, t, t + D + .2, l); osc(a, 'square', f / 2, t, t + D + .2, l); },
    contrabajo(a, f, t, d, v, s) { const D = Math.max(.25, Math.min(d * 1.3, .9)), e = vol(a, s, v * 1.5, t, .012, D), l = filtro(a, e, 700, 180, t, .18); osc(a, 'triangle', f, t, t + D, l); osc(a, 'sine', f, t, t + D, e); },
    slap(a, f, t, d, v, s) { const D = Math.min(d, .4) + .06, e = vol(a, s, v * 1.1, t, .003, D), l = filtro(a, e, 3200, 260, t, .12, 7); osc(a, 'sawtooth', f, t, t + D, l); osc(a, 'sawtooth', f, t, t + D, l, 9); },
    rhodes(a, f, t, d, v, s) { const D = Math.max(.5, d * 1.4); fm(a, f, 1, 1.4, t, D, vol(a, s, v, t, .006, D)); fm(a, f, 14, .12, t, .12, vol(a, s, v * .4, t, .002, .12)); },
    organo(a, f, t, d, v, s) { const e = vol(a, s, v * .5, t, .02, d, 'sos'); for (const [r, w] of [[1, 1], [2, .6], [3, .35], [.5, .5]]) { const k = a.createGain(); k.gain.value = w; k.connect(e); osc(a, 'sine', f * r, t, t + d + .1, k); } },
    marimba(a, f, t, d, v, s) { osc(a, 'sine', f, t, t + .5, vol(a, s, v, t, .003, .45)); osc(a, 'sine', f * 3.93, t, t + .14, vol(a, s, v * .35, t, .002, .1)); },
    campana(a, f, t, d, v, s) { fm(a, f, 3.51, 1.6, t, 1.4, vol(a, s, v * .7, t, .003, 1.4)); },
    kalimba(a, f, t, d, v, s) { osc(a, 'triangle', f, t, t + .7, vol(a, s, v, t, .003, .6)); osc(a, 'sine', f * 5.4, t, t + .08, vol(a, s, v * .3, t, .001, .07)); },
    guitarra(a, f, t, d, v, s) { const D = Math.max(.18, Math.min(d * 1.5, 1.4)), e = vol(a, s, v, t, .003, D), l = filtro(a, e, 3800, 500, t, D * .6, 1.5); osc(a, 'sawtooth', f, t, t + D, l, -5); osc(a, 'triangle', f, t, t + D, l, 5); },
    puas(a, f, t, d, v, s) { const D = .09, e = vol(a, s, v, t, .002, D), l = filtro(a, e, 4500, 900, t, D, 2); osc(a, 'sawtooth', f, t, t + D, l); },
    distorsion(a, f, t, d, v, s) { const e = vol(a, s, v * .42, t, .006, d, 'sos'), l = filtro(a, e, 2600, 1500, t, .3, 1); osc(a, 'sawtooth', f, t, t + d + .1, l, -8); osc(a, 'square', f, t, t + d + .1, l, 8); osc(a, 'sawtooth', f * 1.5, t, t + d + .1, l); },
    metales(a, f, t, d, v, s) { const e = vol(a, s, v * .6, t, .03, d, 'sos'), l = filtro(a, e, 500, 2600, t, .09, 1.5); osc(a, 'sawtooth', f, t, t + d + .1, l, -7); osc(a, 'sawtooth', f, t, t + d + .1, l, 7); },
    saxo(a, f, t, d, v, s) { const e = vol(a, s, v * .7, t, .035, d, 'sos'), l = filtro(a, e, 900, 1900, t, .12, 3); const o = osc(a, 'sawtooth', f, t, t + d + .1, l); vibra(a, o, t, d, 5.3, 18); osc(a, 'square', f, t, t + d + .1, l, 6); },
    flauta(a, f, t, d, v, s) { const e = vol(a, s, v, t, .05, d, 'sos'); const o = osc(a, 'triangle', f, t, t + d + .1, e); vibra(a, o, t, d, 5, 14); soplo(a, t, Math.min(d, .12), v * .12, f * 2, s); },
    silbido(a, f, t, d, v, s) { const e = vol(a, s, v * .8, t, .04, d, 'sos'); const o = osc(a, 'sine', f, t, t + d + .1, e); o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); vibra(a, o, t, d, 6, 26); },
    acordeon(a, f, t, d, v, s) { const e = vol(a, s, v * .4, t, .04, d, 'sos'), l = filtro(a, e, 2400, 1900, t, .2); osc(a, 'square', f, t, t + d + .1, l, -9); osc(a, 'sawtooth', f, t, t + d + .1, l, 9); },
    bandoneon(a, f, t, d, v, s) { const e = vol(a, s, v * .42, t, Math.min(.03, d * .3), d, 'sos'), l = filtro(a, e, 1100, 2300, t, .07, 2.2); const o = osc(a, 'sawtooth', f, t, t + d + .1, l, -4); vibra(a, o, t, d, 4.6, 7); osc(a, 'square', f * 2, t, t + d + .1, vol(a, l, .3, t, .01, d, 'sos'), 6); soplo(a, t, .03, v * .1, 1400, s, 'bandpass', 2); },
    colchon(a, f, t, d, v, s) { const e = vol(a, s, v * .35, t, Math.min(.5, d * .4), d, 'sos'), l = filtro(a, e, 700, 1500, t, d, .8); osc(a, 'sawtooth', f, t, t + d + .1, l, -11); osc(a, 'sawtooth', f, t, t + d + .1, l, 11); },
    pulso(a, f, t, d, v, s) { osc(a, 'square', f, t, t + d + .05, vol(a, s, v * .5, t, .004, d * .9)); },
    chispa(a, f, t, d, v, s) { osc(a, 'triangle', f, t, t + d + .05, vol(a, s, v * .9, t, .004, d * .9)); },
    supersierra(a, f, t, d, v, s) { const e = vol(a, s, v * .32, t, .01, d, 'sos'), l = filtro(a, e, 5200, 2200, t, .25, 1); for (const x of [-14, -5, 5, 14]) osc(a, 'sawtooth', f, t, t + d + .1, l, x); },
    banjo(a, f, t, d, v, s) { const D = Math.max(.14, Math.min(d * 1.1, .42)), e = vol(a, s, v * 1.1, t, .002, D), l = filtro(a, e, 6200, 1300, t, D * .5, 3); osc(a, 'sawtooth', f, t, t + D, l); osc(a, 'square', f * 2, t, t + D * .5, vol(a, l, .35, t, .002, D * .4)); soplo(a, t, .018, v * .5, 2600, s, 'bandpass', 2); },
    ukelele(a, f, t, d, v, s) { const D = Math.max(.16, Math.min(d * 1.3, .55)), e = vol(a, s, v * 1.15, t, .002, D), l = filtro(a, e, 3000, 700, t, D * .5, 1.2); osc(a, 'triangle', f, t, t + D, l); osc(a, 'sawtooth', f, t, t + D * .6, vol(a, l, .4, t, .002, D * .5), 4); osc(a, 'sine', f * 2, t, t + D * .4, vol(a, l, .35, t, .002, D * .35)); soplo(a, t, .012, v * .35, 1800, s, 'bandpass', 2); },
    violin(a, f, t, d, v, s) { const e = vol(a, s, v * .5, t, .06, d, 'sos'), l = filtro(a, e, 1500, 3000, t, .15, 1.2); const o = osc(a, 'sawtooth', f, t, t + d + .1, l); vibra(a, o, t, d, 5.8, 16); },
    theremin(a, f, t, d, v, s) { const e = vol(a, s, v * .7, t, .1, d, 'sos'); const o = osc(a, 'sine', f, t, t + d + .1, e); vibra(a, o, t, d, 6.5, 45); },
  };
  function soplo(a, t, d, v, f, s, tipo, q) { const n = a.createBufferSource(), k = a.createBiquadFilter(), e = a.createGain(); n.buffer = ruido; n.loop = true; k.type = tipo || 'bandpass'; k.frequency.value = Math.min(f, 16000); k.Q.value = q || 1; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(k); k.connect(e); e.connect(s); n.start(t, Math.random() * .6); n.stop(t + d + .02); }
  function golpe(a, t, f1, f2, d, v, s, tipo) { const o = a.createOscillator(), e = a.createGain(); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d * .6); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(s); o.start(t); o.stop(t + d + .02); }
  const BAT = {   // K bombo · S caja · H hihat · O hihat abierto · P palmas · C cencerro · A yunque · T/U toms · Y shaker · R aro · B bongó · Z platillo
    K: (a, t, v, s) => { golpe(a, t, 135, 42, .24, v * 1.25, s); soplo(a, t, .015, v * .4, 3000, s); },
    S: (a, t, v, s) => { soplo(a, t, .15, v * .75, 2100, s, 'highpass'); golpe(a, t, 240, 150, .1, v * .5, s, 'triangle'); },
    H: (a, t, v, s) => soplo(a, t, .035, v * .32, 8500, s, 'highpass'), O: (a, t, v, s) => soplo(a, t, .22, v * .28, 8000, s, 'highpass'),
    P: (a, t, v, s) => { for (const d of [0, .011, .023]) soplo(a, t + d, d ? .1 : .02, v * .5, 1500, s, 'bandpass', 1.4); },
    C: (a, t, v, s) => { golpe(a, t, 562, 555, .12, v * .28, s, 'square'); golpe(a, t, 845, 840, .1, v * .2, s, 'square'); },
    A: (a, t, v, s) => { for (const [f, w] of [[1870, .3], [2733, .22], [4210, .15]]) golpe(a, t, f, f * .995, .35, v * w, s); soplo(a, t, .012, v * .4, 5000, s, 'highpass'); },
    T: (a, t, v, s) => golpe(a, t, 190, 90, .24, v * .9, s), U: (a, t, v, s) => golpe(a, t, 130, 62, .3, v, s),
    Y: (a, t, v, s) => soplo(a, t, .05, v * .2, 6200, s, 'bandpass', .8), R: (a, t, v, s) => { golpe(a, t, 1700, 900, .03, v * .5, s, 'triangle'); soplo(a, t, .02, v * .2, 3500, s); },
    B: (a, t, v, s) => golpe(a, t, 420, 300, .12, v * .6, s), Z: (a, t, v, s) => soplo(a, t, .9, v * .3, 5200, s, 'highpass'),
  };

  let can = null, comp = null, paso = 0, prox = 0, reloj = null, niv = 1;
  function compilar(c) {
    const P = c.pasos || 16, forma = [...(c.forma || Object.keys(c.partes).join(''))], lista = [];
    for (const f of forma) { const p = c.partes[f], capas = {}; for (const k of new Set([...Object.keys(c.capas), ...Object.keys(p.capas || {})])) { const v = (p.capas || {})[k]; if (v !== null) capas[k] = Object.assign({}, c.capas[k], v); }
      const ac = p.acordes.map(acorde), mel = {}; for (const k in capas) { const n = capas[k].notas || (k === 'melodia' ? p.melodia : p[k]); if (typeof n === 'string') mel[k] = melodia(n); }
      ac.forEach((x, i) => lista.push({ x, i, capas, mel, P })); }
    return lista;
  }
  function tocarPaso(a, bus, n, t) {
    const P = can.pasos || 16, C = comp[Math.floor(n / P) % comp.length], i = n % P, abs = C.i * P + i, dp = 60 / can.bpm * 4 / P * (can.pulso || 1);
    if (i % 2) t += dp * (can.swing || 0);
    for (const k in C.capas) {
      const L = C.capas[k]; if ((L.desde || 0) > niv || (L.hasta || 99) < niv) continue; const v = (L.vol == null ? .5 : L.vol) * (.92 + Math.random() * .12);
      let sal = bus; if (L.eco) { sal = a.createGain(); sal.connect(bus); const e = a.createGain(); e.gain.value = L.eco; sal.connect(e); e.connect(eco); setTimeout(() => { try { sal.disconnect(); e.disconnect(); } catch (x) { } }, 6000); }
      if (k.startsWith('bateria')) { for (const b in L) { if (!BAT[b]) continue; const q = L[b], z = q[abs % q.length]; if (z && z !== '.') BAT[b](a, t, v * (z === 'x' ? 1 : z === 'o' ? .45 : 1.25), sal); } continue; }
      const f = INS[L.ins || 'rhodes']; if (!f) throw new Error('instrumento ' + L.ins);
      if (C.mel[k]) { const e = C.mel[k][abs % C.mel[k].n]; if (e) f(a, hz(e.m + 12 * (L.sube || 0)), t, e.l * dp * (L.corte || .95), v, sal); continue; }
      const q = L.pat; if (!q) continue; const z = q[abs % q.length]; if (!z || z === '.' || z === '-') continue;
      let l = 1; while (q[(abs + l) % q.length] === '-' && l < P) l++; const d = l * dp * (L.corte || .95), base = 12 * ((L.oct || 4) + 1);
      if (/[xo]/i.test(z)) { for (const s of C.x.t) f(a, hz(base + C.x.r + s - (C.x.r > 6 ? 12 : 0)), t, d, v * (z === 'o' ? .5 : 1), sal); continue; }
      const g = +z, T = C.x.t;
      if (k.startsWith('bajo')) f(a, hz(base + (g === 1 || g === 8 ? C.x.b : C.x.r) + (g === 8 ? 12 : g === 1 ? 0 : g === 3 ? T[1] : g === 5 ? T[2] : g === 7 ? (T[3] || 10) : g === 6 ? 9 : 0)), t, d, v, sal);
      else { const j = g - 1; f(a, hz(base + C.x.r + T[j % T.length] + 12 * Math.floor(j / T.length)), t, d, v, sal); }
    }
  }
  function latido() {
    const a = con && con.ctx(); if (!a || !can) return; const dp = 60 / can.bpm * 4 / (can.pasos || 16) * (can.pulso || 1);
    if (con.callar() || a.state !== 'running') { prox = a.currentTime + .06; return; }
    cables(a, con.bus()); if (prox < a.currentTime - .3) prox = a.currentTime + .05;   // volvió de segundo plano
    while (prox < a.currentTime + .22) { try { tocarPaso(a, con.bus(), paso, Math.max(prox, a.currentTime + .002)); } catch (e) { console.warn('Musica', e); g.Musica.parar(); return; } prox += dp; paso++; }
  }
  g.Musica = {
    conectar(o) { con = o; },
    tocar(c, o) { if (can === c && reloj) return; this.parar(); can = c; comp = compilar(c); paso = 0; niv = o && o.nivel || 1; const a = con && con.ctx(); prox = a ? a.currentTime + .06 : 0; reloj = setInterval(latido, 60); },
    nivel(n) { niv = n; }, get enNivel() { return niv; },
    parar() { clearInterval(reloj); reloj = null; can = null; },
    get sonando() { return can; }, compilar, INS: Object.keys(INS), BAT: Object.keys(BAT),
    // Para las pruebas: la canción entera en un búfer, sin esperar
    async grabar(c, seg, nivel) { const A = new OfflineAudioContext(2, 44100 * seg, 44100), v = can, w = comp, n = niv, e0 = ecoDe; can = c; comp = compilar(c); niv = nivel || 9; const b = A.createGain(); b.gain.value = .2; b.connect(A.destination); cables(A, b); const dp = 60 / c.bpm * 4 / (c.pasos || 16) * (c.pulso || 1); for (let i = 0; i * dp < seg - .5; i++) tocarPaso(A, b, i, i * dp + .02); can = v; comp = w; niv = n; ecoDe = null; return A.startRendering(); },
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && con && reloj) { const a = con.ctx(); if (a) prox = a.currentTime + .1; } });
})(window);
