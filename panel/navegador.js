// La ventana de Google del estudio: un navegador aparte, con su propia sesión, que el panel maneja solo para hacer clips en
// Google Flow. No ve ni toca tus otras ventanas. Es un programa: cuenta lo que hace, una línea JSON por paso.
//   node panel/navegador.js entrar                 abre la ventana para que inicies sesión (una sola vez)
//   node panel/navegador.js sesion                 comprueba si la sesión sigue abierta
//   node panel/navegador.js hacer <encargo.json>   hace las voces (voz.js, sin ventana) y los clips, sin pasar del tope de créditos
// Busca los botones por su icono, que es igual en todos los idiomas. Si Google cambia la página, para y lo dice: nunca pulsa a ciegas.
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const sistema = require('./sistema');

const RAIZ = path.resolve(__dirname, '..');
const PERFIL = path.join(RAIZ, '.navegador'), SENA = path.join(PERFIL, 'estudio.json');
const FLOW = 'https://flow.google.com/';
const espera = (ms) => new Promise((si) => setTimeout(si, ms));
const cuenta = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const corto = (t) => String(t || '').replace(/\s+/g, ' ').trim();
// Un fallo que afectaría igual a todo lo que falta: se para ahí en vez de repetirlo con cada clip.
const paraTodo = (texto) => Object.assign(new Error(texto), { todo: true });

// ---------- la ventana y su sesión ----------
const OPCIONES = ['--user-data-dir=' + PERFIL, '--no-first-run', '--no-default-browser-check', '--window-size=1320,920'];
function elNavegador() {
  const n = sistema.navegadorEstudio();
  if (!n) throw new Error('Falta un navegador compatible: Google Chrome, Brave, Microsoft Edge o Vivaldi.');
  fs.mkdirSync(PERFIL, { recursive: true });
  return n;
}
// Se maneja por un canal privado entre los dos programas, sin abrir ningún puerto. Si el panel se cierra, la ventana también.
async function abrir() {
  const { default: puppeteer } = await import('puppeteer-core'), nav = elNavegador();
  try {
    return await puppeteer.launch({
      executablePath: nav.exe, pipe: true, ignoreDefaultArgs: true, defaultViewport: null,
      // Sin esto, el navegador se duerme en cuanto otra ventana lo tapa y los clips no avanzan.
      args: [...OPCIONES, '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', 'about:blank'],
    });
  } catch { throw new Error('No pude abrir la ventana del estudio. Si ya hay una abierta, ciérrala y vuelve a intentarlo.'); }
}
// Con sesión, Google pone en la página el botón de la cuenta, que lleva a “cerrar sesión”.
async function conSesion(p, veces = 20) {
  for (let i = 0; i < veces; i++, await espera(700)) if (await p.evaluate(() => location.host === 'flow.google.com' && !!document.querySelector('[href*="accounts.google.com/SignOutOptions"]')).catch(() => false)) return true;
  return false;
}
// Lo que el panel enseña sin tener que abrir la ventana: si hay sesión, tu saldo y lo que cuesta cada modelo. Nada más se guarda.
function anota(datos) { let d = {}; try { d = JSON.parse(fs.readFileSync(SENA, 'utf8')); } catch { /* la primera vez no existe */ } fs.writeFileSync(SENA, JSON.stringify({ ...d, ...datos })); }
const anotaSesion = (bien) => anota({ sesion: bien ? new Date().toISOString() : '' });
async function sesion() {
  const b = await abrir();
  try {
    const p = (await b.pages())[0];
    await p.goto(FLOW, { waitUntil: 'domcontentloaded' });
    const bien = await conSesion(p);
    anotaSesion(bien);
    if (!bien) throw new Error('Todavía no hay una sesión de Google en la ventana del estudio.');
    cuenta({ listo: true });
  } finally { await b.close().catch(() => {}); }
}
// Una ventana normal: mientras escribes tu contraseña, ningún programa la maneja ni la mira.
async function entrar() {
  const nav = elNavegador();
  cuenta({ paso: 'Inicia sesión en Google en la ventana que se abrió y ' + (sistema.MAC ? 'sal de ese navegador (Cmd + Q)' : 'ciérrala') + ' al terminar', atencion: true });
  await new Promise((si, no) => spawn(nav.exe, [...OPCIONES, `https://accounts.google.com/ServiceLogin?continue=${encodeURIComponent(FLOW)}`], { stdio: 'ignore' }).on('error', no).on('close', si));
  cuenta({ paso: 'Compruebo la sesión' });
  await sesion();
}

