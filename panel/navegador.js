// La ventana de Google del estudio: un navegador aparte, con su propia sesión, que el panel maneja solo para hacer clips en
// Google Flow. No ve ni toca tus otras ventanas. Es un programa: cuenta lo que hace, una línea JSON por paso.
//   node panel/navegador.js entrar                 abre la ventana para que inicies sesión (una sola vez)
//   node panel/navegador.js sesion                 comprueba si la sesión sigue abierta
//   node panel/navegador.js hacer <encargo.json>   hace las voces (voz.js, sin ventana) y los clips, sin pasar del tope autorizado
// Si el usuario eligió Muse para los clips, los hace muse.js y tampoco se abre la ventana.
// Busca los botones por su icono, que es igual en todos los idiomas. Si Google cambia la página, para y lo dice: nunca pulsa a ciegas.
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const sistema = require('./sistema'), ritmo = require('./ritmo');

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
// Un corte de la conexión no es motivo para rendirse: se intenta otra vez, esperando un poco más cada vez.
const sinRed = (t) => /net::ERR_|ECONNRE|socket hang up/i.test(t);
async function ir(p, url, pausas = [3000, 10000, 30000]) {
  for (let i = 0; ; i++) {
    try { return await p.goto(url, { waitUntil: 'domcontentloaded' }); } catch (e) {
      if (!sinRed(e.message)) throw e;
      if (i === pausas.length) throw Object.assign(paraTodo('No hay conexión con Google Flow. Revisa tu internet y vuelve a intentarlo.'), { red: true });
      cuenta({ paso: 'Se cortó la conexión con Flow: lo intento otra vez' }); await espera(pausas[i]);
    }
  }
}
// Con sesión, Google pone en la página el botón de la cuenta, que lleva a “cerrar sesión”.
async function conSesion(p, veces = 20) {
  for (let i = 0; i < veces; i++, await espera(700)) if (await p.evaluate(() => location.host === 'flow.google.com' && !!document.querySelector('[href*="accounts.google.com/SignOutOptions"]')).catch(() => false)) return true;
  return false;
}
// Lo que el panel enseña sin tener que abrir la ventana: si hay sesión, tu saldo, lo que cuesta cada modelo y a qué hora se pidieron los últimos
// clips, para no ir demasiado rápido. Nada más se guarda.
const apuntado = () => { try { return JSON.parse(fs.readFileSync(SENA, 'utf8')); } catch { return {}; } }; // la primera vez no existe
const anota = (datos) => fs.writeFileSync(SENA, JSON.stringify({ ...apuntado(), ...datos }));
const anotaSesion = (bien) => anota({ sesion: bien ? new Date().toISOString() : '' });
async function sesion() {
  const b = await abrir();
  try {
    const p = (await b.pages())[0];
    await ir(p, FLOW);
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
// ¿Es el mismo clip, aunque venga en otro tamaño? Compara un cuadro diminuto por segundo: igual da menos de 2; dos clips distintos, más de 15.
function mismoClip(a, b) {
  const [x, y] = [a, b].map((f) => spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-an', '-vf', 'fps=1,scale=16:16:flags=area,format=gray', '-f', 'rawvideo', '-'], { windowsHide: true }).stdout || []);
  const n = Math.min(x.length, y.length);
  let suma = 0;
  for (let i = 0; i < n; i++) suma += Math.abs(x[i] - y[i]);
  return n > 0 && suma / n < 6;
}
// Lo que se descargue va directo a la carpeta del encargo, sin pasar por Descargas.
async function descargasEn(b, dir) {
  const c = await b.target().createCDPSession(), bajas = new Map(), ajenos = [];
  fs.mkdirSync(dir, { recursive: true });
  c.on('Browser.downloadWillBegin', (e) => bajas.set(e.guid, { archivo: path.join(dir, e.guid), nombre: e.suggestedFilename || '', estado: 'inProgress', visto: Date.now() }));
  c.on('Browser.downloadProgress', (e) => { const d = bajas.get(e.guid); if (d) Object.assign(d, { estado: e.state, visto: Date.now() }); });
  await c.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: dir, eventsEnabled: true });
  return {
    vistas: () => new Set(bajas.keys()),
    // Un clip que se quedó esperando su 1080p: si aparece más tarde, se reconoce por la imagen y no se confunde con el que toque entonces.
    tarde: (archivo) => ajenos.push(archivo),
    // Pulsa y espera el archivo. `previas`: las descargas que ya se conocían antes de pedir este clip.
    async pide(e, base, ms, previas) {
      await e.evaluate((x) => x.click());
      for (const fin = Date.now() + ms; ; await espera(300)) {
        const nuevas = [...bajas].filter(([guid]) => !previas.has(guid)), lista = nuevas.find(([, d]) => d.estado !== 'inProgress');
        if (!lista) {
          // Si ya está bajando se la deja terminar, mientras avance.
          if (Date.now() > fin && !nuevas.some(([, d]) => Date.now() - d.visto < 20000)) throw new Error('La descarga no llegó a empezar.');
          continue;
        }
        const [guid, d] = lista, ext = path.extname(d.nombre).toLowerCase() || '.bin';
        previas.add(guid);
        if (d.estado !== 'completed') throw new Error('La descarga se cortó.');
        if (ajenos.some((a) => mismoClip(a, d.archivo))) { fs.rmSync(d.archivo, { force: true }); continue; }
        let f = path.join(dir, base + ext);
        for (let i = 2; fs.existsSync(f); i++) f = path.join(dir, `${base}-${i}${ext}`);
        fs.renameSync(d.archivo, f);
        return f;
      }
    },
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
  return ((E.calidad === 'mejor' && con.find((m) => m.costo * faltan <= E.queda + E.falta)) || con.at(-1)).nombre;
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
  await ir(p, url || FLOW);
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
  if (!de) throw new Error('Antes hace falta otro clip: de ahí sale su imagen de referencia.');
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
// ---------- las cuentas ----------
// Un clip que Flow no pudo hacer no se cobra, pero el reembolso tarda unos minutos en verse en el saldo. Hasta entonces cuenta como gastado
// (`E.falta`), para no pasar nunca del máximo. Si al terminar no ha vuelto, se reconoce en el encargo siguiente (`E.debe`).
const gastado = (E) => (E.tope || 0) - E.queda;
function cuadra(E, ahora) {
  if (ahora === null || E.antes === null) return 0;
  const vuelto = Math.max(0, Math.min(E.falta, gastado(E) - (E.antes - ahora)));
  E.queda += vuelto; E.falta -= vuelto;
  return vuelto;
}
function abreCuentas(E, ahora) { E.falta = E.debe?.creditos || 0; E.antes = E.debe && ahora !== null ? E.debe.saldo : ahora; cuadra(E, ahora); }

// Un rechazo por el contenido (sus reglas o los derechos de otros) saldría igual si se repite.
const porContenido = (t) => /pol[ií]tic|polic|normas|violat|infring|prominent|safety|segurid|menor|minor|terceros|third.part|derechos|copyright/i.test(t);
// Google pide parar: vio un uso raro en la cuenta, o por ahora no deja pedir más. No se insiste ni se rodea: ahí se detiene todo.
const frena = (t) => /actividad (inusual|sospechosa)|(unusual|suspicious) activity|demasiad[ao]s? (solicitudes|peticiones|r[aá]pido)|too (many requests|quickly)|l[ií]mite (diario|de uso|de generaciones)|(daily|usage|rate) limit|cuota|quota/i.test(t);
// El aviso de Flow, sin los nombres de los iconos que lleva dentro ni lo del reembolso, que se comprueba con el saldo.
const loQueDice = (t) => corto(t.replace(/\b[a-z]+(_[a-z0-9]+)+\b/g, '').replace(/^\s*(warning|error|info|report)\b/i, '').replace(/(\s+(refresh|undo|replay|close))+\s*$/i, '').replace(/\s*(Se te reembolsar|You(.ll| will) be refunded)[\s\S]*$/i, '')).slice(0, 500);
async function haceClip(p, descargas, E, c, faltan) {
  await sinAvisos(p);
  const limpia = await busca(p, 'flow-base-prompt-box button', icono('close')); if (limpia) await pulsa(limpia); // restos del clip anterior
  if (!E.modelo) { cuenta({ paso: 'Compara lo que cuesta cada modelo de Flow' }); E.modelo = await eligeModelo(p, c, faltan, E); }
  await ajusta(p, c, E.modelo);
  const pide = await costo(p);
  if (pide === null) throw paraTodo('Flow no dice cuántos créditos cuesta el clip, así que no generé nada.');
  await p.keyboard.press('Escape'); await espera(400);
  // Si va a alcanzar en cuanto Flow devuelva lo que no hizo, se le dan unos minutos.
  for (let i = 0; i < 12 && pide > E.queda && pide <= E.queda + E.falta; i++) { cuenta({ paso: `${c.titulo}: espero a que Flow devuelva ${E.falta} créditos`, indice: c.indice }); await espera(15000); cuadra(E, await saldo(p)); }
  if (pide > E.queda) throw paraTodo(`Cada clip cuesta ${pide} créditos y de los que autorizaste quedan ${E.queda}.${E.falta ? ` Flow todavía no devuelve ${E.falta} de un clip que no hizo: vuelve a intentarlo en unos minutos.` : ''}`);
  for (const [i, x] of (c.imagenes || []).entries()) await ponImagen(p, imagenDe(E, x, `${c.indice}-${i}`), x.como);
  const caja = await p.waitForSelector('[role=textbox][contenteditable=true]', { visible: true });
  await llena(p, caja, corto(c.texto)); // en una sola línea: un salto podría enviarlo antes de tiempo
  if (corto(await caja.evaluate((e) => e.innerText)) !== corto(c.texto)) throw new Error('El texto no quedó completo en Flow y no generé nada.');
  await p.evaluate((s) => document.querySelectorAll(s).forEach((e) => { e.dataset.estudio = 'antes'; }), FICHA);
  const enviar = await p.waitForSelector('button[type=submit]:not([disabled])', { visible: true, timeout: 90000 }).catch(() => { throw new Error('Flow no dejó generar el clip.'); });
  await pulsa(enviar); anota(ritmo.pide(apuntado()));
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
    if (v.mal) { const freno = frena(v.mal); anota(ritmo.acaba({ mal: true, freno })); throw Object.assign(new Error('Flow no pudo hacerlo: ' + loQueDice(v.mal)), { pide, freno }); }
    if (v.hay && !v.va) { anota(ritmo.acaba()); break; }
    if (v.pct) cuenta({ paso: `${c.titulo}: ${v.pct} %`, indice: c.indice });
    await sinAvisos(p);
    if (!visto && Date.now() - ini > 45000) { const freno = frena(v.aviso || ''); anota(ritmo.acaba({ mal: true, freno: freno || undefined })); E.queda += pide; throw Object.assign(new Error('Flow no empezó el clip.' + (v.aviso ? ' Dice: ' + v.aviso.slice(0, 300) : '')), { freno }); }
    if (Date.now() - ini > 720000) { anota(ritmo.acaba({ mal: true })); throw Object.assign(new Error('Flow tardó más de 12 minutos con este clip. Búscalo en tu proyecto de Flow.'), { pagado: true, entrar: true }); }
  }
  cuenta({ paso: `${c.titulo}: lo descargo`, indice: c.indice });
  // Si no se puede descargar, el clip ya está hecho y pagado: no se vuelve a generar.
  const archivo = await bajaClip(p, descargas, c.nombre).catch((e) => { throw Object.assign(e, { pagado: true }); });
  return { archivo, creditos: pide, modelo: E.modelo };
}
// En 1080p si tu plan lo incluye sin gastar créditos; si no, en el tamaño original. Lo normal es que el de 1080p llegue en menos de un
// minuto, pero a veces Flow no lo entrega nunca: se le pide dos veces y no se espera más.
async function bajaClip(p, descargas, nombre) {
  const previas = descargas.vistas();
  let ultimo, no = '', pedido = false;
  for (const [tam, ms] of [['1080p', 60000], ['1080p', 60000], ['720p', 120000]]) {
    if (tam === no) continue;
    try {
      const ficha = await p.$(FICHA + '[data-estudio=nuevo]') || await p.$(FICHA);
      await ficha?.evaluate((e) => e.scrollIntoView({ block: 'center' })); await ficha?.hover(); await espera(700); // el botón sale al pasar el mouse
      const mas = await ficha?.evaluateHandle((f) => [...f.querySelectorAll('button')].find((b) => b.innerText.trim() === 'more_vert') || null);
      if (!mas?.asElement()) throw paraTodo('No encuentro el botón: puede que Google haya cambiado la página.');
      await mas.asElement().evaluate((e) => e.click()); await espera(700);
      await pulsa(await esperaA(p, '[role=menuitem]', icono('download'), 'la opción de descargar'));
      await esperaA(p, '[role=menuitem]', /\b\d{3,4}p\b/, 'los tamaños de descarga');
      const item = await busca(p, '[role=menuitem]:not([disabled]):not([aria-disabled=true])', new RegExp(`^\\s*${tam}(?![\\s\\S]*(cr[eé]dit|actualizar|upgrade))`, 'i'));
      if (item) {
        const antes = pedido; pedido = true;
        const f = await descargas.pide(item, nombre, ms, previas);
        if (antes) descargas.tarde(f);
        return f;
      }
      no = tam;
    } catch (e) { ultimo = e; }
    for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await espera(200); }
  }
  // Se vuelve a entrar al proyecto antes del clip siguiente: así una descarga de este ya no puede llegar tarde y confundirse con la suya.
  throw Object.assign(new Error(corto('El clip está hecho en tu proyecto de Flow, pero no pude descargarlo. ' + (ultimo?.message || ''))), { todo: ultimo?.todo, entrar: true });
}

// ---------- la tanda: los clips en orden ----------
// Los clips se piden de uno en uno, con una pausa entre ellos (ritmo.js). La ventana sigue abierta mientras tanto.
const aLas = (t) => new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
const PORQUE = { aviso: 'Google avisó hace poco y voy con calma', fallo: 'el anterior no salió', muchos: 'hoy ya van varios clips' };
async function aguarda(ventana, c) {
  for (let t; (t = ventana.turno()).a > Date.now() && ventana.viva(); await espera(Math.min(t.a - Date.now(), 2000))) cuenta({ paso: `Pausa entre clips: pido «${c.titulo}» a las ${aLas(t.a)}${t.por ? ', porque ' + PORQUE[t.por] : ''}`, indice: c.indice });
}
// `ventana` hace el trabajo de verdad (entra, haz, saldo, turno y viva); aquí solo se decide qué pasa cuando algo falla, y así se prueba sin Google.
async function tanda(E, cosas, ventana, pausa = 5000) {
  let alto = null, dentro = false, empezo = false; // alto: lo que impide seguir también con los demás
  const repetidos = new Set();
  for (let i = 0; i < cosas.length; i++) {
    const c = cosas[i];
    if (!alto) { await aguarda(ventana, c); if (!ventana.viva()) alto = { motivo: 'La ventana del estudio se cerró.' }; }
    if (alto) { cuenta({ fallo: c.indice, ...alto }); continue; }
    cuenta({ paso: c.titulo, indice: c.indice });
    try {
      if (!dentro) { await ventana.entra(); dentro = true; }
      if (!empezo) { const n = await ventana.saldo(); abreCuentas(E, n); empezo = true; cuenta({ proyecto: E.proyecto, saldo: n, gastado: gastado(E) }); }
      const r = await ventana.haz(c, cosas.length - i);
      E.hechos[c.indice] = r.archivo;
      cuenta({ hecho: c.indice, ...r, gastado: gastado(E) });
    } catch (e) {
      if (e.entrar) dentro = false;
      if (e.pide && !e.pagado) { E.falta += e.pide; cuadra(E, await ventana.saldo()); }
      if (e.freno) alto = { motivo: 'No lo pedí: Google ya había pedido parar.', freno: true };
      else if (!ventana.viva()) alto = { motivo: 'La ventana del estudio se cerró.' };
      else if (e.todo) alto = { motivo: e.entrar ? 'No lo pedí, porque el clip anterior no se pudo descargar.' : e.message };
      // Un tropiezo se intenta una vez más, al final: mientras, Flow devuelve los créditos. Un rechazo por el contenido no se repite, porque
      // antes hay que cambiar el clip; y uno que ya está pagado, nunca.
      const rechazo = !alto && (e.rechazo ?? porContenido(e.message));
      if (!alto && !rechazo && !e.pagado && !repetidos.has(c.indice)) {
        repetidos.add(c.indice); cosas.push(c);
        cuenta({ paso: `${c.titulo}: lo intento otra vez al final`, indice: c.indice, gastado: gastado(E) });
        if (i === cosas.length - 2) await espera(pausa);
        continue;
      }
      cuenta({ fallo: c.indice, motivo: e.entrar || e.freno || !alto ? e.message : alto.motivo, rechazo, freno: !!e.freno, gastado: gastado(E) });
    }
  }
  if (!empezo || !ventana.viva()) return;
  const n = await ventana.saldo(); cuadra(E, n);
  cuenta({ saldo: n, gastado: gastado(E), debe: E.falta && n !== null ? { creditos: E.falta, saldo: n } : null });
}

// ---------- el encargo completo: primero las voces, que no necesitan la ventana, y después los clips en orden ----------
// La voz se transcribe mientras se hacen los clips: quien arma el video ya encuentra el segundo de cada palabra y lo que no coincide con el
// guion. Si no se puede (falta Python o el modelo), no pasa nada: lo hará quien arme el video.
async function transcribe(E, c, voz) {
  const guion = path.join(E.carpeta, c.nombre + '.txt'), salida = path.join(E.carpeta, c.nombre + '.palabras.json');
  fs.rmSync(salida, { force: true }); // la de una voz anterior ya no vale
  fs.writeFileSync(guion, c.texto);
  await new Promise((si) => {
    const h = spawn('python', [path.join(RAIZ, 'herramientas', 'transcribir.py'), voz, '-o', salida, '--guion', guion, '--sin-descargar'], { cwd: RAIZ, stdio: 'ignore', windowsHide: true });
    const t = setTimeout(() => h.kill(), 300000);
    h.on('error', si); h.on('close', () => { clearTimeout(t); si(); });
  });
}
async function hacer() {
  const E = { hechos: {}, ...JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) }, { habla } = require('./voz')(RAIZ);
  Object.assign(E, { queda: E.tope || 0, falta: 0, antes: null });
  const transcritas = [];
  for (const c of E.cosas.filter((x) => x.tipo === 'voz')) {
    cuenta({ paso: `${c.titulo}: la genero`, indice: c.indice });
    try {
      const f = path.join(E.carpeta, c.nombre + '.wav');
      fs.writeFileSync(f, await habla(c));
      E.hechos[c.indice] = f;
      cuenta({ hecho: c.indice, archivo: f, creditos: 0 });
      transcritas.push(transcribe(E, c, f).catch(() => {}));
    } catch (e) { cuenta({ fallo: c.indice, motivo: e.message, creditos: 0 }); }
  }
  const clips = E.cosas.filter((c) => c.tipo === 'clip');
  const termina = async () => { if (transcritas.length) { cuenta({ paso: 'Anoto en qué segundo cae cada palabra' }); await Promise.all(transcritas); } cuenta({ listo: true }); };
  if (!clips.length) return termina();
  // Un clip que toma su imagen de otro va siempre después de ese.
  const cosas = [], puestos = new Set();
  const pon = (c) => { if (!c || puestos.has(c)) return; puestos.add(c); for (const x of c.imagenes || []) pon(clips.find((k) => k.indice === x.indice)); cosas.push(c); };
  clips.forEach(pon);
  if (E.con === 'muse') { const muse = require('./muse'); await tanda(E, cosas, muse(RAIZ).ventana(E, { cuenta, imagenDe }), muse.PAUSA); return termina(); }
  // Después de un aviso de Google la espera es larga: se deja para luego y, mientras, el panel puede trabajar en otros videos.
  const turno = () => ritmo.turno(apuntado()), { a } = turno();
  if (a - Date.now() > ritmo.CALMA) { cuenta({ espera: a }); return termina(); }
  await aguarda({ turno, viva: () => true }, cosas[0]);
  const b = await abrir();
  try {
    const p = (await b.pages())[0], descargas = await descargasEn(b, E.carpeta);
    p.setDefaultTimeout(30000);
    await (await p.createCDPSession()).send('Emulation.setFocusEmulationEnabled', { enabled: true }); // sigue aunque uses otra ventana
    await tanda(E, cosas, {
      entra: async () => { E.proyecto = await entraProyecto(p, E.proyecto).catch((e) => { if (!E.proyecto || e.red || /sesión/.test(e.message)) throw e; return entraProyecto(p, ''); }); },
      haz: (c, faltan) => haceClip(p, descargas, E, c, faltan),
      saldo: () => saldo(p), turno, viva: () => b.connected,
    });
    await b.close().catch(() => {});
    await termina();
  } finally { await b.close().catch(() => {}); }
}

module.exports = { PERFIL, SENA, abreCuentas, abrir, ajusta, bajaClip, busca, conSesion, costo, cuadra, descargasEn, entraProyecto, esperaA, frena, gastado, ir, loQueDice, mismoClip, ponImagen, porContenido, saldo, tanda, transcribe };
if (require.main === module) {
  const orden = { entrar, sesion, hacer }[process.argv[2]];
  if (!orden) { console.error('Usa: node panel/navegador.js entrar | sesion | hacer <encargo.json>'); process.exit(1); }
  // Se deja terminar solo: en Windows, cortar de golpe con una conexión cerrándose hace fallar a Node.
  const sale = (c) => { process.exitCode = c; setTimeout(() => process.exit(c), 4000).unref(); };
  orden().then(() => sale(0), (e) => { cuenta({ error: e.message }); sale(1); });
}
