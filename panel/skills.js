// Skills del estudio: listar, escribir, elegir cuáles se usan y saber cuáles abrió la IA en cada video. Las de GitHub llegan por repositorio.js.
// Se guardan dos copias porque Claude lee .claude/skills y Codex/Antigravity leen .agents/skills.
// Solo se cambian las que se añadieron desde el panel (llevan .panel.json); las demás son de solo lectura.
const fs = require('fs');
const path = require('path');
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

module.exports = ({ raiz, fallo, texto, aSlug, ahora }) => {
  const SITIOS = [path.join(raiz, '.claude', 'skills'), path.join(raiz, '.agents', 'skills')];
  const APAGADAS = path.join(raiz, 'skills-apagadas');
  const LISTA = path.join(APAGADAS, 'estudio.json'); // las del estudio no se mueven de sitio: solo se anota cuáles no se quieren
  const MARCA = '.panel.json';
  const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const carpetas = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; } };
  const borrar = (d) => { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); } catch { /* se reintenta al arrancar */ } };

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
      if (x.panel) { if (x.panel.nombre) Object.assign(x, { nombre: x.panel.nombre, para: x.panel.para || '' }); continue; }
      const [nombre, para] = EN_CLARO[x.id] || [];
      Object.assign(x, { nombre, para, base: BASE.includes(x.id), activa: !fuera.includes(x.id) });
    }
    for (const id of carpetas(APAGADAS)) {
      const md = leer(path.join(APAGADAS, id, 'SKILL.md'));
      if (!md || m.has(id)) continue;
      const panel = ficha(path.join(APAGADAS, id)) || {};
      m.set(id, { id, descripcion: cabecera(md).description || '', panel, activa: false, claude: false, otros: false, ...(panel.nombre ? { nombre: panel.nombre, para: panel.para || '' } : {}) });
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

  // Copia una skill ya aprobada por el usuario a los dos sitios. Nunca pisa nada.
  function poner(id, de, datos) {
    for (const s of SITIOS) {
      const destino = path.join(s, id);
      for (const f of inventario(de).lista) {
        fs.mkdirSync(path.dirname(path.join(destino, f)), { recursive: true });
        fs.copyFileSync(path.join(de, f), path.join(destino, f), fs.constants.COPYFILE_EXCL);
      }
      fs.writeFileSync(path.join(destino, MARCA), JSON.stringify(datos) + '\n');
    }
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
        if (ev?.muse) apunta(deHerramienta(ev.muse.tool_name, ev.muse.tool_input)); // Muse: lo anota guardia.js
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

  return { listar, ver, elegidas, paraTrabajo, rastreador, unir, cabecera, inventario, validarId, libre, poner, acciones: { skill: guardar, skillEncender: encender } };
};