// ---------- piezas para manejar una página ----------
// El primer elemento a la vista cuyo nombre o texto encaja. Con `ultimo`, el último: los menús nuevos se añaden al final.
async function busca(p, sel, re, { ultimo } = {}) {
  const h = await p.evaluateHandle((s, r, f, u) => {
    const v = [...document.querySelectorAll(s)].filter((e) => { const c = e.getBoundingClientRect(); return c.width && c.height && new RegExp(r, f).test(`${e.getAttribute('aria-label') || ''} ${e.innerText || ''}`); });
    return (u ? v.at(-1) : v[0]) || null;
  }, sel, re.source, re.flags, !!ultimo).catch(() => null);
  return h?.asElement() || null;
}
async function esperaA(p, sel, re, que, { ms = 20000, ...mas } = {}) {
  for (const fin = Date.now() + ms; Date.now() < fin; await espera(300)) { const e = await busca(p, sel, re, mas); if (e) return e; }
  await sinAvisos(p);
  throw paraTodo(`No encuentro ${que} en la página. Puede que Google la haya cambiado.`);
}
const icono = (n) => new RegExp(`(^|\\s)${n}(\\s|$)`);
const literal = (t) => new RegExp('^\\s*' + corto(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '\\s*$');
const pulsa = async (e) => { await e.click(); await espera(500); };
const activo = (e) => e.evaluate((x) => x.getAttribute('aria-checked') === 'true' || x.getAttribute('aria-selected') === 'true');
async function llena(p, caja, texto) {
  await caja.click();
  await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace');
  await p.keyboard.sendCharacter(texto);
  await espera(500);
}
// Lo que solo puede resolver la persona: se le avisa y se espera. Aquí no se acepta ni se rodea nada.
const PIDE = {
  captcha: 'Google pide comprobar que eres una persona: resuélvelo en la ventana del estudio',
  permiso: 'Google te pide aceptar algo: léelo y decídelo en la ventana del estudio',
};
async function vigila(p) {
  if (/(^|\.)accounts\.google\.com$/.test(new URL(p.url()).hostname)) { anotaSesion(false); throw paraTodo('Google pide iniciar sesión otra vez. Pulsa “Conectar con Google” en el panel.'); }
  return p.evaluate(() => {
    const ve = (e) => { const c = e.getBoundingClientRect(), s = getComputedStyle(e); return c.width > 150 && c.height > 100 && c.top >= 0 && s.visibility === 'visible' && s.opacity !== '0'; };
    if ([...document.querySelectorAll('iframe[src*="recaptcha"][src*="bframe"]')].some(ve)) return 'captcha';
    if ([...document.querySelectorAll('.flow-model-tos-dialog-panel, flow-upload-consent-dialog, flow-retention-optin-dialog')].some(ve)) return 'permiso';
    return [...document.querySelectorAll('mat-dialog-container')].some((e) => ve(e) && /terms of service|condiciones del servicio|t[eé]rminos/i.test(e.innerText)) ? 'permiso' : '';
  }).catch(() => '');
}
async function sinAvisos(p) {
  for (let i = 0, que; (que = await vigila(p)); i++) {
    if (!i) { await p.bringToFront(); cuenta({ paso: PIDE[que], atencion: true }); }
    if (i > 200) throw paraTodo(PIDE[que] + '. Esperé 10 minutos.');
    await espera(3000);
  }
  // Noticias y recorridos de bienvenida: solo se cierran.
  const novedades = await busca(p, '.flow-changelog-dialog-panel button', icono('close')) || await busca(p, 'button', /^\s*(skip|omitir|saltar)\s*$/i);
  if (novedades) await pulsa(novedades);
}
// Lo que se descargue va directo a la carpeta del encargo, sin pasar por Descargas.
async function descargasEn(b, dir) {
  const c = await b.target().createCDPSession(), nombres = new Map(), hechas = [];
  fs.mkdirSync(dir, { recursive: true });
  c.on('Browser.downloadWillBegin', (e) => nombres.set(e.guid, e.suggestedFilename));
  c.on('Browser.downloadProgress', (e) => { if (e.state !== 'inProgress') hechas.push({ ok: e.state === 'completed', archivo: path.join(dir, e.guid), nombre: nombres.get(e.guid) || '' }); });
  await c.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: dir, eventsEnabled: true });
  return async (e, base, ms) => {
    const antes = hechas.length;
    await e.evaluate((x) => x.click());
    for (const fin = Date.now() + ms; hechas.length === antes; await espera(300)) if (Date.now() > fin) throw new Error('La descarga no llegó a empezar.');
    const d = hechas.at(-1), ext = path.extname(d.nombre).toLowerCase() || '.bin';
    if (!d.ok) throw new Error('La descarga se cortó.');
    let f = path.join(dir, base + ext);
    for (let i = 2; fs.existsSync(f); i++) f = path.join(dir, `${base}-${i}${ext}`);
    fs.renameSync(d.archivo, f);
    return f;
  };
}

