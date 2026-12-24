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

const hayChrome = () => (WIN ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], LOCAL].filter(Boolean).map((d) => path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'))
  : MAC ? ['/Applications', path.join(CASA, 'Applications')].map((d) => path.join(d, 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'))
    : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome']).some((f) => fs.existsSync(f));
function chromeAbierto() {
  if (WIN) return /chrome\.exe/i.test(spawnSync('tasklist', ['/FI', 'IMAGENAME eq chrome.exe', '/NH', '/FO', 'CSV'], { encoding: 'utf8', windowsHide: true, timeout: 8000 }).stdout || '');
  return spawnSync('pgrep', MAC ? ['-x', 'Google Chrome'] : ['-f', 'google/chrome'], { stdio: 'ignore', timeout: 8000 }).status === 0;
}
function descargas() {
  if (process.env.PANEL_DESCARGAS) return process.env.PANEL_DESCARGAS;
  if (!WIN && !MAC) { const r = spawnSync('xdg-user-dir', ['DOWNLOAD'], { encoding: 'utf8', timeout: 4000 }); const d = (r.stdout || '').trim(); if (d && d !== CASA) return d; }
  return path.join(CASA, 'Downloads');
}

// Node se cierra de golpe en Windows al copiar carpetas cuya ruta lleva ñ o tildes. Con un filtro usa otro camino que sí funciona.
const copiarDir = (de, a, mas = {}) => fs.cpSync(de, a, { recursive: true, filter: () => true, ...mas });

// ---------- revisar el equipo ----------
const pedir = (exe, args) => new Promise((ok) => {
  let s = '', p;
  try { p = spawn(exe, args, { cwd: RAIZ, windowsHide: true, timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }); } catch { return ok(null); }
  p.stdout.on('data', (d) => { s += d; }); p.stderr.on('data', (d) => { s += d; });
  p.on('error', () => ok(null)); p.on('close', (c) => ok(c === 0 ? s.trim() : null));
});
const INSTALADOR = WIN ? 'Cierra el panel y abre “Instalar.bat”.' : 'Cierra el panel y ejecuta “bash instalar.sh” en esta carpeta.';
async function revisar() {
  const [ff, fp, pyv, libs] = await Promise.all([pedir('ffmpeg', ['-version']), pedir('ffprobe', ['-version']), pedir('python', ['--version']), pedir('python', ['-c', 'import av, numpy, PIL, scipy'])]);
  let hf = ''; try { hf = JSON.parse(fs.readFileSync(path.join(RAIZ, 'node_modules', 'hyperframes', 'package.json'), 'utf8')).version; } catch { /* sin instalar */ }
  const node = Number(process.versions.node.split('.')[0]);
  const skill = existe(path.join(RAIZ, '.claude', 'skills', 'hyperframes', 'SKILL.md'));
  const v = (t) => (/version (\d[\w.]*)/.exec(t || '') || [])[1] || '';
  return [
    // Node se cierra en Windows al copiar carpetas si la ruta lleva tildes o eñes, y HyperFrames lo hace al crear un proyecto.
    ...(WIN && /[^\x20-\x7e]/.test(RAIZ) ? [{ nombre: 'Carpeta del estudio', para: 'La ruta lleva tildes, eñes u otros signos', ok: false, detalle: RAIZ, arreglo: 'Cierra el panel y mueve la carpeta a un lugar sin ellos, por ejemplo C:\\estudio-video-ia. Después abre “Instalar.bat” otra vez.' }] : []),
    { nombre: 'Node.js', para: 'Hace funcionar el panel y HyperFrames', ok: node >= 22, detalle: process.versions.node + (node >= 22 ? '' : ' (hace falta la 22 o superior)') },
    { nombre: 'HyperFrames', para: 'Construye los videos', ok: !!hf, detalle: hf },
    { nombre: 'Guías de HyperFrames', para: 'Le enseñan a la IA a hacer los videos', ok: skill, detalle: '' },
    { nombre: 'FFmpeg', para: 'Corta, convierte y guarda los videos', ok: ff !== null && fp !== null, detalle: v(ff) },
    { nombre: 'Python', para: 'Saca el MP4 y revisa la calidad', ok: pyv !== null, detalle: (pyv || '').replace('Python ', '') },
    { nombre: 'Librerías de Python', para: 'Buscan saltos y el ritmo de la música', ok: libs !== null, detalle: '' },
    { nombre: 'Google Chrome', para: 'Solo para generar clips en Google Flow y la voz de Google', ok: hayChrome(), detalle: '', opcional: true, arreglo: 'Instálalo desde google.com/chrome si vas a usar esas dos funciones.' },
  ].map((x) => ({ ...x, arreglo: x.ok ? '' : x.arreglo || INSTALADOR }));
}

module.exports = { WIN, MAC, NOMBRE, LOCAL, CASA, NPM, enPath, deNpm, abrirWeb, mostrar, GRUPO, detener, hayChrome, chromeAbierto, descargas, copiarDir, revisar };
