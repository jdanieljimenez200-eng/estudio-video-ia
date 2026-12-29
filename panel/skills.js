// Skills del estudio: listar, escribir, traer de GitHub, elegir cuáles se usan y saber cuáles abrió la IA en cada video.
// Se guardan dos copias porque Claude lee .claude/skills y Codex/Antigravity leen .agents/skills.
// Solo se cambian las que se añadieron desde el panel (llevan .panel.json); las demás son de solo lectura.
// Lo que viene de internet pasa primero por una zona de revisión y no se instala hasta que el usuario lo aprueba.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { copiarDir } = require('./sistema');

// Las que hacen funcionar cualquier video: no se pueden apagar ni descartar.
const BASE = ['hyperframes', 'hyperframes-core', 'hyperframes-cli', 'hyperframes-animation', 'hyperframes-creative', 'hyperframes-keyframes', 'hyperframes-registry', 'hyperframes-audio', 'media-use'];
// Las que trae el estudio, dichas para quien no programa: nombre y para qué sirve.
const EN_CLARO = {
  hyperframes: ['HyperFrames', 'El punto de partida: decide cómo se hace cada video.'],
  'hyperframes-core': ['Construcción', 'Las reglas para que un video se arme y salga sin errores.'],
  'hyperframes-cli': ['Revisar y sacar el video', 'Previsualiza, revisa los cuadros y saca el archivo final.'],
  'hyperframes-animation': ['Animación', 'Movimientos, transiciones y ritmo.'],
  'hyperframes-creative': ['Dirección visual', 'Paleta, tipografía, narración y composición.'],
  'hyperframes-keyframes': ['Cámara y zooms', 'Acercamientos, recorridos y movimientos precisos.'],
  'hyperframes-registry': ['Bloques listos', 'Títulos, gráficas, mapas y transiciones ya hechos.'],
  'hyperframes-audio': ['Mezcla de sonido', 'Que la voz, la música y los efectos no se peleen.'],
  'media-use': ['Sonidos y medios', 'Efectos, música, voces, imágenes e iconos.'],
  'animacion-3d-cine': ['Animación 3D de cine', 'Escenas en 3D con luz y cámara de película.'],
  'embedded-captions': ['Subtítulos', 'Subtítulos sobre el video de una persona hablando.'],
  'talking-head-recut': ['Tarjetas para entrevistas', 'Títulos, datos y citas encima de una entrevista o un podcast.'],
  'general-video': ['Video libre', 'Para ideas que no encajan en otro tipo de video.'],
  'motion-graphics': ['Gráficos animados', 'Piezas cortas de números, frases, logos y mapas.'],
  'music-to-video': ['Al ritmo de la música', 'El video entero sigue los golpes de una canción.'],
  'faceless-explainer': ['Explicativo sin persona', 'Convierte un tema o un texto en un video que lo explica.'],
  'product-launch-video': ['Lanzamiento de producto', 'Promociona un producto a partir de su página o de un texto.'],
  slideshow: ['Presentaciones', 'Diapositivas para exponer o vender una idea.'],
  figma: ['Figma', 'Lleva diseños hechos en Figma a un video.'],
  'pr-to-video': ['Cambios de programación', 'Explica en video un cambio de código de GitHub.'],
  'remotion-to-hyperframes': ['Pasar desde Remotion', 'Convierte proyectos de Remotion a este estudio.'],
  'hyperframes-studio': ['Editor de HyperFrames', 'Para trabajar a mano en el editor de HyperFrames.'],
};
const MAX_USAR = 5;