// ---------- Google Flow ----------
const FICHA = 'flow-grid-tile-container';
async function abreAjustes(p) {
  if (await busca(p, '[role=radio]', icono('videocam'))) return;
  await pulsa(await esperaA(p, 'button', /crop_[\s\S]*x\d\s*$/, 'los ajustes del clip'));
  await esperaA(p, '[role=radio]', icono('videocam'), 'el tipo de clip');
}
async function elige(p, re, que) { const r = await esperaA(p, '[role=radio]', re, que); if (!await activo(r)) await pulsa(r); }
// Los créditos que anuncia el menú de ajustes; null si no lo dice.
const costo = (p) => p.evaluate(() => {
  let e = [...document.querySelectorAll('[role=radio]')].filter((x) => x.getBoundingClientRect().width).at(-1);
  while (e && !/cr[eé]dit/i.test(e.innerText) && !e.matches('.cdk-overlay-pane, body')) e = e.parentElement;
  const n = e && !e.matches('body') && /(\d[\d.,]*)\s*cr[eé]dit/i.exec(e.innerText);
  return n ? Number(n[1].replace(/\D/g, '')) : null;
});
async function abreModelos(p) { await pulsa(await esperaA(p, 'button', icono('arrow_drop_down'), 'la lista de modelos', { ultimo: true })); await esperaA(p, '[role=menuitem]', /\S/, 'los modelos'); }
const modelos = (p) => p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].filter((e) => e.getBoundingClientRect().width && !e.disabled && e.getAttribute('aria-disabled') !== 'true').map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
async function ponModelo(p, nombre) { await abreModelos(p); await pulsa(await esperaA(p, '[role=menuitem]', literal(nombre), 'el modelo ' + nombre)); }
// Algunos modelos dejan elegir la duración con una barra; otros la tienen fija.
async function duracion(p, segundos) {
  const barra = segundos && await busca(p, '[role=slider], input[type=range]', /[\s\S]*/); if (!barra) return;
  const lee = () => barra.evaluate((e) => [e.min || e.getAttribute('aria-valuemin'), e.max || e.getAttribute('aria-valuemax'), e.value ?? e.getAttribute('aria-valuenow')].map(Number));
  const [min, max] = await lee(), meta = Math.min(max, Math.max(min, segundos));
  await barra.focus();
  for (let i = 0; i < 40; i++) { const v = (await lee())[2]; if (v === meta) break; await p.keyboard.press(v < meta ? 'ArrowRight' : 'ArrowLeft'); await espera(80); if ((await lee())[2] === v) break; }
}
const comoReferencia = (c) => c.imagenes?.length > 0 && !c.imagenes.some((x) => /^(inicio|final)$/.test(x.como));
async function ajusta(p, c, modelo) {
  await abreAjustes(p);
  await elige(p, icono('videocam'), 'la opción de video');
  await elige(p, icono(comoReferencia(c) ? 'chrome_extension' : 'crop_free'), 'el modo del clip');
  await elige(p, icono(/^(9:16|4:5|3:4)/.test(c.formato) ? 'crop_9_16' : 'crop_16_9'), 'el formato');
  await elige(p, /(^|\s)x1\s*$/, 'una sola salida');
  if (modelo) await ponModelo(p, modelo);
  if (await busca(p, '[role=radio]', /\b720p/)) await elige(p, /\b720p/, 'la calidad');
  await duracion(p, c.segundos);
}
// El mismo modelo para todos los clips, para que se parezcan: el mejor que alcance para los que faltan o, si no, el más barato.
async function eligeModelo(p, c, faltan, E) {
  await ajusta(p, c);
  await abreModelos(p);
  const precios = [], lista = await modelos(p);
  await p.keyboard.press('Escape'); await espera(400);
  for (const nombre of lista) { await abreAjustes(p); await ponModelo(p, nombre); await duracion(p, c.segundos); precios.push({ nombre, costo: await costo(p) }); }
  const con = precios.filter((m) => m.costo !== null).sort((a, b) => b.costo - a.costo);
  if (!con.length) throw paraTodo('Flow no dice cuántos créditos cuesta el clip, así que no generé nada.');
  anota({ precios: con });
  return ((E.calidad === 'mejor' && con.find((m) => m.costo * faltan <= E.queda)) || con.at(-1)).nombre;
}
async function saldo(p) {
  try {
    let b = null, n = null;
    for (let i = 0; i < 20 && !b; i++, await espera(400)) b = await p.$('flow-header-user-icon [role=button]');
    if (!b) return null;
    await pulsa(b);
    for (let i = 0; i < 12 && n === null; i++, await espera(300)) n = await p.evaluate(() => { for (const d of document.querySelectorAll('[role=dialog]')) { const m = /(\d[\d.,]*)\s*cr[eé]dit/i.exec(d.innerText); if (m) return Number(m[1].replace(/\D/g, '')); } return null; });
    const x = await busca(p, '[role=dialog] button', icono('close')); if (x) await pulsa(x);
    if (n !== null) anota({ saldo: n });
    return n;
  } catch { return null; }
}
async function entraProyecto(p, url) {
  await p.goto(url || FLOW, { waitUntil: 'domcontentloaded' });
  if (!await conSesion(p)) { await vigila(p); anotaSesion(false); throw paraTodo('Google pide iniciar sesión otra vez. Pulsa “Conectar con Google” en el panel.'); }
  anotaSesion(true);
  await sinAvisos(p);
  if (!/\/project\//.test(p.url())) {
    const nuevo = /proyecto nuevo|nuevo proyecto|new project/i;
    await espera(1500); await sinAvisos(p);
    if (!await busca(p, 'button, a', nuevo)) await pulsa(await esperaA(p, 'button', icono('grid_view'), 'la lista de proyectos', { ms: 40000 }));
    await pulsa(await esperaA(p, 'button, a', nuevo, 'el botón de proyecto nuevo'));
    await p.waitForFunction(() => /\/project\//.test(location.pathname), { timeout: 40000 });
  }
  await esperaA(p, 'button', /crop_[\s\S]*x\d\s*$/, 'los ajustes del clip', { ms: 40000 });
  await espera(1500); await sinAvisos(p);
  const agente = await busca(p, 'button', icono('spark')); if (agente) await pulsa(agente); // el modo “agente” cambia cómo se generan los clips
  return p.url().split(/[?#]/)[0];
}
// La imagen que se sube: un archivo tal cual, o un cuadro de un video ya hecho.
function imagenDe(E, x, n) {
  const de = x.archivo || E.hechos[x.indice];
  if (!de) throw new Error('Falta el clip del que salía su imagen de referencia.');
  if (/\.(png|jpe?g|webp)$/i.test(de)) return de;
  const dura = parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', de], { encoding: 'utf8', windowsHide: true }).stdout) || 8;
  const f = path.join(E.carpeta, `estudio-${path.basename(E.carpeta)}-${n}.png`), t = Math.max(0, Math.min(Number.isFinite(x.segundo) ? x.segundo : dura * 0.75, dura - 0.2));
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', de, '-frames:v', '1', f], { windowsHide: true });
  if (r.status !== 0 || !fs.existsSync(f)) throw new Error('No pude sacar la imagen de referencia de ' + path.basename(de) + '.');
  return f;
}
async function ponImagen(p, archivo, como) {
  if (/^(inicio|final)$/.test(como)) {
    // Los dos cuadros están a los lados del botón que los intercambia.
    const cuadro = (await p.evaluateHandle((d) => { const v = [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width); return v[v.findIndex((e) => /swap_horiz/.test(e.innerText)) + d] || null; }, como === 'inicio' ? -1 : 1)).asElement();
    if (!cuadro) throw paraTodo('No encuentro dónde poner la imagen en Flow. Puede que Google haya cambiado la página.');
    await pulsa(cuadro);
  } else await pulsa(await esperaA(p, 'button', /ingredient[\s\S]*\badd\b/i, 'el botón de agregar imágenes', { ultimo: true }));
  const subir = await esperaA(p, 'button', icono('upload'), 'el botón de subir la imagen', { ultimo: true });
  const elector = p.waitForFileChooser({ timeout: 600000 });
  await subir.click(); await espera(1200);
  await sinAvisos(p); // la primera vez Google puede pedir que confirmes que tienes derecho a usar la imagen
  await (await elector).accept([archivo]);
  // Se elige por su nombre exacto: en esa lista también hay clips, y puede estar tu propia cara.
  const suya = new RegExp('(^|\\s)' + path.basename(archivo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)');
  let opcion = await esperaA(p, '[role=option]', suya, 'la imagen recién subida', { ms: 90000 });
  for (let i = 0; i < 90 && await p.evaluate(() => !!document.querySelector('[role=option] mat-spinner, [role=option] [role=progressbar], [role=option] svg circle')); i++) await espera(700);
  await espera(800);
  opcion = await esperaA(p, '[role=option]', suya, 'la imagen recién subida');
  await pulsa(opcion);
  await pulsa(await esperaA(p, '.cdk-overlay-pane button:not([disabled])', /^\s*(agregar a la instrucci[oó]n|add to prompt|usar\b|use\b|seleccionar|select)/i, 'el botón de usar la imagen', { ultimo: true }));
  await espera(700);
}
async function haceClip(p, descarga, E, c, faltan) {
  await sinAvisos(p);
  const limpia = await busca(p, 'flow-base-prompt-box button', icono('close')); if (limpia) await pulsa(limpia); // restos del clip anterior
  if (!E.modelo) { cuenta({ paso: 'Compara lo que cuesta cada modelo de Flow' }); E.modelo = await eligeModelo(p, c, faltan, E); }
  await ajusta(p, c, E.modelo);
  const pide = await costo(p);
  if (pide === null) throw paraTodo('Flow no dice cuántos créditos cuesta el clip, así que no generé nada.');
  if (pide > E.queda) throw paraTodo(`Cada clip cuesta ${pide} créditos y de los que autorizaste quedan ${E.queda}.`);
  await p.keyboard.press('Escape'); await espera(400);
  for (const [i, x] of (c.imagenes || []).entries()) await ponImagen(p, imagenDe(E, x, `${c.indice}-${i}`), x.como);
  const caja = await p.waitForSelector('[role=textbox][contenteditable=true]', { visible: true });
  await llena(p, caja, corto(c.texto)); // en una sola línea: un salto podría enviarlo antes de tiempo
  if (corto(await caja.evaluate((e) => e.innerText)) !== corto(c.texto)) throw new Error('El texto no quedó completo en Flow y no generé nada.');
  await p.evaluate((s) => document.querySelectorAll(s).forEach((e) => { e.dataset.estudio = 'antes'; }), FICHA);
  const enviar = await p.waitForSelector('button[type=submit]:not([disabled])', { visible: true, timeout: 90000 }).catch(() => { throw new Error('Flow no dejó generar el clip.'); });
  await pulsa(enviar);
  E.queda -= pide;
  let visto = false;
  for (const ini = Date.now(); ; await espera(1500)) {
    const v = await p.evaluate((s) => {
      const dice = (e) => (e?.innerText || '').replace(/\s+/g, ' ').trim();
      let f = document.querySelector(s + '[data-estudio=nuevo]');
      if (!f) { f = [...document.querySelectorAll(s + ':not([data-estudio])')].find((e) => e.querySelector('flow-pending-tile, flow-error-tile')); if (f) f.dataset.estudio = 'nuevo'; }
      const aviso = [...document.querySelectorAll('mat-snack-bar-container, [role=alert]')].map(dice).filter(Boolean).join(' · ');
      if (!f) return { aviso };
      const mal = f.querySelector('flow-error-tile');
      return { hay: true, mal: mal ? dice(mal) || 'sin explicación' : '', va: !!f.querySelector('flow-pending-tile'), pct: /(\d+)\s*%/.exec(dice(f))?.[1] };
    }, FICHA).catch(() => ({ hay: visto, va: true }));
    visto ||= v.hay;
    if (v.mal) throw Object.assign(new Error('Flow no pudo hacerlo: ' + corto(v.mal.replace(/\b[a-z]+(_[a-z0-9]+)+\b/g, '')).slice(0, 300)), { pide });
    if (v.hay && !v.va) break;
    if (v.pct) cuenta({ paso: `${c.titulo}: ${v.pct} %`, indice: c.indice });
    await sinAvisos(p);
    if (!visto && Date.now() - ini > 45000) { E.queda += pide; throw new Error('Flow no empezó el clip.' + (v.aviso ? ' Dice: ' + v.aviso.slice(0, 300) : '')); }
    if (Date.now() - ini > 720000) throw new Error('Flow tardó más de 12 minutos con este clip. Búscalo en tu proyecto de Flow.');
  }
  cuenta({ paso: `${c.titulo}: lo descargo`, indice: c.indice });
  return { archivo: await bajaClip(p, descarga, c.nombre), creditos: pide, modelo: E.modelo };
}
// En 1080p si tu plan lo incluye sin gastar créditos; si no, en el tamaño original.
async function bajaClip(p, descarga, nombre) {
  let ultimo;
  for (const tam of ['1080p', '720p']) {
    const ficha = await p.$(FICHA + '[data-estudio=nuevo]') || await p.$(FICHA);
    await ficha.evaluate((e) => e.scrollIntoView({ block: 'center' })); await ficha.hover(); await espera(700);
    const mas = await ficha.evaluateHandle((f) => [...f.querySelectorAll('button')].find((b) => b.innerText.trim() === 'more_vert') || null);
    if (!mas.asElement()) throw paraTodo('El clip está hecho en tu proyecto de Flow, pero no encuentro cómo descargarlo.');
    await mas.asElement().evaluate((e) => e.click()); await espera(700);
    await pulsa(await esperaA(p, '[role=menuitem]', icono('download'), 'la opción de descargar'));
    await esperaA(p, '[role=menuitem]', /\b\d{3,4}p\b/, 'los tamaños de descarga');
    const item = await busca(p, '[role=menuitem]:not([disabled]):not([aria-disabled=true])', new RegExp(`^\\s*${tam}(?![\\s\\S]*(cr[eé]dit|actualizar|upgrade))`, 'i'));
    try { if (item) return await descarga(item, nombre, tam === '1080p' ? 600000 : 120000); } catch (e) { ultimo = e; }
    for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await espera(200); }
  }
  throw ultimo || new Error('El clip está hecho en tu proyecto de Flow, pero no pude descargarlo.');
}

// ---------- el encargo completo: primero las voces, que no necesitan la ventana, y después los clips en orden ----------
async function hacer() {
  const E = { hechos: {}, ...JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) }, { habla } = require('./voz')(RAIZ);
  E.queda = E.tope || 0;
  for (const c of E.cosas.filter((x) => x.tipo === 'voz')) {
    cuenta({ paso: `${c.titulo}: la genero`, indice: c.indice });
    try {
      const f = path.join(E.carpeta, c.nombre + '.wav');
      fs.writeFileSync(f, await habla(c));
      E.hechos[c.indice] = f;
      cuenta({ hecho: c.indice, archivo: f, creditos: 0 });
    } catch (e) { cuenta({ fallo: c.indice, motivo: e.message, creditos: 0 }); }
  }
  const clips = E.cosas.filter((c) => c.tipo === 'clip');
  if (!clips.length) return cuenta({ listo: true });
  const b = await abrir();
  try {
    const p = (await b.pages())[0], descarga = await descargasEn(b, E.carpeta);
    p.setDefaultTimeout(30000);
    await (await p.createCDPSession()).send('Emulation.setFocusEmulationEnabled', { enabled: true }); // sigue aunque uses otra ventana
    // Un clip que toma su imagen de otro va siempre después de ese.
    const cosas = [], puestos = new Set();
    const pon = (c) => { if (!c || puestos.has(c)) return; puestos.add(c); for (const x of c.imagenes || []) pon(clips.find((k) => k.indice === x.indice)); cosas.push(c); };
    clips.forEach(pon);
    let alto = '', dentro = false, antes = null;
    const repetidas = new Set();
    for (let i = 0; i < cosas.length; i++) {
      const c = cosas[i];
      if (alto) { cuenta({ fallo: c.indice, motivo: alto }); continue; }
      cuenta({ paso: c.titulo, indice: c.indice });
      try {
        if (!dentro) {
          E.proyecto = await entraProyecto(p, E.proyecto).catch((e) => { if (!E.proyecto || /sesión/.test(e.message)) throw e; return entraProyecto(p, ''); });
          dentro = true; antes = await saldo(p);
          cuenta({ proyecto: E.proyecto, saldo: antes });
        }
        const r = await haceClip(p, descarga, E, c, cosas.length - i);
        E.hechos[c.indice] = r.archivo;
        cuenta({ hecho: c.indice, ...r });
      } catch (e) {
        if (e.todo || !b.connected) alto = b.connected ? e.message : 'La ventana del estudio se cerró.';
        // Un clip que Flow no pudo hacer no debería cobrarse: solo se devuelve al tope si el saldo lo confirma.
        const ahora = e.pide && antes !== null ? await saldo(p) : null, gastado = (E.tope || 0) - E.queda;
        if (ahora !== null && antes - ahora <= gastado - e.pide) { E.queda += e.pide; e.pide = 0; }
        // Un tropiezo que no costó nada se intenta una vez más. Si fue un rechazo por el contenido, no: eso lo decide el usuario.
        if (!alto && !e.pide && !repetidas.has(c.indice) && !/pol[ií]tic|polic|normas|violat|infring|prominent|safety|segurid|menor|minor|cuota/i.test(e.message)) { repetidas.add(c.indice); cuenta({ paso: `${c.titulo}: lo intento otra vez`, indice: c.indice }); i--; continue; }
        cuenta({ fallo: c.indice, motivo: alto || e.message, creditos: e.pide || 0 });
      }
    }
    if (dentro && b.connected) cuenta({ saldo: await saldo(p) });
    cuenta({ listo: true });
  } finally { await b.close().catch(() => {}); }
}

module.exports = { PERFIL, SENA, abrir, ajusta, bajaClip, busca, conSesion, costo, descargasEn, entraProyecto, esperaA, ponImagen, saldo };
if (require.main === module) {
  const orden = { entrar, sesion, hacer }[process.argv[2]];
  if (!orden) { console.error('Usa: node panel/navegador.js entrar | sesion | hacer <encargo.json>'); process.exit(1); }
  // Se deja terminar solo: en Windows, cortar de golpe con una conexión cerrándose hace fallar a Node.
  const sale = (c) => { process.exitCode = c; setTimeout(() => process.exit(c), 4000).unref(); };
  orden().then(() => sale(0), (e) => { cuenta({ error: e.message }); sale(1); });
}
