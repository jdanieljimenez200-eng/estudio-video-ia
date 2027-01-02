// La voz (voz.js) y los clips (navegador.js) que el estudio hace solo con Google: prepara el encargo de una petición y guarda cada
// archivo en cuanto llega. No trabaja ninguna IA; los créditos de Flow se gastan solo hasta el tope que autorizó el usuario.
// Los clips también se pueden hacer con Muse, de Meta (muse.js), si el usuario lo elige: ahí el tope es dinero y se lleva aparte, en `muse`.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const sistema = require('./sistema');
const ritmo = require('./ritmo');
const { CENTAVOS, cuesta, dura } = require('./muse');

module.exports = ({ raiz, externo, falso, fallo, texto, aSlug, rutaSegura, clase, rel }) => {
  const voz = require('./voz')(raiz), muse = require('./muse')(raiz);
  const SENA = path.join(raiz, '.navegador', 'estudio.json'), ENCARGOS = path.join(raiz, 'borradores', 'navegador');
  const usa = (x, que) => que.test(String(x?.herramienta || '').trim());
  const esFlow = (x) => usa(x, /^google flow$/i), esVoz = (x) => usa(x, /^google ai studio$/i);
  const lista = (p) => (Array.isArray(p.externos) ? p.externos : []);
  // Lo que falta y el estudio puede hacer solo.
  const pendientes = (p) => lista(p).map((x, indice) => ({ x, indice, tipo: esFlow(x) ? 'clip' : esVoz(x) ? 'voz' : '' })).filter((c) => c.tipo && c.x.prompt && !c.x.archivo);

  // Lo que Flow rechazó por su contenido, tal como estaba escrito: si cambian el texto o las imágenes, deja de contar.
  const huella = (x) => crypto.createHash('sha1').update(JSON.stringify([x.prompt, x.imagenes || []])).digest('hex').slice(0, 12);
  const rechaza = (p, i) => { const g = p.google ||= {}; g.rechazos = [...new Set([...(g.rechazos || []), huella(lista(p)[i])])]; };
  const rechazados = (p) => pendientes(p).filter((c) => c.tipo === 'clip' && p.google?.rechazos?.includes(huella(c.x))).map((c) => c.indice);

  // Los clips que Muse ya tiene pedidos, y pagados, se apuntan con esa misma huella: si algo se corta, se recogen sin pagarlos otra vez.
  const conMuse = (p) => p.google?.con === 'muse', pedido = (p, x) => p.muse?.pedidos?.[huella(x)], segundos = (x) => Number(/\d+/.exec(String(x.duracion || ''))?.[0]) || 8;
  const apunta = (p, i, id) => { const m = p.muse ||= {}; m.pedidos = { ...m.pedidos, [huella(lista(p)[i])]: id || undefined }; };
  const centavos = (x) => cuesta(segundos(x));
  // Lo que costaría hacer con Muse los clips que faltan.
  function enMuse(p) {
    const l = pendientes(p).filter((c) => c.tipo === 'clip'), nuevos = l.filter((c) => !pedido(p, c.x));
    return { clips: nuevos.length, pagados: l.length - nuevos.length, segundos: nuevos.reduce((t, c) => t + dura(segundos(c.x)), 0), centavos: nuevos.reduce((t, c) => t + centavos(c.x), 0) };
  }

  // ¿La corrección de la IA respeta lo que aprobó el usuario? Las mismas piezas, en el mismo orden y con las mismas frases; lo ya hecho no se toca.
  const frases = (t) => [...String(t || '').matchAll(/["“”«]([^"“”«»]+)["“”»]/g)].map((m) => m[1].trim());
  const fijo = (x) => JSON.stringify([x.herramienta, x.titulo, x.formato, x.duracion, x.archivo || '', !esFlow(x) ? x.prompt : x.archivo ? '' : frases(x.prompt)]);
  const mismas = (antes, p) => lista(antes).length === lista(p).length && lista(antes).every((x, i) => fijo(x) === fijo(lista(p)[i]));

  // Voces de Google AI Studio, por si la petición solo la nombra en las indicaciones.
  const VOCES = /\b(Zephyr|Puck|Charon|Kore|Fenrir|Leda|Orus|Aoede|Callirrhoe|Autonoe|Enceladus|Iapetus|Umbriel|Algieba|Despina|Erinome|Algenib|Rasalgethi|Laomedeia|Achernar|Alnilam|Schedar|Gacrux|Pulcherrima|Achird|Zubenelgenubi|Vindemiatrix|Sadachbia|Sadaltager|Sulafat|Fola)\b/;

  // ---------- el programa que maneja la ventana ----------
  // Con Muse no hay ventana que simular: las pruebas usan el programa de verdad contra un servidor propio.
  const lanzar = (deVerdad, ...args) => {
    const [exe, ...antes] = falso && !deVerdad ? [...falso, 'navegador'] : [process.execPath, path.join(__dirname, 'navegador.js')];
    return spawn(exe, [...antes, ...args], { cwd: raiz, stdio: ['ignore', 'pipe', 'ignore'], ...sistema.GRUPO });
  };
  function oir(hijo, f) {
    let resto = '';
    hijo.stdout.setEncoding('utf8').on('data', (t) => {
      const l = (resto + t).split('\n'); resto = l.pop();
      for (const x of l) { let o; try { o = JSON.parse(x); } catch { continue; } f(o); }
    });
  }
  // Para “Revisar mi equipo”: las dos conexiones que se hacen una sola vez.
  function revisar() {
    const g = estado();
    return [
      { nombre: 'Clips de Google Flow', para: 'El estudio genera los clips con tus créditos, hasta el máximo que tú pongas', ok: g.conectado, detalle: g.conectado ? 'Conectado' : '', opcional: true, arreglo: 'Se conecta una sola vez.', accion: g.navegador ? ['conectar', 'Conectar'] : null },
      { nombre: 'Clips de Muse', para: 'Otra forma de hacer los clips, de pago: Meta cobra cada segundo y tú pones el máximo', ok: g.muse.conectado, detalle: g.muse.conectado ? 'Conectado' : '', opcional: true, arreglo: 'Se conecta una sola vez.', accion: ['conectamuse', 'Conectar'] },
      { nombre: 'Voz de Google', para: 'El estudio narra los videos solo, gratis', ok: g.voz, detalle: g.voz ? 'Conectada' : '', opcional: true, arreglo: 'Se conecta una sola vez.', accion: ['conectavoz', 'Conectar'] },
    ];
  }
  let ventana = null, paso = '', aviso = '';
  function conectar() {
    if (ventana) throw fallo(409, 'La ventana para iniciar sesión ya está abierta.');
    if (!falso && !sistema.navegadorEstudio()) throw fallo(409, 'Falta un navegador compatible: Google Chrome, Brave, Microsoft Edge o Vivaldi.');
    paso = 'Abriendo la ventana…'; aviso = '';
    const v = ventana = lanzar(false, 'entrar'), cierra = () => { if (ventana === v) ventana = null; };
    oir(v, (o) => { if (o.paso) paso = o.paso; if (o.error) aviso = o.error; });
    v.on('error', (e) => { aviso = e.message; cierra(); }); v.on('close', cierra);
    return {};
  }
  function estado() {
    let d = {}; try { d = JSON.parse(fs.readFileSync(SENA, 'utf8')); } catch { /* todavía no se ha conectado */ }
    const freno = Date.now() - (d.freno || 0) < 864e5; // Google pidió parar hace menos de un día: vale para toda la cuenta
    return { conectado: !!d.sesion, voz: voz.conectada(), muse: { conectado: muse.conectada(), centavos: CENTAVOS }, saldo: d.saldo ?? null, precios: d.precios || [], freno, libre: ritmo.turno(d).a, tardan: Array.from({ length: 20 }, (_, i) => ritmo.minutos(d, i + 1)), entrando: ventana ? paso : '', aviso, navegador: falso ? 'Chrome' : sistema.navegadorEstudio()?.nombre || '' };
  }

  // Guarda la clave de la voz si sirve, y hace una frase corta: mejor oírla ahora que descubrir un problema a mitad de un video.
  async function conectarVoz(clave) {
    try { await voz.conectar(clave); } catch (e) { throw fallo(400, e.message); }
    const f = path.join(ENCARGOS, 'voz', 'muestra.wav');
    try {
      const b = await voz.habla({ texto: 'Listo. Ya puedo narrar tus videos.', estilo: 'Español de México, cálido y natural' });
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, b);
      return { muestra: rel(f) };
    } catch (e) { return { aviso: e.message }; }
  }

  // La clave de Muse se comprueba sin gastar: aquí no hay muestra, porque costaría dinero.
  async function conectarMuse(clave) { try { await muse.conectar(clave); } catch (e) { throw fallo(400, e.message); } return {}; }

  // ---------- el encargo ----------
  // Lo que se puede hacer ahora mismo: las voces con su clave; los clips con su cuenta conectada y algo autorizado (o ya pagado).
  const listas = (p) => {
    const g = estado(), deMuse = conMuse(p);
    return pendientes(p).filter(({ x, tipo }) => (tipo === 'voz' ? g.voz : deMuse ? g.muse.conectado && (p.muse?.queda > 0 || !!pedido(p, x)) : g.conectado && (p.google?.queda > 0 || !!p.google?.debe)));
  };
  // Imágenes que acompañan a un clip: archivos de su propia marca, o un cuadro de otro clip de la misma petición.
  const suya = (r, marca) => [`entrada/${marca}/`, `material-externo/${marca}/`, `marcas/${marca}/`, `proyectos/${marca}-`, `borradores/${marca}-`].some((x) => r.startsWith(x));
  const imagenes = (p, x) => (Array.isArray(x.imagenes) ? x.imagenes : []).slice(0, 3).map((m) => {
    const como = /^(inicio|final)$/.test(m?.como) ? m.como : 'referencia';
    if (m?.de !== undefined) {
      const indice = Number.isInteger(m.de) ? m.de - 1 : lista(p).findIndex((y) => y.titulo === m.de), otro = lista(p)[indice];
      return otro && otro !== x && esFlow(otro) ? { indice, como, ...(Number.isFinite(m.segundo) ? { segundo: m.segundo } : {}) } : null;
    }
    const r = String(typeof m === 'string' ? m : m?.ruta || '').replace(/\\/g, '/'), f = rutaSegura(r);
    return f && suya(r, p.marca) && clase(f) === 'imagen' ? { archivo: f, como } : null;
  }).filter(Boolean);
  function encargo(id, p) {
    const g = p.google || {}, deMuse = conMuse(p), carpeta = path.join(ENCARGOS, id), hechos = {}, pedidos = {};
    lista(p).forEach((x, i) => { const f = x.archivo && rutaSegura(x.archivo); if (f) hechos[i] = f; });
    const cosas = listas(p).map(({ x, indice, tipo }) => {
      const titulo = texto(x.titulo, 80) || (tipo === 'voz' ? 'La voz' : 'Clip ' + (indice + 1)), una = { indice, tipo, titulo, texto: x.prompt };
      if (tipo === 'voz') return { ...una, nombre: 'voz-' + aSlug(id), voz: texto(x.voz, 40) || VOCES.exec(x.indicaciones || '')?.[1] || '', estilo: texto(x.indicaciones, 600) };
      if (deMuse && pedido(p, x)) pedidos[indice] = pedido(p, x);
      return { ...una, nombre: (deMuse ? 'muse-' : 'flow-') + (aSlug(titulo) || 'clip'), formato: texto(x.formato, 10) || '9:16', segundos: segundos(x), imagenes: imagenes(p, x) };
    });
    fs.mkdirSync(carpeta, { recursive: true });
    const archivo = path.join(carpeta, 'encargo.json');
    fs.writeFileSync(archivo, JSON.stringify(deMuse ? { con: 'muse', carpeta, tope: p.muse?.queda || 0, pedidos, hechos, cosas } : { carpeta, proyecto: g.proyecto || '', modelo: g.modelo || '', calidad: g.calidad || 'barato', tope: g.queda || 0, debe: g.debe, hechos, cosas }, null, 2));
    return { archivo, cosas, con: deMuse ? 'muse' : 'flow' };
  }
  // Pasa un archivo recién hecho al material de la marca, sin pisar ninguno, y lo apunta en la petición.
  function recoger(p, o) {
    const dir = path.join(externo, p.marca), ext = path.extname(o.archivo).toLowerCase(), base = path.basename(o.archivo, path.extname(o.archivo)), x = lista(p)[o.hecho];
    fs.mkdirSync(dir, { recursive: true });
    let destino = path.join(dir, base + ext);
    for (let i = 2; fs.existsSync(destino); i++) destino = path.join(dir, `${base}-${i}${ext}`);
    fs.copyFileSync(o.archivo, destino, fs.constants.COPYFILE_EXCL);
    if (x && !x.archivo) x.archivo = rel(destino);
  }
  return { esFlow, esVoz, pendientes, apunta, centavos, enMuse, conectarMuse, quitarMuse: muse.olvidar, rechaza, rechazados, mismas, listas, conectar, conectarVoz, quitarVoz: voz.olvidar, revisar, estado, encargo, recoger, oir, hacer: (e) => lanzar(e.con === 'muse', 'hacer', e.archivo), ocupada: () => !!ventana };
};
