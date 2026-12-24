// Escena de muestra: el mismo mini reel (taza → café → cierre) con cuatro niveles de acabado.
// Es una ilustración dibujada aquí, no un video hecho por cada modelo; por eso no gasta nada y siempre está disponible.
window.DEMO = (() => {
  const W = 270, H = 480, DURA = 8;
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const tramo = (t, a, b) => lim((t - a) / (b - a));
  const suave = (x) => 1 - (1 - x) ** 4;
  const vaiven = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const mez = (a, b, x) => a + (b - a) * x;
  const LETRA = ['Arial, sans-serif', '"Segoe UI", system-ui, sans-serif', '"Segoe UI Variable Display", "SF Pro Display", "Segoe UI", system-ui, sans-serif'];
  const CURSIVA = 'italic 600 38px Georgia, "Times New Roman", serif';
  const azar = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

  let grano = null;
  function pintarGrano(c, t) {
    if (!grano) {
      grano = document.createElement('canvas'); grano.width = grano.height = 128;
      const g = grano.getContext('2d'), d = g.createImageData(128, 128);
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 20; }
      g.putImageData(d, 0, 0);
    }
    const f = Math.floor(t * 14);
    c.save(); c.globalCompositeOperation = 'overlay';
    for (let x = -((f * 37) % 128); x < W; x += 128) for (let y = -((f * 53) % 128); y < H; y += 128) c.drawImage(grano, x, y);
    c.restore();
  }
  const lineal = (c, x0, y0, x1, y1, l) => { const g = c.createLinearGradient(x0, y0, x1, y1); l.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  const radial = (c, x, y, r, l, r0 = 0) => { const g = c.createRadialGradient(x, y, r0, x, y, r); l.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  const disco = (c, x, y, r, k, a = 1) => { c.globalAlpha = a; c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; };
  const luz = (c, x, y, r, rgb, a) => { c.fillStyle = radial(c, x, y, r, [[0, `rgba(${rgb},${a})`], [1, `rgba(${rgb},0)`]]); c.fillRect(x - r, y - r, r * 2, r * 2); };
  function elipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); }

  function texto(c, s, x, y, fuente, color, a = 1, sombra = 0) {
    c.save(); c.globalAlpha *= a; c.font = fuente; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (sombra) { c.shadowColor = `rgba(20,8,0,${sombra})`; c.shadowBlur = 14; c.shadowOffsetY = 2; }
    c.fillText(s, x, y); c.restore();
  }
  // Palabras que entran una tras otra desde abajo.
  function palabras(c, l, y, tam, color, t, ini, n) {
    const f = `600 ${tam}px ${LETRA[2]}`; c.font = f;
    const sep = tam * 0.27, anchos = l.map((p) => c.measureText(p).width);
    let x = W / 2 - (anchos.reduce((a, b) => a + b, 0) + sep * (l.length - 1)) / 2;
    l.forEach((p, i) => { const e = suave(tramo(t, ini + i * 0.13, ini + i * 0.13 + 0.7)); texto(c, p, x + anchos[i] / 2, y + (1 - e) * 22, f, color, e, n > 3 ? 0.45 : 0.25); x += anchos[i] + sep; });
  }

  function vapor(c, x, y, t, n) {
    c.save(); c.globalCompositeOperation = 'screen';
    const hebras = n > 3 ? 5 : 3;
    for (let h = 0; h < hebras; h++) for (let i = 0; i < 16; i++) {
      const v = (i / 16 + t * (0.11 + h * 0.012)) % 1, dx = Math.sin(v * 5 + h * 2 + t * 0.7) * (5 + v * 17) + (h - (hebras - 1) / 2) * 9;
      luz(c, x + dx, y - v * 135, 8 + v * 20, '255,240,222', Math.sin(v * Math.PI) * (n > 3 ? 0.1 : 0.12));
    }
    c.restore();
  }

  function taza(c, x, y, n, t) {
    const a = 62, h = 78;
    if (n === 1) {
      c.fillStyle = '#ffffff'; c.fillRect(x - a, y - h, a * 2, h); c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(x + a, y - h + 18, 24, 34);
      c.fillStyle = '#6b3e20'; c.fillRect(x - a + 6, y - h, a * 2 - 12, 8); return;
    }
    const cuerpo = () => { c.beginPath(); c.moveTo(x - a, y - h); c.bezierCurveTo(x - a, y - 22, x - 42, y, x - 28, y); c.lineTo(x + 28, y); c.bezierCurveTo(x + 42, y, x + a, y - 22, x + a, y - h); c.closePath(); };
    if (n > 2) { // plato y sombra de contacto
      c.save(); c.translate(x + (n > 3 ? 26 : 14), y + 9); c.scale(1, 0.2); luz(c, 0, 0, 118, '35,14,4', n > 3 ? 0.6 : 0.42); c.restore();
      elipse(c, x, y + 3, 86, 14); c.fillStyle = lineal(c, x - 86, 0, x + 86, 0, [[0, '#fff6ea'], [0.55, '#ead8c4'], [1, '#b0957c']]); c.fill();
      elipse(c, x, y + 1, 58, 8); c.fillStyle = 'rgba(80,45,20,.24)'; c.fill();
    } else { elipse(c, x, y + 3, 74, 9); c.fillStyle = 'rgba(70,40,20,.2)'; c.fill(); }
    c.lineWidth = 11; c.strokeStyle = n > 2 ? lineal(c, x + a, y - h, x + a + 30, y - 20, [[0, '#f3e4d3'], [1, '#b2967c']]) : '#f4ebe1';
    c.beginPath(); c.ellipse(x + a - 1, y - h + 34, 23, 21, 0, -1.45, 1.6); c.stroke();
    cuerpo(); c.fillStyle = n > 2 ? lineal(c, x - a, 0, x + a, 0, [[0, '#fffaf2'], [0.28, '#fff3e4'], [0.66, '#e2cdb7'], [1, '#a98a6f']]) : '#fbf5ee'; c.fill();
    if (n > 3) {
      c.save(); cuerpo(); c.clip();
      c.fillStyle = lineal(c, 0, y - 30, 0, y, [[0, 'rgba(120,64,28,0)'], [1, 'rgba(120,64,28,.35)']]); c.fillRect(x - a, y - 30, a * 2, 30);
      c.fillStyle = lineal(c, x - 50, 0, x - 32, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x - 50, y - h + 10, 18, 56);
      c.strokeStyle = 'rgba(255,196,130,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + a - 1, y - h); c.bezierCurveTo(x + a - 1, y - 22, x + 41, y - 1, x + 27, y - 1); c.stroke();
      c.restore();
    }
    elipse(c, x, y - h, a, n > 2 ? 15 : 11); c.fillStyle = n > 2 ? '#fffaf3' : '#ffffff'; c.fill();
    elipse(c, x, y - h + 1, a - 6, n > 2 ? 12 : 8); c.fillStyle = n > 2 ? lineal(c, x - a, 0, x + a, 0, [[0, '#3a1a0a'], [0.5, '#6d3c1c'], [1, '#a4683a']]) : '#6b3e20'; c.fill();
    if (n > 3) { c.save(); elipse(c, x, y - h + 1, a - 6, 12); c.clip(); luz(c, x - 22 + Math.sin(t) * 5, y - h - 1, 26, '255,214,160', 0.55); c.restore(); }
  }

  function escenaTaza(c, t, n) {
    if (n === 1) {
      c.fillStyle = '#9fc5e8'; c.fillRect(0, 0, W, H); c.fillStyle = '#b07a4a'; c.fillRect(0, 335, W, H);
      taza(c, -90 + lim(t / 1.2) * 225, 335, 1, t); texto(c, 'CADA MAÑANA', W / 2, 110, 'bold 26px ' + LETRA[0], '#000'); return;
    }
    if (n === 2) {
      c.fillStyle = lineal(c, 0, 0, 0, H, [[0, '#fbe3c6'], [1, '#f3c79b']]); c.fillRect(0, 0, W, H); disco(c, 200, 95, 42, '#fff3dd', 0.8);
      c.fillStyle = '#a8744a'; c.fillRect(0, 335, W, H); const e = suave(tramo(t, 0, 0.9)); taza(c, W / 2, 335 + (1 - e) * 40, 2, t);
      texto(c, 'Cada mañana', W / 2, 172 + (1 - e) * 16, '600 31px ' + LETRA[1], '#4a2a14', e); return;
    }
    const cam = vaiven(tramo(t, 0, 3.2)), z = mez(1, n > 3 ? 1.16 : 1.09, cam), px = n > 3 ? (cam - 0.5) * 16 : 0;
    c.fillStyle = n > 3 ? lineal(c, 0, 0, W, H, [[0, '#ffd9a0'], [0.4, '#c9804a'], [1, '#3b1a10']]) : lineal(c, 0, 0, W, H, [[0, '#ffe2b8'], [0.5, '#e0a470'], [1, '#8f5434']]);
    c.fillRect(0, 0, W, H);
    luz(c, 45 - px, 60, n > 3 ? 250 : 210, '255,236,196', 0.85);
    if (n > 3) {
      c.save(); c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 9; i++) { const x = azar(i + 3) * 330 - 30 - px * (1.2 + azar(i)), y = 30 + azar(i + 40) * 250, r = 13 + azar(i + 9) * 25; c.fillStyle = radial(c, x, y, r, [[0, 'rgba(255,196,120,.13)'], [0.82, 'rgba(255,206,140,.22)'], [1, 'rgba(255,206,140,0)']]); c.fillRect(x - r, y - r, r * 2, r * 2); }
      c.restore();
    }
    c.save(); c.translate(W / 2 + px * 0.5, 300); c.scale(z, z); c.translate(-W / 2, -300);
    c.fillStyle = n > 3 ? lineal(c, 0, 335, 0, H, [[0, '#8a4d28'], [0.3, '#5b2e17'], [1, '#210e07']]) : lineal(c, 0, 335, 0, H, [[0, '#a4683f'], [1, '#6a3b20']]); c.fillRect(-40, 335, W + 80, 220);
    if (n > 3) { // la luz de la ventana cae sobre la mesa
      c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,186,108,.2)';
      for (const x of [-10, 62, 134]) { c.beginPath(); c.moveTo(x, 335); c.lineTo(x + 58, 335); c.lineTo(x + 134, 480); c.lineTo(x + 52, 480); c.fill(); } c.restore();
    }
    taza(c, W / 2, 362, n, t); vapor(c, W / 2, 282, t, n); c.restore();
    if (n > 3) {
      c.save(); c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 3; i++) { c.fillStyle = lineal(c, 0, 0, 210, 330, [[0, `rgba(255,226,170,${0.2 + Math.sin(t + i) * 0.04})`], [1, 'rgba(255,226,170,0)']]); c.beginPath(); c.moveTo(-20 + i * 52, -10); c.lineTo(14 + i * 52, -10); c.lineTo(200 + i * 58, 400); c.lineTo(120 + i * 58, 400); c.fill(); }
      for (let i = 0; i < 22; i++) disco(c, (azar(i) * W + t * 7 * (azar(i + 5) + 0.3)) % W, (azar(i + 70) * 330 + Math.sin(t * 0.8 + i) * 9 + 330) % 330, 0.6 + azar(i + 11) * 1.2, '#ffe9c2', 0.25 + 0.4 * Math.abs(Math.sin(t * 1.3 + i)));
      c.restore();
    }
    palabras(c, ['Cada'], 118, 30, '#fff8ee', t, 0.35, n);
    const e = suave(tramo(t, 0.65, 1.5)); texto(c, 'mañana', W / 2, 157 + (1 - e) * 24, CURSIVA, n > 3 ? '#ffe0a3' : '#fff0cc', e, 0.4);
  }

  function escenaCafe(c, t, n, r) {
    const y = H / 2 + (n > 2 ? 34 : 40);
    if (n === 1) { c.fillStyle = '#f9cb9c'; c.fillRect(0, 0, W, H); disco(c, W / 2, y, 95, '#ffffff'); disco(c, W / 2, y, 82, '#6b3e20'); texto(c, 'EMPIEZA AQUÍ', W / 2, 90, 'bold 26px ' + LETRA[0], '#000'); return; }
    if (n === 2) {
      c.fillStyle = '#f3c79b'; c.fillRect(0, 0, W, H); const e = suave(tramo(t, 0, 0.8)), k = 0.9 + 0.1 * e;
      disco(c, W / 2, y + 5, 100 * k, '#7a4a28', 0.2); disco(c, W / 2, y, 98 * k, '#ffffff'); disco(c, W / 2, y, 84 * k, '#6b3e20'); disco(c, W / 2, y, 50 * k, '#8d5a34');
      texto(c, 'empieza aquí', W / 2, 92 + (1 - e) * 16, '600 31px ' + LETRA[1], '#4a2a14', e); return;
    }
    c.fillStyle = n > 3 ? radial(c, 70, 90, 480, [[0, '#a5633a'], [0.5, '#4c2413'], [1, '#170904']]) : radial(c, 70, 90, 480, [[0, '#dca070'], [1, '#7a4327']]); c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, y); const k = r / 100; c.scale(k, k);
    luz(c, 16, 24, 150, '20,7,2', n > 3 ? 0.75 : 0.4);
    disco(c, 0, 0, 108, lineal(c, -90, -90, 90, 90, [[0, '#fffaf2'], [0.5, '#ecdac6'], [1, '#a2846a']]));
    disco(c, 0, 0, 92, radial(c, -14, -18, 104, [[0, '#a7673a'], [0.6, '#7a431f'], [1, '#341607']]));
    c.beginPath(); c.arc(0, 0, 91, 0, 7); c.clip(); // la crema gira
    c.rotate(t * 0.55); c.lineCap = 'round';
    for (let b = 0; b < (n > 3 ? 3 : 2); b++) for (let i = 0; i < 46; i++) {
      const u = i / 46, a = u * 5.4 + b * (n > 3 ? 2.094 : 3.1416), d = 8 + u * 74;
      luz(c, Math.cos(a) * d, Math.sin(a) * d, (n > 3 ? 15 : 12) * (1 - u * 0.45), '255,226,184', n > 3 ? 0.3 * (1 - u * 0.6) : 0.26 * (1 - u * 0.5));
    }
    c.rotate(-t * 0.55);
    if (n > 3) {
      for (let i = 0; i < 16; i++) { const a = azar(i) * 6.28 + t * 0.2, d = 70 + azar(i + 30) * 17; disco(c, Math.cos(a) * d, Math.sin(a) * d, 1 + azar(i + 60) * 2.2, '#e6b988', 0.55); }
      const o = tramo(t % 2.6, 0, 2.4); c.strokeStyle = `rgba(255,232,196,${0.32 * (1 - o)})`; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 8 + o * 82, 0, 7); c.stroke();
      c.save(); c.globalCompositeOperation = 'screen'; c.rotate(-0.7); c.scale(1, 0.36); luz(c, 0, -165, 66, '255,240,214', 0.7); c.restore();
    }
    c.restore();
    palabras(c, ['empieza'], 82, 30, '#fff8ee', t, 0.3, n);
    const e = suave(tramo(t, 0.5, 1.3)); texto(c, 'aquí', W / 2, 121 + (1 - e) * 24, CURSIVA, n > 3 ? '#ffd68c' : '#fff0cc', e, 0.5);
  }

  function escenaCierre(c, t, n) {
    if (n === 1) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); disco(c, W / 2, 175, 45, '#6b3e20'); texto(c, 'TU MARCA', W / 2, 268, 'bold 28px ' + LETRA[0], '#000'); c.fillStyle = '#ff0000'; c.fillRect(65, 320, 140, 42); texto(c, 'COMPRAR', W / 2, 342, 'bold 18px ' + LETRA[0], '#fff'); return; }
    const e = suave(tramo(t, 0, 0.8)), osc = n > 3;
    c.fillStyle = n === 2 ? '#fdf4e8' : osc ? radial(c, W / 2, 160, 400, [[0, '#6d3a1f'], [0.55, '#2b120a'], [1, '#100503']]) : lineal(c, 0, 0, 0, H, [[0, '#fff8ee'], [1, '#f3dcc0']]); c.fillRect(0, 0, W, H);
    if (osc) { c.save(); c.globalCompositeOperation = 'screen'; luz(c, W / 2, 178, 150 + Math.sin(t * 2) * 8, '255,170,84', 0.4); c.restore(); }
    const y = 178, r = n === 2 ? 46 * e : 46;
    if (n > 2) luz(c, W / 2, y + 12, 74, '50,20,4', 0.35);
    disco(c, W / 2, y, r, n === 2 ? '#6b3e20' : lineal(c, 90, 130, 180, 225, osc ? [[0, '#ffe3ae'], [0.45, '#d89a4e'], [1, '#7f4517']] : [[0, '#a5673c'], [1, '#5a2d13']]));
    c.strokeStyle = osc ? '#2b120a' : '#fff6ea'; c.lineWidth = 5; c.lineCap = 'round'; const g = n === 2 ? 1 : vaiven(tramo(t, 0.25, 1)); // una taza en una sola línea
    if (r > 40) { c.save(); c.setLineDash([130 * g, 200]); c.beginPath(); c.moveTo(W / 2 - 18, y - 10); c.lineTo(W / 2 - 18, y + 4); c.arc(W / 2 - 2, y + 4, 16, Math.PI, 0, true); c.lineTo(W / 2 + 14, y - 10); c.lineTo(W / 2 - 18, y - 10); c.stroke(); c.restore(); if (g > 0.9) { c.beginPath(); c.arc(W / 2 + 15, y, 8, -1.3, 1.4); c.stroke(); } }
    const col = osc ? '#fff3e0' : '#4a2a14';
    if (n === 2) texto(c, 'Tu marca', W / 2, 272 + (1 - e) * 16, '600 32px ' + LETRA[1], col, e); else palabras(c, ['Tu', 'marca'], 274, 35, col, t, 0.35, osc ? 4 : 2);
    const b = n === 2 ? e : suave(tramo(t, 0.75, 1.45)), an = 156, by = 334 + (1 - b) * 20;
    c.save(); c.globalAlpha = b; if (n > 2) { c.shadowColor = osc ? 'rgba(255,160,70,.5)' : 'rgba(90,45,19,.35)'; c.shadowBlur = 18; c.shadowOffsetY = 5; }
    c.fillStyle = n === 2 ? '#6b3e20' : osc ? lineal(c, 60, 0, 210, 0, [[0, '#ffdf9f'], [1, '#e29a48']]) : lineal(c, 60, 0, 210, 0, [[0, '#8a5230'], [1, '#5a2d13']]);
    c.beginPath(); c.roundRect(W / 2 - an / 2, by, an, 46, 23); c.fill(); c.shadowColor = 'transparent';
    if (osc) { c.clip(); const s = tramo(t, 1.45, 2.3); c.fillStyle = lineal(c, 40 + s * 200, 0, 80 + s * 200, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, by, W, 46); }
    c.restore(); texto(c, 'Pide el tuyo', W / 2, by + 24, '650 18px ' + LETRA[n === 2 ? 1 : 2], osc ? '#2b120a' : '#fff8ee', b);
  }

  function cuadro(c, t, n) {
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    if (n === 1) { t = Math.floor(t * 9) / 9; if (t < 3) escenaTaza(c, t, 1); else if (t < 5.6) escenaCafe(c, t - 3, 1); else escenaCierre(c, t - 5.6, 1); c.restore(); return; }
    if (n === 2) { // fundidos
      escenaTaza(c, t, 2); if (t > 2.8) { c.globalAlpha = 1; c.save(); capa(c, tramo(t, 2.8, 3.2), (k) => escenaCafe(k, t - 2.8, 2)); c.restore(); } if (t > 5.4) capa(c, tramo(t, 5.4, 5.8), (k) => escenaCierre(k, t - 5.4, 2)); c.restore(); return;
    }
    // El café de la taza crece hasta llenar la toma, y luego se encoge hasta ser el logo: un solo objeto une las tres escenas.
    if (t < 3.3) escenaTaza(c, t, n);
    if (t > 2.75 && t < 6.15) {
      const x = vaiven(tramo(t, 2.75, 3.4)), r = t < 5.4 ? mez(8, 100, x) + (t - 3.4 > 0 ? (t - 3.4) * 3 : 0) : 106;
      c.save(); if (x < 1) { c.beginPath(); c.arc(W / 2, mez(282, H / 2, x), 12 + x * 330, 0, 7); c.clip(); } escenaCafe(c, t - 2.75, n, r); c.restore();
    }
    if (t > 5.4) { const x = vaiven(tramo(t, 5.4, 6.15)); c.save(); if (x < 1) { c.beginPath(); const r = Math.max(0.1, mez(330, 46, x)), y = mez(H / 2 + 34, 178, x); c.rect(0, 0, W, H); c.moveTo(W / 2 + r, y); c.arc(W / 2, y, r, 0, Math.PI * 2, true); c.closePath(); c.clip('evenodd'); } escenaCierre(c, t - 5.75, n); c.restore(); }
    if (n > 3) { c.fillStyle = radial(c, W / 2, H / 2, 330, [[0, 'rgba(10,3,0,0)'], [1, 'rgba(10,3,0,.5)']], 130); c.fillRect(0, 0, W, H); pintarGrano(c, t); }
    const f = tramo(t, DURA - 0.35, DURA) + 1 - tramo(t, 0, 0.35); if (f > 0) { c.globalAlpha = lim(f); c.fillStyle = '#1b0c06'; c.fillRect(0, 0, W, H); }
    c.restore();
  }
  let aux = null;
  function capa(c, a, dibujar) {
    aux ||= document.createElement('canvas'); const m = c.getTransform(); aux.width = c.canvas.width; aux.height = c.canvas.height;
    const k = aux.getContext('2d'); k.setTransform(m); dibujar(k);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.drawImage(aux, 0, 0); c.restore();
  }

  // Un solo reloj para todas las muestras de la página, así se comparan en el mismo instante.
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  let andando = false, previo = 0;
  function paso(ms) {
    if (ms - previo < 30 && !quieto.matches) return requestAnimationFrame(paso); // 30 cuadros por segundo bastan
    previo = ms;
    const l = [...document.querySelectorAll('canvas[data-demo]')].filter((x) => x.offsetParent);
    if (!l.length || document.hidden) { andando = false; return; }
    const t = quieto.matches ? 1.9 : (ms / 1000) % DURA;
    for (const x of l) {
      const e = Math.min(2, devicePixelRatio || 1) * x.clientWidth / W, an = Math.max(1, Math.round(W * e));
      if (x.width !== an) { x.width = an; x.height = Math.round(H * e); }
      const c = x.getContext('2d'); c.setTransform(x.width / W, 0, 0, x.height / H, 0, 0); cuadro(c, t, Number(x.dataset.demo) || 1);
    }
    if (quieto.matches) { andando = false; return; }
    requestAnimationFrame(paso);
  }
  const arrancar = () => { if (!andando) { andando = true; requestAnimationFrame(paso); } };
  document.addEventListener('visibilitychange', arrancar);
  return { arrancar, cuadro, W, H, DURA };
})();
