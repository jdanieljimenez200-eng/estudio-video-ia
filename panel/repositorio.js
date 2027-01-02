// Traer skills de un repositorio de GitHub y saber cuáles le sirven al estudio. Tres pasos:
//   revisar    lo descarga a una zona aparte, lee todas sus skills y anota qué piden. Sin IA y sin gastar.
//   analizar   la IA lee lo que traen, lo compara con lo que el estudio ya sabe hacer y dice cuáles ayudan a hacer videos, y por qué.
//   instalar   copia solo las que eligió el usuario. Hasta entonces no se instala nada.
// Lo escribieron desconocidos. A la IA le llega dentro del mensaje, sin poder leer esta PC, salir a internet ni ejecutar nada, y lo que
// contesta se comprueba aquí: solo valen nombres que de verdad estén en el repositorio.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const MAX_SKILLS = 600, MAX_ARCHIVOS = 400, MAX_PESO = 30 * 1024 ** 2, VIDA = 3 * 3600e3, VIVAS = 3;
const CABE = 27000; // el mensaje viaja en una sola orden, y Windows no admite órdenes de más de 32 767 letras
const PROGRAMA = /\.(py|js|mjs|cjs|ts|sh|bash|ps1|psm1|bat|cmd|rb|pl|php|lua|vbs|wsf)$/i;
const BINARIO = /\.(exe|dll|msi|scr|com|jar|node|so|dylib|pyd|lnk|reg|hta|app|dmg)$/i;
const TEXTO = /\.(md|txt|py|js|mjs|cjs|ts|tsx|jsx|sh|bash|ps1|bat|json|ya?ml|toml|env|example|rb|go|html)$/i;
const CADUCO = 'Esa revisión caducó. Vuelve a pegar el enlace.';

// ---------- primera vista, sin IA ----------
// Cuánto habla de hacer videos. Ordena la lista y decide de cuáles le llegan a la IA las instrucciones enteras; quien juzga es ella.
const MUCHO = /\b(?:videos?|youtube|tik ?tok|instagram|reels?|shorts|subtitul\w+|subtitles?|captions?|thumbnails?|miniaturas?|animat\w+|animacion\w*|motion|voice ?overs?|narrat\w+|narracion|storyboards?|footage|b ?roll|ffmpeg|hyperframes|remotion|gsap|lottie|blender|cinema\w*|films?|filmmak\w+|podcasts?|music\w*|sounds?|sonidos?|audio|talking head|screenplays?|guion(?:es)?|ganchos?|transcri\w+|text to speech|tts)\b/g;
const ALGO = /\b(?:social media|redes sociales|contents?|contenidos?|copywriting|storytelling|viral\w*|hooks?|scripts?|creators?|hashtags?|engagement|retention|audiences?|brand\w*|marcas?|ads?|anuncios?|visuals?|images?|imagen(?:es)?|design|typography|palettes?|trends?|tendencias?|campaigns?|publish\w*|carousels?)\b/g;
const OTRA = /\b(?:git|pre commit|react|web|lifecycle) ?hooks?\b|\b(?:shell|bash|python|build|migration|deploy\w*|tests?|npm|sql|utility) scripts?\b/g; // «git hooks» no son ganchos
const norma = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-_/]+/g, ' ');
const distintas = (t, re) => new Set(t.match(re) || []).size;
function puntos(id, descripcion) {
  const n = norma(id).replace(/\byt\b/g, 'youtube').replace(OTRA, ' '), d = norma(descripcion).replace(OTRA, ' ');
  return 3 * distintas(n, MUCHO) + 2 * Math.min(4, distintas(d, MUCHO)) + distintas(n, ALGO) + 0.5 * Math.min(4, distintas(d, ALGO));
}