module.exports = ({ raiz, revision, fallo, texto, aSlug, ahora }) => {
  const SITIOS = [path.join(raiz, '.claude', 'skills'), path.join(raiz, '.agents', 'skills')];
  const APAGADAS = path.join(raiz, 'skills-apagadas');
  const LISTA = path.join(APAGADAS, 'estudio.json'); // las del estudio no se mueven de sitio: solo se anota cuáles no se quieren
  const MARCA = '.panel.json';
  const PROGRAMA = /\.(py|js|mjs|cjs|ts|sh|bash|ps1|psm1|bat|cmd|rb|pl|php|lua|vbs|wsf)$/i;
  const BINARIO = /\.(exe|dll|msi|scr|com|jar|node|so|dylib|pyd|lnk|reg|hta|app|dmg)$/i;
  const MAX_ARCHIVOS = 400, MAX_PESO = 30 * 1024 ** 2;
  const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const carpetas = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; } };
  const borrar = (d) => { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); } catch { /* se reintenta al arrancar */ } };
  borrar(revision); // restos de revisiones que nadie terminó
  const pendientes = new Map();

  // Cabecera YAML: solo hacen falta campos de texto de primer nivel, también en bloque (> y |).
  function cabecera(md) {
    const m = md.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/), out = { claves: [] };
    if (!m) return out;
    let k = '';
    for (const l of m[1].split(/\r?\n/)) {
      const c = l.match(/^([\w-]+):\s*(.*)$/);
      if (c) { k = c[1]; out.claves.push(k); out[k] = /^[>|][+-]?\d?$/.test(c[2]) ? '' : c[2].replace(/^(["'])(.*)\1$/, '$2').replace(/\\"/g, '"'); } else if (k && /^\s+\S/.test(l)) out[k] = (out[k] + ' ' + l.trim()).trim();
    }
    return out;
  }
  const ficha = (dir) => { try { return JSON.parse(leer(path.join(dir, MARCA))); } catch { return null; } };
  const sinUso = () => { try { const l = JSON.parse(leer(LISTA)); return (Array.isArray(l) ? l : []).filter((x) => typeof x === 'string' && !BASE.includes(x)); } catch { return []; } };

  function listar() {
    const m = new Map();
    SITIOS.forEach((s, i) => { for (const id of carpetas(s)) {
      const md = leer(path.join(s, id, 'SKILL.md'));
      if (!md) continue;
      const x = m.get(id) || { id, descripcion: cabecera(md).description || '', panel: ficha(path.join(s, id)), activa: true, claude: false, otros: false };
      x[i ? 'otros' : 'claude'] = true;
      m.set(id, x);
    } });
    // AGENTS.md ya manda a Codex y Antigravity a .claude/skills para las que trae el estudio.
    const fuera = sinUso();
    for (const x of m.values()) {
      if (x.claude) x.otros = true;
      if (x.panel) continue;
      const [nombre, para] = EN_CLARO[x.id] || [];
      Object.assign(x, { nombre, para, base: BASE.includes(x.id), activa: !fuera.includes(x.id) });
    }
    for (const id of carpetas(APAGADAS)) {
      const md = leer(path.join(APAGADAS, id, 'SKILL.md'));
      if (md && !m.has(id)) m.set(id, { id, descripcion: cabecera(md).description || '', panel: ficha(path.join(APAGADAS, id)) || {}, activa: false, claude: false, otros: false });
    }
    return [...m.values()].sort((a, b) => (b.panel ? 1 : 0) - (a.panel ? 1 : 0) || a.id.localeCompare(b.id));
  }

  const validarId = (id) => { if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id || '')) throw fallo(400, 'Ese nombre de skill no es válido.'); return id; };
  const donde = (id) => [...SITIOS, APAGADAS].map((s) => path.join(s, id)).filter((d) => fs.existsSync(path.join(d, 'SKILL.md')));
  function libre(id) {
    if (fs.existsSync(path.join(raiz, '.claude', 'commands', id + '.md'))) throw fallo(409, 'El nombre “' + id + '” ya lo usa un comando del estudio. Elige otro.');
    if ([...SITIOS, APAGADAS].some((s) => fs.existsSync(path.join(s, id)))) throw fallo(409, 'Ya tienes una skill llamada “' + id + '”.');
  }
  function ver(id) {
    const d = donde(validarId(id))[0];
    if (!d) throw fallo(404, 'Esa skill ya no existe.');
    const md = leer(path.join(d, 'SKILL.md'));
    return { id, descripcion: cabecera(md).description || '', cuerpo: md.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n*/, ''), archivos: inventario(d).lista };
  }

  // Recorre sin seguir enlaces: un enlace podría apuntar fuera de la carpeta.
  function inventario(dir) {
    const lista = []; let peso = 0, enlaces = 0;
    (function r(d) {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name), n = path.relative(dir, f).split(path.sep).join('/');
        if (e.isSymbolicLink()) { enlaces++; continue; }
        if (e.isDirectory()) { if (e.name !== '.git' && e.name !== 'node_modules') r(f); continue; }
        if (!e.isFile() || n === MARCA) continue;
        lista.push(n); peso += fs.statSync(f).size;
        if (lista.length > 5000) return;
      }
    })(dir);
    return { lista: lista.sort((a, b) => (b === 'SKILL.md') - (a === 'SKILL.md') || a.localeCompare(b)), peso, enlaces };
  }

  // ---------- escribir ----------
  function armar(d) {
    const descripcion = texto(d.descripcion, 1000).replace(/\s+/g, ' '), cuerpo = texto(d.cuerpo, 60000);
    if (!descripcion) throw fallo(400, 'Escribe cuándo debe usarse.');
    if (!cuerpo) throw fallo(400, 'Escribe las instrucciones.');
    return (id) => `---\nname: ${id}\ndescription: ${JSON.stringify(descripcion)}\n---\n\n${cuerpo}\n`;
  }
  function guardar(d) {
    const md = armar(d);
    if (d.id) { // editar una propia
      const ds = donde(validarId(d.id));
      if (!ds.length) throw fallo(404, 'Esa skill ya no existe.');
      if (ds.some((x) => ficha(x)?.origen !== 'escrita')) throw fallo(403, 'Solo puedes editar las skills que escribiste aquí.');
      for (const x of ds) fs.writeFileSync(path.join(x, 'SKILL.md'), md(d.id));
      return { id: d.id };
    }
    const id = aSlug(texto(d.nombre, 80));
    if (!id) throw fallo(400, 'Escribe el nombre de la skill.');
    validarId(id); libre(id);
    for (const s of SITIOS) {
      fs.mkdirSync(path.join(s, id), { recursive: true });
      fs.writeFileSync(path.join(s, id, 'SKILL.md'), md(id));
      fs.writeFileSync(path.join(s, id, MARCA), JSON.stringify({ origen: 'escrita', fecha: ahora() }) + '\n');
    }
    return { id };
  }

  // ---------- traer de GitHub ----------
  function repositorio(v) {
    let t = String(v || '').trim().replace(/^git\+/, '');
    if (/^[\w.-]+\/[\w.-]+$/.test(t) && !/^(www\.)?github\.com/i.test(t)) t = 'https://github.com/' + t;
    if (/^(www\.)?github\.com\//i.test(t)) t = 'https://' + t;
    let u; try { u = new URL(t); } catch { throw fallo(400, 'Pega el enlace de un repositorio de GitHub.'); }
    if (u.protocol !== 'https:' || !/^(www\.)?github\.com$/i.test(u.hostname) || u.username || u.port) throw fallo(400, 'Solo se aceptan repositorios públicos de github.com.');
    let p; try { p = u.pathname.split('/').filter(Boolean).map(decodeURIComponent); } catch { throw fallo(400, 'Ese enlace no es válido.'); }
    const [dueno, repo] = [p[0] || '', (p[1] || '').replace(/\.git$/, '')];
    if (!/^[\w-][\w.-]*$/.test(dueno) || !/^[\w.-]+$/.test(repo) || /^\.+$/.test(repo)) throw fallo(400, 'El enlace debe ser así: https://github.com/usuario/repositorio');
    const rama = /^(tree|blob)$/.test(p[2]) ? p[3] || '' : '';
    if (rama && !/^[\w][\w./-]*$/.test(rama)) throw fallo(400, 'Esa rama no es válida.');
    const sub = p.slice(4).filter((x) => x !== 'SKILL.md');
    if (sub.some((x) => x === '..' || /[\\/:\0]/.test(x))) throw fallo(400, 'Esa carpeta no es válida.');
    return { url: `https://github.com/${dueno}/${repo}`, rama, sub: sub.join('/') };
  }
  const git = (args, cwd) => new Promise((ok, mal) => {
    const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_LFS_SKIP_SMUDGE: '1' };
    // Sin enlaces, sin ganchos y sin credenciales guardadas: solo repositorios públicos.
    const p = spawn('git', ['-c', 'core.symlinks=false', '-c', 'core.hooksPath=NUL', '-c', 'credential.helper=', '-c', 'core.longpaths=true', ...args], { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let sal = '', err = '';
    const reloj = setTimeout(() => { err = 'tiempo'; p.kill(); }, 120000);
    p.stdout.on('data', (c) => { sal += c; }); p.stderr.on('data', (c) => { err = (err + c).slice(-2000); });
    p.on('error', () => { clearTimeout(reloj); mal(fallo(500, 'Falta instalar Git en esta PC.')); });
    p.on('close', (c) => { clearTimeout(reloj); c === 0 ? ok(sal.trim()) : mal(new Error(err)); });
  });

  async function revisar(d) {
    const r = repositorio(d.url);
    for (const [t, x] of pendientes) if (Date.now() - x.desde > 3600e3) descartar({ token: t });
    const token = crypto.randomBytes(8).toString('hex'), dir = path.join(revision, token);
    fs.mkdirSync(revision, { recursive: true });
    try { await git(['clone', '--quiet', '--depth', '1', '--single-branch', ...(r.rama ? ['--branch', r.rama] : []), '--', r.url, dir], raiz); }
    catch (e) {
      borrar(dir);
      if (e.codigo) throw e;
      throw fallo(400, /tiempo/.test(e.message) ? 'GitHub tardó demasiado. Inténtalo otra vez.' : /Remote branch/i.test(e.message) ? 'No encuentro esa rama en el repositorio.' : /resolve host|connect/i.test(e.message) ? 'No hay conexión con GitHub.' : 'No pude abrir ese repositorio. Revisa que el enlace esté bien y que sea público.');
    }
    const commit = await git(['rev-parse', '--short', 'HEAD'], dir).catch(() => '');
    borrar(path.join(dir, '.git'));
    const base = path.join(dir, r.sub), halladas = [];
    (function buscar(x, prof) {
      if (halladas.length >= 600) return;
      if (fs.existsSync(path.join(x, 'SKILL.md'))) { halladas.push(x); return; }
      if (prof < 6) for (const c of carpetas(x)) if (c !== 'node_modules' && c !== '.git') buscar(path.join(x, c), prof + 1);
    })(base, 0);
    const vistas = new Set(), skills = [], quiere = texto(d.quiero, 80).toLowerCase(), nombra = (x) => path.basename(x).toLowerCase() === quiere;
    for (const x of halladas.sort((a, b) => nombra(b) - nombra(a)).slice(0, 60)) {
      const md = leer(path.join(x, 'SKILL.md')), c = cabecera(md), id = aSlug(c.name || (x === dir ? path.basename(r.url) : path.basename(x)));
      if (!id || vistas.has(id)) continue; // varios repositorios repiten la misma skill para cada agente
      vistas.add(id);
      const inv = inventario(x), programas = inv.lista.filter((f) => PROGRAMA.test(f)), avisos = [];
      let impide = '';
      if (inv.lista.some((f) => BINARIO.test(f))) impide = 'Trae programas compilados que no se pueden revisar.';
      else if (inv.lista.length > MAX_ARCHIVOS || inv.peso > MAX_PESO) impide = 'Es demasiado grande.';
      else try { validarId(id); libre(id); } catch (e) { impide = e.message; }
      if (programas.length) avisos.push(`Trae ${programas.length} ${programas.length === 1 ? 'programa' : 'programas'} que los agentes podrían ejecutar en tu PC.`);
      if (c.claves.includes('hooks') || /!`[^`]+`/.test(md) || /^```!/m.test(md)) avisos.push('Ejecuta comandos por su cuenta al usarse.');
      if (c.claves.includes('allowed-tools')) avisos.push('Pide usar herramientas sin preguntar: ' + (c['allowed-tools'] || 'varias').slice(0, 160) + '.');
      if (inv.enlaces) avisos.push('Tenía accesos directos a otras carpetas; no se copian.');
      skills.push({ id, descripcion: c.description || '', texto: md.slice(0, 60000), archivos: inv.lista.slice(0, 100), total: inv.lista.length, avisos, impide, dir: x });
    }
    if (!skills.length) { borrar(dir); throw fallo(404, 'Ese repositorio no tiene skills: no encontré ningún archivo SKILL.md.'); }
    pendientes.set(token, { dir, url: r.url, commit, skills, desde: Date.now() });
    return { token, url: r.url, commit, total: halladas.length, skills: skills.map(({ dir: _, ...s }) => s) };
  }

  function instalar(d) {
    const p = pendientes.get(d.token);
    if (!p) throw fallo(404, 'Esa revisión caducó. Vuelve a pegar el enlace.');
    const l = p.skills.filter((s) => Array.isArray(d.ids) && d.ids.includes(s.id) && !s.impide);
    if (!l.length) throw fallo(400, 'Elige al menos una skill.');
    for (const s of l) libre(s.id);
    for (const s of l) for (const sitio of SITIOS) {
      const destino = path.join(sitio, s.id);
      for (const f of inventario(s.dir).lista) {
        fs.mkdirSync(path.dirname(path.join(destino, f)), { recursive: true });
        fs.copyFileSync(path.join(s.dir, f), path.join(destino, f), fs.constants.COPYFILE_EXCL);
      }
      fs.writeFileSync(path.join(destino, MARCA), JSON.stringify({ origen: 'github', url: p.url, commit: p.commit, fecha: ahora() }) + '\n');
    }
    descartar(d);
    return { ids: l.map((s) => s.id) };
  }
  function descartar(d) { const p = pendientes.get(d.token); if (p) { pendientes.delete(d.token); borrar(p.dir); } return {}; }

  // Apagar la mueve a skills-apagadas/: los agentes dejan de verla y se puede volver a encender.
  function encender(d) {
    const id = validarId(d.id), apagada = path.join(APAGADAS, id), activas = SITIOS.map((s) => path.join(s, id)).filter((x) => fs.existsSync(x));
    if (activas.some((x) => !ficha(x))) { // de las que trae el estudio: se anota y se bloquea en cada trabajo
      if (BASE.includes(id)) throw fallo(403, 'Esta skill hace funcionar todos los videos y no se puede apagar.');
      const l = sinUso().filter((x) => x !== id);
      fs.mkdirSync(APAGADAS, { recursive: true });
      fs.writeFileSync(LISTA + '.tmp', JSON.stringify(d.activa ? l : [...l, id], null, 2) + '\n');
      fs.renameSync(LISTA + '.tmp', LISTA);
      return {};
    }
    if (d.activa) {
      if (!fs.existsSync(apagada)) throw fallo(404, 'Esa skill ya no existe.');
      if (activas.length) throw fallo(409, 'Ya hay una skill activa con ese nombre.');
      for (const s of SITIOS) copiarDir(apagada, path.join(s, id));
      borrar(apagada);
    } else {
      if (!activas.length) throw fallo(404, 'Esa skill ya no está activa.');
      if (fs.existsSync(apagada)) throw fallo(409, 'Ya hay una skill apagada con ese nombre.');
      copiarDir(activas[0], apagada);
      activas.forEach(borrar);
    }
    return {};
  }

  // ---------- cuáles usar en cada petición ----------
  // Lo que marcó el usuario, ya comprobado. Solo se guardan nombres de skills que existen.
  function elegidas(d) {
    const hay = new Map(listar().map((s) => [s.id, s])), l = (v) => [...new Set((Array.isArray(v) ? v : []).filter((x) => typeof x === 'string' && hay.has(x) && !hay.get(x).base))];
    const evitar = l(d?.evitar);
    return { usar: l(d?.usar).filter((x) => hay.get(x).activa && !evitar.includes(x)).slice(0, MAX_USAR), evitar };
  }
  // Para lanzar un trabajo: lo que pidió abrir y todo lo que no debe abrir, sea por esta petición o porque está apagado siempre.
  function paraTrabajo(d) {
    const l = listar(), e = elegidas(d), puestas = l.filter((s) => (s.claude || s.otros) && /^[a-z0-9][a-z0-9-]*$/i.test(s.id)).map((s) => s.id);
    const evitar = [...new Set([...l.filter((s) => !s.activa).map((s) => s.id), ...e.evitar])].filter((x) => puestas.includes(x));
    return { usar: e.usar.filter((x) => puestas.includes(x)), evitar };
  }

  // ---------- cuáles abrió la IA ----------
  // Lee lo que cada IA informa mientras trabaja. Solo cuenta lo que pidió a sus herramientas y salió bien: ni lo que leyó de paso en un
  // listado, ni lo que escribió, ni los intentos bloqueados. "guia" = siguió sus instrucciones; "archivos" = usó sus sonidos, programas o plantillas.
  const RUTA = /\.(?:claude|agents)[\\/]+skills[\\/]+([a-z0-9][a-z0-9-]*)[\\/]+([^\s"'`<>|;&()]+)/gi;
  const SOLO_MIRA = /^\s*(?:ls|dir|find|tree|du|wc|stat|test|\[+|gci|get-childitem|test-path)\b/i;
  const ESCRIBE = /write|edit|patch|replace|create|delete/i;
  const deRutas = (t) => [...String(t).matchAll(RUTA)].map((m) => [m[1].toLowerCase(), /\.md\W*$/i.test(m[2]) ? 'guia' : 'archivos']);
  function deHerramienta(nombre, q) {
    if (!q || typeof q !== 'object') return [];
    if (/^skill$/i.test(nombre || '')) {
      const id = String(q.skill || q.name || '').trim().replace(/^\//, '');
      return /^[\w][\w:.-]{0,120}$/.test(id) && !fs.existsSync(path.join(raiz, '.claude', 'commands', id + '.md')) ? [[id, 'guia']] : [];
    }
    const orden = q.command ?? q.CommandLine;
    if (orden !== undefined) return (Array.isArray(orden) ? orden.join(' ') : String(orden)).split(/\n|;|&&|\|\|?/).filter((x) => !SOLO_MIRA.test(x)).flatMap(deRutas);
    return ESCRIBE.test(nombre || '') ? [] : [q.file_path, q.filePath, q.path, q.Path, q.AbsolutePath].flatMap((x) => (typeof x === 'string' ? deRutas(x) : []));
  }
  function rastreador() {
    const usadas = new Map(), espera = new Map();
    const apunta = (l) => { for (const [id, como] of l) { if (!usadas.has(id)) usadas.set(id, new Set()); usadas.get(id).add(como); } };
    return {
      usadas,
      mirar(ev) {
        const contenido = Array.isArray(ev?.message?.content) ? ev.message.content : [];
        for (const c of contenido) { // Claude: pide y, más tarde, llega si salió bien
          if (c.type === 'tool_use') { const l = deHerramienta(c.name, c.input); if (l.length) espera.set(c.id, l); }
          if (c.type === 'tool_result' && espera.has(c.tool_use_id)) { if (!c.is_error) apunta(espera.get(c.tool_use_id)); espera.delete(c.tool_use_id); }
        }
        if (ev?.item?.type === 'command_execution' && ev.item.status !== 'declined' && ev.item.exit_code === 0) apunta(deHerramienta('', { command: ev.item.command })); // Codex
        const p = ev?.step_update; // Antigravity
        if (p?.step_type === 'tool' && p.state === 'DONE') apunta(deHerramienta(p.tool_name, p.tool_info?.parameters));
        if (ev?.type === 'tool_use' && ev.part?.state?.status === 'completed') apunta(deHerramienta(ev.part.tool, ev.part.state.input)); // OpenCode
      },
      lista: (de, fase) => [...usadas].map(([id, como]) => ({ id, como: [...como].sort(), de: [de], fases: fase ? [fase] : [] })),
    };
  }
  // Une lo anotado en varias fases, o por varias IAs, sin repetir. Acepta también una lista simple de nombres, como la que deja la IA en el chat.
  function unir(...listas) {
    const m = new Map(), junta = (a, b) => [...new Set([...(a || []), ...(Array.isArray(b) ? b.filter((x) => typeof x === 'string') : [])])];
    for (const l of listas) for (const x of Array.isArray(l) ? l : []) {
      const s = typeof x === 'string' ? { id: x } : x;
      if (typeof s?.id !== 'string' || !s.id || s.id.length > 130) continue;
      const y = m.get(s.id);
      m.set(s.id, { id: s.id, como: junta(y?.como, s.como), de: junta(y?.de, s.de), fases: junta(y?.fases, s.fases) });
    }
    return [...m.values()];
  }

  return { listar, ver, elegidas, paraTrabajo, rastreador, unir, acciones: { skill: guardar, skillRevisar: revisar, skillInstalar: instalar, skillDescartar: descartar, skillEncender: encender } };
};
