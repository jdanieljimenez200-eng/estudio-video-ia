// Panel local del estudio. Sin dependencias: node panel/servidor.js [--abrir]
// El panel escribe en peticiones/, virales/, material-externo/ y panel/{cache,registros}/; en marcas/ solo al dar
// de alta una marca, completar su ficha o subirle archivos (nunca sobrescribe). Las skills se manejan en skills.js, se buscan en descubrir.js y se traen de GitHub con repositorio.js. entrada/ solo se lee. "Empezar ya" arranca
// Claude Code, Codex, Antigravity, OpenCode o Muse Code sobre el proyecto (ver MOTORES). Lo propio de cada sistema está en sistema.js.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');
const sistema = require('./sistema');
const { enPath, deNpm } = sistema;
const guardia = require('./guardia'), { dolares } = require('./muse');

const RAIZ = path.resolve(__dirname, '..');
const PUERTO = Number(process.env.PORT) || 4400;
const PETICIONES = path.join(RAIZ, 'peticiones');
const ARCHIVADAS = path.join(PETICIONES, 'archivadas');
const CACHE = path.join(__dirname, 'cache');
const REGISTROS = path.join(__dirname, 'registros');
const VIRALES = path.join(RAIZ, 'virales');
const EXTERNO = path.join(RAIZ, 'material-externo'); // lo que el usuario genera fuera (Google Flow, etc.)
const VISIBLES = ['marcas', 'entrada', 'salida', 'borradores', 'proyectos', 'material-externo'];
const ESTADOS = ['nueva', 'en-proceso', 'por-aprobar', 'falta-material', 'lista'];
const TIPOS = ['crear', 'editar', 'shorts', 'imagen', 'virales'];
const FORMATOS = ['9x16', '16x9', '1x1', '4x5'];
const MIME = {
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/mp4',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};
fs.mkdirSync(ARCHIVADAS, { recursive: true });
fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(REGISTROS, { recursive: true });
fs.mkdirSync(EXTERNO, { recursive: true });

// ---------- utilidades ----------
const listar = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const info = (f) => { try { return fs.statSync(f); } catch { return null; } };
const rel = (f) => path.relative(RAIZ, f).split(path.sep).join('/');
const clase = (n) => (MIME[path.extname(n).toLowerCase()] || '').split('/')[0] || null;

function medios(dir, prof = 0) {
  const out = [];
  for (const e of listar(dir)) {
    if (e.name.startsWith('.')) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { if (prof > 0) out.push(...medios(f, prof - 1)); continue; }
    const tipo = clase(e.name);
    const st = tipo && info(f);
    if (st) out.push({ ruta: rel(f), nombre: e.name, tipo, peso: st.size, fecha: st.mtimeMs });
  }
  return out;
}

// Resuelve una ruta pedida por el navegador; null si se sale de las carpetas visibles.
function rutaSegura(r) {
  if (typeof r !== 'string' || !r || r.includes('\0')) return null;
  try {
    const real = fs.realpathSync(path.resolve(RAIZ, r));
    const partes = path.relative(fs.realpathSync(RAIZ), real).split(path.sep);
    return VISIBLES.includes(partes[0]) ? real : null;
  } catch { return null; }
}

// ---------- lectura del estudio ----------
function seccion(md, patron) {
  const partes = md.split(/^## /m).slice(1);
  return partes.find((p) => patron.test(p.split('\n')[0])) || '';
}

const filasTabla = (txt) => txt.split('\n').filter((l) => /^\s*\|/.test(l))
  .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));