// Lo que pide o usa una skill, buscado en todos sus textos: claves de otros servicios, programas e instalaciones.
const SERVICIOS = { ELEVENLABS: 'ElevenLabs', ELEVEN: 'ElevenLabs', XI: 'ElevenLabs', FISH: 'Fish Audio', CARTESIA: 'Cartesia', MINIMAX: 'MiniMax', SUNO: 'Suno', DEEPGRAM: 'Deepgram', ASSEMBLYAI: 'AssemblyAI', OPENAI: 'OpenAI', ANTHROPIC: 'Anthropic', GEMINI: 'Google', GOOGLE: 'Google', YOUTUBE: 'YouTube', TIKTOK: 'TikTok', INSTAGRAM: 'Instagram', FACEBOOK: 'Facebook', META: 'Meta', TWITTER: 'X', FAL: 'fal.ai', REPLICATE: 'Replicate', RUNWAY: 'Runway', RUNWAYML: 'Runway', LUMA: 'Luma', LUMAAI: 'Luma', KLING: 'Kling', PIKA: 'Pika', STABILITY: 'Stability AI', IDEOGRAM: 'Ideogram', HEYGEN: 'HeyGen', HEDRA: 'Hedra', SYNTHESIA: 'Synthesia', TAVUS: 'Tavus', CREATOMATE: 'Creatomate', SHOTSTACK: 'Shotstack', PEXELS: 'Pexels', PIXABAY: 'Pixabay', UNSPLASH: 'Unsplash', GIPHY: 'Giphy', HF: 'Hugging Face', HUGGINGFACE: 'Hugging Face', OPENROUTER: 'OpenRouter', GROQ: 'Groq', XAI: 'xAI', SERPAPI: 'SerpApi', SERPER: 'Serper', TAVILY: 'Tavily', EXA: 'Exa', FIRECRAWL: 'Firecrawl', APIFY: 'Apify', PERPLEXITY: 'Perplexity', NOTION: 'Notion', AIRTABLE: 'Airtable', FIGMA: 'Figma', CANVA: 'Canva', CLOUDINARY: 'Cloudinary', AWS: 'Amazon', AZURE: 'Microsoft Azure', STRIPE: 'Stripe' };
const CLAVE = /\b([A-Z][A-Z0-9]*)(?:_[A-Z0-9]+)*?_(?:API_?KEY|API_TOKEN|ACCESS_TOKEN|ACCESS_KEY|SECRET_KEY|AUTH_TOKEN|API_SECRET)\b|\b(FAL|XI|SUNO|KLING)_KEY\b/g;
const USA = [['Remotion', /\bremotion\b/gi], ['After Effects', /after effects/gi], ['Premiere', /premiere pro|adobe premiere/gi], ['DaVinci Resolve', /davinci/gi], ['CapCut', /capcut/gi], ['Final Cut', /final cut/gi], ['ComfyUI', /comfyui/gi], ['Canva', /\bcanva\b/gi], ['Docker', /\bdocker\b/gi], ['yt-dlp', /yt-dlp|youtube-dl/gi], ['un navegador automático', /playwright|puppeteer|selenium/gi], ['Manim', /\bmanim\b/gi], ['HyperFrames', /hyperframes/gi], ['GSAP', /\bgsap\b/gi], ['FFmpeg', /ffmpeg/gi], ['Blender', /\bblender\b/gi], ['Whisper', /whisper/gi]];
const INSTALA = /\b(?:pip3? install|npm (?:install|i)|npx|brew install|uv (?:add|pip install)|cargo install|apt(?:-get)? install)\s+(?:-[\w-]+\s+)*[\w@./-]{2,40}/g;
const DESCARGA_Y_EJECUTA = /\b(?:curl|wget)\b[^\n|]{0,200}\|\s*(?:sudo\s+)?(?:ba|z)?sh\b|\b(?:iwr|irm|invoke-webrequest|invoke-restmethod)\b[^\n|]{0,200}\|\s*(?:iex|invoke-expression)\b/i;
const ESCONDIDO = /[\u202a-\u202e\u2066-\u2069]|\u{e0001}|[\u{e0020}-\u{e007f}]{4}/u; // letras que no se ven y que una IA sí lee

