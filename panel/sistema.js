// Todo lo que cambia entre Windows, Mac y Linux vive aquí: buscar programas, abrir cosas, detener tareas y revisar el equipo.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const NOMBRE = WIN ? 'windows' : MAC ? 'mac' : 'linux';
const CASA = os.homedir();
const RAIZ = path.resolve(__dirname, '..');
const LOCAL = process.env.LOCALAPPDATA || path.join(CASA, 'AppData', 'Local');
const NPM = path.join(process.env.APPDATA || path.join(CASA, 'AppData', 'Roaming'), 'npm', 'node_modules');
const existe = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };

// Lugares donde suelen quedar los programas aunque la ventana que abrió el panel no los tenga en su PATH.
const HABITUALES = WIN ? [path.join(CASA, '.local', 'bin')] : [path.join(CASA, '.local', 'bin'), path.join(CASA, '.opencode', 'bin'), '/opt/homebrew/bin', '/usr/local/bin'];
// Python del estudio: el instalador lo deja en .venv para no tocar el del sistema.
const VENV = path.join(RAIZ, '.venv', WIN ? 'Scripts' : 'bin');
const clavePath = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') || 'PATH';
const rutas = () => [...(fs.existsSync(VENV) ? [VENV] : []), ...(process.env[clavePath] || '').split(path.delimiter), ...(WIN ? [] : HABITUALES)].filter(Boolean);
process.env[clavePath] = [...new Set(rutas())].join(path.delimiter);

const enPath = (nombre, extra = []) => [...extra, ...HABITUALES, ...rutas()].map((d) => path.join(d, WIN ? nombre + '.exe' : nombre)).find(existe) || null;
// Programa instalado con npm: en Windows su atajo es un .cmd, que no se puede lanzar sin pasar por la terminal.
const deNpm = (...f) => { const r = WIN && path.join(NPM, ...f); return r && existe(r) ? (r.endsWith('.js') ? [process.execPath, r] : r) : null; };

// Muse Code: su atajo de Windows es también un .cmd, que solo abre el programa de PowerShell que tiene al lado.
function deMuse() {
  if (!WIN) return enPath('muse');
  const d = [path.join(LOCAL, 'Programs', 'muse'), ...rutas()].find((x) => existe(path.join(x, 'muse.cmd')) && existe(path.join(x, '.muse-launcher.ps1')));
  return d ? [path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(d, '.muse-launcher.ps1')] : null;
}

const suelto = (exe, args, mas = {}) => spawn(exe, args, { detached: true, stdio: 'ignore', ...mas }).on('error', () => {}).unref();
const abrirWeb = (url) => suelto(WIN ? 'explorer.exe' : MAC ? 'open' : 'xdg-open', [url]);
function mostrar(f) {
  const dir = fs.statSync(f).isDirectory();
  if (WIN) return suelto('explorer.exe', [dir ? `"${f}"` : `/select,"${f}"`], { windowsVerbatimArguments: true });
  if (MAC) return suelto('open', dir ? [f] : ['-R', f]);
  suelto('xdg-open', [dir ? f : path.dirname(f)]);
}