// Papel de cada color según la ficha: manda el nombre del rol y, si no lo hay, lo que diga la columna de uso.
function leerTema(md) {
  const filas = filasTabla(seccion(md, /colores|paleta/i)).map((c) => ({ rol: c[0], todo: c.join(' '), hex: (c.join(' ').match(/#[0-9a-f]{6}\b/i) || [])[0] })).filter((f) => f.hex);
  const busca = (rol, uso) => (filas.find((f) => rol.test(f.rol)) || (uso && filas.find((f) => uso.test(f.todo))) || {}).hex || '';
  return { principal: busca(/^principal/i, /principal/i), segundo: busca(/^acento/i) || busca(/^secundario/i), fondo: busca(/^fondo/i, /fondo base/i), texto: busca(/^texto/i) };
}

const HUECO = /#?\[[@#]?PENDIENTE\]/;
function leerMarca(slug) {
  const dir = path.join(RAIZ, 'marcas', slug);
  const md = leer(path.join(dir, 'marca.md'));
  const nombre = (md.match(/\*\*Nombre(?: comercial)?:\*\*\s*([^\n(]+)/) || [])[1];
  const colores = [...new Set((seccion(md, /colores|paleta/i).match(/#[0-9a-f]{6}\b/gi) || []).map((c) => c.toUpperCase()))].slice(0, 12);
  const sinCitas = md.split('\n').filter((l) => !l.startsWith('>'));
  const pendientes = sinCitas.filter((l) => HUECO.test(l)).map((linea) => ({ linea: linea.replace(/\r$/, ''), texto: linea.replace(/[*_|]/g, ' ').replace(/^\s*-\s/, '').replace(/#?\[[@#]?PENDIENTE\]/g, '…').replace(/\s+/g, ' ').trim() }));
  const plantillas = filasTabla(seccion(md, /plantillas aprobadas/i)).filter((c) => /^`/.test(c[0]))
    .map((c) => ({ nombre: c[0].replace(/`/g, ''), formato: c[1] || '', descripcion: (c[2] || '').replace(/[`*]/g, ''), fecha: c[3] || '' }));
  const logos = medios(path.join(dir, 'logos'), 1).filter((m) => m.tipo === 'image');
  const musica = medios(path.join(dir, 'musica'), 1).filter((m) => m.tipo === 'audio');
  const faltan = [];
  if (!md) faltan.push('Ficha marca.md');
  if (!logos.length) faltan.push('Logo');
  if (!musica.length) faltan.push('Música');
  return {
    slug, nombre: (nombre || slug).replace(/[*`]/g, '').trim().replace(/\.$/, ''), colores, tema: leerTema(md), pendientes, faltan, plantillas, logos, musica,
    referencias: medios(path.join(dir, 'referencias'), 1),
  };
}

function leerRegistro(slug) {
  return filasTabla(leer(path.join(RAIZ, 'salida', slug, 'registro.md')))
    .filter((c) => /^\d{4}-/.test(c[0]))
    .map((c) => ({ archivo: c[1] || '', duracion: c[3] || '', descripcion: c.slice(4).join(' | ').replace(/[`*]/g, '') }));
}

const REDES = { instagram: 5, tiktok: 5, facebook: 3, youtube: 3 }; // red -> máximo de hashtags
const redesDe = (l) => Object.keys(REDES).filter((r) => Array.isArray(l) && l.includes(r));
// Los copys viven junto a los videos: salida/[marca]/copys/[entrega].json
const rutaCopys = (clave) => { const [m, ...r] = clave.split('/'); return path.join(RAIZ, 'salida', m, 'copys', r.join('/') + '.json'); };
const leerCopys = (clave) => { try { const c = JSON.parse(leer(rutaCopys(clave))); return c.redes ? c : null; } catch { return null; } };

// La revisión del sonido que deja herramientas/sonido.py: salida/[marca]/sonido/[archivo].json
const leerSonido = (slug, nombre) => { try { const s = JSON.parse(leer(path.join(RAIZ, 'salida', slug, 'sonido', nombre + '.json'))); return Array.isArray(s.puntos) ? s : null; } catch { return null; } };

// Las skills que abrió la IA para hacerlo: salida/[marca]/skills/[archivo].json. Lo escribe el panel o, si el video se hizo por chat, la propia IA.
const leerSkills = (slug, nombre) => { try { const s = JSON.parse(leer(path.join(RAIZ, 'salida', slug, 'skills', nombre + '.json'))); return Array.isArray(s.skills) ? { lista: skills.unir(s.skills), de: texto(s.de, 40), pedidas: Array.isArray(s.pedidas) ? s.pedidas : [], nota: texto(s.nota, 200) } : null; } catch { return null; } };

const VARIANTE = /-(4k|sin-musica|musica-baja|solo-efectos|sin-audio|ligero)$/;
function leerEntregas(slug, registro) {
  const hay = (c) => new Set(listar(path.join(RAIZ, 'salida', slug, c)).map((e) => e.name));
  const grupos = new Map(), revisados = hay('sonido'), anotados = hay('skills');
  for (const m of medios(path.join(RAIZ, 'salida', slug), 2)) {
    const base = m.nombre.replace(/\.[^.]+$/, '');
    const p = base.match(/^[^_]+_([^_]+)_([^_]+)_(\d{4}-\d{2}-\d{2})(-[a-z0-9-]+)?_(\d+x\d+)(?:_v(\d+))?$/);
    let tema = p ? p[2] : base;
    const variantes = [];
    for (let q; (q = tema.match(VARIANTE)); tema = tema.replace(VARIANTE, '')) variantes.unshift(q[1]);
    if (p && p[4]) variantes.push(p[4].slice(1));
    const fila = registro.find((r) => r.archivo.includes(m.nombre)) || registro.find((r) => r.archivo.includes(base + '.'));
    const v = {
      ...m, variante: variantes.join(' ').replace(/-/g, ' '), version: p && p[6] ? Number(p[6]) : 1,
      duracion: fila ? fila.duracion : '', descripcion: fila ? fila.descripcion : '', sonido: revisados.has(m.nombre + '.json') ? leerSonido(slug, m.nombre) : null,
      skills: anotados.has(m.nombre + '.json') ? leerSkills(slug, m.nombre) : null,
    };
    const clave = p ? [p[1], tema, p[3], p[5]].join('_') : base;
    if (!grupos.has(clave)) grupos.set(clave, { clave: slug + '/' + clave, marca: slug, tipo: p ? p[1] : m.tipo, tema, fecha: p ? p[3] : new Date(m.fecha).toISOString().slice(0, 10), formato: p ? p[5] : '', versiones: [] });
    grupos.get(clave).versiones.push(v);
  }
  // Primero la versión más nueva y completa: sin variante y con el número más alto.
  for (const g of grupos.values()) { const c = leerCopys(g.clave); if (c) g.copys = c; }
  for (const g of grupos.values()) g.versiones.sort((a, b) => (a.variante ? 1 : 0) - (b.variante ? 1 : 0) || b.version - a.version || b.peso - a.peso);
  return [...grupos.values()];
}

function leerProyectos(slugs) {
  return listar(path.join(RAIZ, 'proyectos')).filter((e) => e.isDirectory()).map((e) => {
    const dir = path.join(RAIZ, 'proyectos', e.name);
    // El slug más largo que coincida, por si una marca empieza igual que otra.
    const marca = slugs.filter((s) => e.name.startsWith(s + '-')).sort((a, b) => b.length - a.length)[0] || null;
    const borr = path.join(RAIZ, 'borradores', e.name);
    const previews = medios(borr, 0).filter((m) => m.tipo === 'video').sort((a, b) => b.fecha - a.fecha);
    const hojas = medios(path.join(borr, 'snaps'), 0).filter((m) => m.nombre.startsWith('contact-sheet'));
    const indice = info(path.join(dir, 'index.html')) || info(dir);
    return {
      id: e.name, marca, nombre: marca ? e.name.slice(marca.length + 1) : e.name, ruta: rel(dir),
      fecha: Math.max(indice ? indice.mtimeMs : 0, previews[0] ? previews[0].fecha : 0), previews, hojas,
    };
  }).sort((a, b) => b.fecha - a.fecha);
}

const marcaDe = (nombre, slugs) => slugs.filter((s) => nombre.startsWith(s + '-')).sort((a, b) => b.length - a.length)[0] || null;
const BORRADORES = path.join(RAIZ, 'borradores');
// Trabajo interno de las herramientas: cuadros sueltos de Blender, copias del sonido y clips a medio revisar. No es nada que el usuario tenga que ver.
const INTERNAS = ['blender', 'sonido', 'navegador'];
// Resumen por carpeta; el contenido completo se pide aparte porque son miles de archivos.
function leerBorradores(slugs) {
  const resumen = (id, nombre, marca, l) => {
    const videos = l.filter((m) => m.tipo === 'video').sort((a, b) => b.fecha - a.fecha);
    const imagenes = l.filter((m) => m.tipo === 'image');
    return {
      id, nombre, marca, videos: videos.length, imagenes: imagenes.length, audios: l.length - videos.length - imagenes.length,
      portada: (videos[0] || imagenes.find((m) => !m.nombre.startsWith('contact-sheet')) || imagenes[0] || {}).ruta || null,
      fecha: l.reduce((f, m) => Math.max(f, m.fecha), 0),
    };
  };
  const out = listar(BORRADORES).filter((e) => e.isDirectory() && !e.name.startsWith('.') && !INTERNAS.includes(e.name)).map((e) => {
    const marca = marcaDe(e.name, slugs);
    return resumen(e.name, marca ? e.name.slice(marca.length + 1) : e.name, marca, medios(path.join(BORRADORES, e.name), 4));
  });
  out.push(resumen('.', 'Archivos sueltos', null, medios(BORRADORES, 0)));
  return out.filter((b) => b.portada || b.audios).sort((a, b) => b.fecha - a.fecha);
}
function verBorrador(id) {
  const suelto = id === '.';
  if (!suelto && !listar(BORRADORES).some((e) => e.isDirectory() && e.name === id)) throw fallo(404, 'Ese borrador ya no existe.');
  const dir = suelto ? BORRADORES : path.join(BORRADORES, id);
  const grupos = {};
  for (const m of medios(dir, suelto ? 0 : 4)) (grupos[path.relative(dir, path.dirname(path.join(RAIZ, m.ruta))).split(path.sep).join('/')] ||= []).push(m);
  const orden = { video: 0, image: 1, audio: 2 };
  return Object.entries(grupos).map(([carpeta, l]) => ({ carpeta, archivos: l.sort((a, b) => orden[a.tipo] - orden[b.tipo] || (a.tipo === 'video' ? b.fecha - a.fecha : a.nombre.localeCompare(b.nombre, 'es', { numeric: true }))) }))
    .sort((a, b) => a.carpeta.localeCompare(b.carpeta, 'es', { numeric: true }));
}

function leerVirales(slugs) {
  const out = [];
  for (const marca of slugs) for (const e of listar(path.join(VIRALES, marca))) {
    if (!e.isFile() || !e.name.endsWith('.json')) continue;
    try {
      const v = JSON.parse(leer(path.join(VIRALES, marca, e.name)));
      out.push({ ...v, id: e.name.slice(0, -5), marca, url: enlace(v.url) });
    } catch { /* un archivo dañado no debe tumbar la lista */ }
  }
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

// Lo que la IA propone responder o pedir después. Nunca puede parecer una aprobación: esa solo la escribe el botón del usuario.
const sugerenciasDe = (l) => (Array.isArray(l) ? l : []).map((s) => texto(s, 140).replace(/\s+/g, ' ')).filter((s) => s && !/^(aprobado|cambios)\b/i.test(s)).slice(0, 3);
function leerPeticiones() {
  const out = [];
  for (const e of listar(PETICIONES)) {
    if (!e.isFile() || !e.name.endsWith('.json')) continue;
    const id = e.name.slice(0, -5);
    try {
      const p = JSON.parse(leer(path.join(PETICIONES, e.name)));
      out.push({ ...p, id, estado: ESTADOS.includes(p.estado) ? p.estado : 'nueva', notas: Array.isArray(p.notas) ? p.notas : [], archivos: Array.isArray(p.archivos) ? p.archivos : [], externos: Array.isArray(p.externos) ? p.externos : [], sugerencias: sugerenciasDe(p.sugerencias) });
    } catch { out.push({ id, estado: 'nueva', idea: 'No se pudo leer ' + e.name + ': el JSON está dañado.', notas: [], archivos: [], externos: [], rota: true }); }
  }
  return out.sort((a, b) => String(b.creada).localeCompare(String(a.creada)));
}

// Videos e imágenes que se mencionan en las notas de los agentes, del más nuevo al más viejo: es lo que hay que revisar.
const RUTA_MEDIO = /(?:borradores|salida|proyectos)[\\/][^\s"'`<>|*?]+?\.(?:mp4|webm|mov|m4v|png|jpe?g|webp)(?![\w])/gi;
function mediosDe(p) {
  const vistos = new Map();
  const textos = [p.resultado, ...p.notas.filter((n) => n.de !== 'usuario').map((n) => n.texto).reverse()];
  for (const t of textos) for (const m of String(t || '').matchAll(RUTA_MEDIO)) {
    const ruta = m[0].replace(/\\/g, '/');
    if (vistos.has(ruta) || (ruta.startsWith('salida/') && ruta.split('/')[1] !== p.marca)) continue;
    const f = rutaSegura(ruta), st = f && info(f);
    if (st?.isFile()) vistos.set(ruta, { ruta, nombre: path.basename(ruta), tipo: clase(ruta), fecha: st.mtimeMs });
  }
  const l = [...vistos.values()];
  return [...l.filter((m) => m.tipo === 'video'), ...l.filter((m) => m.tipo !== 'video')].slice(0, 12);
}

const slugsMarcas = () => listar(path.join(RAIZ, 'marcas')).filter((e) => e.isDirectory() && !e.name.startsWith('_')).map((e) => e.name);

function estado() {
  const slugs = slugsMarcas();
  const material = [];
  for (const e of listar(path.join(RAIZ, 'entrada'))) {
    const dir = path.join(RAIZ, 'entrada');
    if (e.isDirectory()) material.push(...medios(path.join(dir, e.name), 3).map((m) => ({ ...m, marca: slugs.includes(e.name) ? e.name : null })));
  }
  material.push(...medios(path.join(RAIZ, 'entrada'), 0).map((m) => ({ ...m, marca: null })));
  for (const s of slugs) material.push(...medios(path.join(EXTERNO, s), 1).map((m) => ({ ...m, marca: s, externo: true })));
  return {
    version: VERSION,
    marcas: slugs.map(leerMarca),
    entregas: slugs.flatMap((s) => leerEntregas(s, leerRegistro(s))).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.versiones[0].fecha - a.versiones[0].fecha),
    proyectos: leerProyectos(slugs),
    borradores: leerBorradores(slugs),
    virales: leerVirales(slugs),
    material: material.sort((a, b) => b.fecha - a.fecha),
    peticiones: leerPeticiones().map((p) => ({ ...p, medios: mediosDe(p), enlaces: enlaces.de(p), rechazados: google.rechazados(p), enMuse: google.enMuse(p) })),
    skills: skills.listar(), descubrir: descubrir.estado(), repositorio: repositorio.estado(),
    agente: { sistema: sistema.NOMBRE, google: google.estado(), blender: !!sistema.blender(), chrome: hayChrome(), navegadores: sistema.navegadores(), motores: verMotores(), actual: actual && { id: actual.id, motor: actual.motor, fase: actual.fase, clip: actual.clip, copys: actual.copys, busca: actual.busca, repo: actual.repo, modelo: actual.modelo, skills: actual.rastro ? [...actual.rastro.usadas.keys()] : [], actividad: actual.actividad, atencion: !!actual.atencion }, cola: cola.map(({ id, motor, clip, material, repo }) => ({ id, motor, clip, material, repo })), fallosCopys: Object.fromEntries(fallosCopys) },
  };
}

// ---------- peticiones ----------
const ahora = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const enlace = (u) => { try { const x = new URL(String(u).trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const fallo = (codigo, msg) => Object.assign(new Error(msg), { codigo });

const VOCES = ['ia', 'google', 'voicebox', 'voicestudio', 'fish', 'propia', 'no'];
const EFECTOS = ['mas', 'no']; // de sonido; vacío = los justos
const TRESD = ['si', 'no']; // escenas con Blender; vacío = solo si ayudan
const VERSIONES = ['normal', '4k', 'sin-musica', 'ligero'];
const versionesDe = (l) => { const v = VERSIONES.filter((x) => Array.isArray(l) && l.includes(x)); return v.length ? v : ['normal']; };
function camposPeticion(d) {
  if (!slugsMarcas().includes(d.marca)) throw fallo(400, 'Elige la marca.');
  const idea = texto(d.idea, 5000);
  if (!idea) throw fallo(400, 'Escribe qué quieres.');
  const archivos = (Array.isArray(d.archivos) ? d.archivos : []).slice(0, 50).filter((a) => rutaSegura(a));
  if (archivos.some((a) => /^(entrada|salida|marcas|material-externo)\//.test(a) && a.split('/')[1] !== d.marca)) throw fallo(400, 'Hay archivos de otra marca.');
  return {
    marca: d.marca, tipo: TIPOS.includes(d.tipo) ? d.tipo : 'crear', formato: FORMATOS.includes(d.formato) ? d.formato : '9x16',
    duracion: texto(d.duracion, 60), entrega: /^\d{4}-\d{2}-\d{2}$/.test(d.entrega || '') ? d.entrega : '', voz: VOCES.includes(d.voz) ? d.voz : '', idea, archivos, enlaces: enlaces.lista({ enlaces: d.enlaces, idea }),
    ...(['imagen', 'virales'].includes(d.tipo) ? {} : { efectos: EFECTOS.includes(d.efectos) ? d.efectos : '', versiones: versionesDe(d.versiones) }),
    ...(d.tipo === 'virales' ? {} : { tresd: TRESD.includes(d.tresd) ? d.tresd : '', copys: redesDe(d.copys), skills: skills.elegidas(d.skills) }),
  };
}

function guardar(id, p) {
  const f = path.join(PETICIONES, id + '.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify(p, null, 2) + '\n');
  fs.renameSync(f + '.tmp', f);
}

const nuevoId = () => ahora().replace(/[-:]/g, '').replace('T', '-') + '-' + crypto.randomBytes(2).toString('hex');
function marcaValida(m) { if (!slugsMarcas().includes(m)) throw fallo(400, 'Elige la marca.'); return m; }

// ---------- alta y ficha de marcas ----------
const aSlug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const linea = (v, max = 400) => texto(v, max).replace(/\s+/g, ' ').replace(/\|/g, '/');
const HEX = /^#[0-9a-f]{6}$/i;
const PROBAR = process.argv.includes('--probar'); // solo comprobar que arranca (ver "versión nueva")
const skills = require('./skills')({ raiz: RAIZ, fallo, texto, aSlug, ahora });
const descubrir = require('./descubrir')({ raiz: RAIZ, archivo: path.join(REGISTROS, 'skills-ia.json'), fallo, texto, ahora, skills });
const repositorio = require('./repositorio')({ raiz: RAIZ, revision: path.join(CACHE, PROBAR ? 'probar' : 'skills'), archivo: path.join(REGISTROS, 'repositorios.json'), fallo, texto, aSlug, ahora, skills, hace: videosQueHace, enUso: (t) => actual?.repo === t || cola.some((x) => x.repo === t) });
// Qué tipo de videos salen de aquí, sin decir de qué marcas: con eso la IA juzga si una skill viene al caso.
function videosQueHace() {
  const cuenta = (k) => { const m = new Map(); for (const s of slugsMarcas()) for (const g of leerEntregas(s, [])) if (g[k]) m.set(g[k], (m.get(g[k]) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 5); };
  const tipos = cuenta('tipo'), formatos = cuenta('formato');
  return tipos.length ? tipos.map(([t, n]) => `${t} (${n})`).join(', ') + (formatos.length ? '; formatos ' + formatos.map(([f, n]) => `${f.replace('x', ':')} (${n})`).join(', ') : '') : 'todavía ninguno; lo habitual son reels y shorts verticales';
}
// Para pruebas: PANEL_FALSO=ejecutable|argumento sustituye a los programas de todos los motores y a la ventana de Google.
const FALSO = process.env.PANEL_FALSO?.split('|');
const google = require('./google')({ raiz: RAIZ, externo: EXTERNO, falso: FALSO, fallo, texto, aSlug, rutaSegura, clase, rel });
const enlaces = require('./enlaces')({ raiz: RAIZ, carpeta: path.join(CACHE, 'enlaces'), rel, enlace, fallo });

function crearMarca(d) {
  const nombre = linea(d.nombre, 80);
  const slug = aSlug(texto(d.slug, 60) || nombre);
  if (!nombre || !slug) throw fallo(400, 'Escribe el nombre de la marca.');
  const dir = path.join(RAIZ, 'marcas', slug);
  if (fs.existsSync(dir)) throw fallo(409, 'Ya existe una marca con la carpeta “' + slug + '”.');
  let md = leer(path.join(RAIZ, 'marcas', '_plantilla-marca', 'marca.md'));
  if (!md) throw fallo(500, 'No encuentro la plantilla de marca.');
  md = md.replace(/\r\n/g, '\n');
  // Lo que el usuario no llenó se queda como [PENDIENTE]: nunca se inventa.
  const poner = (inicio, valor) => { if (valor) md = md.split('\n').map((l) => (l.startsWith(inicio) ? inicio + ' ' + valor : l)).join('\n'); };
  md = md.replace('[NOMBRE DE LA EMPRESA]', () => nombre).replace('[AAAA-MM-DD]', ahora().slice(0, 10));
  poner('**Identificador corto (slug):**', '`' + slug + '`');
  poner('- **Nombre comercial:**', nombre);
  poner('- **A qué se dedica (1–3 frases):**', linea(d.dedica));
  poner('- **Sitio web:**', linea(d.web, 200));
  poner('- **Eslogan / frase de marca:**', linea(d.eslogan, 200));
  poner('- **Quién es (edad, perfil, intereses):**', linea(d.publico));
  poner('- **Dónde está (país/ciudad, idioma, variante del español):**', linea(d.lugar, 200));
  poner('- **Qué problema le resolvemos:**', linea(d.problema));
  poner('- **Tono:**', linea(d.tono, 200));
  poner('- **Tratamiento:**', linea(d.trato, 40));
  poner('- **CTA habitual:**', linea(d.cta, 200));
  for (const r of ['Instagram', 'TikTok', 'YouTube', 'Facebook']) poner('  - ' + r + ':', linea(d[r.toLowerCase()], 100));
  poner('  - WhatsApp / web:', linea(d.whatsapp, 100));
  for (const [rol, k] of [['Principal', 'c1'], ['Secundario', 'c2'], ['Acento', 'c3'], ['Fondo', 'c4'], ['Texto sobre fondo', 'c5']]) {
    if (HEX.test(d[k] || '')) md = md.replace('| ' + rol + ' | #[PENDIENTE] |', '| ' + rol + ' | ' + d[k].toUpperCase() + ' |');
  }
  const nunca = texto(d.nunca, 2000).split('\n').map((l) => l.trim()).filter(Boolean);
  if (nunca.length) md = md.replace(/(## 12\. NUNCA[^\n]*\n\n)[\s\S]*?(\n---)/, (_, a, b) => a + nunca.map((l) => '- ' + l).join('\n') + '\n' + b);
  sistema.copiarDir(path.join(RAIZ, 'marcas', '_plantilla-marca'), dir, { errorOnExist: true, force: false });
  fs.writeFileSync(path.join(dir, 'marca.md'), md);
  for (const c of ['logos', 'fuentes', 'musica', 'recursos', 'referencias', 'plantillas']) fs.mkdirSync(path.join(dir, c), { recursive: true });
  fs.mkdirSync(path.join(RAIZ, 'entrada', slug), { recursive: true });
  fs.mkdirSync(path.join(RAIZ, 'salida', slug), { recursive: true });
  const reg = path.join(RAIZ, 'salida', slug, 'registro.md');
  if (!fs.existsSync(reg)) fs.writeFileSync(reg, `# Registro de producción — ${nombre}\n\n| Fecha | Archivo | Formato | Duración | Descripción |\n|---|---|---|---|---|\n`);
  return { slug };
}

function completarFicha(d) {
  const f = path.join(RAIZ, 'marcas', marcaValida(d.marca), 'marca.md');
  const valor = linea(d.valor);
  if (!valor) throw fallo(400, 'Escribe el dato.');
  const md = leer(f), eol = md.includes('\r\n') ? '\r\n' : '\n', ls = md.split(/\r?\n/);
  const i = ls.findIndex((l) => l === d.linea && HUECO.test(l));
  if (i < 0) throw fallo(409, 'Ese dato ya cambió. Vuelve a intentarlo.');
  if (/#\[PENDIENTE\]/.test(ls[i]) && !HEX.test(valor)) throw fallo(400, 'Escribe el color así: #1E6E5E');
  ls[i] = ls[i].replace(HUECO, () => valor);
  const j = ls.findIndex((l) => l.startsWith('**Última actualización:**'));
  if (j >= 0) ls[j] = '**Última actualización:** ' + ahora().slice(0, 10);
  fs.writeFileSync(f, ls.join(eol));
  return {};
}

// ---------- subir archivos: siempre con nombre nuevo, nunca encima de otro ----------
const MEDIOS = Object.keys(MIME);
const DESTINOS = {
  externo: { dir: (m) => path.join(EXTERNO, m), ext: MEDIOS },
  logos: { dir: (m) => path.join(RAIZ, 'marcas', m, 'logos'), ext: ['.png', '.svg', '.jpg', '.jpeg', '.webp'] },
  fuentes: { dir: (m) => path.join(RAIZ, 'marcas', m, 'fuentes'), ext: ['.ttf', '.otf', '.woff', '.woff2'] },
  musica: { dir: (m) => path.join(RAIZ, 'marcas', m, 'musica'), ext: ['.mp3', '.wav', '.m4a', '.ogg'] },
  recursos: { dir: (m) => path.join(RAIZ, 'marcas', m, 'recursos'), ext: MEDIOS },
  referencias: { dir: (m) => path.join(RAIZ, 'marcas', m, 'referencias'), ext: MEDIOS },
};
const MAX_SUBIDA = 4 * 1024 ** 3;
function subir(req, q) {
  const marca = marcaValida(q.get('marca'));
  if (!Object.hasOwn(DESTINOS, q.get('destino'))) throw fallo(400, 'Destino no válido.');
  const dest = DESTINOS[q.get('destino')];
  const original = path.basename(String(q.get('nombre') || '').replace(/\\/g, '/'));
  const ext = path.extname(original).toLowerCase();
  if (!dest.ext.includes(ext)) throw fallo(415, 'Aquí no se puede subir ' + (ext || 'ese archivo') + '. Usa: ' + dest.ext.join(', '));
  const base = original.slice(0, -ext.length).normalize('NFC').replace(/[^\p{L}\p{N} ._()-]/gu, '-').replace(/^[. ]+|[. ]+$/g, '').slice(0, 100) || 'archivo';
  const seguro = /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base) ? base + '-1' : base;
  const dir = dest.dir(marca);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, '.subiendo-' + crypto.randomBytes(4).toString('hex'));
  return new Promise((ok, mal) => {
    const s = fs.createWriteStream(tmp, { flags: 'wx' });
    let n = 0, fin = false;
    const cancelar = (e) => { if (fin) return; fin = true; s.destroy(); fs.rm(tmp, { force: true }, () => mal(e)); };
    req.on('data', (c) => { n += c.length; if (n > MAX_SUBIDA) { cancelar(fallo(413, 'El archivo pasa de 4 GB.')); req.destroy(); } });
    req.on('aborted', () => cancelar(fallo(400, 'La subida se cortó.')));
    s.on('error', cancelar);
    s.on('close', () => {
      if (fin) return;
      fin = true;
      if (!n) { fs.rmSync(tmp, { force: true }); return mal(fallo(400, 'El archivo está vacío.')); }
      let destino = path.join(dir, seguro + ext);
      for (let i = 2; fs.existsSync(destino); i++) destino = path.join(dir, `${seguro}-${i}${ext}`);
      try { fs.renameSync(tmp, destino); ok({ ruta: rel(destino) }); } catch (e) { mal(e); }
    });
    req.pipe(s);
  });
}

function archivoPeticion(id) {
  const f = /^[a-z0-9-]+$/i.test(id || '') && path.join(PETICIONES, id + '.json');
  if (!f || !fs.existsSync(f)) throw fallo(404, 'Esa petición ya no existe.');
  return f;
}

// ---------- agentes: una petición a la vez, las demás esperan en cola ----------
// Cada motor sabe encontrarse, armar sus argumentos y traducir su salida JSON.
// Todos corren con revisión automática de permisos (nunca sin controles), con entrada/ bloqueada y sin acceso a la sesión de Google (.navegador/):
// Claude por .claude/settings.json; Antigravity y Codex por los ajustes que se pasan aquí; Muse por guardia.js.
let actual = null;
let cola = [];
const una = (t) => String(t || '').trim().replace(/\s+/g, ' ').slice(0, 180);
const HACIENDO = { Read: 'Leyendo', Edit: 'Editando', Write: 'Escribiendo', Grep: 'Buscando', Glob: 'Buscando archivos', Skill: 'Consultando guías', WebSearch: 'Buscando en internet', WebFetch: 'Leyendo una página web', ToolSearch: 'Preparando herramientas', Bash: 'Ejecutando', PowerShell: 'Ejecutando', search_web: 'Buscando en internet', read_url_content: 'Leyendo una página web', view_file: 'Leyendo', write_file: 'Escribiendo', run_command: 'Ejecutando' };
// Las fichas .json son internas del panel: no dicen nada al usuario.
const archivoDe = (f) => !f ? '' : /\.json$/i.test(f) ? 'los datos del panel' : path.basename(f);
// s: skills que el usuario pidió abrir y las que no quiere (skills.paraTrabajo). Además de decirlo, cada motor bloquea las segundas a su manera.
const datos = (id, fase, s) => [id, 'modo-panel', fase && 'fase=' + fase, s?.usar.length && 'con-skills=' + s.usar.join(','), s?.evitar.length && 'sin-skills=' + s.evitar.join(',')].filter(Boolean).join(' ');
const encargo = (id, fase, s) => `Atiende la petición ${id} del panel. Lee CLAUDE.md completo y sigue .claude/commands/peticiones.md con estos argumentos: ${datos(id, fase, s)}`;
const carpetasDe = (s) => s.evitar.flatMap((x) => ['.claude', '.agents'].map((c) => `${c}/skills/${x}`));

const MOTORES = {
  claude: {
    nombre: 'Claude',
    buscar: () => enPath('claude') || deNpm('@anthropic-ai', 'claude-code', 'bin', 'claude.exe'),
    args: (id, fase, s) => ['-p', `/peticiones ${datos(id, fase, s)}`, '--permission-mode', 'auto', '--permission-prompts', 'none',
      '--disallowedTools', ['Read(/.navegador/**)', ...s.evitar.flatMap((x) => [`Skill(${x})`, `Skill(${x} *)`, `Read(~/.claude/skills/${x}/**)`]), ...carpetasDe(s).map((c) => `Read(/${c}/**)`)].join(','), '--output-format', 'stream-json', '--verbose'],
    leer(ev, t) {
      if (ev.type === 'result') t.final = { texto: ev.result, error: ev.is_error };
      if (ev.type !== 'assistant') return '';
      for (const c of ev.message?.content || []) {
        if (c.type === 'text' && c.text.trim()) return una(c.text);
        if (c.type === 'tool_use') return una(c.input?.description || [HACIENDO[c.name] || 'Usando ' + c.name, archivoDe(c.input?.file_path)].filter(Boolean).join(' '));
      }
      return '';
    },
  },
  codex: {
    nombre: 'Codex',
    // La app de Codex guarda su programa en una carpeta que cambia con cada actualización: se toma la más nueva.
    buscar() {
      const base = path.join(sistema.LOCAL, 'OpenAI', 'Codex', 'bin');
      const deApp = listar(base).map((e) => path.join(base, e.name, 'codex.exe')).filter((f) => fs.existsSync(f)).sort((a, b) => info(b).mtimeMs - info(a).mtimeMs)[0];
      return deApp || enPath('codex') || deNpm('@openai', 'codex', 'bin', 'codex.js');
    },
    sesion: ['login', 'status'],
    // --ignore-user-config: no usa el proveedor ni el "acceso total" del config.toml personal, y tampoco lo modifica.
    // Las skills se apagan por su nombre. Negar la lectura de su carpeta no vale: en Windows el sandbox de Codex se niega entonces a arrancar.
    args: (id, fase, s) => ['exec', '--json', '--skip-git-repo-check', '--ignore-user-config',
      '-c', 'approval_policy="on-request"', '-c', 'approvals_reviewer="auto_review"', ...(sistema.WIN ? ['-c', 'windows.sandbox="unelevated"'] : []),
      '-c', 'default_permissions="estudio"',
      '-c', 'permissions.estudio={extends=":workspace",filesystem={":workspace_roots"={"entrada"="read","material-externo"="read"}},network={enabled=true}}',
      ...(s.evitar.length ? ['-c', `skills.config=[${s.evitar.map((x) => `{name="${x}",enabled=false}`).join(',')}]`] : []), encargo(id, fase, s)],
    leer(ev, t) {
      if (ev.type === 'turn.failed') t.final = { texto: ev.error?.message, error: true };
      if (ev.type === 'turn.completed') t.final = { texto: t.ultimo, error: false };
      if (ev.item?.type === 'agent_message') { t.ultimo = ev.item.text; return una(ev.item.text); }
      if (ev.item?.type === 'command_execution') return una(haciendo(String(ev.item.command)));
      if (ev.item?.type === 'file_change') return 'Editando archivos';
      return '';
    },
  },
  antigravity: {
    nombre: 'Antigravity',
    buscar: () => enPath('agy', sistema.WIN ? [path.join(sistema.LOCAL, 'agy', 'bin')] : []),
    args: (id, fase, s) => ['-p', encargo(id, fase, s), '--mode', 'auto', '--output-format', 'stream-json',
      '--settings', JSON.stringify({ permissions: { deny: [...['entrada', 'material-externo'].map((c) => ['write', c]), ...carpetasDe(s).map((c) => ['read', c])].map(([que, c]) => `${que}_file(${path.join(RAIZ, c).split(path.sep).join('/')})`) } })],
    leer(ev, t) {
      if (ev.event === 'result') t.final = { texto: ev.result?.response || ev.result?.error?.message || ev.result?.error, error: ev.result?.status !== 'SUCCESS' };
      const p = ev.step_update;
      if (p?.step_type === 'tool') {
        const q = p.tool_info?.parameters || {};
        const f = q.Path || q.AbsolutePath || q.TargetFile;
        return una([HACIENDO[p.tool_name] || 'Usando ' + p.tool_name, q.CommandLine || archivoDe(f)].filter(Boolean).join(' '));
      }
      if (p?.step_type === 'agent_response' && p.text_delta) {
        if (t.paso !== p.step_index) { t.paso = p.step_index; t.ultimo = ''; }
        t.ultimo += p.text_delta;
        return una(t.ultimo);
      }
      return '';
    },
  },
  // La puerta a cualquier otra IA: OpenRouter, DeepSeek, modelos locales con Ollama o LM Studio… Las claves las guarda OpenCode, no el panel.
  opencode: {
    nombre: 'OpenCode',
    buscar: () => enPath('opencode') || deNpm('opencode-ai', 'bin', 'opencode.exe'),
    args: (id, fase, s) => ['run', '--format', 'json', encargo(id, fase, s)],
    env: (tarea, s) => ({ OPENCODE_CONFIG_CONTENT: JSON.stringify({ share: 'disabled', autoupdate: false, permission: tarea === 'copys' ? SOLO_LEE : tarea === 'skills' ? SOLO_WEB : tarea === 'repo' ? NADA : sinSkills(PERMISOS, s) }), ...(tarea === 'skills' ? { OPENCODE_ENABLE_EXA: '1' } : {}) }), // Exa es su buscador de internet
    leer(ev, t) {
      const p = ev.part || {}, q = p.state?.input || {};
      if (ev.type === 'error') { t.final = { texto: ev.error?.data?.message || ev.error?.name || 'OpenCode no pudo responder.', error: true }; return ''; }
      if (ev.type === 'text') { t.ultimo = p.text || ''; return una(t.ultimo); }
      if (ev.type === 'step_finish' && p.reason !== 'tool-calls') t.final = p.reason === 'length' ? { texto: 'El modelo se quedó sin espacio para terminar. Prueba con uno que admita textos más largos.', error: true } : { texto: t.ultimo, error: false };
      if (ev.type === 'tool_use') return una(q.description || (q.command ? haciendo(q.command) : [OC_HACE[p.tool] || 'Usando ' + p.tool, archivoDe(q.filePath)].filter(Boolean).join(' ')));
      return ev.type === 'step_start' ? 'Pensando…' : '';
    },
  },
  // Muse Code, de Meta. No trae cómo bloquear carpetas: eso lo hace guardia.js, que se deja puesto justo antes de lanzarlo.
  muse: {
    nombre: 'Muse',
    buscar: () => sistema.deMuse(),
    args: (id, fase, s) => argsMuse('trabaja', encargo(id, fase, s), s.evitar),
    // Con una clave de Meta a la vista cobraría cada uso aparte, en vez de gastar de la suscripción.
    env: (tarea) => ({ META_API_KEY: undefined, MODEL_API_KEY: undefined, ...(tarea === 'copys' ? { MUSE_ENABLE_WEB_TOOLS: '0' } : {}) }),
    fuera: false, // puede leer todo el disco, así que no se le dan textos de desconocidos (buscar skills, analizar un repositorio)
    leer(ev, t) {
      if (t.suelto) return '';
      const p = ev.payload || {}, tipo = String(ev.payload_type || ev.kind || '').replace(/_/g, '.'), fin = ev.terminal ? ev : p;
      if (/^run\.terminal/.test(tipo)) t.final = { texto: fin.text || fin.reason || t.ultimo, error: fin.terminal !== 'completed' };
      if (tipo === 'run.output.delta') { t.ultimo += p.text || ''; return una(t.ultimo.slice(-180)); }
      if (!/tool/.test(tipo + (p.event?.operation || ''))) return '';
      const visto = guardia.revisado(), q = visto?.tool_input || {};
      // Usó una herramienta sin pasar por el candado: no se sigue.
      if (!visto && tipo === 'tool.result') { t.suelto = true; t.final = { texto: 'Lo detuve: Muse no está avisando antes de usar cada herramienta, y así el panel no puede cuidar tus videos originales ni tu sesión de Google. Actualiza Muse Code y prueba otra vez, o elige otra IA.', error: true }; sistema.detener(t.hijo); return ''; }
      t.ultimo = ''; // lo que diga después es otro mensaje
      return visto ? una(q.command ? haciendo(q.command) : [MUSE_HACE[visto.tool_name] || 'Usando ' + visto.tool_name, archivoDe(q.path)].filter(Boolean).join(' ')) : '';
    },
  },
};
// El encargo va en un archivo: en Windows, Muse se abre con un programa de PowerShell que rompería las comillas.
const argsMuse = (modo, pide, sin = []) => ['exec', '--json', '--trust-workspace', '--contributor-mode', 'off', '--approval-mode', 'on-request', '--approval-judge', 'on', '--sandbox-network', 'proxy-only', '--prompt-file', guardia.pon(modo, pide, sin)];
const MUSE_HACE = { read_file: 'Leyendo', write_file: 'Escribiendo', edit_file: 'Editando', grep: 'Buscando', web_search: 'Buscando en internet', web_fetch: 'Leyendo una página web', skill: 'Consultando guías' };
const OC_HACE = { read: 'Leyendo', edit: 'Editando', write: 'Escribiendo', apply_patch: 'Editando archivos', glob: 'Buscando archivos', grep: 'Buscando', bash: 'Ejecutando', webfetch: 'Leyendo una página web', websearch: 'Buscando en internet', skill: 'Consultando guías', task: 'Repartiendo el trabajo', todowrite: 'Organizando los pasos' };
// Gana la última regla que coincide. Van las dos formas porque, fuera de un repositorio, OpenCode mide las rutas desde la raíz del disco.
// Un comando de terminal, dicho para quien no programa.
const haciendo = (c) => /leer_enlace/.test(c) ? 'Viendo un enlace' : /blender\.py/.test(c) ? 'Calculando la escena 3D' : /sonido\.py/.test(c) ? 'Cuidando el sonido' : /render_mp4|hyperframes render/.test(c) ? 'Sacando el video' : /snapshot|qa_video|hyperframes (check|lint)/.test(c) ? 'Revisando cómo quedó' : /ff(mpeg|probe)/.test(c) ? 'Trabajando con el video' : 'Buscando datos';
const PERMISOS = { read: { '.navegador/*': 'deny', '*/.navegador/*': 'deny' }, edit: { '*': 'allow', ...Object.fromEntries(['entrada', 'material-externo'].flatMap((c) => [[c + '/*', 'deny'], ['*/' + c + '/*', 'deny']])) }, bash: 'allow', webfetch: 'allow', websearch: 'allow', external_directory: 'deny', question: 'deny' };
const SOLO_LEE = { read: PERMISOS.read, edit: 'deny', bash: 'deny', webfetch: 'deny', websearch: 'deny', task: 'deny', external_directory: 'deny', question: 'deny' };
const SOLO_WEB = { ...SOLO_LEE, read: 'deny', glob: 'deny', grep: 'deny', skill: 'deny', webfetch: 'allow', websearch: 'allow' };
const NADA = { ...SOLO_WEB, webfetch: 'deny', websearch: 'deny' };
const sinSkills = (p, s) => ({ ...p, read: { ...p.read, ...Object.fromEntries(carpetasDe(s).flatMap((c) => [[c + '/*', 'deny'], ['*/' + c + '/*', 'deny']])) }, skill: { '*': 'allow', ...Object.fromEntries(s.evitar.map((x) => [x, 'deny'])) } });
const programa = (m) => { if (FALSO) return FALSO; const p = MOTORES[m].buscar(); return p && [p].flat(); };

// Sesión propia del usuario: no hereda credenciales ni ajustes de quien abrió el panel.
const entorno = (mas) => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC_|OPENAI_API_KEY$|CODEX_API_KEY$)/i.test(k))), ...mas });
const sesiones = {};
function haySesion(m, cmd) {
  if (FALSO || !MOTORES[m].sesion) return true;
  const s = sesiones[m] ||= { ok: false, visto: 0 };
  if (Date.now() - s.visto > 15000) {
    s.visto = Date.now();
    const p = spawn(cmd[0], MOTORES[m].sesion, { env: entorno(), stdio: 'ignore', windowsHide: true });
    p.on('error', () => { s.ok = false; });
    p.on('close', (c) => { s.ok = c === 0; });
  }
  return s.ok;
}
// ---------- consumo de cada plan ----------
const VACIA = path.join(__dirname, 'cache', 'vacia');
fs.mkdirSync(VACIA, { recursive: true });
const consumo = require('./consumo')({ programa, entorno, cwd: VACIA });
const modelos = require('./modelos')({ programa, entorno, cwd: VACIA, archivo: path.join(REGISTROS, 'modelos.json') });
const verMotores = () => Object.entries(MOTORES).map(([id, m]) => { const cmd = programa(id); return { id, nombre: m.nombre, fuera: m.fuera !== false, instalado: !!cmd, listo: !!cmd && haySesion(id, cmd), modelos: modelos.de(id) }; });

function anotar(id, de, txt) {
  try {
    const p = JSON.parse(leer(archivoPeticion(id)));
    p.notas = [...(p.notas || []), { de, fecha: ahora(), texto: txt.slice(0, 5000) }];
    p.actualizada = ahora();
    guardar(id, p);
  } catch (e) { console.error('No se pudo anotar en ' + id + ':', e.message); }
}
const notasAgente = (id) => { try { return JSON.parse(leer(archivoPeticion(id))).notas.filter((n) => n.de !== 'usuario').length; } catch { return 0; } };

// Red de seguridad para entrada/: compara nombres, tamaños y fechas antes y después de cada trabajo.
function fotoEntrada() {
  const m = new Map();
  try {
    for (const e of fs.readdirSync(path.join(RAIZ, 'entrada'), { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;
      const f = path.join(e.parentPath, e.name), st = info(f);
      if (st) m.set(rel(f), st.size + ':' + st.mtimeMs);
    }
  } catch { /* sin carpeta entrada */ }
  return m;
}

// ---------- trabajo en equipo ----------
// Un agente escribe el guion, otro diseña y otro revisa. El panel decide qué fase toca a partir de lo último que
// aprobó o corrigió el usuario; las aprobaciones siguen siendo suyas, solo diseño -> revisión pasa sin preguntar.
// `arreglo` no es un paso del video: corrige los clips que Flow rechazó, y después el video sigue donde iba.
const FASES = { guion: 'guion', arreglo: 'guion', diseno: 'diseno', revision: 'revision', final: 'revision' }; // fase -> puesto que la hace
const PUESTOS = ['guion', 'diseno', 'revision'];
function faseDe(p) {
  if (p.google?.arreglar) return 'arreglo';
  const notas = (p.notas || []).filter((n) => !/^(google|panel)$/.test(n.de) && n.fase !== 'arreglo'), ultima = notas.at(-1); // las del propio panel no cambian la fase
  if (!notas.some((n) => n.de !== 'usuario')) return 'guion';
  // Sin "propuesta" nadie ha dejado nada nuevo por aprobar desde que empezó la fase guardada: se retoma esa.
  const prop = p.propuesta || (p.fase ? '' : mediosDe({ resultado: '', ...p }).some((m) => m.tipo === 'video') ? 'prueba' : 'guion');
  const dijo = ultima.de === 'usuario' ? ultima.texto : '';
  if (/^Cambios:/.test(dijo) && /^(revision|final)$/.test(p.fase)) return 'diseno';
  if (p.fase && (!prop || prop === 'preguntas')) return p.fase;
  // También vale si después de aprobar subió a mano todo lo que faltaba.
  const completo = /^Material subido\./.test(dijo) && !(p.externos || []).some((x) => !x.archivo) && notas.slice(notas.findLastIndex((n) => n.de !== 'usuario') + 1).some((n) => /^Aprobado\./.test(n.texto));
  if (/^Aprobado\./.test(dijo) || completo) return { guion: 'diseno', prueba: 'final' }[prop] || 'guion';
  if (prop === 'guion') return 'guion';
  return /^Cambios:/.test(dijo) || !p.fase ? 'diseno' : p.fase;
}
function preparar(id, equipo) {
  const p = JSON.parse(leer(archivoPeticion(id)));
  if (p.tipo === 'virales') return '';
  const fase = faseDe(p);
  delete p.reanuda;
  if (fase !== 'arreglo') { p.fase = fase; delete p.propuesta; delete p.sugerencias; }
  if (equipo) p.equipo = equipo; else delete p.equipo;
  guardar(id, p);
  return fase;
}
// La IA ya corrigió los clips que Flow rechazó. Si son las mismas escenas, se piden otra vez sin preguntar, dentro del máximo que autorizó el
// usuario. Si cambió algo más, o Flow ya había rechazado también la corrección, decide él.
function cerrarArreglo(id, previo, bien) {
  let p; try { p = JSON.parse(leer(archivoPeticion(id))); } catch { return; }
  const g = p.google ||= {}, malos = google.rechazados(previo);
  delete g.arreglar;
  const sirve = bien && p.estado !== 'por-aprobar' && google.mismas(previo, p) && !google.rechazados(p).length && !malos.some((i) => g.arreglados?.includes(i));
  if (bien && !sirve) {
    p.estado = 'por-aprobar'; p.fase = 'guion';
    if (p.propuesta !== 'preguntas') p.propuesta = 'guion';
    return guardar(id, p);
  }
  const desde = p.notas.findLastIndex((n) => n.de === 'google'); // la nota del rechazo: lo que dijeron después las IAs no mueve el video de su fase
  for (const n of p.notas.slice(desde < 0 ? previo.notas.length : desde + 1)) if (n.de !== 'usuario') n.fase = 'arreglo';
  for (const k of ['propuesta', 'fase', 'sugerencias']) if (previo[k] === undefined) delete p[k]; else p[k] = previo[k];
  if (sirve) g.arreglados = [...(g.arreglados || []), ...malos]; else p.externos = previo.externos;
  p.estado = sirve && !g.freno ? 'en-proceso' : 'falta-material';
  guardar(id, p);
  if (p.estado === 'en-proceso') cola.unshift({ id, material: true });
}
// Al terminar bien una fase: deja claro qué se está proponiendo y, si toca, pasa la prueba a quien revisa.
function cerrarFase(id, fase, equipo, desde, usados) {
  let p;
  try { p = JSON.parse(leer(archivoPeticion(id))); } catch { return; }
  if (!fase || p.estado === 'falta-material') return;
  if (p.estado === 'lista') { p.propuesta = 'prueba'; return guardar(id, p); } // unos cambios posteriores vuelven a diseño
  const hayPrueba = mediosDe({ resultado: '', ...p }).some((m) => m.fecha >= desde && (m.tipo === 'video' || p.tipo === 'imagen'));
  if (equipo && fase === 'diseno' && p.propuesta !== 'preguntas' && hayPrueba) {
    p.estado = 'en-proceso'; delete p.propuesta; delete p.sugerencias;
    guardar(id, p);
    cola.unshift({ id, motor: equipo.revision, equipo, modelos: usados, fase: 'revision' });
    return;
  }
  if (!['guion', 'prueba', 'preguntas'].includes(p.propuesta)) p.propuesta = fase === 'guion' ? 'guion' : fase === 'revision' || (fase === 'diseno' && hayPrueba) ? 'prueba' : 'preguntas';
  p.estado = 'por-aprobar'; // el agente ya terminó: aunque lo olvide, ahora le toca al usuario
  guardar(id, p);
}

// ---------- skills usadas en cada video ----------
// Se suma lo que abrió cada fase. Una lista vacía significa que no abrió ninguna; si falta, que nadie lo anotó.
function anotarUsadas(id, usadas) {
  try { const p = JSON.parse(leer(archivoPeticion(id))); p.usadas = skills.unir(p.usadas, usadas); guardar(id, p); } catch (e) { console.error('No pude anotar las skills de ' + id + ':', e.message); }
}
// Al entregar, queda junto a cada video nuevo de la petición. Nunca cambia lo ya anotado en un video anterior.
function skillsAlEntregar(id, desde) {
  let p; try { p = JSON.parse(leer(archivoPeticion(id))); } catch { return; }
  if (p.estado !== 'lista' || !Array.isArray(p.usadas)) return;
  const dir = path.join(RAIZ, 'salida', p.marca, 'skills'), dicho = JSON.stringify(p.resultado || ''), creada = Date.parse(p.creada);
  for (const g of leerEntregas(p.marca, [])) {
    const suyo = g.versiones.some((v) => dicho.includes(v.nombre)); // el final pudo salir en un turno anterior, si se acabó el plan
    for (const v of g.versiones) {
      if (v.skills || !(v.fecha >= desde || (suyo && v.fecha >= creada))) continue;
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, v.nombre + '.json'), JSON.stringify({ fecha: ahora(), peticion: id, skills: p.usadas, pedidas: p.skills?.usar || [] }, null, 2) + '\n', { flag: 'wx' });
      } catch (e) { if (e.code !== 'EEXIST') console.error('No pude anotar las skills de ' + v.nombre + ':', e.message); }
    }
  }
}

// ---------- un clip de Google Flow, o una voz de Google AI Studio, con el Chrome del usuario ----------
// El agente solo maneja el navegador y lee la petición: no escribe archivos ni ejecuta nada. El panel recoge la descarga.
const DESCARGAS = sistema.descargas();
const SIN = ['Read(/.navegador/**)', 'Bash', 'PowerShell', 'Write', 'Edit', 'NotebookEdit', 'WebFetch', 'WebSearch', 'Agent', 'Glob', 'Grep', 'SendMessage', 'ListAgents', 'RemoteTrigger', 'PushNotification', 'SavePlugin', 'ScheduleWakeup', 'CronCreate', 'CronDelete', 'CronList', 'EnterWorktree', 'ExitWorktree', 'mcp__claude_ai_Claude_Docs', 'mcp__claude_ai_Google_Drive', 'mcp__claude-code-remote', 'mcp__claude-in-chrome__javascript_tool', 'mcp__claude-in-chrome__file_upload', 'mcp__claude-in-chrome__upload_image', 'mcp__claude-in-chrome__read_network_requests'];
// Antigravity usa su subagente de navegador (Chrome DevTools): solo el sitio que toca, sin terminal, sin escribir y sin ejecutar código en la página.
function argsFlowAgy(t) {
  const sitio = t.tope ? 'flow.google.com' : 'aistudio.google.com', guia = t.tope ? 'flow' : 'voz-google';
  const allow = [`execute_url(${sitio})`, `download_url(${sitio})`, 'mcp(chrome_devtools/*)'];
  const deny = ['command(*)', 'write_file(*)', 'read_url(*)', ...['evaluate_script', 'upload_file', 'list_network_requests', 'get_network_request'].map((x) => `mcp(chrome_devtools/${x})`)];
  const pide = `/browser Lee completo .claude/commands/${guia}.md y síguelo con estos argumentos: ${t.id} clip=${t.clip}${t.tope ? ' tope=' + t.tope : ''}. Donde habla de herramientas de Claude en Chrome, usa tu subagente de navegador y pásale todas las reglas, el texto completo y el sitio. No lo lances otra vez si ya se pulsó generar. Termina como pide ese archivo.`;
  return ['-p', pide, '--mode', 'auto', '--output-format', 'stream-json', '--settings', JSON.stringify({ permissions: { allow, deny } })];
}
const argsFlow = (t) => t.motor === 'antigravity' ? argsFlowAgy(t) : ['-p', t.tope ? `/flow ${t.id} clip=${t.clip} tope=${t.tope}` : `/voz-google ${t.id} clip=${t.clip}`, '--chrome', '--permission-mode', 'auto', '--permission-prompts', 'none', '--disallowedTools', SIN.join(','), '--output-format', 'stream-json', '--verbose'];
const { esFlow, esVoz: esVozGoogle } = google;
// Soporta Chrome, Brave, Microsoft Edge, Vivaldi, Opera, Arc y Chromium.
const hayChrome = () => !!FALSO || sistema.hayChrome();
const chromeAbierto = () => !!FALSO || sistema.chromeAbierto();
function cerrarClip(tarea, salida) {
  const dato = (k) => new RegExp('^\\W*' + k + ':\\s*`?(.+?)`?\\W*$', 'mi').exec(salida)?.[1].trim() || '';
  const voz = tarea.fase === 'voz', TIPOS = voz ? ['.wav', '.mp3', '.m4a', '.ogg'] : ['.mp4', '.mov', '.webm', '.png', '.jpg', '.jpeg', '.webp'];
  const creditos = /^\d+/.exec(dato('CREDITOS'))?.[0];
  let nombre = /^[ \t>*`-]*DESCARGA:[ \t]*`?([^`\r\n]+?)`?[ \t]*$/mi.exec(salida)?.[1].trim() || '', aviso = '';
  // Si el agente olvidó decir el nombre, vale el único archivo de ese tipo que llegó mientras trabajaba.
  if (!nombre) { const l = listar(DESCARGAS).filter((e) => e.isFile() && TIPOS.includes(path.extname(e.name).toLowerCase()) && info(path.join(DESCARGAS, e.name))?.birthtimeMs >= tarea.desde); if (l.length === 1) nombre = l[0].name; }
  try {
    const p = JSON.parse(leer(archivoPeticion(tarea.id))), x = p.externos[tarea.clip];
    if (nombre) {
      const f = path.join(DESCARGAS, nombre), st = nombre === path.basename(nombre) && info(f), ext = path.extname(nombre).toLowerCase();
      // Solo vale un archivo del tipo pedido que haya llegado a Descargas mientras el agente trabajaba.
      if (!st || !st.isFile() || !st.size || !TIPOS.includes(ext) || Math.max(st.birthtimeMs, st.mtimeMs) < tarea.desde - 2000) aviso = 'No encontré ese archivo en Descargas. Búscalo ahí y súbelo a su recuadro.';
      else if (x.archivo) aviso = 'El clip ya tenía un archivo, así que dejé el nuevo en Descargas.';
      else {
        const dir = path.join(EXTERNO, p.marca), base = voz ? 'voz-' + aSlug(tarea.id) : 'flow-' + (aSlug(String(x.titulo || 'clip')) || 'clip');
        fs.mkdirSync(dir, { recursive: true });
        let destino = path.join(dir, base + ext);
        for (let i = 2; fs.existsSync(destino); i++) destino = path.join(dir, `${base}-${i}${ext}`);
        fs.copyFileSync(f, destino, fs.constants.COPYFILE_EXCL);
        x.archivo = rel(destino);
        guardar(tarea.id, p);
      }
    }
  } catch (e) { aviso = 'No pude guardar el clip en la petición: ' + e.message; }
  const limpio = salida.replace(/^[ \t>*`-]*(CREDITOS|DESCARGA):.*$/gmi, '').replace(/```\s*```/g, '').trim();
  anotar(tarea.id, tarea.motor, [`${voz ? 'Voz de Google AI Studio' : `Google Flow, clip ${tarea.clip + 1}`}. ${limpio}`, creditos ? `Créditos gastados: ${creditos}.` : '', aviso].filter(Boolean).join('\n\n'));
}

// ---------- voces y clips en la ventana de Google del estudio ----------
// Una sola autorización: el panel los hace en orden, guarda cada archivo en cuanto llega y, con todo listo, el video sigue solo.
function hacerMaterial(id) {
  const cambia = (f) => { const p = JSON.parse(leer(archivoPeticion(id))); f(p, p.google ||= {}); p.actualizada = ahora(); guardar(id, p); return p; };
  const p0 = JSON.parse(leer(archivoPeticion(id))), e = google.encargo(id, p0);
  // Los créditos de Flow y el dinero de Muse se llevan por separado, aunque un video use los dos.
  const muse = e.con === 'muse', cuentas = (p) => (muse ? (p.muse ||= {}) : (p.google ||= {})), habia = cuentas(p0).queda || 0;
  if (!e.cosas.length) {
    const q = cambia((p) => { if (p.estado === 'en-proceso' && google.pendientes(p).length) p.estado = 'falta-material'; });
    if (q.estado === 'en-proceso' && q.google.sigue) cola.unshift({ id, ...q.google.sigue }); // mientras esperaba, el usuario subió lo que faltaba
    return siguiente();
  }
  const hijo = google.hacer(e), hechos = [], fallos = [];
  const tarea = actual = { id, motor: 'google', fase: 'material', clip: e.cosas[0].indice, hijo, desde: Date.now(), actividad: e.cosas[0].tipo === 'voz' ? 'Preparando la voz…' : muse ? 'Conectando con Muse…' : 'Abriendo la ventana de Google…', detenida: false };
  let error = '', quiza = false, pidiendo = null, saldo = null, llevaba = cuentas(p0).gastado || 0, gasto = 0, cerrada = false;
  google.oir(hijo, (o) => {
    try {
      if (o.paso) { tarea.actividad = o.paso; tarea.atencion = !!o.atencion; }
      if (o.indice !== undefined) tarea.clip = o.indice;
      if (o.espera) tarea.espera = o.espera;
      if (typeof o.saldo === 'number') saldo = o.saldo;
      if (o.quiza) quiza = true; // Muse no dice si cobra un clip que no salió
      if (o.pidiendo !== undefined) pidiendo = o.pidiendo ? o.indice : null;
      if (['proyecto', 'gastado', 'debe', 'hecho', 'fallo', 'pedido'].some((k) => o[k] !== undefined)) cambia((p, g) => {
        if (o.proyecto) {
          g.proyecto = o.proyecto;
          // Lo que Flow devolvió de una tanda anterior baja lo gastado, pero no sube el máximo que se acaba de autorizar.
          if (g.debia && typeof o.saldo === 'number') { llevaba -= Math.max(0, Math.min(g.debia.creditos, o.saldo - g.debia.saldo)); delete g.debia; }
        }
        // `gastado` es el total de este encargo, ya sin lo que Flow devolvió: así nada se cuenta dos veces.
        if (typeof o.gastado === 'number') { gasto = o.gastado; Object.assign(cuentas(p), { queda: Math.max(0, habia - gasto), gastado: Math.max(0, llevaba + gasto) }); }
        if (o.pedido !== undefined) google.apunta(p, o.indice, o.pedido);
        if (o.debe !== undefined) g.debe = o.debe || undefined;
        if (o.hecho !== undefined) { google.recoger(p, o); if (muse) google.apunta(p, o.hecho, ''); else if (o.modelo) g.modelo = o.modelo; }
        if (o.rechazo) google.rechaza(p, o.fallo);
        if (o.freno) g.freno = true;
      });
      if (o.hecho !== undefined) hechos.push(o);
      if (o.fallo !== undefined) fallos.push(o);
      if (o.error) error = o.error;
    } catch (x) { error = 'No pude guardar un archivo en la petición: ' + x.message; }
  });
  const terminar = () => {
    if (cerrada) return;
    cerrada = true;
    let p = null;
    try {
      p = cambia((q, g) => {
        const nombre = (i) => `«${q.externos[i]?.titulo || 'Clip ' + (i + 1)}»`, son = (l) => l.map((x) => nombre(x.fallo)).join(', '), falta = (q.externos || []).some((x) => !x.archivo);
        const no = fallos.filter((x) => x.rechazo), alto = fallos.filter((x) => x.freno), motivos = [...new Set(fallos.filter((x) => !x.rechazo && !x.freno).map((x) => x.motivo))];
        const dice = (l) => [...new Set(l.map((x) => /^(?:Flow|Muse) no pudo hacerlo: ([\s\S]+)/.exec(x.motivo)?.[1]).filter(Boolean))].map((t) => (muse ? 'Meta' : 'Flow') + ' dice: ' + t);
        const hace = muse ? 'Muse' : 'Google Flow', alcanza = !muse || no.reduce((t, x) => t + google.centavos(q.externos[x.fallo]), 0) <= (q.muse?.queda || 0);
        // Una corrección que conserva la escena no necesita permiso: ya lo dio al autorizar los clips. Sin nadie que siga el video, se le pregunta.
        const arregla = no.length > 0 && !tarea.detenida && !!g.sigue;
        if (arregla) g.arreglar = true;
        // Google avisó hace poco: se vuelve a probar más tarde y, mientras, la cola sigue con otros videos.
        const luego = !tarea.detenida && tarea.espera > Date.now();
        if (luego) q.reanuda = { a: tarea.espera, turno: { material: true } };
        q.notas = [...(q.notas || []), { de: 'google', fecha: ahora(), texto: [
          tarea.detenida && 'Lo detuviste desde el panel. Lo que ya estaba hecho quedó guardado.',
          hechos.length && `Listo: ${hechos.map((x) => nombre(x.hecho)).join(', ')}.` + (gasto > 0 && !muse ? ` Créditos de Flow gastados: ${gasto}.${saldo === null ? '' : ` Te quedan ${saldo}.`}` : ''),
          muse && gasto > 0 && `Gasto en Muse: ${quiza || pidiendo !== null ? 'hasta ' : ''}${dolares(gasto)}.${quiza ? ' Meta no dice si cobra un clip que no sale, así que lo cuento por si acaso.' : ''}`,
          pidiendo !== null && `Se cortó justo cuando le pedía ${nombre(pidiendo)} a Meta. No sé si lo hizo, así que lo cuento como gastado. Mira en su página antes de pedirlo otra vez.`,
          no.length && `${hace} rechazó ${son(no)} por su contenido. Es un filtro de ${muse ? 'Meta' : 'Google'}, no un error del panel. ${!arregla ? 'Si se pide igual, lo normal es que lo vuelva a rechazar: pulsa “Que la IA lo resuelva” y te propondrá otra forma de hacerlo.' : alto.length ? 'La IA va a corregir el texto, sin cambiar la escena.' : !alcanza ? 'La IA va a corregir el texto, sin cambiar la escena. Después te pregunto cuánto más se puede gastar, porque ya no alcanza con tu máximo.' : 'La IA va a corregir el texto, sin cambiar la escena, y lo pido otra vez sin pasar de tu máximo. No tienes que hacer nada.'}`,
          ...dice(no),
          alto.length && `Google pidió parar y no hice ${son(alto)}. No voy a insistir, porque podría limitar tu cuenta. Aquí abajo tienes cómo seguir.`,
          ...dice(alto),
          ...motivos.map((m) => `No se pudo hacer ${son(fallos.filter((x) => x.motivo === m))}. ${m}`),
          g.debe && `Flow todavía no devuelve ${g.debe.creditos} créditos de lo que no pudo hacer. Suele tardar unos minutos; hasta entonces los cuento como gastados.`,
          !tarea.detenida && error && !motivos.includes(error) && 'No pude terminar. ' + error,
          luego && `Google pidió parar hace poco. Vuelvo a probar ${aLas(tarea.espera)} con un solo clip y, si sale bien, sigo con los demás sin prisa. No tienes que hacer nada; deja el panel abierto.`,
          !hechos.length && !fallos.length && !error && !tarea.detenida && !luego && (muse ? 'Se cortó antes de empezar.' : 'La ventana de Google se cerró antes de empezar.'),
          !tarea.detenida && !google.estado().voz && google.pendientes(q).some((x) => x.tipo === 'voz') && 'Falta la voz. Pulsa “Conectar la voz”: es gratis, se hace una sola vez y desde entonces la genero yo.',
        ].filter(Boolean).join('\n\n').slice(0, 5000) }];
        q.estado = falta && !arregla && !luego ? 'falta-material' : 'en-proceso';
      });
    } catch (x) { console.error('No se pudo cerrar el material de ' + id + ':', x.message); }
    actual = null;
    if (p?.estado === 'en-proceso' && p.google.sigue && !p.reanuda && !tarea.detenida) cola.unshift({ id, ...p.google.sigue });
    siguiente();
  };
  hijo.on('error', (x) => { error = x.message; terminar(); });
  hijo.on('close', terminar);
}
// Si a quien construye el video le falta algo que el panel puede hacer, se hace sin volver a preguntar: la voz siempre, porque es
// gratis; los clips, solo si queda algo de los créditos que ya autorizó el usuario en esta petición.
function completarSolo(id, { motor, equipo, modelos: usados }) {
  let p; try { p = JSON.parse(leer(archivoPeticion(id))); } catch { return; }
  const g = p.google ||= {}, listas = google.listas(p), deFlow = g.con !== 'muse' && listas.some((x) => x.tipo === 'clip');
  if (p.estado !== 'falta-material' || !listas.length || g.freno || (deFlow && (google.estado().freno || google.ocupada())) || google.rechazados(p).length || (g.rondas || 0) >= 3) return;
  g.sigue ||= { motor: equipo ? 'equipo' : motor, equipo: equipo || null, modelos: usados };
  g.rondas = (g.rondas || 0) + 1; p.estado = 'en-proceso';
  guardar(id, p);
  cola.unshift({ id, material: true });
}

// ---------- cuando se acaba el plan de la IA ----------
// Nadie tiene que estar pendiente: el panel espera a que el plan se renueve y sigue solo donde iba, aunque se haya reiniciado.
const SIN_PLAN = /hit your [^·]*limit/i, PULSO = FALSO ? 300 : 20000;
const renueva = (motivo) => require('./consumo').reinicio(/resets ([^·]*)/i.exec(motivo)?.[1]) || Date.now() + 30 * 60000;
const aLas = (t) => { const d = new Date(t), h = d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'a las ' + h : `el ${d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })} a las ${h}`; };
function esperarPlan(id, turno, motivo) {
  const t = renueva(motivo), p = JSON.parse(leer(archivoPeticion(id)));
  p.reanuda = { a: FALSO ? Date.now() + 700 : t + 90000, turno: { motor: turno.motor, equipo: turno.equipo, modelos: turno.modelos, fase: turno.fase } };
  p.notas = [...(p.notas || []), { de: 'panel', fecha: ahora(), texto: `Se acabó por ahora tu plan de ${MOTORES[turno.equipo && turno.fase ? turno.equipo[FASES[turno.fase]] : turno.motor]?.nombre || 'la IA'}. Se renueva ${aLas(t)} y entonces sigo solo donde iba. No tienes que hacer nada; deja el panel abierto.` }];
  p.actualizada = ahora();
  guardar(id, p);
}
const pulso = setInterval(() => {
  for (const e of listar(PETICIONES)) {
    if (!e.name.endsWith('.json')) continue;
    const id = e.name.slice(0, -5);
    let p; try { p = JSON.parse(leer(path.join(PETICIONES, e.name))); } catch { continue; }
    if (!(p.reanuda?.a <= Date.now()) || actual?.id === id || enCola(id)) continue;
    const { turno } = p.reanuda; delete p.reanuda; guardar(id, p);
    cola.push({ id, ...turno });
    siguiente();
  }
}, PULSO);
pulso.unref();

// ---------- copys con hashtags de una entrega ----------
// El agente solo lee y responde un JSON; el panel lo comprueba y lo guarda. No publica nada.
const fallosCopys = new Map();
const LEE = [...SIN.filter((x) => !['Glob', 'Grep'].includes(x)), 'Skill'];
// Agentes que no tocan nada, según lo que necesitan: «lee» abre archivos del estudio, sin internet; «web» sale a internet, sin leer nada de
// esta PC; «nada» no puede ninguna de las dos cosas y trabaja solo con lo que va en el mensaje.
const LEE_WEB = [...SIN.filter((x) => !/^Web/.test(x)), 'Read', 'Skill'];
function argsLee(motor, pide, puede = 'lee') {
  const web = puede === 'web', nada = puede === 'nada';
  if (motor === 'codex') return ['exec', '--json', '--skip-git-repo-check', '--ignore-user-config', '--sandbox', 'read-only', '-c', 'approval_policy="never"', ...(web ? ['-c', 'web_search="live"'] : nada ? ['-c', 'web_search="disabled"'] : []), pide];
  if (motor === 'opencode') return ['run', '--format', 'json', pide];
  if (motor === 'muse') return argsMuse('lee', pide);
  if (motor === 'antigravity') return ['-p', pide, '--mode', 'auto', '--output-format', 'stream-json', '--settings', JSON.stringify({ permissions: { deny: ['command(*)', 'write_file(*)', ...(web ? [] : ['read_url(*)']), ...(web || nada ? ['read_file(*)'] : [])] } })];
  return ['-p', pide, '--permission-mode', 'auto', '--permission-prompts', 'none', ...(nada ? ['--tools', '', '--disable-slash-commands'] : ['--disallowedTools', (web ? LEE_WEB : LEE).join(',')]), ...(web || nada ? ['--strict-mcp-config'] : []), '--output-format', 'stream-json', '--verbose'];
}
const argsCopys = (t) => argsLee(t.motor, `Lee completo .claude/commands/copys.md y síguelo con este encargo: ${t.encargo}`);
const correr = (exe, args) => new Promise((si) => { const p = spawn(exe, args, { windowsHide: true, timeout: 60000 }); let s = ''; p.stdout.on('data', (d) => { s += d; }); p.stderr.resume(); p.on('error', () => si('')); p.on('close', (c) => si(c === 0 ? s || 'ok' : '')); });
// Ocho fotogramas repartidos por todo el video, para que el agente vea de qué trata.
async function hojaDe(v, base) {
  if (v.tipo !== 'video') return v.ruta;
  const f = path.join(RAIZ, v.ruta), seg = parseFloat(await correr('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
  if (!(seg > 0)) return '';
  return await correr('ffmpeg', ['-v', 'error', '-y', '-i', f, '-vf', `fps=${(8 / seg).toFixed(5)},scale=360:-2,tile=4x2`, '-frames:v', '1', base + '.jpg']) ? rel(base + '.jpg') : '';
}
async function pedirCopys(clave, { redes, indicaciones = '', motor, modelos: ms }) {
  const id = 'copys:' + clave;
  if (actual?.id === id || enCola(id) || preparando.has(id)) throw fallo(409, 'Ya se están escribiendo.');
  const g = typeof clave === 'string' && slugsMarcas().includes(clave.split('/')[0]) && leerEntregas(clave.split('/')[0], leerRegistro(clave.split('/')[0])).find((x) => x.clave === clave);
  if (!g) throw fallo(404, 'Esa entrega ya no existe.');
  preparando.add(id);
  try {
    const v = g.versiones[0], dir = path.join(CACHE, 'copys'), base = path.join(dir, aSlug(g.marca) + '-' + crypto.createHash('sha1').update(clave).digest('hex').slice(0, 12));
    fs.mkdirSync(dir, { recursive: true });
    const previos = Object.fromEntries(redes.map((r) => [r, (g.copys?.redes[r] || []).map((o) => o.texto)]).filter(([, l]) => l.length));
    fs.writeFileSync(base + '.json', JSON.stringify({ marca: g.marca, entrega: v.ruta, tipo: g.tipo, tema: g.tema, formato: g.formato, duracion: v.duracion, descripcion: v.descripcion, hoja: await hojaDe(v, base), redes, indicaciones, previos }, null, 2));
    fallosCopys.delete(clave);
    cola.push({ id, copys: clave, redes, encargo: rel(base + '.json'), motor, modelos: modelos.limpiar(ms) });
  } finally { preparando.delete(id); }
  const espera = !!actual;
  siguiente();
  return { espera };
}
const preparando = new Set();
function cerrarCopys(turno, salida) {
  const mal = () => { fallosCopys.set(turno.copys, 'La respuesta llegó incompleta. Vuelve a intentarlo.'); };
  let r;
  try { r = JSON.parse(salida.slice(salida.indexOf('{'), salida.lastIndexOf('}') + 1)); } catch { return mal(); }
  const previo = leerCopys(turno.copys), redes = { ...previo?.redes };
  let nuevos = 0;
  for (const red of turno.redes) {
    const l = (Array.isArray(r.redes?.[red]) ? r.redes[red] : []).slice(0, 3).map((o) => {
      const vistos = new Set();
      const hashtags = (Array.isArray(o?.hashtags) ? o.hashtags : []).map((h) => '#' + String(h).normalize('NFC').replace(/[^\p{L}\p{M}\p{N}_]/gu, '')).filter((h) => h.length > 1 && !vistos.has(h.toLowerCase()) && vistos.add(h.toLowerCase())).slice(0, REDES[red]);
      return { enfoque: texto(o?.enfoque, 40), ...(red === 'youtube' ? { titulo: texto(o?.titulo, 100) } : {}), texto: texto(o?.texto, 2000), hashtags, fecha: ahora() };
    }).filter((o) => o.texto);
    nuevos += l.length;
    // Los nuevos van primero; los anteriores se conservan por si gustaban más.
    if (l.length) redes[red] = [...l, ...(redes[red] || [])].slice(0, 8);
  }
  if (!nuevos) return mal();
  const f = rutaCopys(turno.copys);
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f + '.tmp', JSON.stringify({ fecha: ahora(), de: turno.motor, redes, aviso: texto(r.aviso, 400) }, null, 2) + '\n');
    fs.renameSync(f + '.tmp', f);
  } catch (e) { fallosCopys.set(turno.copys, 'No pude guardarlos: ' + e.message); }
}
// ---------- buscar skills con la IA ----------
// Trabaja desde una carpeta vacía fuera del estudio y recibe todo en el mensaje: ni las marcas ni las peticiones salen de aquí.
const AFUERA = path.join(os.tmpdir(), 'estudio-video-ia-busqueda');
async function pedirSkills(q, motor, ms) {
  const id = 'skills:ia';
  if (actual?.id === id || enCola(id) || preparando.has(id)) throw fallo(409, 'Ya hay una búsqueda en marcha.');
  preparando.add(id);
  try { const e = await descubrir.encargo(q); cola.push({ id, busca: e.busca, mensaje: e.mensaje, motor, modelos: modelos.limpiar(ms) }); } finally { preparando.delete(id); }
  const espera = !!actual;
  siguiente();
  return { espera };
}
// Cuáles skills de un repositorio le sirven al estudio. Mismo trato: desde fuera y con todo en el mensaje. Aquí ni siquiera sale a internet.
function pedirRepo(token, motor, ms) {
  const id = 'skills:repo';
  if (actual?.id === id || enCola(id)) throw fallo(409, 'Ya se está analizando otro repositorio. Cuando termine, pide este.');
  cola.push({ id, repo: token, mensaje: repositorio.encargo(token), motor, modelos: modelos.limpiar(ms) });
  const espera = !!actual;
  siguiente();
  return { espera };
}
// Si la petición pidió copys, se escriben solos al entregar el final (una vez por video).
function copysAlEntregar(id, turno, desde) {
  let p; try { p = JSON.parse(leer(archivoPeticion(id))); } catch { return; }
  const redes = redesDe(p.copys);
  if (p.estado !== 'lista' || !redes.length) return;
  const nuevas = leerEntregas(p.marca, []).filter((g) => !g.copys && g.versiones.some((v) => v.fecha >= desde)).slice(0, 6);
  for (const g of nuevas) pedirCopys(g.clave, { redes, motor: turno.equipo ? turno.equipo.guion : turno.motor, modelos: turno.modelos }).catch((e) => fallosCopys.set(g.clave, e.message));
}

function siguiente() {
  if (actual || !cola.length) return;
  const turno = cola.shift(), { id, equipo, busca, repo, copys } = turno, aparte = copys || busca || repo; // aparte: no es el trabajo de una petición
  const anota = (m, t) => { if (copys) fallosCopys.set(copys, t); else if (busca) descubrir.fallo(t); else if (repo) repositorio.fallo(repo, t); else anotar(id, m, t); };
  if (!aparte && !fs.existsSync(path.join(PETICIONES, id + '.json'))) return siguiente();
  if (turno.material) { try { return hacerMaterial(id); } catch (e) { actual = null; anotar(id, 'google', 'No pude empezar: ' + e.message); return siguiente(); } }
  let fase = '', previo = null; // previo: la petición antes de corregir un clip rechazado
  const flow = turno.clip !== undefined;
  if (!aparte && !flow && !turno.leidos) { const faltan = enlacesPorLeer(id); if (faltan.length) return leerEnlaces(turno, faltan); }
  try {
    if (copys) fase = 'copys';
    else if (busca) fase = 'skills';
    else if (repo) fase = 'repo';
    else if (flow) fase = turno.tope ? 'flow' : 'voz';
    else if (turno.fase && turno.fase !== 'arreglo') { const p = JSON.parse(leer(archivoPeticion(id))); p.fase = fase = turno.fase; guardar(id, p); } else fase = preparar(id, equipo);
    if (fase === 'arreglo') previo = JSON.parse(leer(archivoPeticion(id)));
  } catch (e) { console.error('No se pudo preparar ' + id + ':', e.message); return siguiente(); }
  const motor = equipo ? equipo[FASES[fase] || 'guion'] : turno.motor;
  const M = MOTORES[motor], cmd = programa(motor);
  if (!cmd) { anota(motor, 'No pude empezar: ' + M.nombre + ' no está instalado en esta PC.'); if (previo) cerrarArreglo(id, previo, false); return siguiente(); }
  const antes = aparte ? 0 : notasAgente(id), entrada = fotoEntrada();
  const log = fs.createWriteStream(path.join(REGISTROS, `${id.replace(/[^\w-]+/g, '-')}_${motor}_${Date.now()}.log`));
  log.on('error', () => {});
  if (flow && !FALSO) {
    if (motor === 'claude') sistema.prepararPuenteClaude();
    else if (motor === 'antigravity') sistema.prepararPuenteDevTools();
  }
  if (busca || repo) fs.mkdirSync(AFUERA, { recursive: true });
  let quiere = { usar: [], evitar: [] };
  if (!aparte) try { quiere = skills.paraTrabajo(JSON.parse(leer(archivoPeticion(id))).skills); } catch (e) { console.error('No pude leer las skills de ' + id + ':', e.message); }
  let args;
  try { args = copys ? argsCopys(turno) : busca || repo ? argsLee(motor, turno.mensaje, busca ? 'web' : 'nada') : flow ? argsFlow(turno) : M.args(id, (equipo || previo) && fase, quiere); } catch (e) { log.end(); anota(motor, 'No pude empezar: ' + e.message); if (previo) cerrarArreglo(id, previo, false); return siguiente(); }
  const hijo = spawn(cmd[0], [...cmd.slice(1), ...args, ...modelos.args(motor, turno.modelos)], { cwd: busca || repo ? AFUERA : RAIZ, env: entorno(M.env?.(fase, quiere)), stdio: ['ignore', 'pipe', 'pipe'], ...sistema.GRUPO });
  if (flow && motor === 'claude' && !FALSO) setTimeout(() => sistema.prepararPuenteClaude(), 2500).unref();
  const tarea = actual = { id, motor, fase: equipo || flow || aparte || previo ? fase : '', clip: turno.clip, copys, busca, repo, modelo: turno.modelos?.[motor] || '', hijo, desde: Date.now(), actividad: 'Arrancando…', detenida: false, final: null, ultimo: '', rastro: flow || aparte ? null : skills.rastreador() };
  let resto = '', errores = '', cerrada = false;
  hijo.stdout.setEncoding('utf8').on('data', (t) => {
    log.write(t);
    const lineas = (resto + t).split('\n');
    resto = lineas.pop();
    for (const l of lineas) {
      if (l.includes('"tool_use"')) tarea.empezo = true;
      let ev; try { ev = JSON.parse(l); } catch { continue; } // línea que no es JSON
      try { tarea.actividad = M.leer(ev, tarea) || tarea.actividad; tarea.rastro?.mirar(ev); } catch { /* un aviso con otra forma no detiene el trabajo */ }
    }
  });
  hijo.stderr.setEncoding('utf8').on('data', (t) => { log.write(t); errores = (errores + t).slice(-1500); });
  const terminar = (codigo) => {
    if (cerrada) return;
    cerrada = true;
    log.end();
    if (motor === 'muse') { for (const u of guardia.usadas()) tarea.rastro?.mirar({ muse: u }); guardia.quita(); }
    const salida = String(tarea.final?.texto || '').trim();
    // Modelo no disponible: solo se repite con otro si no llegó a hacer nada, para no duplicar trabajo ni créditos.
    const plan = !tarea.detenida && !!tarea.final?.error && SIN_PLAN.test(salida);
    const sin = motor === 'claude' && !plan && !tarea.detenida && tarea.final?.error ? modelos.fallo(tarea.modelo, salida) : null;
    const relevo = sin && !tarea.empezo ? sin.relevo : '';
    if (tarea.detenida) anota(motor, repo ? '' : 'Detenido desde el panel. Lo que ya se había hecho sigue guardado.');
    else if (plan && !flow && !aparte) esperarPlan(id, { ...turno, fase }, salida);
    else if (plan) anota(motor, `No pude terminar: se acabó por ahora tu plan de ${M.nombre}. Se renueva ${aLas(renueva(salida))}`);
    else if (relevo) {
      if (!aparte) anotar(id, motor, `${modelos.nombre(tarea.modelo)}: ${sin.aviso.toLowerCase()}. Sigo con ${modelos.nombre(relevo)}.`);
      cola.unshift({ ...turno, fase: flow || aparte ? undefined : fase, modelos: { ...turno.modelos, claude: relevo } });
    } else if (sin) anota(motor, `No pude terminar: ${modelos.nombre(tarea.modelo)}, ${sin.aviso.toLowerCase()}. Elige otro modelo en Inicio y pulsa “Empezar ya”.`);
    else if (codigo !== 0 || !tarea.final || tarea.final.error) {
      const motivo = salida || errores.trim() || 'Terminó sin dar respuesta (código ' + codigo + ').';
      anota(motor, 'No pude terminar. ' + motivo + (/log ?in|authenticat|oauth|401/i.test(motivo) ? '\n\nParece que falta iniciar sesión en ' + M.nombre + '. Elígelo en Inicio y pulsa “Cómo activarlo”.' : ''));
    } else if (copys) cerrarCopys(turno, salida);
    else if (busca) descubrir.cerrar(busca, motor, salida);
    else if (repo) repositorio.cerrar(repo, motor, salida);
    else if (flow) cerrarClip(tarea, salida);
    else if (notasAgente(id) === antes && salida) anotar(id, motor, salida);
    const despues = fotoEntrada();
    const tocados = [...entrada].filter(([f, v]) => despues.get(f) !== v).map(([f]) => f);
    if (tocados.length) anota(motor, 'ATENCIÓN: durante este trabajo cambiaron o desaparecieron archivos de entrada/. Revísalos:\n' + tocados.slice(0, 30).join('\n'));
    const sano = !tarea.detenida && codigo === 0 && tarea.final && !tarea.final.error, bien = !flow && !aparte && sano;
    if (sano && motor === 'claude') modelos.bien(tarea.modelo);
    if (tarea.rastro && !relevo) anotarUsadas(id, tarea.rastro.lista(motor, fase));
    if (previo) { if (!plan && !relevo) cerrarArreglo(id, previo, bien); } else if (bien) cerrarFase(id, fase, equipo, tarea.desde, turno.modelos);
    actual = null;
    if (bien) { skillsAlEntregar(id, tarea.desde); copysAlEntregar(id, turno, tarea.desde); if (!enCola(id)) completarSolo(id, turno); }
    siguiente();
  };
  hijo.on('error', (e) => { errores = e.message; terminar(-1); });
  hijo.on('close', terminar);
}
const enCola = (id) => cola.some((x) => x.id === id);

// ---------- enlaces de referencia ----------
// Antes de llamar a la IA, el panel abre los enlaces que todavía no ha visto. Después la petición sigue sola, se hayan podido leer o no.
function enlacesPorLeer(id) {
  try {
    const p = JSON.parse(leer(archivoPeticion(id)));
    if (!Array.isArray(p.enlaces)) { enlaces.suma(p, ''); if (p.enlaces) guardar(id, p); }
    return enlaces.faltan(p);
  } catch (e) { console.error('No pude ver los enlaces de ' + id + ':', e.message); return []; }
}
function leerEnlaces(turno, urls) {
  const tarea = actual = { id: turno.id, motor: 'panel', fase: 'enlaces', urls, desde: Date.now(), actividad: urls.length > 1 ? `Abro ${urls.length} enlaces y saco cuadros de cada uno…` : 'Lo abro y saco cuadros para que la IA lo vea…', detenida: false };
  Promise.all(urls.map(enlaces.leer)).then(() => {
    actual = null;
    if (!tarea.detenida) cola.unshift({ ...turno, leidos: true });
    siguiente();
  });
}

// La ventana de Google se cierra sola, y bien, en cuanto termina el programa que la maneja.
const matar = () => (actual?.fase === 'material' ? actual.hijo.kill() : actual?.fase === 'enlaces' ? enlaces.parar(actual.urls) : sistema.detener(actual?.hijo));
// Fuera de Windows el agente va en su propio grupo: al cerrar el panel hay que detenerlo a mano.
const SENALES = ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'], apagar = () => { matar(); process.exit(0); };
for (const s of SENALES) process.on(s, apagar);

function mover(d, fuera) {
  const hechos = { peticiones: [], virales: [] }, bueno = (id) => /^[a-z0-9-]+$/i.test(typeof id === 'string' ? id : '');
  const pasar = (dir, guardados, id) => {
    const [de, a] = (fuera ? [dir, guardados] : [guardados, dir]).map((x) => path.join(x, id + '.json'));
    if (!fs.existsSync(de) || fs.existsSync(a)) return false;
    fs.mkdirSync(path.dirname(a), { recursive: true });
    fs.renameSync(de, a);
    return true;
  };
  for (const id of Array.isArray(d.peticiones) ? d.peticiones : []) {
    if (!bueno(id)) continue;
    if (fuera) {
      if (actual?.id === id || enCola(id)) continue;
      try { if (JSON.parse(leer(archivoPeticion(id))).estado !== 'lista') continue; } catch { continue; }
    }
    if (pasar(PETICIONES, ARCHIVADAS, id)) hechos.peticiones.push(id);
  }
  for (const v of Array.isArray(d.virales) ? d.virales : []) {
    if (!bueno(v?.id)) continue;
    const dir = path.join(VIRALES, marcaValida(v.marca));
    if (pasar(dir, path.join(dir, 'archivados'), v.id)) hechos.virales.push({ id: v.id, marca: v.marca });
  }
  return hechos;
}
// OpenCode puede usar modelos locales o de otras empresas: nunca se elige uno por el usuario.
function exigirModelo(ias, ms) { if (ias.includes('opencode') && !modelos.limpiar(ms).opencode) throw fallo(400, 'Elige primero un modelo de OpenCode.'); }
// Para un encargo suelto, que hace una sola IA. fuera: trae textos de desconocidos.
function exigirMotor(d, fuera) {
  if (typeof d.motor !== 'string' || !Object.hasOwn(MOTORES, d.motor)) throw fallo(400, 'Elige con quién trabajar.');
  if (fuera && MOTORES[d.motor].fuera === false) throw fallo(400, MOTORES[d.motor].nombre + ' no puede hacer esto de forma segura. Elige otra IA.');
  if (!programa(d.motor)) throw fallo(409, 'Falta instalar ' + MOTORES[d.motor].nombre + ' en esta PC.');
  exigirModelo([d.motor], d.modelos);
}
// Quién hará el video, ya comprobado.
function conQuien(d) {
  const equipo = d.motor === 'equipo' ? Object.fromEntries(PUESTOS.map((x) => [x, d.equipo?.[x]])) : null;
  for (const m of equipo ? Object.values(equipo) : [d.motor]) {
    if (typeof m !== 'string' || !Object.hasOwn(MOTORES, m)) throw fallo(400, 'Elige con quién trabajar.');
    if (!programa(m)) throw fallo(409, 'Falta instalar ' + MOTORES[m].nombre + ' en esta PC.');
  }
  exigirModelo(equipo ? Object.values(equipo) : [d.motor], d.modelos);
  return { motor: d.motor, equipo, modelos: modelos.limpiar(d.modelos) };
}
const libreDe = (id) => { if (actual?.id === id || enCola(id)) throw fallo(409, 'Esta petición ya está en marcha.'); };
const acciones = {
  empezar(d) {
    archivoPeticion(d.id);
    const quien = conQuien(d);
    libreDe(d.id);
    cola.push({ id: d.id, ...quien });
    const espera = !!actual;
    siguiente();
    return { espera };
  },
  // Abre la ventana del estudio para que el usuario inicie sesión en Google. El panel nunca ve la contraseña.
  conectar() {
    if (actual?.fase === 'material') throw fallo(409, 'La ventana de Google está trabajando. Espera a que termine.');
    return google.conectar();
  },
  // La clave gratis de la voz: se comprueba, se guarda en este equipo y no se vuelve a enseñar.
  vozConectar: (d) => google.conectarVoz(d.clave),
  vozQuitar() { google.quitarVoz(); return {}; },
  // La clave de Muse se guarda igual. Comprobarla no cuesta nada.
  museConectar: (d) => google.conectarMuse(d.clave),
  museQuitar() { google.quitarMuse(); return {}; },
  // Una pulsación autoriza todas las voces y clips que falten, hasta un total: créditos de Flow o, con `con: 'muse'`, centavos de dólar.
  // `sigue`: quién continúa el video después.
  material(d) {
    const p = JSON.parse(leer(archivoPeticion(d.id))), faltan = google.pendientes(p), clips = faltan.some((x) => x.tipo === 'clip'), tope = clips ? Number(d.tope) : 0;
    if (!faltan.length) throw fallo(409, 'No falta nada que el estudio pueda hacer solo.');
    const muse = clips && d.con === 'muse';
    if (muse) {
      if (!Number.isInteger(tope) || tope < 0 || tope > 20000) throw fallo(400, 'Escribe un máximo de hasta 200 dólares.');
      if (!tope && google.enMuse(p).clips) throw fallo(400, 'Escribe cuánto se puede gastar como máximo.');
      if (!google.estado().muse.conectado) throw fallo(409, 'Conecta primero Muse.');
    } else {
      if (tope !== 0 && (!Number.isInteger(tope) || tope < 1 || tope > 5000)) throw fallo(400, 'Escribe un máximo de créditos entre 1 y 5000.');
      if (clips && !tope) throw fallo(400, 'Escribe el máximo de créditos que se pueden gastar.');
      if (clips && google.ocupada()) throw fallo(409, 'Termina primero de iniciar sesión y cierra esa ventana.');
      if (clips && !google.estado().conectado) throw fallo(409, 'Conecta primero tu cuenta de Google.');
    }
    if (!clips && !google.estado().voz) throw fallo(409, 'Conecta primero la voz de Google. Es gratis y se hace una sola vez.');
    libreDe(d.id);
    const sigue = d.sigue ? conQuien(d.sigue) : null, dicho = texto(d.nota, 3000);
    // El mismo botón aprueba el guion. Sobre una prueba, pide rehacerla con las piezas nuevas.
    const nota = p.estado !== 'por-aprobar' ? dicho : p.propuesta === 'prueba' ? `Cambios: usa las piezas nuevas (${faltan.map((x) => `«${x.x.titulo || x.indice + 1}»`).join(', ')}) y saca otra prueba. ${dicho}`.trim() : ('Aprobado. ' + dicho).trim();
    if (nota) { p.notas = [...(p.notas || []), { de: 'usuario', fecha: ahora(), texto: nota }]; delete p.sugerencias; enlaces.suma(p, nota); }
    delete p.reanuda;
    p.google = { ...p.google, con: muse ? 'muse' : undefined, queda: muse ? 0 : tope, calidad: muse ? p.google?.calidad : d.calidad === 'mejor' ? 'mejor' : 'barato', rondas: 0, rechazos: [], arreglados: [], arreglar: undefined, freno: undefined, debe: undefined, debia: p.google?.debe || p.google?.debia, sigue };
    if (muse || p.muse) p.muse = { ...p.muse, queda: muse ? tope : 0 }; // el permiso de uno no vale para el otro
    if (!muse && d.calidad !== p.google.antes) { delete p.google.modelo; p.google.antes = d.calidad; } // otra calidad: se vuelve a elegir modelo
    p.estado = 'en-proceso'; p.actualizada = ahora();
    guardar(d.id, p);
    cola.push({ id: d.id, material: true });
    const espera = !!actual;
    siguiente();
    return { espera };
  },
  // Cada pulsación autoriza una sola generación de un solo clip, con tope de créditos. La voz usa la cuota gratis y no lleva tope.
  flow(d) {
    const p = JSON.parse(leer(archivoPeticion(d.id))), clip = Number(d.indice);
    const x = Number.isInteger(clip) && Array.isArray(p.externos) && p.externos[clip], voz = esVozGoogle(x), tope = voz ? 0 : Number(d.tope);
    if (!x || !(voz || esFlow(x)) || !x.prompt) throw fallo(404, 'Eso no se puede generar con tu navegador.');
    if (p.estado !== 'falta-material') throw fallo(409, 'Esta petición ya no espera material.');
    if (x.archivo) throw fallo(409, 'Ese clip ya tiene archivo. Quítalo primero con “Cambiar”.');
    if (!voz && (!Number.isInteger(tope) || tope < 1 || tope > 1000)) throw fallo(400, 'Escribe un tope de créditos entre 1 y 1000.');
    if ([actual, ...cola].some((t) => t?.id === d.id && (t.clip === undefined || t.clip === clip))) throw fallo(409, 'Ya está en marcha.');
    const motor = d.motor === 'antigravity' ? 'antigravity' : 'claude';
    if (!programa(motor)) throw fallo(409, `Falta instalar ${MOTORES[motor].nombre} en esta PC.`);
    if (!hayChrome()) throw fallo(409, 'Falta instalar un navegador compatible (Chrome, Brave, Edge, Vivaldi…).');
    if (!chromeAbierto()) {
      const nombres = sistema.navegadores().map((n) => n.nombre).join(' o ') || 'tu navegador';
      throw fallo(409, `Abre ${nombres} en la PC con tu sesión iniciada y vuelve a pulsar.`);
    }
    if (!FALSO) {
      if (motor === 'claude') sistema.prepararPuenteClaude();
      else if (motor === 'antigravity') {
        const dt = sistema.prepararPuenteDevTools();
        if (!dt.ok) {
          const ej = dt.abiertos[0] || sistema.navegadores()[0];
          throw fallo(409, `Activa primero “Allow remote debugging” en ${ej ? ej.inspect + ' dentro de ' + ej.nombre : 'tu navegador'} y vuelve a pulsar.`);
        }
      }
    }
    cola.push({ id: d.id, motor, clip, tope, modelos: modelos.limpiar(d.modelos) });
    const espera = !!actual;
    siguiente();
    return { espera };
  },
  // Una pulsación = una tanda de copys de una entrega. No publica nada.
  copys(d) {
    const redes = redesDe(d.redes);
    if (!redes.length) throw fallo(400, 'Elige al menos una red.');
    exigirMotor(d);
    return pedirCopys(d.clave, { redes, indicaciones: texto(d.indicaciones, 1000), motor: d.motor, modelos: d.modelos });
  },
  // Skills de otras personas. La primera es al instante y no usa la IA; la segunda gasta un poco del plan. Ninguna instala nada.
  skillsBuscar: (d) => descubrir.buscar(d.q),
  skillsIA(d) { exigirMotor(d, true); return pedirSkills(d.q, d.motor, d.modelos); },
  skillAnalizar(d) { exigirMotor(d, true); return pedirRepo(d.token, d.motor, d.modelos); },
  // Abre un enlace de referencia y cuenta qué se pudo ver. No descarga el video ni usa la sesión de nadie.
  enlace: enlaces.mirar,
  probarmodelo: (d) => modelos.probar(d.modelo),
  // Vuelve a leer los modelos de OpenCode, por si el usuario acaba de conectar otro proveedor.
  releermodelos: async () => { await modelos.releer(); return {}; },
  detener(d) {
    if (actual?.id === d.id) { actual.detenida = true; actual.actividad = 'Deteniendo…'; matar(); }
    else if (enCola(d.id)) cola = cola.filter((x) => x.id !== d.id);
    else { const p = JSON.parse(leer(archivoPeticion(d.id))); if (p.reanuda?.turno.material) p.estado = 'falta-material'; delete p.reanuda; guardar(d.id, p); } // ya no espera al plan ni a Google
    return {};
  },
  crear(d) {
    const c = camposPeticion(d);
    const id = nuevoId();
    guardar(id, { ...c, estado: 'nueva', creada: ahora(), actualizada: ahora(), notas: [], externos: [], resultado: '' });
    return { id };
  },
  cambiar(d) {
    const p = JSON.parse(leer(archivoPeticion(d.id)));
    if (d.campos) Object.assign(p, camposPeticion(d.campos));
    if (d.versiones) p.versiones = versionesDe(d.versiones);
    if (d.skills) p.skills = skills.elegidas(d.skills);
    if (ESTADOS.includes(d.estado)) { p.estado = d.estado; delete p.reanuda; if (p.google) delete p.google.arreglar; }
    const nota = texto(d.nota, 3000);
    if (nota) { p.notas = [...(p.notas || []), { de: 'usuario', fecha: ahora(), texto: nota }]; delete p.sugerencias; enlaces.suma(p, nota); }
    p.actualizada = ahora();
    guardar(d.id, p);
    return { id: d.id };
  },
  archivar(d) {
    if (actual?.id === d.id || enCola(d.id)) throw fallo(409, 'Esta petición está en marcha. Detenla primero.');
    fs.renameSync(archivoPeticion(d.id), path.join(ARCHIVADAS, d.id + '.json'));
    return { id: d.id };
  },
  // Quitar no borra: mueve a la carpeta de archivados, para poder deshacer. Los videos de salida/ no se tocan.
  quitar: (d) => mover(d, true),
  restaurar: (d) => mover(d, false),
  // Asocia un archivo ya subido a uno de los clips que pidió el agente.
  externo(d) {
    const p = JSON.parse(leer(archivoPeticion(d.id)));
    const x = Array.isArray(p.externos) && p.externos[d.indice];
    if (!x) throw fallo(404, 'Ese clip ya no está en la petición.');
    if (d.ruta && !(rutaSegura(d.ruta) && d.ruta.startsWith('material-externo/' + p.marca + '/'))) throw fallo(400, 'Archivo no válido.');
    x.archivo = d.ruta || '';
    if (p.reanuda?.turno.material && p.externos.every((y) => y.archivo)) p.reanuda.a = Date.now(); // ya no hay nada que esperar de Google
    p.actualizada = ahora();
    guardar(d.id, p);
    return {};
  },
  ...skills.acciones,
  ...repositorio.acciones,
  marca: crearMarca,
  completar: completarFicha,
  viral(d) {
    const marca = marcaValida(d.marca), url = enlace(d.url);
    if (!url) throw fallo(400, 'Pega el enlace completo del video.');
    const id = d.id ? String(d.id) : nuevoId();
    if (!/^[a-z0-9-]+$/i.test(id)) throw fallo(400, 'Identificador no válido.');
    const dir = path.join(VIRALES, marca), f = path.join(dir, id + '.json');
    if (d.id && !fs.existsSync(f)) throw fallo(404, 'Ese viral ya no existe.');
    const previo = d.id ? JSON.parse(leer(f)) : { fecha: ahora(), origen: 'usuario' };
    const v = { ...previo, url };
    for (const k of ['titulo', 'cuenta', 'gancho', 'porque', 'adaptar', 'evitar']) if (typeof d[k] === 'string') v[k] = texto(d[k], 1500);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
    return { id };
  },
  viralArchivar(d) {
    const dir = path.join(VIRALES, marcaValida(d.marca));
    const f = /^[a-z0-9-]+$/i.test(d.id || '') && path.join(dir, d.id + '.json');
    if (!f || !fs.existsSync(f)) throw fallo(404, 'Ese viral ya no existe.');
    fs.mkdirSync(path.join(dir, 'archivados'), { recursive: true });
    fs.renameSync(f, path.join(dir, 'archivados', d.id + '.json'));
    return {};
  },
  carpeta(d) {
    const f = rutaSegura(d.ruta);
    if (!f) throw fallo(404, 'No encuentro ese archivo.');
    sistema.mostrar(f);
    return {};
  },
};

// ---------- miniaturas (ffmpeg, como mucho 3 a la vez) ----------
let activas = 0;
const espera = [];
const enCurso = new Map();
function miniatura(f) {
  const st = info(f);
  const destino = path.join(CACHE, crypto.createHash('sha1').update(f + st.mtimeMs + st.size).digest('hex') + '.jpg');
  if (fs.existsSync(destino)) return Promise.resolve(destino);
  if (enCurso.has(destino)) return enCurso.get(destino);
  const correr = (seg) => new Promise((ok, mal) => {
    const tmp = destino.replace(/\.jpg$/, '.tmp.jpg');
    const args = ['-v', 'error', '-y', ...(seg ? ['-ss', String(seg)] : []), '-i', f, '-frames:v', '1', '-vf', "scale='min(420,iw)':-2", '-q:v', '4', tmp];
    const p = spawn('ffmpeg', args, { stdio: 'ignore', windowsHide: true });
    const reloj = setTimeout(() => p.kill(), 30000);
    p.on('error', (e) => { clearTimeout(reloj); mal(e); });
    p.on('close', () => { clearTimeout(reloj); if (!info(tmp)) return mal(new Error('sin imagen')); fs.renameSync(tmp, destino); ok(destino); });
  });
  const tarea = (async () => {
    if (activas >= 3) await new Promise((r) => espera.push(r)); else activas++;
    try { return clase(f) === 'video' ? await correr(2).catch(() => correr(0)) : await correr(0); }
    finally { const sig = espera.shift(); if (sig) sig(); else activas--; enCurso.delete(destino); }
  })();
  enCurso.set(destino, tarea);
  return tarea;
}

// ---------- HTTP ----------
function enviarArchivo(req, res, f, tipo, cache) {
  const st = info(f);
  // sandbox: un SVG abierto directamente no puede ejecutar código en el panel.
  const cab = { ...(tipo === 'image/svg+xml' ? { 'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'" } : {}), 'X-Content-Type-Options': 'nosniff', 'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Cache-Control': cache };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let ini = 0, fin = st.size - 1, codigo = 200;
  if (r && (r[1] || r[2])) {
    if (r[1]) { ini = Number(r[1]); if (r[2]) fin = Math.min(Number(r[2]), fin); } else ini = Math.max(0, st.size - Number(r[2]));
    if (ini > fin) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
    codigo = 206;
    cab['Content-Range'] = `bytes ${ini}-${fin}/${st.size}`;
  }
  cab['Content-Length'] = Math.max(0, fin - ini + 1);
  res.writeHead(codigo, cab);
  if (req.method === 'HEAD' || !st.size) return res.end();
  const s = fs.createReadStream(f, { start: ini, end: fin });
  s.on('error', () => res.destroy());
  res.on('close', () => s.destroy());
  s.pipe(res);
}

const json = (res, codigo, d) => { res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(d)); };

function cuerpo(req) {
  return new Promise((ok, mal) => {
    const trozos = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > 200000) { mal(fallo(413, 'Demasiado texto.')); req.destroy(); } else trozos.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(trozos).toString('utf8'))); } catch { mal(fallo(400, 'Datos no válidos.')); } });
    req.on('error', mal);
  });
}

// La pantalla se guarda en memoria al encender. Si se leyera cada vez del disco, después de una actualización el usuario vería campos que este
// programa todavía no conoce, y lo que escribiera en ellos se perdería sin aviso.
const PANTALLA = Object.fromEntries([['/', 'index.html', 'html'], ['/estilo.css', 'estilo.css', 'css'], ...['app', 'guia', 'demo', 'sugerencias'].map((x) => [`/${x}.js`, x + '.js', 'javascript'])]
  .map(([u, f, tipo]) => [u, { tipo: `text/${tipo}; charset=utf-8`, datos: fs.readFileSync(path.join(__dirname, f)) }]));
let escribiendo = 0; // pedidos de la página que cambian algo y siguen a medias, como una subida
const HOSTS = [`localhost:${PUERTO}`, `127.0.0.1:${PUERTO}`];
const servidor = http.createServer(async (req, res) => {
  try {
    // Solo este equipo: evita que otra web abierta en el navegador use el panel.
    if (!HOSTS.includes(req.headers.host)) throw fallo(403, 'Solo acceso local.');
    const url = new URL(req.url, 'http://' + req.headers.host);
    if (req.method === 'POST' || req.method === 'PUT') { escribiendo++; res.on('close', () => { escribiendo--; }); }
    if (req.method === 'POST') {
      if (req.headers.origin !== 'http://' + req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) throw fallo(403, 'Origen no permitido.');
      const nombre = url.pathname.replace('/api/', '');
      if (!Object.hasOwn(acciones, nombre)) throw fallo(404, 'No existe.');
      return json(res, 200, await acciones[nombre](await cuerpo(req)));
    }
    if (req.method === 'PUT' && url.pathname === '/api/subir') {
      if (req.headers.origin !== 'http://' + req.headers.host) throw fallo(403, 'Origen no permitido.');
      return json(res, 200, await subir(req, url.searchParams));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw fallo(405, 'Método no permitido.');
    if (Object.hasOwn(PANTALLA, url.pathname)) {
      const { tipo, datos } = PANTALLA[url.pathname];
      res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': datos.length, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      return res.end(req.method === 'HEAD' ? undefined : datos);
    }
    if (url.pathname === '/api/guia') return json(res, 200, { edicion: leer(path.join(RAIZ, 'docs/GUIA-EDICION.md')) });
    if (url.pathname === '/api/consumo') return json(res, 200, await consumo(url.searchParams.has('ya')));
    if (url.pathname === '/api/equipo') return json(res, 200, [...await sistema.revisar(), ...google.revisar()]);
    if (url.pathname === '/api/estado') return json(res, 200, estado());
    if (url.pathname === '/api/skill') return json(res, 200, skills.ver(url.searchParams.get('id')));
    if (url.pathname === '/api/borrador') return json(res, 200, verBorrador(url.searchParams.get('id')));
    if (url.pathname === '/enlace') {
      const f = enlaces.portada(url.searchParams.get('id'));
      if (!f) throw fallo(404, 'Sin portada.');
      return enviarArchivo(req, res, f, 'image/jpeg', 'no-cache');
    }
    if (url.pathname === '/media' || url.pathname === '/mini') {
      const f = rutaSegura(url.searchParams.get('r'));
      if (!f || !clase(f) || !info(f).isFile()) throw fallo(404, 'No encuentro ese archivo.');
      if (url.pathname === '/media') return enviarArchivo(req, res, f, MIME[path.extname(f).toLowerCase()], 'no-cache');
      const m = await miniatura(f).catch(() => { throw fallo(404, 'Sin miniatura.'); });
      return enviarArchivo(req, res, m, 'image/jpeg', 'max-age=3600');
    }
    throw fallo(404, 'No existe.');
  } catch (e) {
    if (!e.codigo) console.error(e);
    if (!res.headersSent) json(res, e.codigo || 500, { error: e.codigo ? e.message : 'Error interno del panel.' });
    else res.destroy();
  }
});

// ---------- versión nueva ----------
// Si cambian los archivos del panel, el que está encendido pasa solo a la versión nueva, en su misma ventana, cuando no hay nada en marcha.
// Antes comprueba aparte que la nueva arranca; si no, sigue con la que funciona.
const sello = () => listar(__dirname).filter((e) => /\.(js|html|css)$/.test(e.name)).map((e) => e.name + info(path.join(__dirname, e.name))?.mtimeMs).join();
const SELLO = sello(), VERSION = crypto.createHash('sha1').update(SELLO).digest('hex').slice(0, 10);
const ocupado = () => actual || cola.length || preparando.size || escribiendo || google.ocupada();
let anterior = SELLO, mala = '', probando = false;
const vigia = setInterval(async () => {
  const s = sello(), quieta = s === anterior; anterior = s; // una vuelta entera sin cambios: ya terminaron de copiarse los archivos
  if (s === SELLO || s === mala || !quieta || probando || ocupado()) return;
  probando = true;
  const arranca = await correr(process.execPath, [__filename, '--probar']);
  probando = false;
  if (!arranca) { mala = s; return console.error('La versión nueva del panel no arranca, así que sigo con la anterior.'); }
  if (sello() === s && !ocupado()) renovar();
}, FALSO ? 300 : 15000);
vigia.unref();
function renovar() {
  clearInterval(vigia); clearInterval(pulso);
  for (const s of SENALES) process.off(s, apagar);
  servidor.close(() => {
    for (const f of Object.keys(require.cache)) if (path.dirname(f) === __dirname) delete require.cache[f];
    process.argv = process.argv.filter((x) => x !== '--abrir');
    require(__filename);
  });
  servidor.closeAllConnections();
}
if (PROBAR) { estado(); process.exit(0); }

const abrir = () => { if (process.argv.includes('--abrir')) sistema.abrirWeb(`http://localhost:${PUERTO}`); };
servidor.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`El puerto ${PUERTO} ya está en uso: seguramente el panel ya está abierto.`);
  abrir();
});
sistema.buscaBlender(); // decide si se ofrece “Escenas 3D” al pedir un video
servidor.listen(PUERTO, '127.0.0.1', () => { console.log(`Panel del estudio: http://localhost:${PUERTO}\nCierra esta ventana para apagarlo.`); abrir(); });
