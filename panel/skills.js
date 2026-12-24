// Skills del estudio: listar, escribir y traer de GitHub.
// Se guardan dos copias porque Claude lee .claude/skills y Codex/Antigravity leen .agents/skills.
// Solo se cambian las que se añadieron desde el panel (llevan .panel.json); las demás son de solo lectura.
// Lo que viene de internet pasa primero por una zona de revisión y no se instala hasta que el usuario lo aprueba.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { copiarDir } = require('./sistema');

module.exports = ({ raiz, revision, fallo, texto, aSlug, ahora }) => {
  const SITIOS = [path.join(raiz, '.claude', 'skills'), path.join(raiz, '.agents', 'skills')];
  const APAGADAS = path.join(raiz, 'skills-apagadas');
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
    for (const x of m.values()) if (x.claude) x.otros = true;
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
    if (sub.some((x) => x === '..' || /[\\:\0]/.test(x))) throw fallo(400, 'Esa carpeta no es válida.');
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
      if (halladas.length >= 60) return;
      if (fs.existsSync(path.join(x, 'SKILL.md'))) { halladas.push(x); return; }
      if (prof < 6) for (const c of carpetas(x)) if (c !== 'node_modules' && c !== '.git') buscar(path.join(x, c), prof + 1);
    })(base, 0);
    const vistas = new Set(), skills = [];
    for (const x of halladas) {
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
    return { token, url: r.url, commit, skills: skills.map(({ dir: _, ...s }) => s) };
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
    if (d.activa) {
      if (!fs.existsSync(apagada)) throw fallo(404, 'Esa skill ya no existe.');
      if (activas.length) throw fallo(409, 'Ya hay una skill activa con ese nombre.');
      for (const s of SITIOS) copiarDir(apagada, path.join(s, id));
      borrar(apagada);
    } else {
      if (!activas.length) throw fallo(404, 'Esa skill ya no está activa.');
      if (activas.some((x) => !ficha(x))) throw fallo(403, 'Esta skill es parte del estudio y no se puede apagar desde aquí.');
      if (fs.existsSync(apagada)) throw fallo(409, 'Ya hay una skill apagada con ese nombre.');
      copiarDir(activas[0], apagada);
      activas.forEach(borrar);
    }
    return {};
  }

  return { listar, ver, acciones: { skill: guardar, skillRevisar: revisar, skillInstalar: instalar, skillDescartar: descartar, skillEncender: encender } };
};