// Cada agente se lanza en su propio grupo (menos en Windows) para poder detener también lo que él haya abierto.
const GRUPO = { windowsHide: true, detached: !WIN };
function detener(hijo) {
  if (!hijo?.pid) return;
  if (WIN) spawnSync('taskkill', ['/pid', String(hijo.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  else {
    try { process.kill(-hijo.pid, 'SIGTERM'); } catch { return; }
    setTimeout(() => { try { process.kill(-hijo.pid, 'SIGKILL'); } catch { /* ya había terminado */ } }, 4000).unref();
  }
}

// Navegadores basados en Chromium compatibles con la extensión de Claude (Chrome Web Store) y con depuración remota (CDP).
const PROGS = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], LOCAL].filter(Boolean);
const ROAMING = process.env.APPDATA || path.join(CASA, 'AppData', 'Roaming');
const APPS_MAC = ['/Applications', path.join(CASA, 'Applications')];
const BASE_DATOS = WIN ? LOCAL : MAC ? path.join(CASA, 'Library', 'Application Support') : path.join(CASA, '.config');
const NAVEGADORES = [
  {
    id: 'chrome', nombre: 'Google Chrome', inspect: 'chrome://inspect/#remote-debugging',
    win: PROGS.map((d) => path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')), winExe: 'chrome.exe', reg: 'Google\\Chrome',
    mac: APPS_MAC.map((d) => path.join(d, 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome')), macProc: 'Google Chrome', macNmh: 'Google/Chrome',
    lin: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'], linBin: ['google-chrome', 'google-chrome-stable'], linProc: 'google/chrome|google-chrome', linNmh: 'google-chrome',
    datos: WIN ? path.join(LOCAL, 'Google', 'Chrome', 'User Data') : path.join(BASE_DATOS, MAC ? 'Google/Chrome' : 'google-chrome'),
  },
  {
    id: 'brave', nombre: 'Brave', inspect: 'brave://inspect/#remote-debugging',
    win: PROGS.map((d) => path.join(d, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')), winExe: 'brave.exe', reg: 'BraveSoftware\\Brave-Browser',
    mac: APPS_MAC.map((d) => path.join(d, 'Brave Browser.app', 'Contents', 'MacOS', 'Brave Browser')), macProc: 'Brave Browser', macNmh: 'BraveSoftware/Brave-Browser',
    lin: ['/usr/bin/brave-browser', '/usr/bin/brave-browser-stable', '/opt/brave.com/brave/brave', '/snap/bin/brave'], linBin: ['brave-browser', 'brave'], linProc: 'brave', linNmh: 'BraveSoftware/Brave-Browser',
    datos: WIN ? path.join(LOCAL, 'BraveSoftware', 'Brave-Browser', 'User Data') : path.join(BASE_DATOS, 'BraveSoftware/Brave-Browser'),
  },
  {
    id: 'edge', nombre: 'Microsoft Edge', inspect: 'edge://inspect/#remote-debugging',
    win: PROGS.map((d) => path.join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe')), winExe: 'msedge.exe', reg: 'Microsoft\\Edge',
    mac: APPS_MAC.map((d) => path.join(d, 'Microsoft Edge.app', 'Contents', 'MacOS', 'Microsoft Edge')), macProc: 'Microsoft Edge', macNmh: 'Microsoft Edge',
    lin: ['/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable', '/opt/microsoft/msedge/msedge'], linBin: ['microsoft-edge', 'microsoft-edge-stable'], linProc: 'msedge|microsoft-edge', linNmh: 'microsoft-edge',
    datos: WIN ? path.join(LOCAL, 'Microsoft', 'Edge', 'User Data') : path.join(BASE_DATOS, MAC ? 'Microsoft Edge' : 'microsoft-edge'),
  },
  {
    id: 'vivaldi', nombre: 'Vivaldi', inspect: 'vivaldi://inspect/#remote-debugging',
    win: PROGS.map((d) => path.join(d, 'Vivaldi', 'Application', 'vivaldi.exe')), winExe: 'vivaldi.exe', reg: 'Vivaldi',
    mac: APPS_MAC.map((d) => path.join(d, 'Vivaldi.app', 'Contents', 'MacOS', 'Vivaldi')), macProc: 'Vivaldi', macNmh: 'Vivaldi',
    lin: ['/usr/bin/vivaldi', '/usr/bin/vivaldi-stable', '/opt/vivaldi/vivaldi'], linBin: ['vivaldi', 'vivaldi-stable'], linProc: 'vivaldi', linNmh: 'vivaldi',
    datos: WIN ? path.join(LOCAL, 'Vivaldi', 'User Data') : path.join(BASE_DATOS, MAC ? 'Vivaldi' : 'vivaldi'),
  },
  {
    id: 'opera', nombre: 'Opera', inspect: 'opera://inspect/#remote-debugging',
    win: PROGS.flatMap((d) => [path.join(d, 'Programs', 'Opera', 'opera.exe'), path.join(d, 'Programs', 'Opera GX', 'opera.exe'), path.join(d, 'Opera', 'opera.exe')]), winExe: 'opera.exe', reg: 'Chromium',
    mac: APPS_MAC.flatMap((d) => [path.join(d, 'Opera.app', 'Contents', 'MacOS', 'Opera'), path.join(d, 'Opera GX.app', 'Contents', 'MacOS', 'Opera')]), macProc: 'Opera', macNmh: 'com.operasoftware.Opera',
    lin: ['/usr/bin/opera', '/snap/bin/opera'], linBin: ['opera'], linProc: 'opera', linNmh: 'opera',
    datos: WIN ? path.join(ROAMING, 'Opera Software', 'Opera Stable') : path.join(BASE_DATOS, MAC ? 'com.operasoftware.Opera' : 'opera'),
  },
  {
    id: 'arc', nombre: 'Arc', inspect: 'arc://inspect/#remote-debugging',
    win: [path.join(LOCAL, 'Packages', 'TheBrowserCompany.Arc_ttt1ap7aakyb4', 'LocalCache', 'Local', 'Arc', 'Application', 'Arc.exe'), ...PROGS.map((d) => path.join(d, 'Arc', 'Application', 'Arc.exe'))], winExe: 'Arc.exe', reg: 'Arc',
    mac: APPS_MAC.map((d) => path.join(d, 'Arc.app', 'Contents', 'MacOS', 'Arc')), macProc: 'Arc', macNmh: 'Arc/User Data',
    lin: [], linBin: [], linProc: '', linNmh: '',
    datos: WIN ? path.join(LOCAL, 'Packages', 'TheBrowserCompany.Arc_ttt1ap7aakyb4', 'LocalCache', 'Local', 'Arc', 'User Data') : path.join(BASE_DATOS, 'Arc/User Data'),
  },
  {
    id: 'chromium', nombre: 'Chromium', inspect: 'chrome://inspect/#remote-debugging',
    win: PROGS.map((d) => path.join(d, 'Chromium', 'Application', 'chrome.exe')), winExe: 'chrome.exe', reg: 'Chromium',
    mac: APPS_MAC.map((d) => path.join(d, 'Chromium.app', 'Contents', 'MacOS', 'Chromium')), macProc: 'Chromium', macNmh: 'Chromium',
    lin: ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'], linBin: ['chromium', 'chromium-browser'], linProc: 'chromium', linNmh: 'chromium',
    datos: WIN ? path.join(LOCAL, 'Chromium', 'User Data') : path.join(BASE_DATOS, MAC ? 'Chromium' : 'chromium'),
  },
];

const instaladoNav = (n) => (WIN ? n.win : MAC ? n.mac : n.lin).some(existe) || (!WIN && !MAC && n.linBin.some((b) => enPath(b)));
const navegadores = () => NAVEGADORES.filter(instaladoNav).map(({ id, nombre, inspect }) => ({ id, nombre, inspect }));

function navegadoresAbiertos() {
  const inst = NAVEGADORES.filter(instaladoNav);
  if (!inst.length) return [];
  if (WIN) {
    const sal = spawnSync('tasklist', ['/NH', '/FO', 'CSV'], { encoding: 'utf8', windowsHide: true, timeout: 8000 }).stdout || '';
    return inst.filter((n) => new RegExp(`"${n.winExe.replace('.', '\\.')}"`, 'i').test(sal)).map(({ id, nombre, inspect }) => ({ id, nombre, inspect }));
  }
  return inst.filter((n) => {
    const args = MAC ? ['-x', n.macProc] : n.linProc ? ['-f', n.linProc] : null;
    return args && spawnSync('pgrep', args, { stdio: 'ignore', timeout: 8000 }).status === 0;
  }).map(({ id, nombre, inspect }) => ({ id, nombre, inspect }));
}

// Claude Code registra su puente nativo solo en la ruta de Google Chrome; aquí se replica a los navegadores Chromium instalados (Brave, Edge, etc.).
function prepararPuenteClaude() {
  const claves = ['com.anthropic.claude_code_browser_extension', 'com.anthropic.claude_browser_extension'];
  const otros = NAVEGADORES.filter((n) => n.id !== 'chrome' && instaladoNav(n));
  if (!otros.length) return;
  try {
    if (WIN) {
      for (const k of claves) {
        const q = spawnSync('reg', ['query', `HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\${k}`, '/ve'], { encoding: 'utf8', windowsHide: true, timeout: 4000 });
        const m = q.status === 0 && /REG_SZ\s+(.+)$/m.exec(q.stdout || '');
        const json = m ? m[1].trim() : '';
        if (!json || !existe(json)) continue;
        for (const n of otros) {
          if (!n.reg) continue;
          const dest = `HKCU\\Software\\${n.reg}\\NativeMessagingHosts\\${k}`;
          const actual = spawnSync('reg', ['query', dest, '/ve'], { encoding: 'utf8', windowsHide: true, timeout: 4000 });
          if (actual.status === 0 && (actual.stdout || '').includes(json)) continue;
          spawnSync('reg', ['add', dest, '/ve', '/t', 'REG_SZ', '/d', json, '/f'], { stdio: 'ignore', windowsHide: true, timeout: 4000 });
        }
      }
      return;
    }
    const base = MAC ? path.join(CASA, 'Library', 'Application Support') : path.join(CASA, '.config');
    const origen = path.join(base, MAC ? 'Google/Chrome' : 'google-chrome', 'NativeMessagingHosts');
    for (const k of claves) {
      const f = path.join(origen, k + '.json');
      if (!existe(f)) continue;
      for (const n of otros) {
        const sub = MAC ? n.macNmh : n.linNmh;
        if (!sub) continue;
        const dir = path.join(base, sub, 'NativeMessagingHosts'), dest = path.join(dir, k + '.json');
        if (existe(dest) && fs.readFileSync(dest, 'utf8') === fs.readFileSync(f, 'utf8')) continue;
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(f, dest);
      }
    }
  } catch { /* no bloquear si el sistema restringe el registro o la carpeta */ }
}

const hayChrome = () => navegadores().length > 0;
const chromeAbierto = () => navegadoresAbiertos().length > 0;
// El que abre la ventana del estudio (navegador.js). Opera y Arc no aceptan bien una sesión aparte.
function navegadorEstudio() {
  for (const id of ['chrome', 'brave', 'edge', 'vivaldi', 'chromium']) {
    const n = NAVEGADORES.find((x) => x.id === id), exe = (WIN ? n.win : MAC ? n.mac : n.lin).find(existe) || (!WIN && !MAC && n.linBin.map((b) => enPath(b)).find(Boolean));
    if (exe) return { id, nombre: n.nombre, exe };
  }
  return null;
}

// chrome-devtools-mcp (usado por Antigravity) busca DevToolsActivePort en la carpeta User Data de Google Chrome.
// Si Chrome no está abierto pero Brave, Edge u otro Chromium sí tiene depuración remota activa, replica su DevToolsActivePort.
function prepararPuenteDevTools() {
  const abiertos = navegadoresAbiertos();
  const dirChrome = NAVEGADORES[0].datos, portChrome = path.join(dirChrome, 'DevToolsActivePort');
  if (abiertos.some((n) => n.id === 'chrome') && existe(portChrome)) return { ok: true, navegador: 'Google Chrome' };
  for (const a of abiertos) {
    const nav = NAVEGADORES.find((n) => n.id === a.id);
    const origen = nav?.datos && path.join(nav.datos, 'DevToolsActivePort');
    if (!origen || !existe(origen)) continue;
    try {
      const txt = fs.readFileSync(origen, 'utf8').trim();
      if (!/^\d+\s+\//.test(txt)) continue;
      if (origen !== portChrome) {
        fs.mkdirSync(dirChrome, { recursive: true });
        fs.writeFileSync(portChrome, txt + '\n');
      }
      return { ok: true, navegador: nav.nombre };
    } catch { /* continúa con el siguiente navegador abierto */ }
  }
  return { ok: false, abiertos };
}
function descargas() {
  if (process.env.PANEL_DESCARGAS) return process.env.PANEL_DESCARGAS;
  if (!WIN && !MAC) { const r = spawnSync('xdg-user-dir', ['DOWNLOAD'], { encoding: 'utf8', timeout: 4000 }); const d = (r.stdout || '').trim(); if (d && d !== CASA) return d; }
  return path.join(CASA, 'Downloads');
}

// Node se cierra de golpe en Windows al copiar carpetas cuya ruta lleva ñ o tildes. Con un filtro usa otro camino que sí funciona.
const copiarDir = (de, a, mas = {}) => fs.cpSync(de, a, { recursive: true, filter: () => true, ...mas });

// Blender es opcional: vale el del estudio (carpeta .blender) o uno del sistema, si es la versión 5.2 o superior. Se busca al abrir el
// panel y al revisar el equipo; entre medias se recuerda.
function lugaresBlender() {
  const casa = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Blender Foundation');
  let otros = []; if (WIN) try { otros = fs.readdirSync(casa).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map((x) => path.join(casa, x, 'blender.exe')); } catch { /* no hay ninguno */ }
  return [path.join(RAIZ, '.blender', WIN ? 'blender.exe' : MAC ? 'Blender.app/Contents/MacOS/Blender' : 'blender'), enPath('blender'), ...otros, MAC && '/Applications/Blender.app/Contents/MacOS/Blender'].filter((p) => p && existe(p));
}
let miBlender = { ruta: '', version: '' };
async function buscaBlender() {
  let vieja = '';
  for (const ruta of lugaresBlender()) {
    const v = /Blender ((\d+)\.(\d+)[\w.]*)/.exec(await pedir(ruta, ['--version']) || '');
    if (v && v[2] * 100 + Number(v[3]) >= 502) return miBlender = { ruta, version: v[1] };
    vieja ||= v?.[1] || '';
  }
  return miBlender = { ruta: '', version: vieja };
}

// ---------- revisar el equipo ----------
const pedir = (exe, args) => new Promise((ok) => {
  let s = '', p;
  try { p = spawn(exe, args, { cwd: RAIZ, windowsHide: true, timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }); } catch { return ok(null); }
  p.stdout.on('data', (d) => { s += d; }); p.stderr.on('data', (d) => { s += d; });
  p.on('error', () => ok(null)); p.on('close', (c) => ok(c === 0 ? s.trim() : null));
});
const INSTALADOR = WIN ? 'Cierra el panel y abre “Instalar.bat”.' : 'Cierra el panel y ejecuta “bash instalar.sh” en esta carpeta.';
async function revisar() {
  const [ff, fp, pyv, libs, bl] = await Promise.all([pedir('ffmpeg', ['-version']), pedir('ffprobe', ['-version']), pedir('python', ['--version']), pedir('python', ['-c', 'import av, numpy, PIL, scipy']), buscaBlender()]);
  let hf = ''; try { hf = JSON.parse(fs.readFileSync(path.join(RAIZ, 'node_modules', 'hyperframes', 'package.json'), 'utf8')).version; } catch { /* sin instalar */ }
  const node = Number(process.versions.node.split('.')[0]);
  const skill = existe(path.join(RAIZ, '.claude', 'skills', 'hyperframes', 'SKILL.md'));
  const earshot = existe(path.join(RAIZ, '.earshot', ...(WIN ? ['Scripts', 'earshot.exe'] : ['bin', 'earshot'])));
  const v = (t) => (/version (\d[\w.]*)/.exec(t || '') || [])[1] || '';
  return [
    // Node se cierra en Windows al copiar carpetas si la ruta lleva tildes o eñes, y HyperFrames lo hace al crear un proyecto.
    ...(WIN && /[^\x20-\x7e]/.test(RAIZ) ? [{ nombre: 'Carpeta del estudio', para: 'La ruta lleva tildes, eñes u otros signos', ok: false, detalle: RAIZ, arreglo: 'Cierra el panel y mueve la carpeta a un lugar sin ellos, por ejemplo C:\\estudio-video-ia. Después abre “Instalar.bat” otra vez.' }] : []),
    { nombre: 'Node.js', para: 'Hace funcionar el panel y HyperFrames', ok: node >= 22, detalle: process.versions.node + (node >= 22 ? '' : ' (hace falta la 22 o superior)') },
    { nombre: 'HyperFrames', para: 'Construye los videos', ok: !!hf, detalle: hf },
    { nombre: 'Guías de HyperFrames', para: 'Le enseñan a la IA a hacer los videos', ok: skill, detalle: '' },
    { nombre: 'FFmpeg', para: 'Corta, convierte y guarda los videos', ok: ff !== null && fp !== null, detalle: v(ff) },
    { nombre: 'Python', para: 'Saca el MP4 y revisa la calidad', ok: pyv !== null, detalle: (pyv || '').replace('Python ', '') },
    { nombre: 'Librerías de Python', para: 'Mezclan el sonido y buscan saltos en la imagen', ok: libs !== null, detalle: '' },
    { nombre: 'Earshot', para: 'Crea efectos de sonido nuevos, gratis y en tu computadora', ok: earshot, detalle: '', opcional: true, arreglo: `Ocupa unos 400 MB. Si lo quieres, vuelve a abrir “${WIN ? 'Instalar.bat' : 'instalar.sh'}” y responde que sí cuando pregunte por los efectos.` },
    { nombre: 'Blender', para: 'Crea escenas 3D: productos, logos y textos con luz de estudio', ok: !!bl.ruta, detalle: bl.version && bl.version + (bl.ruta ? '' : ' (hace falta la 5.2 o superior)'), opcional: true, arreglo: `Es gratis. Descarga unos 400 MB y ocupa 1 GB. Si lo quieres, vuelve a abrir “${WIN ? 'Instalar.bat' : 'instalar.sh'}” y responde que sí cuando pregunte por las escenas 3D.` },
    { nombre: 'Navegador compatible', para: 'Chrome, Brave, Edge u otro Chromium para los clips de Google Flow', ok: hayChrome(), detalle: navegadores().map((n) => n.nombre).join(', '), opcional: true, arreglo: 'Instala Google Chrome, Brave o Microsoft Edge si vas a usar Google Flow.' },
  ].map((x) => ({ ...x, arreglo: x.ok ? '' : x.arreglo || INSTALADOR }));
}

module.exports = { WIN, MAC, NOMBRE, LOCAL, CASA, NPM, enPath, deNpm, deMuse, abrirWeb, mostrar, GRUPO, detener, navegadores, navegadoresAbiertos, prepararPuenteClaude, prepararPuenteDevTools, hayChrome, chromeAbierto, blender: () => miBlender.ruta, buscaBlender, navegadorEstudio, descargas, copiarDir, revisar };
