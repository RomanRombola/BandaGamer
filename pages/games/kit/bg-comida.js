/* ═══════════════════════════════════════════════════════════════════════════
   BG Comida (V24) — arte vectorial de comida, basura, power-ups y bichos para
   los juegos del BG Kit (Endless Runner, ¡Adrián Come!). Reemplaza a los emojis.

   BG.comida.draw(ctx, id, x, y, size, rot)   dibuja el sprite centrado en (x, y)
   BG.comida.bicho(ctx, tipo, x, y, size, t)  bicho con alas animadas (no se cachea)
   BG.comida.ids                              lista de ids disponibles

   Cada sprite se dibuja una vez en un canvas aparte (con contorno tipo sticker)
   al tamaño real de la pantalla y después se copia con drawImage: liviano en celus.
   Coordenadas de los dibujos: el objeto ocupa de -1 a 1 (1 = medio tamaño).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  const BG = global.BG || (global.BG = {});
  const OUT = '#2a160c';
  const TAU = Math.PI * 2;

  // ── ayudas ────────────────────────────────────────────────────────────────
  function lin(c, y0, y1, a, b, x0 = 0, x1 = 0) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function rad(c, x, y, r, a, b) { const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function fs(c, fill, lw = .06) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); } }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function ell(c, x, y, rx, ry, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); }
  function brillo(c, x, y, rx, ry, a = -.5, al = .55) { c.save(); c.globalAlpha *= al; c.fillStyle = '#fff'; ell(c, x, y, rx, ry, a); c.fill(); c.restore(); }
  function puntos(c, lista, r, col) { c.fillStyle = col; for (const [x, y] of lista) { circ(c, x, y, r); c.fill(); } }
  function seed(n) { let s = n; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  // ── comida chatarra ───────────────────────────────────────────────────────
  const ARTE = {
    hamburguesa(c) {
      rr(c, -.86, .38, 1.72, .42, .2); fs(c, lin(c, .38, .8, '#f0a240', '#b8651a'));
      rr(c, -.95, .12, 1.9, .32, .16); fs(c, lin(c, .12, .44, '#7a4322', '#4a2310'));
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .05; for (let x = -.6; x < .7; x += .3) { c.beginPath(); c.moveTo(x, .2); c.lineTo(x + .14, .36); c.stroke(); }
      c.beginPath(); c.moveTo(-.98, .1); for (let i = 0; i <= 8; i++) { const x = -.98 + i * .245; c.lineTo(x, i % 2 ? .3 : .1); } c.lineTo(.98, .02); c.lineTo(-.98, .02); c.closePath(); fs(c, '#ffcc2e', .05);
      c.beginPath(); c.moveTo(-1, .02); for (let i = 0; i <= 10; i++) c.quadraticCurveTo(-1 + i * .2 - .1, i % 2 ? .16 : -.08, -1 + i * .2, .02); c.lineTo(1, -.1); c.lineTo(-1, -.1); c.closePath(); fs(c, '#5fcf3c', .05);
      rr(c, -.8, -.16, .7, .14, .07); fs(c, '#ff4a3a', .04); rr(c, .08, -.16, .7, .14, .07); fs(c, '#ff4a3a', .04);
      c.beginPath(); c.moveTo(-.96, -.12); c.bezierCurveTo(-.96, -.95, .96, -.95, .96, -.12); c.closePath(); fs(c, lin(c, -.85, -.1, '#ffc65e', '#dd8424'));
      c.fillStyle = '#fff6dc'; const r = seed(7); for (let i = 0; i < 9; i++) { ell(c, -.6 + r() * 1.2, -.62 + r() * .38, .06, .03, r() * 3); c.fill(); }
      brillo(c, -.38, -.58, .26, .09, -.35);
    },
    pizza(c) {
      c.beginPath(); c.moveTo(-.82, -.6); c.lineTo(.82, -.6); c.lineTo(0, 1); c.closePath(); fs(c, lin(c, -.6, 1, '#ffd84a', '#ffab22'));
      c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-.55, -.2); c.quadraticCurveTo(-.62, .05, -.52, .2); c.quadraticCurveTo(-.42, .1, -.4, -.1); c.fill();
      c.beginPath(); c.moveTo(-.95, -.58); c.quadraticCurveTo(0, -.98, .95, -.58); c.quadraticCurveTo(.98, -.42, .86, -.42); c.quadraticCurveTo(0, -.72, -.86, -.42); c.quadraticCurveTo(-.98, -.42, -.95, -.58); c.closePath(); fs(c, lin(c, -.9, -.4, '#f2b45a', '#c2701e'));
      for (const [x, y, r] of [[-.36, -.3, .17], [.3, -.26, .16], [0, .1, .16], [.05, .52, .11], [-.22, .26, .07]]) { circ(c, x, y, r); fs(c, rad(c, x, y, r, '#f0583c', '#b5281a'), .04); c.fillStyle = 'rgba(80,10,0,.35)'; circ(c, x + r * .3, y + r * .2, r * .2); c.fill(); }
      c.fillStyle = '#3e8c2a'; for (const [x, y] of [[.36, .06], [-.1, -.42], [.18, .3]]) { ell(c, x, y, .07, .035, .7); c.fill(); }
      brillo(c, -.5, -.72, .2, .05, -.25, .5);
    },
    pancho(c) {
      c.save(); c.rotate(-.18);
      rr(c, -.95, -.32, 1.9, .66, .33); fs(c, lin(c, -.3, .3, '#f6b45a', '#c87a26'));
      rr(c, -1.04, -.26, 2.08, .36, .18); fs(c, lin(c, -.26, .1, '#e2603c', '#a8301c'));
      c.strokeStyle = '#ffd11a'; c.lineWidth = .08; c.beginPath(); c.moveTo(-.8, -.08); for (let i = 1; i <= 10; i++) c.lineTo(-.8 + i * .16, i % 2 ? -.2 : -.02); c.stroke();
      c.beginPath(); c.moveTo(-.92, .02); c.quadraticCurveTo(-.95, .36, -.6, .38); c.lineTo(.6, .38); c.quadraticCurveTo(.95, .36, .92, .02); c.quadraticCurveTo(0, .2, -.92, .02); c.closePath(); fs(c, lin(c, 0, .4, '#ffc66a', '#d68530'));
      brillo(c, -.4, .22, .25, .05, 0, .45);
      c.restore();
    },
    dona(c) {
      circ(c, 0, 0, .92); fs(c, rad(c, 0, 0, .92, '#f6c07a', '#c47a32'));
      c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = .76 + (i % 2 ? .06 : -.02); c.lineTo(Math.cos(a) * r, Math.sin(a) * r - .03); } c.closePath(); fs(c, lin(c, -.8, .8, '#ff8ac4', '#e8459a'), .05);
      const r = seed(3), cols = ['#fff', '#ffe14a', '#3fd0ff', '#7dff6a', '#b06bff'];
      for (let i = 0; i < 18; i++) { const a = r() * TAU, d = .42 + r() * .28; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d - .03); c.rotate(r() * 3); c.fillStyle = cols[i % 5]; rr(c, -.07, -.022, .14, .045, .02); c.fill(); c.restore(); }
      brillo(c, -.4, -.48, .26, .08, -.6, .5);
      c.save(); c.globalCompositeOperation = 'destination-out'; circ(c, 0, -.02, .27); c.fill(); c.restore();
      circ(c, 0, -.02, .27); c.lineWidth = .06; c.strokeStyle = OUT; c.stroke();
    },
    papas(c) {
      const fr = [[-.46, -.62, -.12], [-.22, -.88, -.05], [.02, -.72, .04], [.26, -.92, .1], [.46, -.66, .16], [-.06, -.98, 0], [.14, -.6, -.08], [-.34, -.76, -.1]];
      for (const [x, y, a] of fr) { c.save(); c.translate(x, 0); c.rotate(a); rr(c, -.08, y, .16, .9, .05); fs(c, lin(c, y, 0, '#ffe680', '#f0b52a'), .045); c.restore(); }
      c.beginPath(); c.moveTo(-.66, -.18); c.quadraticCurveTo(0, .02, .66, -.18); c.lineTo(.5, .96); c.lineTo(-.5, .96); c.closePath(); fs(c, lin(c, -.2, 1, '#ff4b3e', '#c41f1f'));
      c.fillStyle = '#fff3d8'; for (const x of [-.34, 0, .34]) { c.beginPath(); c.moveTo(x - .07, -.06); c.lineTo(x + .07, -.06); c.lineTo(x * .8 + .055, .9); c.lineTo(x * .8 - .055, .9); c.closePath(); c.fill(); }
      brillo(c, -.42, .3, .05, .3, .1, .35);
    },
    cupcake(c) {
      c.beginPath(); c.moveTo(-.66, .1); c.lineTo(.66, .1); c.lineTo(.48, .95); c.lineTo(-.48, .95); c.closePath(); fs(c, lin(c, .1, 1, '#4cc3ff', '#2a7fd0'));
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = .05; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * .26, .14); c.lineTo(i * .19, .92); c.stroke(); }
      for (const [y, rx, ry] of [[.02, .8, .26], [-.3, .62, .24], [-.56, .4, .2]]) { ell(c, 0, y, rx, ry); fs(c, lin(c, y - ry, y + ry, '#fff0f8', '#ff9ccc'), .05); }
      circ(c, .04, -.82, .16); fs(c, rad(c, .04, -.82, .16, '#ff6a6a', '#c8102e'), .05);
      c.strokeStyle = OUT; c.lineWidth = .04; c.beginPath(); c.moveTo(.06, -.96); c.quadraticCurveTo(.14, -1.08, .26, -1.06); c.stroke();
      brillo(c, -.3, -.36, .16, .06, -.3, .6);
    },
    gaseosa(c) {
      c.strokeStyle = OUT; c.lineWidth = .16; c.beginPath(); c.moveTo(.12, -.66); c.lineTo(.36, -1.02); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = .09; c.stroke(); c.strokeStyle = '#ff3d6e'; c.setLineDash([.08, .08]); c.stroke(); c.setLineDash([]);
      rr(c, -.62, -.78, 1.24, .2, .08); fs(c, '#f4f4f8');
      c.beginPath(); c.moveTo(-.56, -.58); c.lineTo(.56, -.58); c.lineTo(.42, .96); c.lineTo(-.42, .96); c.closePath(); fs(c, lin(c, 0, 0, '#e8202e', '#ff5a4a', -.6, .6));
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-.5, -.1); c.quadraticCurveTo(0, .12, .5, -.18); c.lineTo(.47, .12); c.quadraticCurveTo(0, .4, -.47, .2); c.closePath(); c.fill();
      brillo(c, -.36, .36, .05, .36, .07, .4);
    },
    pochoclo(c) {
      const pc = [[-.42, -.5], [-.12, -.66], [.2, -.6], [.46, -.44], [-.28, -.78], [.06, -.9], [.32, -.82], [-.5, -.28], [.55, -.22], [0, -.42]];
      for (const [x, y] of pc) { c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.arc(x + Math.cos(a) * .08, y + Math.sin(a) * .08, .1, 0, TAU); } fs(c, '#fffbe8', .04); c.fillStyle = 'rgba(255,200,60,.55)'; circ(c, x + .04, y + .04, .05); c.fill(); }
      c.beginPath(); c.moveTo(-.7, -.26); c.lineTo(.7, -.26); c.lineTo(.5, .96); c.lineTo(-.5, .96); c.closePath(); fs(c, '#fff');
      c.save(); c.clip(); c.fillStyle = '#ea2a34'; for (let i = -3; i <= 3; i += 2) { c.beginPath(); c.moveTo(i * .2 - .1, -.3); c.lineTo(i * .2 + .1, -.3); c.lineTo(i * .15 + .08, 1); c.lineTo(i * .15 - .08, 1); c.fill(); } c.restore();
      c.beginPath(); c.moveTo(-.7, -.26); c.lineTo(.7, -.26); c.lineTo(.5, .96); c.lineTo(-.5, .96); c.closePath(); c.lineWidth = .06; c.strokeStyle = OUT; c.stroke();
    },
    taco(c) {
      c.beginPath(); c.moveTo(-.9, -.05); for (let i = 0; i <= 9; i++) c.quadraticCurveTo(-.9 + i * .2 - .1, i % 2 ? -.42 : -.22, -.9 + i * .2, -.16); c.lineTo(.9, .1); c.lineTo(-.9, .1); c.closePath(); fs(c, '#5fcf3c', .05);
      for (const x of [-.5, -.1, .32]) { circ(c, x, -.2, .12); fs(c, '#ff4a3a', .04); }
      c.beginPath(); c.moveTo(-.86, -.08); c.quadraticCurveTo(0, -.3, .86, -.08); c.lineTo(.86, .1); c.lineTo(-.86, .1); c.closePath(); fs(c, '#8a4a22', .04);
      c.beginPath(); c.moveTo(-.98, -.06); c.bezierCurveTo(-.98, .92, .98, .92, .98, -.06); c.quadraticCurveTo(0, .14, -.98, -.06); c.closePath(); fs(c, lin(c, 0, .8, '#ffd45a', '#e6a028'));
      c.fillStyle = 'rgba(160,90,20,.35)'; for (const [x, y] of [[-.4, .3], [.1, .5], [.5, .25], [-.1, .2], [.3, .62]]) { circ(c, x, y, .04); c.fill(); }
      brillo(c, -.45, .42, .2, .06, .5, .4);
    },
    pollo(c) {
      c.save(); c.rotate(-.65);
      rr(c, -.1, .3, .2, .62, .08); fs(c, '#fff8ec', .05);
      for (const x of [-.12, .12]) { circ(c, x, .94, .13); fs(c, '#fff8ec', .05); }
      c.beginPath(); c.moveTo(0, -.98); c.bezierCurveTo(.7, -.98, .72, .1, .12, .42); c.lineTo(-.12, .42); c.bezierCurveTo(-.72, .1, -.7, -.98, 0, -.98); c.closePath(); fs(c, rad(c, 0, -.4, .9, '#e8963e', '#9a4a14'));
      c.fillStyle = 'rgba(120,50,10,.35)'; for (const [x, y] of [[-.2, -.5], [.18, -.2], [-.05, 0], [.25, -.62]]) { ell(c, x, y, .07, .04, .3); c.fill(); }
      brillo(c, -.25, -.62, .1, .2, .2, .45);
      c.restore();
    },
    sushi(c) {
      rr(c, -.86, -.12, 1.72, .78, .32); fs(c, '#fbfbf6');
      c.fillStyle = 'rgba(0,0,0,.08)'; const r = seed(11); for (let i = 0; i < 14; i++) { ell(c, -.7 + r() * 1.4, .02 + r() * .5, .07, .035, r() * 3); c.fill(); }
      c.beginPath(); c.moveTo(-.98, -.06); c.bezierCurveTo(-.9, -.62, .9, -.62, .98, -.06); c.quadraticCurveTo(0, -.24, -.98, -.06); c.closePath(); fs(c, lin(c, -.5, -.05, '#ff9a6a', '#ff6a3a'));
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .05; for (const x of [-.5, -.15, .2, .55]) { c.beginPath(); c.moveTo(x - .1, -.42); c.quadraticCurveTo(x + .05, -.28, x + .02, -.12); c.stroke(); }
      rr(c, -.18, -.4, .36, 1.08, .04); fs(c, '#1f3a2a', .05);
    },
    helado(c) {
      c.beginPath(); c.moveTo(-.48, -.02); c.lineTo(.48, -.02); c.lineTo(0, 1); c.closePath(); fs(c, lin(c, 0, 1, '#f2c27a', '#c98a3a'));
      c.save(); c.clip(); c.strokeStyle = 'rgba(120,70,20,.5)'; c.lineWidth = .04; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * .2 - .5, -.1); c.lineTo(i * .2 + .5, 1); c.stroke(); c.beginPath(); c.moveTo(i * .2 + .5, -.1); c.lineTo(i * .2 - .5, 1); c.stroke(); } c.restore();
      circ(c, -.22, -.18, .36); fs(c, rad(c, -.22, -.18, .36, '#fff', '#8ef0c8'), .05);
      circ(c, .22, -.2, .36); fs(c, rad(c, .22, -.2, .36, '#fff', '#ff9ccc'), .05);
      circ(c, 0, -.56, .38); fs(c, rad(c, 0, -.56, .38, '#fff', '#a8603a'), .05);
      c.beginPath(); c.moveTo(.2, -.3); c.quadraticCurveTo(.24, -.06, .3, -.02); c.quadraticCurveTo(.36, -.12, .34, -.3); c.fillStyle = '#a8603a'; c.fill();
      circ(c, .06, -.98, .12); fs(c, '#e8102e', .04);
      brillo(c, -.14, -.7, .12, .06, -.4, .7);
    },
    sanguche(c) {
      rr(c, -.92, .4, 1.84, .46, .16); fs(c, lin(c, .4, .86, '#ffe6b0', '#d89a4a'));
      c.beginPath(); c.moveTo(-.96, .42); for (let i = 0; i <= 8; i++) c.quadraticCurveTo(-.96 + i * .24 - .12, i % 2 ? .3 : .52, -.96 + i * .24, .42); c.lineTo(.96, .26); c.lineTo(-.96, .26); c.closePath(); fs(c, '#5fcf3c', .045);
      rr(c, -.9, .1, 1.8, .2, .08); fs(c, '#ff9aa8', .045);
      c.beginPath(); c.moveTo(-.86, .02); c.lineTo(.86, .02); c.lineTo(.86, .12); c.lineTo(.5, .12); c.lineTo(.4, .34); c.lineTo(.28, .12); c.lineTo(-.3, .12); c.lineTo(-.42, .3); c.lineTo(-.54, .12); c.lineTo(-.86, .12); c.closePath(); fs(c, '#ffd23a', .045);
      for (const x of [-.5, .1, .55]) { circ(c, x, -.04, .12); fs(c, '#ff4a3a', .04); }
      c.beginPath(); c.moveTo(-.92, -.02); c.lineTo(-.92, -.5); c.bezierCurveTo(-1.02, -.98, -.3, -.9, 0, -.74); c.bezierCurveTo(.3, -.9, 1.02, -.98, .92, -.5); c.lineTo(.92, -.02); c.closePath(); fs(c, lin(c, -.9, 0, '#ffe6b0', '#d89a4a'));
      c.beginPath(); c.moveTo(-.76, -.12); c.lineTo(-.76, -.48); c.bezierCurveTo(-.82, -.8, -.3, -.74, 0, -.6); c.bezierCurveTo(.3, -.74, .82, -.8, .76, -.48); c.lineTo(.76, -.12); c.closePath(); c.fillStyle = '#fff6dc'; c.fill();
      brillo(c, -.4, -.56, .18, .05, -.2, .6);
    },
    empanada(c) {
      c.beginPath(); c.moveTo(-.98, .4); c.bezierCurveTo(-.98, -.72, .98, -.72, .98, .4); c.quadraticCurveTo(0, .56, -.98, .4); c.closePath(); fs(c, lin(c, -.6, .5, '#f6c672', '#c47a2a'));
      c.fillStyle = '#e8a444'; c.strokeStyle = OUT; c.lineWidth = .04;
      for (let i = 0; i <= 10; i++) { const u = i / 10, x = -.98 + u * 1.96, y = .4 + Math.sin(u * Math.PI) * .12; ell(c, x, y, .11, .08, .3); c.fill(); c.stroke(); }
      brillo(c, -.3, -.24, .3, .08, -.25, .45);
      c.fillStyle = 'rgba(140,70,10,.3)'; for (const [x, y] of [[.2, -.1], [.45, .1], [-.1, .1]]) { circ(c, x, y, .04); c.fill(); }
    },
    // ── sano ────────────────────────────────────────────────────────────────
    brocoli(c) {
      c.beginPath(); c.moveTo(-.2, -.05); c.lineTo(.2, -.05); c.lineTo(.16, .95); c.lineTo(-.16, .95); c.closePath(); fs(c, lin(c, 0, 0, '#9be87a', '#5fb84a', -.2, .2));
      for (const [x, y, r] of [[-.48, -.2, .34], [.48, -.2, .34], [-.22, -.58, .36], [.24, -.6, .36], [0, -.24, .36]]) { circ(c, x, y, r); fs(c, rad(c, x, y, r, '#5fd35a', '#1f7a2a'), .05); }
      c.fillStyle = 'rgba(255,255,255,.25)'; for (const [x, y] of [[-.3, -.7], [.1, -.74], [-.58, -.3], [.36, -.36]]) { circ(c, x, y, .06); c.fill(); }
    },
    manzana(c) {
      c.beginPath(); c.moveTo(0, -.55); c.bezierCurveTo(.5, -.9, 1.05, -.45, .85, .25); c.bezierCurveTo(.7, .85, .25, .98, 0, .82); c.bezierCurveTo(-.25, .98, -.7, .85, -.85, .25); c.bezierCurveTo(-1.05, -.45, -.5, -.9, 0, -.55); c.closePath(); fs(c, rad(c, -.1, .1, 1, '#ff6a6a', '#c8102e'));
      c.strokeStyle = '#6a3a1a'; c.lineWidth = .1; c.beginPath(); c.moveTo(0, -.52); c.quadraticCurveTo(.04, -.8, .14, -.95); c.stroke();
      c.beginPath(); c.moveTo(.1, -.72); c.quadraticCurveTo(.5, -1.05, .72, -.78); c.quadraticCurveTo(.42, -.56, .1, -.72); fs(c, '#4fcf4a', .04);
      brillo(c, -.45, -.25, .14, .24, .4, .6);
    },
    zanahoria(c) {
      c.save(); c.rotate(.5);
      for (const a of [-.4, 0, .4]) { c.save(); c.translate(0, -.62); c.rotate(a); ell(c, 0, -.28, .1, .3); fs(c, '#4fcf4a', .04); c.restore(); }
      c.beginPath(); c.moveTo(-.3, -.6); c.quadraticCurveTo(0, -.72, .3, -.6); c.quadraticCurveTo(.2, .4, 0, 1); c.quadraticCurveTo(-.2, .4, -.3, -.6); c.closePath(); fs(c, lin(c, 0, 0, '#ffa040', '#ff6a10', -.3, .3));
      c.strokeStyle = 'rgba(150,60,0,.5)'; c.lineWidth = .04; for (const y of [-.3, 0, .3]) { c.beginPath(); c.moveTo(-.16, y); c.lineTo(.02, y + .04); c.stroke(); }
      c.restore();
    },
    banana(c) {
      c.beginPath(); c.moveTo(-.82, -.62); c.bezierCurveTo(-.9, .5, .3, 1.05, .92, .38); c.bezierCurveTo(.5, .62, -.4, .5, -.6, -.6); c.closePath(); fs(c, lin(c, -.6, .9, '#fff17a', '#f2c418'));
      c.strokeStyle = 'rgba(160,110,0,.5)'; c.lineWidth = .04; c.beginPath(); c.moveTo(-.7, -.4); c.bezierCurveTo(-.7, .4, .1, .8, .7, .5); c.stroke();
      rr(c, -.84, -.8, .2, .22, .05); fs(c, '#6a4a1a', .04);
      circ(c, .92, .38, .05); c.fillStyle = OUT; c.fill();
    },
    uvas(c) {
      c.strokeStyle = '#6a3a1a'; c.lineWidth = .08; c.beginPath(); c.moveTo(0, -.6); c.quadraticCurveTo(.05, -.9, .2, -.98); c.stroke();
      c.beginPath(); c.moveTo(.06, -.78); c.quadraticCurveTo(.5, -1, .62, -.66); c.quadraticCurveTo(.3, -.52, .06, -.78); fs(c, '#4fcf4a', .04);
      for (const [x, y] of [[-.4, -.4], [0, -.44], [.4, -.4], [-.2, -.06], [.2, -.06], [-.5, -.04], [.5, -.06], [0, .28], [-.3, .3], [.3, .28], [-.12, .62], [.16, .6]]) { circ(c, x, y, .22); fs(c, rad(c, x, y, .22, '#c88aff', '#6a24b8'), .045); }
    },
    palta(c) {
      c.beginPath(); c.moveTo(0, -.95); c.bezierCurveTo(.4, -.95, .5, -.4, .72, .1); c.bezierCurveTo(.98, .7, .5, .98, 0, .98); c.bezierCurveTo(-.5, .98, -.98, .7, -.72, .1); c.bezierCurveTo(-.5, -.4, -.4, -.95, 0, -.95); c.closePath(); fs(c, '#3a7a2a');
      c.beginPath(); c.moveTo(0, -.8); c.bezierCurveTo(.32, -.8, .38, -.32, .58, .12); c.bezierCurveTo(.8, .6, .4, .84, 0, .84); c.bezierCurveTo(-.4, .84, -.8, .6, -.58, .12); c.bezierCurveTo(-.38, -.32, -.32, -.8, 0, -.8); c.closePath(); c.fillStyle = rad(c, 0, .2, .9, '#f6ff9a', '#b8e05a'); c.fill();
      circ(c, 0, .36, .3); fs(c, rad(c, 0, .36, .3, '#c8864a', '#7a4218'), .05);
      brillo(c, -.1, .26, .08, .05, -.5, .6);
    },
    pera(c) {
      c.beginPath(); c.moveTo(0, -.8); c.bezierCurveTo(.3, -.8, .3, -.3, .58, .1); c.bezierCurveTo(.95, .6, .55, .98, 0, .98); c.bezierCurveTo(-.55, .98, -.95, .6, -.58, .1); c.bezierCurveTo(-.3, -.3, -.3, -.8, 0, -.8); c.closePath(); fs(c, rad(c, -.1, .3, 1, '#eaff8a', '#9ac83a'));
      c.strokeStyle = '#6a3a1a'; c.lineWidth = .09; c.beginPath(); c.moveTo(0, -.78); c.quadraticCurveTo(.02, -.96, .12, -1.02); c.stroke();
      brillo(c, -.3, .2, .1, .22, .3, .5);
    },
    // ── basura ──────────────────────────────────────────────────────────────
    bolsa(c) {
      c.beginPath(); c.moveTo(-.18, -.62); c.bezierCurveTo(-.9, -.4, -.98, .9, -.5, .96); c.lineTo(.5, .96); c.bezierCurveTo(.98, .9, .9, -.4, .18, -.62); c.closePath(); fs(c, rad(c, -.2, .2, 1, '#4a5060', '#15181f'));
      c.beginPath(); c.moveTo(-.18, -.62); c.lineTo(-.38, -.96); c.lineTo(0, -.74); c.lineTo(.38, -.96); c.lineTo(.18, -.62); c.closePath(); fs(c, '#2a2e38', .05);
      rr(c, -.22, -.7, .44, .14, .06); fs(c, '#ffcc2e', .04);
      brillo(c, -.42, .1, .08, .34, .15, .3);
      c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = .04; c.beginPath(); c.moveTo(.1, -.3); c.lineTo(.3, .6); c.stroke();
    },
    caca(c) {
      for (const [y, rx, ry] of [[.62, .9, .3], [.22, .68, .28], [-.14, .46, .24]]) { ell(c, 0, y, rx, ry); fs(c, rad(c, 0, y, rx, '#a8703e', '#5a3214'), .055); }
      c.beginPath(); c.moveTo(-.22, -.3); c.quadraticCurveTo(0, -.7, .1, -.92); c.quadraticCurveTo(.24, -.56, .2, -.3); c.closePath(); fs(c, rad(c, 0, -.5, .4, '#a8703e', '#5a3214'), .055);
      brillo(c, -.3, .5, .2, .06, -.2, .35);
    },
    espina(c) {
      c.strokeStyle = '#eef0e8'; c.lineCap = 'round';
      c.lineWidth = .16; c.beginPath(); c.moveTo(-.5, 0); c.lineTo(.6, 0); c.stroke(); c.lineWidth = .1; c.strokeStyle = OUT; c.globalCompositeOperation = 'destination-over'; c.lineWidth = .26; c.stroke(); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#eef0e8'; c.lineWidth = .08; for (let i = 0; i < 5; i++) { const x = -.36 + i * .22; c.beginPath(); c.moveTo(x, -.42 + i * .03); c.quadraticCurveTo(x + .1, 0, x, .42 - i * .03); c.stroke(); }
      c.beginPath(); c.moveTo(.56, 0); c.quadraticCurveTo(.7, -.42, .98, -.36); c.quadraticCurveTo(1.02, 0, .98, .36); c.quadraticCurveTo(.7, .42, .56, 0); fs(c, '#eef0e8', .05);
      c.beginPath(); c.moveTo(-.48, 0); c.lineTo(-.98, -.42); c.lineTo(-.86, 0); c.lineTo(-.98, .42); c.closePath(); fs(c, '#eef0e8', .05);
      circ(c, .78, -.08, .07); c.fillStyle = OUT; c.fill();
    },
    media(c) {
      c.save(); c.rotate(.25);
      c.beginPath(); c.moveTo(-.3, -.95); c.lineTo(.3, -.95); c.lineTo(.3, .3); c.quadraticCurveTo(.3, .9, -.3, .9); c.lineTo(-.7, .9); c.quadraticCurveTo(-.98, .9, -.98, .62); c.quadraticCurveTo(-.98, .36, -.6, .34); c.lineTo(-.3, .3); c.closePath(); fs(c, '#e8e4d2');
      c.save(); c.clip(); c.fillStyle = '#ff5a5a'; for (const y of [-.8, -.55, -.3]) c.fillRect(-1, y, 2, .12); c.fillStyle = 'rgba(120,110,60,.45)'; circ(c, -.62, .64, .24); c.fill(); circ(c, .05, .5, .18); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-.3, -.95); c.lineTo(.3, -.95); c.lineTo(.3, .3); c.quadraticCurveTo(.3, .9, -.3, .9); c.lineTo(-.7, .9); c.quadraticCurveTo(-.98, .9, -.98, .62); c.quadraticCurveTo(-.98, .36, -.6, .34); c.lineTo(-.3, .3); c.closePath(); c.lineWidth = .06; c.strokeStyle = OUT; c.stroke();
      c.restore();
    },
    cucaracha(c) {
      c.strokeStyle = OUT; c.lineWidth = .06;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * .3, -.2 + i * .3); c.lineTo(s * .72, -.36 + i * .34); c.lineTo(s * .9, -.1 + i * .38); c.stroke(); }
      c.beginPath(); c.moveTo(-.1, -.72); c.quadraticCurveTo(-.4, -1, -.62, -.98); c.moveTo(.1, -.72); c.quadraticCurveTo(.4, -1, .62, -.98); c.stroke();
      ell(c, 0, .12, .4, .72); fs(c, rad(c, 0, .1, .7, '#b06a32', '#4a220c'));
      ell(c, 0, -.62, .26, .18); fs(c, '#3a1a08');
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .04; c.beginPath(); c.moveTo(0, -.4); c.lineTo(0, .82); c.stroke();
      brillo(c, -.16, -.1, .07, .3, 0, .45);
    },
    lata(c) {
      c.beginPath(); c.moveTo(-.5, -.78); c.lineTo(.5, -.78); c.lineTo(.56, -.2); c.lineTo(.32, .04); c.lineTo(.56, .3); c.lineTo(.5, .82); c.lineTo(-.5, .82); c.lineTo(-.44, .3); c.lineTo(-.6, .06); c.lineTo(-.44, -.2); c.closePath(); fs(c, lin(c, 0, 0, '#8ad0ff', '#2a6ab0', -.6, .6));
      ell(c, 0, -.78, .5, .12); fs(c, '#cfd6e0', .05);
      c.fillStyle = 'rgba(160,80,30,.6)'; for (const [x, y, r] of [[-.2, .5, .12], [.25, -.4, .08], [.3, .6, .07]]) { circ(c, x, y, r); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .09; c.beginPath(); c.moveTo(-.2, -.3); c.lineTo(.2, -.3); c.moveTo(-.1, -.1); c.lineTo(.18, -.1); c.stroke();
    },
    tornillo(c) {
      c.save(); c.rotate(.6);
      rr(c, -.16, -.4, .32, 1.32, .08); fs(c, lin(c, 0, 0, '#c8ccd4', '#6a707c', -.16, .16));
      c.strokeStyle = 'rgba(40,40,50,.6)'; c.lineWidth = .05; for (let y = -.3; y < .9; y += .14) { c.beginPath(); c.moveTo(-.16, y); c.lineTo(.16, y + .08); c.stroke(); }
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(Math.cos(a) * .48, -.62 + Math.sin(a) * .3); } c.closePath(); fs(c, lin(c, -.9, -.3, '#e2e6ee', '#7a808c'));
      c.fillStyle = 'rgba(170,80,30,.55)'; circ(c, .08, .3, .1); c.fill();
      c.restore();
    },
    carozo(c) {
      c.beginPath(); c.moveTo(-.4, -.78); c.quadraticCurveTo(.4, -.86, .42, -.66); c.quadraticCurveTo(.12, -.3, .2, 0); c.quadraticCurveTo(.12, .3, .42, .66); c.quadraticCurveTo(.4, .86, 0, .86); c.quadraticCurveTo(-.4, .86, -.42, .66); c.quadraticCurveTo(-.12, .3, -.2, 0); c.quadraticCurveTo(-.12, -.3, -.42, -.66); c.closePath(); fs(c, lin(c, 0, 0, '#efe0a8', '#c8a860', -.4, .4));
      ell(c, 0, -.8, .44, .12); fs(c, '#a83a2a', .05); ell(c, 0, .82, .44, .12); fs(c, '#a83a2a', .05);
      c.fillStyle = '#4a2a14'; for (const y of [-.1, .14]) { ell(c, 0, y, .04, .08); c.fill(); }
      c.fillStyle = 'rgba(110,130,40,.6)'; circ(c, .16, .4, .1); c.fill(); circ(c, -.1, -.4, .08); c.fill();
    },
    // ── power-ups ───────────────────────────────────────────────────────────
    escudo(c) {
      c.beginPath(); c.moveTo(0, -.95); c.quadraticCurveTo(.5, -.7, .82, -.72); c.quadraticCurveTo(.86, .45, 0, .98); c.quadraticCurveTo(-.86, .45, -.82, -.72); c.quadraticCurveTo(-.5, -.7, 0, -.95); c.closePath(); fs(c, lin(c, -.9, .9, '#7ae8ff', '#1a7ad8'));
      c.beginPath(); c.moveTo(0, -.74); c.quadraticCurveTo(.4, -.54, .64, -.56); c.quadraticCurveTo(.66, .34, 0, .76); c.closePath(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill();
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .16 : .38; c.lineTo(Math.cos(a) * r, Math.sin(a) * r - .02); } c.closePath(); fs(c, '#fff', .04);
    },
    zapatilla(c) {
      c.beginPath(); c.moveTo(-.86, -.5); c.lineTo(-.3, -.56); c.quadraticCurveTo(-.1, -.1, .4, -.04); c.quadraticCurveTo(.96, .04, .96, .4); c.lineTo(-.92, .4); c.closePath(); fs(c, lin(c, -.6, .4, '#ffffff', '#cfe8f6'));
      rr(c, -.98, .34, 1.98, .3, .14); fs(c, '#2ef2ff');
      c.strokeStyle = '#ff2d6a'; c.lineWidth = .12; c.beginPath(); c.moveTo(-.5, 0); c.quadraticCurveTo(0, .28, .6, .08); c.stroke();
      c.strokeStyle = OUT; c.lineWidth = .05; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-.38 + i * .14, -.42 + i * .1); c.lineTo(-.18 + i * .14, -.48 + i * .1); c.stroke(); }
      c.strokeStyle = 'rgba(46,242,255,.8)'; c.lineWidth = .07; for (const y of [-.36, -.06, .24]) { c.beginPath(); c.moveTo(-1.02, y); c.lineTo(-1.24, y); c.stroke(); }
    },
    iman(c) {
      c.lineCap = 'butt';
      c.beginPath(); c.arc(0, -.05, .62, Math.PI, 0); c.lineTo(.62, .6); c.moveTo(-.62, .6); c.lineTo(-.62, -.05);
      c.strokeStyle = OUT; c.lineWidth = .5; c.stroke(); c.strokeStyle = '#e8202e'; c.lineWidth = .38; c.stroke();
      for (const s of [-1, 1]) { rr(c, s * .62 - .25, .48, .5, .42, .04); fs(c, lin(c, .48, .9, '#f4f6fa', '#9aa2b0'), .06); }
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .08; c.beginPath(); c.arc(0, -.05, .66, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
    },
    aji(c) {
      c.beginPath(); c.moveTo(-.5, -.5); c.bezierCurveTo(.4, -.7, .9, -.2, .7, .5); c.quadraticCurveTo(.6, .96, .3, .9); c.quadraticCurveTo(.4, .3, -.1, -.02); c.quadraticCurveTo(-.5, -.2, -.5, -.5); c.closePath(); fs(c, lin(c, -.5, .9, '#ff5a3a', '#c8102e', -.5, .7));
      c.beginPath(); c.moveTo(-.62, -.62); c.quadraticCurveTo(-.4, -.4, -.38, -.38); c.quadraticCurveTo(-.6, -.24, -.7, -.42); c.closePath(); fs(c, '#4fcf4a', .05);
      c.strokeStyle = '#3a8a2a'; c.lineWidth = .1; c.beginPath(); c.moveTo(-.64, -.54); c.quadraticCurveTo(-.8, -.86, -.6, -.98); c.stroke();
      brillo(c, .1, -.34, .26, .06, .2, .55);
    },
    estrella(c) {
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .44 : .98; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + .05); } c.closePath(); c.lineJoin = 'round'; fs(c, rad(c, 0, 0, 1, '#fff6a0', '#ffb800'), .07);
      c.fillStyle = OUT; ell(c, -.17, -.02, .06, .11); c.fill(); ell(c, .17, -.02, .06, .11); c.fill();
      c.strokeStyle = OUT; c.lineWidth = .06; c.beginPath(); c.arc(0, .16, .14, .2, Math.PI - .2); c.stroke();
      brillo(c, -.28, -.3, .1, .05, -.6, .7);
    },
    turbo(c) {
      rr(c, -.52, -.86, 1.04, 1.8, .2); fs(c, lin(c, 0, 0, '#3ad8ff', '#1a5ad8', -.5, .5));
      ell(c, 0, -.84, .5, .12); fs(c, '#d8e0ea', .05);
      c.beginPath(); c.moveTo(.1, -.56); c.lineTo(-.26, .08); c.lineTo(.02, .08); c.lineTo(-.1, .62); c.lineTo(.3, -.08); c.lineTo(.02, -.08); c.closePath(); fs(c, '#ffe14a', .05);
      brillo(c, -.34, 0, .05, .5, 0, .45);
    },
    trebol(c) {
      c.strokeStyle = '#2a8a2a'; c.lineWidth = .12; c.beginPath(); c.moveTo(0, .1); c.quadraticCurveTo(.1, .6, .36, .96); c.stroke();
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2 + Math.PI / 4); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-.5, -.2, -.42, -.78, 0, -.52); c.bezierCurveTo(.42, -.78, .5, -.2, 0, 0); fs(c, rad(c, 0, -.4, .5, '#8af06a', '#2aa83a'), .05); c.restore(); }
      brillo(c, -.36, -.36, .1, .05, -.8, .6);
    },
    ensalada(c) {
      for (const [x, y, r, col] of [[-.42, -.2, .3, '#5fcf3c'], [.36, -.24, .3, '#4ab82e'], [0, -.42, .3, '#7ae84a'], [-.12, -.1, .26, '#3a9a2a']]) { circ(c, x, y, r); fs(c, col, .045); }
      for (const [x, y] of [[.3, -.06], [-.38, -.48]]) { circ(c, x, y, .14); fs(c, '#ff4a3a', .04); }
      circ(c, .1, -.2, .1); fs(c, '#ffd23a', .04);
      c.beginPath(); c.moveTo(-.98, -.06); c.lineTo(.98, -.06); c.quadraticCurveTo(.9, .9, 0, .92); c.quadraticCurveTo(-.9, .9, -.98, -.06); c.closePath(); fs(c, lin(c, -.1, .9, '#ffffff', '#b8d8f0'));
      c.strokeStyle = '#2ab8ff'; c.lineWidth = .07; c.beginPath(); c.moveTo(-.88, .12); c.quadraticCurveTo(0, .24, .88, .12); c.stroke();
    },
    corazon(c) {
      c.beginPath(); c.moveTo(0, .92); c.bezierCurveTo(-1.1, .1, -.8, -.98, 0, -.42); c.bezierCurveTo(.8, -.98, 1.1, .1, 0, .92); c.closePath(); fs(c, rad(c, 0, 0, 1, '#ff8aa0', '#e8103e'));
      brillo(c, -.42, -.36, .16, .08, -.7, .7);
    },
  };
  const VARIANTES = { hamburguesa: '🍔', pizza: '🍕', pancho: '🌭', dona: '🍩', papas: '🍟', cupcake: '🧁', gaseosa: '🥤', pochoclo: '🍿', taco: '🌮', pollo: '🍗', sushi: '🍣', helado: '🍦', sanguche: '🥪', empanada: '🥟', brocoli: '🥦', manzana: '🍎', zanahoria: '🥕', banana: '🍌', uvas: '🍇', palta: '🥑', pera: '🍐', bolsa: '🗑️', caca: '💩', espina: '🦴', media: '🧦', cucaracha: '🪳', lata: '🥫', tornillo: '🔩', carozo: '🍏', escudo: '🛡️', zapatilla: '👟', iman: '🧲', aji: '🌶️', estrella: '⭐', turbo: '⚡', trebol: '🍀', ensalada: '🥗', corazon: '❤️' };

  // ── caché de sprites ──────────────────────────────────────────────────────
  const cache = new Map();
  function escala() { return (BG.view && BG.view.scale) || Math.min(global.devicePixelRatio || 1, 2); }
  function sprite(id, size) {
    const sc = Math.round(escala() * 4) / 4, px = Math.round(size), key = id + '|' + px + '|' + sc;
    let s = cache.get(key); if (s) return s;
    if (cache.size > 300) cache.clear();
    const dim = Math.max(8, Math.ceil(px * 1.5 * sc)), u = px * sc / 2;
    const art = document.createElement('canvas'); art.width = art.height = dim;
    const a = art.getContext('2d'); a.translate(dim / 2, dim / 2); a.scale(u, u); a.lineJoin = 'round'; a.lineCap = 'round';
    try { ARTE[id](a); } catch (e) { }
    // contorno exterior tipo sticker: silueta corrida en 12 direcciones, teñida de oscuro
    const out = document.createElement('canvas'); out.width = out.height = dim;
    const o = out.getContext('2d'), t = Math.max(1, u * .07);
    for (let k = 0; k < 12; k++) { const an = k / 12 * TAU; o.drawImage(art, Math.cos(an) * t, Math.sin(an) * t); }
    o.globalCompositeOperation = 'source-in'; o.fillStyle = OUT; o.fillRect(0, 0, dim, dim);
    o.globalCompositeOperation = 'source-over'; o.drawImage(art, 0, 0);
    s = { c: out, half: px * .75 };
    cache.set(key, s);
    return s;
  }
  function draw(ctx, id, x, y, size, rot) {
    if (!ARTE[id]) return false;
    const s = sprite(id, size);
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(s.c, -s.half, -s.half, s.half * 2, s.half * 2); ctx.restore(); }
    else ctx.drawImage(s.c, x - s.half, y - s.half, s.half * 2, s.half * 2);
    return true;
  }

  // ── bichos con alas animadas ──────────────────────────────────────────────
  const BICHOS = {
    abeja: { body: ['#ffe14a', '#f0a800'], band: '#1a1208', wing: 'rgba(210,240,255,.75)' },
    avispa: { body: ['#ff8a3a', '#d8401a'], band: '#1a0a04', wing: 'rgba(255,230,220,.7)' },
    mosca: { body: ['#4a7a6a', '#14302a'], band: null, wing: 'rgba(200,230,255,.6)', ojo: '#c8102e' },
    mosquito: { body: ['#8a7a6a', '#3a3028'], band: '#2a2018', wing: 'rgba(230,240,255,.55)', largo: true },
    escarabajo: { body: ['#6ad8a0', '#1a6a5a'], band: null, wing: 'rgba(200,255,230,.5)', caparazon: true },
  };
  function bicho(ctx, tipo, x, y, size, t) {
    const B = BICHOS[tipo] || BICHOS.abeja, r = size / 2, f = Math.sin(t * 50);
    ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineJoin = 'round';
    // alas de atrás
    ctx.fillStyle = B.wing; ctx.strokeStyle = 'rgba(42,22,12,.55)'; ctx.lineWidth = .06;
    ctx.save(); ctx.translate(.1, -.3); ctx.rotate(-.5 + f * .7); ell(ctx, .1, -.45, .26, .5); ctx.fill(); ctx.stroke(); ctx.restore();
    // cuerpo
    ctx.strokeStyle = OUT; ctx.lineWidth = .1;
    if (B.largo) { ctx.beginPath(); ctx.moveTo(-.2, .1); ctx.lineTo(-.6, .7); ctx.moveTo(.1, .15); ctx.lineTo(.0, .8); ctx.moveTo(.3, .1); ctx.lineTo(.6, .7); ctx.stroke(); }
    ell(ctx, .28, .05, .62, .42); fs(ctx, rad(ctx, .28, .05, .6, B.body[0], B.body[1]), .1);
    if (B.band) { ctx.save(); ell(ctx, .28, .05, .62, .42); ctx.clip(); ctx.fillStyle = B.band; for (const bx of [.18, .5]) ctx.fillRect(bx, -.5, .14, 1); ctx.restore(); }
    if (B.caparazon) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = .05; ctx.beginPath(); ctx.moveTo(-.1, .05); ctx.lineTo(.86, .05); ctx.stroke(); }
    if (tipo === 'abeja' || tipo === 'avispa') { ctx.beginPath(); ctx.moveTo(.86, .02); ctx.lineTo(1.12, .1); ctx.lineTo(.84, .2); ctx.closePath(); ctx.fillStyle = OUT; ctx.fill(); }
    brillo(ctx, .2, -.18, .22, .08, 0, .45);
    // cabeza (mira a la izquierda, hacia el corredor)
    circ(ctx, -.42, -.04, .34); fs(ctx, rad(ctx, -.42, -.04, .34, B.body[0], B.body[1]), .1);
    circ(ctx, -.54, -.1, .14); ctx.fillStyle = B.ojo || '#fff'; ctx.fill(); circ(ctx, -.6, -.08, .07); ctx.fillStyle = '#111'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = .06; ctx.beginPath(); ctx.moveTo(-.7, -.28); ctx.lineTo(-.4, -.18); ctx.stroke();   // ceño
    if (B.largo) { ctx.strokeStyle = OUT; ctx.lineWidth = .07; ctx.beginPath(); ctx.moveTo(-.74, .06); ctx.lineTo(-1.2, .22); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = .06; ctx.beginPath(); ctx.moveTo(-.5, -.34); ctx.quadraticCurveTo(-.6, -.66, -.82, -.7); ctx.moveTo(-.36, -.36); ctx.quadraticCurveTo(-.36, -.7, -.2, -.8); ctx.stroke();
    // ala de adelante
    ctx.fillStyle = B.wing; ctx.strokeStyle = 'rgba(42,22,12,.55)'; ctx.lineWidth = .06;
    ctx.save(); ctx.translate(.3, -.32); ctx.rotate(.2 - f * .7); ell(ctx, .1, -.45, .28, .52); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.restore();
  }

  BG.comida = { draw, sprite, bicho, ids: Object.keys(ARTE), bichos: Object.keys(BICHOS), emoji: VARIANTES, limpiar: () => cache.clear() };
})(window);