// `enUso(token)`: si la IA lo está leyendo o espera su turno. Ese no se borra y es el que se enseña.
module.exports = ({ raiz, revision, archivo, fallo, texto, aSlug, ahora, skills, hace, enUso }) => {
  const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const carpetas = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; } };
  const borrar = (d) => { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); } catch { /* se reintenta al arrancar */ } };
  borrar(revision); // restos de revisiones que nadie terminó
  const pendientes = new Map(); // las últimas que se han traído, por si se cierra el cuadro sin querer
  let guardados = {}; // lo que dijo la IA de cada repositorio: volver a pegar el enlace no lo gasta otra vez
  try { const g = JSON.parse(leer(archivo)); if (g && typeof g === 'object' && !Array.isArray(g)) guardados = g; } catch { /* todavía no hay ninguno */ }

  // ---------- el enlace ----------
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
    return { url: `https://github.com/${dueno}/${repo}`, nombre: `${dueno}/${repo}`, rama, sub: sub.join('/'), pagina: !p[2] || !!rama };
  }
  const git = (args, cwd) => new Promise((ok, mal) => {
    const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_LFS_SKIP_SMUDGE: '1' };
    // Sin enlaces, sin ganchos y sin credenciales guardadas: solo repositorios públicos. La ruta de los ganchos va completa: una
    // relativa se busca dentro de lo descargado, y un repositorio podría traer ahí un programa que se ejecuta solo.
    const p = spawn('git', ['-c', 'core.symlinks=false', '-c', 'core.hooksPath=/dev/null', '-c', 'credential.helper=', '-c', 'core.longpaths=true', ...args], { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let sal = '', err = '';
    const reloj = setTimeout(() => { err = 'tiempo'; p.kill(); }, 120000);
    p.stdout.on('data', (c) => { sal += c; }); p.stderr.on('data', (c) => { err = (err + c).slice(-2000); });
    p.on('error', () => { clearTimeout(reloj); mal(fallo(500, 'Falta instalar Git en esta PC.')); });
    p.on('close', (c) => { clearTimeout(reloj); c === 0 ? ok(sal.trim()) : mal(new Error(err)); });
  });

  // ---------- revisar ----------
  // Algunos repositorios meten skills dentro de otra, que hace de índice: se ven todas. Las de muestra que una trae para enseñar, no.
  const MUESTRA = /^(templates?|examples?|references?|assets|fixtures|tests?|evals?|docs?|dist|build)$/i;
  function buscarSkills(base) {
    const l = [];
    (function buscar(x, prof, dentro) {
      if (l.length >= MAX_SKILLS) return;
      const es = fs.existsSync(path.join(x, 'SKILL.md'));
      if (es) l.push({ dir: x, dentro });
      if (prof < 6) for (const c of carpetas(x)) if (c !== 'node_modules' && c !== '.git' && !((es || dentro) && MUESTRA.test(c))) buscar(path.join(x, c), prof + 1, es ? x : dentro);
    })(base, 0, '');
    return l;
  }
  function pistas(dir, lista) {
    let t = '';
    for (const f of lista.filter((x) => TEXTO.test(x)).slice(0, 40)) { t += '\n' + leer(path.join(dir, f)).slice(0, 80000); if (t.length > 600000) break; }
    const pide = [...new Set([...t.matchAll(CLAVE)].map((m) => SERVICIOS[m[1] || m[2]]).filter(Boolean))].slice(0, 4);
    const usa = USA.map(([n, re]) => [n, (t.match(re) || []).length]).filter(([, n]) => n);
    return { pide, usa, instala: [...new Set(t.match(INSTALA) || [])].slice(0, 3), baja: DESCARGA_Y_EJECUTA.test(t), escondido: ESCONDIDO.test(t) };
  }
  function mirar(x, base, url) {
    const md = leer(path.join(x.dir, 'SKILL.md')), c = skills.cabecera(md), id = aSlug(c.name || (x.dir === base ? path.basename(url) : path.basename(x.dir)));
    if (!id) return null;
    const inv = skills.inventario(x.dir), programas = inv.lista.filter((f) => PROGRAMA.test(f)).length, p = pistas(x.dir, inv.lista), avisos = [];
    if (programas) avisos.push(`Trae ${programas} ${programas === 1 ? 'programa' : 'programas'} que los agentes podrían ejecutar en tu PC.`);
    if (c.claves.includes('hooks') || /!`[^`]+`/.test(md) || /^```!/m.test(md)) avisos.push('Ejecuta comandos por su cuenta al usarse.');
    if (p.baja) avisos.push('Manda descargar un programa de internet y ejecutarlo.');
    if (p.escondido) avisos.push('Tiene texto escondido que no se ve al leerla.');
    if (c.claves.includes('allowed-tools')) avisos.push('Pide usar herramientas sin preguntar: ' + (c['allowed-tools'] || 'varias').slice(0, 160) + '.');
    if (inv.enlaces) avisos.push('Tenía accesos directos a otras carpetas; no se copian.');
    const impide = inv.lista.some((f) => BINARIO.test(f)) ? 'Trae programas compilados que no se pueden revisar.' : inv.lista.length > MAX_ARCHIVOS || inv.peso > MAX_PESO ? 'Es demasiado grande.' : '';
    return { id, descripcion: c.description || '', puntos: puntos(id, c.description), total: inv.lista.length, programas, avisos, impide, pide: p.pide, usa: p.usa, instala: p.instala, dir: x.dir, dentro: x.dentro };
  }
  // Un repositorio sin skills también se puede explicar: con su presentación y, si es una lista, con los enlaces que recomienda.
  function presentacion(dir) { let f = ''; try { f = fs.readdirSync(dir).find((x) => /^readme(\.(md|markdown|txt|rst))?$/i.test(x)) || ''; } catch { /* sin carpeta */ } return f ? leer(path.join(dir, f)).slice(0, 600000) : ''; }
  function enlacesDe(md, propio) {
    const m = new Map();
    for (const l of md.split(/\r?\n/)) for (const x of l.matchAll(/\[([^\]\n]{1,160})\]\((https:\/\/github\.com\/[^)\s#?]+)/g)) {
      let r; try { r = repositorio(x[2]); } catch { continue; }
      const id = r.nombre + (r.sub ? '/' + r.sub : ''), k = id.toLowerCase();
      if (!r.pagina || k.startsWith(propio.toLowerCase()) || m.has(k)) continue;
      const descripcion = l.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>|[*_`|#>]+/g, ' ').replace(/^\s*[-+\d.]+\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 300);
      m.set(k, { id, url: x[2], descripcion, puntos: puntos(id, descripcion) });
    }
    return [...m.values()].sort((a, b) => b.puntos - a.puntos);
  }

  async function revisar(d) {
    const r = repositorio(d.url), token = crypto.randomBytes(8).toString('hex'), dir = path.join(revision, token);
    fs.mkdirSync(revision, { recursive: true });
    try { await git(['clone', '--quiet', '--depth', '1', '--single-branch', ...(r.rama ? ['--branch', r.rama] : []), '--', r.url, dir], raiz); }
    catch (e) {
      borrar(dir);
      if (e.codigo) throw e;
      throw fallo(400, /tiempo/.test(e.message) ? 'GitHub tardó demasiado. Inténtalo otra vez.' : /Remote branch/i.test(e.message) ? 'No encuentro esa rama en el repositorio.' : /resolve host|connect/i.test(e.message) ? 'No hay conexión con GitHub.' : 'No pude abrir ese repositorio. Revisa que el enlace esté bien y que sea público.');
    }
    const commit = await git(['rev-parse', '--short', 'HEAD'], dir).catch(() => '');
    borrar(path.join(dir, '.git'));
    const base = path.join(dir, r.sub), halladas = buscarSkills(base), quiere = texto(d.quiero, 80).toLowerCase(), vistas = new Map();
    for (const [i, x] of halladas.entries()) {
      if (i % 20 === 19) await new Promise(setImmediate); // que el panel siga respondiendo mientras lee uno grande
      const s = mirar(x, dir, r.url); if (s && !vistas.has(s.id)) vistas.set(s.id, s); // varios repositorios repiten la misma skill para cada agente
    }
    const lista = [...vistas.values()].sort((a, b) => (b.id === quiere) - (a.id === quiere) || b.puntos - a.puntos || a.id.localeCompare(b.id));
    for (const s of lista) s.trae = lista.filter((x) => x.dentro === s.dir).length;
    const leeme = lista.length ? '' : presentacion(base) || presentacion(dir), enlaces = leeme ? enlacesDe(leeme, r.nombre) : [];
    if (!lista.length && leeme.length < 200) { borrar(dir); throw fallo(404, 'Ese repositorio no tiene skills: no encontré ningún archivo SKILL.md.'); }
    const clave = (r.nombre + (r.sub && '/' + r.sub)).toLowerCase(), previo = guardados[clave], enlace = r.url + (r.rama && `/tree/${r.rama}${r.sub && '/' + r.sub}`);
    const p = { token, dir, clave, enlace, url: r.url, nombre: r.nombre, sub: r.sub, commit, skills: lista, leeme, enlaces, analisis: commit && previo?.commit === commit && Array.isArray(previo.skills) ? previo : null, error: '' };
    pendientes.set(token, p);
    for (const t of [...pendientes.keys()].slice(0, -VIVAS)) if (!enUso(t)) descartar({ token: t });
    setTimeout(() => enUso(token) || descartar({ token }), VIDA).unref();
    return ficha(p);
  }
  const buscada = (token) => { const p = pendientes.get(token); if (!p) throw fallo(404, CADUCO); return p; };
  const tengo = (id) => { try { skills.libre(id); return ''; } catch (e) { return e.message; } };
  // Lo que se enseña. Las instrucciones de cada una se piden aparte: juntas pueden pesar varios megas.
  const ficha = (p, mias = new Set(skills.listar().map((s) => s.id))) => ({
    token: p.token, url: p.url, nombre: p.nombre, sub: p.sub, commit: p.commit, total: p.skills.length, analisis: p.analisis, error: p.error, enlaces: p.enlaces.length,
    skills: p.skills.map(({ id, descripcion, puntos: n, total, avisos, impide, pide, trae }) => ({ id, descripcion: descripcion.slice(0, 600), parece: n >= 2, total, avisos, impide: impide || tengo(id), ya: mias.has(id), pide, trae })),
  });
  function leerUna(d) {
    const s = buscada(d.token).skills.find((x) => x.id === d.id);
    if (!s) throw fallo(404, 'Esa skill ya no está.');
    return { texto: leer(path.join(s.dir, 'SKILL.md')).slice(0, 60000), archivos: skills.inventario(s.dir).lista.slice(0, 100) };
  }

  function instalar(d) {
    const p = buscada(d.token), l = p.skills.filter((s) => Array.isArray(d.ids) && d.ids.includes(s.id) && !s.impide);
    if (!l.length) throw fallo(400, 'Elige al menos una skill.');
    for (const s of l) { skills.validarId(s.id); skills.libre(s.id); }
    for (const s of l) {
      const dicho = p.analisis?.skills.find((x) => x.id === s.id);
      skills.poner(s.id, s.dir, { origen: 'github', url: p.url, commit: p.commit, fecha: ahora(), ...(dicho?.titulo ? { nombre: dicho.titulo, para: dicho.para } : {}) });
    }
    descartar(d);
    return { ids: l.map((s) => s.id) };
  }
  function descartar(d) { const p = pendientes.get(d.token); if (p) { pendientes.delete(d.token); borrar(p.dir); } return {}; }
  function olvidar(d) { const { clave } = buscada(d.token); delete guardados[clave]; guardar(); for (const p of [...pendientes.values()]) if (p.clave === clave) descartar(p); return {}; }

  // ---------- analizar con la IA ----------
  const plano = (t) => String(t || '').replace(/[\u0000-\u0008\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]|[\u{e0000}-\u{e007f}]/gu, '').replace(/"/g, "'").replace(/[ \t]+/g, ' ').replace(/\s*\n\s*\n\s*/g, '\n').trim();
  const corta = (t, n) => { const x = plano(t).replace(/\s+/g, ' '); return x.length > n ? x.slice(0, n - 1).trimEnd() + '…' : x; };
  const largo = (t) => t.length + 2 * (t.match(/"/g) || []).length; // las comillas ocupan más al pasar por la terminal
  const hechos = (s) => [s.total > 1 && `${s.total} archivos${s.programas ? `, ${s.programas} son programas` : ''}`, s.trae && `es un índice: trae ${s.trae} skills dentro`, s.pide.length && 'pide clave de ' + s.pide.join(', '), s.usa.length && 'nombra ' + s.usa.map(([n, v]) => `${n} (${v})`).join(', '), s.instala.length && 'instala con ' + s.instala.join('; '), tengo(s.id) && 'ya está en el estudio'].filter(Boolean).join(' · ');
  // De las primeras van las instrucciones, con más espacio cuantas menos sean; de las siguientes, un resumen; del resto, el nombre.
  const sinInicio = (t) => t.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n*/, '').replace(/^(?:\s*(?:# .*|>.*|!?\[!?\[?.*\)|---+)?\r?\n)+/, ''); // ficha, título, créditos e insignias
  function resumen(l, cabe) {
    const K = l.length > 14 ? Math.min(10, Math.max(6, l.filter((s) => s.puntos >= 2).length)) : l.length, cortas = [], sobran = []; let gasto = 0;
    for (const s of l.slice(K)) { const t = `- ${s.id}: ${corta(s.descripcion || 'sin descripción', 150)}`; if (!sobran.length && gasto + t.length < cabe * (s.puntos ? 0.3 : 0.18)) { cortas.push(t); gasto += t.length + 1; } else sobran.push(s.id); }
    let nombres = '';
    for (const [i, id] of sobran.entries()) { if (nombres.length + id.length > cabe * 0.14) { nombres += ` y ${sobran.length - i} más`; break; } nombres += (nombres && ', ') + id; }
    const detalle = l.slice(0, K).map((s) => {
      const cuerpo = plano(sinInicio(leer(path.join(s.dir, 'SKILL.md')))), h = hechos(s);
      return { cab: [`### ${s.id}`, 'Descripción: ' + corta(s.descripcion || 'no tiene', 420), h && 'Datos: ' + h].filter(Boolean).join('\n'), cuerpo, partes: corta([...cuerpo.matchAll(/^#{1,3} (.+)$/gm)].map((m) => m[1]).join(' · '), 260) };
    });
    // Lo que una skill corta no ocupa se reparte entre las largas.
    let queda = cabe - gasto - nombres.length - 120 - detalle.reduce((n, x) => n + x.cab.length + 20, 0), faltan = detalle.length;
    for (const x of [...detalle].sort((a, b) => a.cuerpo.length - b.cuerpo.length)) { const toca = Math.max(0, Math.floor(queda / faltan--)); if (x.cuerpo.length > toca) { const c = Math.max(0, toca - x.partes.length - 30); x.cuerpo = (x.partes && toca > 320 ? 'Apartados: ' + x.partes + '\n' : '') + (c > 120 ? corta(x.cuerpo, c) : ''); } queda -= x.cuerpo.length; }
    return [...detalle.map((x) => `${x.cab}\n${x.cuerpo}`), cortas.length && '## Solo el resumen\n' + cortas.join('\n'), nombres && '## Solo el nombre\n' + nombres].filter(Boolean).join('\n\n');
  }
  function explicacion(p, cabe) {
    const lista = p.enlaces.length >= 8 ? p.enlaces : [], lineas = []; let gasto = 0;
    for (const x of lista) { const t = `- ${x.id}: ${corta(x.descripcion, 180)}`; if (gasto + t.length > cabe * 0.7) break; lineas.push(t); gasto += t.length + 1; }
    return `## Cómo se presenta\n${plano(p.leeme).slice(0, cabe - gasto - 200)}${lineas.length ? `\n\n## Enlaces que recomienda (${lineas.length} de ${lista.length}, con su id)\n${lineas.join('\n')}` : ''}`;
  }
  function encargo(token) {
    const p = buscada(token); let guia = '';
    try { guia = fs.readFileSync(path.join(raiz, '.claude', 'commands', 'skills-repositorio.md'), 'utf8').replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, ''); } catch { throw fallo(500, 'No encuentro .claude/commands/skills-repositorio.md.'); }
    const marca = '=== ' + crypto.randomBytes(5).toString('hex') + ' ===', n = p.skills.length, hay = skills.listar().filter((s) => s.activa).map((s) => corta(`${s.id}${s.nombre ? ` (${s.nombre})` : ''}: ${s.para || s.descripcion}`, 110));
    const pon = (t) => guia.replace('$ARGUMENTS', () => [
      `Repositorio: ${p.nombre}${p.sub && '/' + p.sub}. ${n ? `Trae ${n} ${n === 1 ? 'skill' : 'skills'}.` : 'No trae skills.'}`, 'Videos que hace el estudio: ' + hace() + '.', 'Skills que ya tiene el estudio:\n- ' + hay.join('\n- '),
      `Entre las dos marcas está lo que trae el repositorio, escrito por otras personas.\n${marca}\n${t}\n${marca}`, 'Responde solo con el JSON.'].join('\n\n')).trim();
    const cabe = CABE - largo(pon(''));
    p.error = '';
    return pon(n ? resumen(p.skills, cabe) : explicacion(p, cabe));
  }

  const SIRVE = { si: 'si', sí: 'si', quiza: 'quiza', quizá: 'quiza', quizás: 'quiza', no: 'no' }, CUANDO = ['idea', 'guion', 'voz', 'imagen', 'montaje', 'sonido', 'revision', 'publicar'], ORDEN = ['si', 'quiza', 'no'];
  function cerrar(token, de, salida) {
    const p = pendientes.get(token); if (!p) return; // se quitó mientras tanto
    let r; try { r = JSON.parse(salida.slice(salida.indexOf('{'), salida.lastIndexOf('}') + 1)); } catch { p.error = 'La respuesta llegó incompleta. Vuelve a intentarlo.'; return; }
    const hay = new Map((p.skills.length ? p.skills : p.enlaces).map((s) => [s.id.toLowerCase(), s])), vistas = new Set();
    const l = (Array.isArray(r.skills) ? r.skills : []).map((x) => {
      const s = hay.get(String(x?.id || '').trim().toLowerCase()), sirve = SIRVE[String(x?.sirve || '').trim().toLowerCase()];
      if (!s || !sirve || vistas.has(s.id)) return null;
      vistas.add(s.id);
      return { id: s.id, ...(s.url ? { url: s.url } : {}), sirve, titulo: texto(x.titulo, 80), para: texto(x.para, 240), porque: texto(x.porque, 240), cuando: CUANDO.includes(x.cuando) ? x.cuando : '' };
    }).filter(Boolean).sort((a, b) => ORDEN.indexOf(a.sirve) - ORDEN.indexOf(b.sirve));
    const respuesta = texto(r.respuesta, 700);
    if (!respuesta && !l.length) { p.error = 'La respuesta llegó incompleta. Vuelve a intentarlo.'; return; }
    p.error = '';
    p.analisis = { nombre: p.nombre, enlace: p.enlace, commit: p.commit, total: p.skills.length, fecha: ahora(), de, respuesta, demas: texto(r.demas, 300), skills: l };
    if (!p.commit) return;
    delete guardados[p.clave]; guardados[p.clave] = p.analisis; // el más nuevo, al final
    guardados = Object.fromEntries(Object.entries(guardados).slice(-40));
    guardar();
  }
  function guardar() { try { fs.writeFileSync(archivo + '.tmp', JSON.stringify(guardados, null, 2) + '\n'); fs.renameSync(archivo + '.tmp', archivo); } catch (e) { console.error('No pude guardar el análisis:', e.message); } }
  const cuantas = (a) => ({ si: a.skills.filter((x) => x.sirve === 'si').length, quiza: a.skills.filter((x) => x.sirve === 'quiza').length });
  // El que se está leyendo, o si no el último que se trajo, y los que ya se analizaron. En corto: va en cada vuelta del panel.
  function estado() {
    const l = [...pendientes.values()], p = l.find((x) => enUso(x.token)) || l.at(-1);
    return {
      ultimo: p ? { token: p.token, nombre: p.nombre, enlace: p.enlace, total: p.skills.length, listo: !!p.analisis && !enUso(p.token), ...(p.analisis ? { ...cuantas(p.analisis), de: p.analisis.de } : {}), error: p.error } : null,
      vistos: Object.values(guardados).filter((a) => a?.enlace && Array.isArray(a.skills)).slice(-8).reverse().map((a) => ({ nombre: a.nombre, enlace: a.enlace, total: a.total, ...cuantas(a) })),
    };
  }
  return { encargo, cerrar, estado, fallo: (token, t) => { const p = pendientes.get(token); if (p) p.error = t; }, acciones: { skillRevisar: revisar, skillRevision: (d) => ficha(buscada(d.token)), skillTexto: leerUna, skillInstalar: instalar, skillDescartar: descartar, skillOlvidar: olvidar } };
};
Object.assign(module.exports, { puntos });
