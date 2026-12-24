// Saca un video de 2 segundos de verdad y comprueba que quedó bien: node pruebas/render.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WIN = process.platform === 'win32';
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'video prueba ñ '));
const py = path.join(RAIZ, '.venv', WIN ? 'Scripts/python.exe' : 'bin/python');
const correr = (exe, args, mas) => { const r = spawnSync(exe, args, { cwd: RAIZ, encoding: 'utf8', timeout: 240000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, ...mas }); if (r.status !== 0) { console.error(r.error || '', r.stdout, r.stderr); process.exit(1); } return r.stdout || ''; };
fs.mkdirSync(path.join(T, 'proyecto'));
fs.writeFileSync(path.join(T, 'proyecto', 'index.html'), `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html,body{margin:0}#root{position:relative;width:1080px;height:1920px;background:#1e5b8a;overflow:hidden}
#c{position:absolute;left:340px;top:760px;width:400px;height:400px;border-radius:50%;background:#ffd27a}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="2" data-width="1080" data-height="1920"><div id="c" class="clip" data-start="0" data-duration="2" data-track-index="0"></div></div>
<script>
// Línea de tiempo mínima, para no depender de internet: mueve el círculo según el segundo que pida el motor.
let ahora = 0; const c = document.getElementById('c');
const ir = (t) => { if (t === undefined) return ahora; ahora = t; c.style.transform = 'translateX(' + (t * 200 - 200) + 'px)'; return linea; };
const linea = { duration: () => 2, totalDuration: () => 2, time: ir, totalTime: ir, seek: ir, pause: () => linea, play: () => linea, paused: () => true, progress: () => ahora / 2, timeScale: () => 1, getChildren: () => [], add: () => linea, set: () => linea, kill: () => linea };
window.__timelines = { main: linea }; ir(0);
</script>
</body></html>`);
const mp4 = path.join(T, 'salida.mp4');
correr(fs.existsSync(py) ? py : 'python', ['herramientas/render_mp4.py', path.join(T, 'proyecto'), '-o', mp4, '--crf', '23'], { stdio: 'inherit' });
const dato = correr('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0', mp4]).trim().split(/\s+/).join(',').split(',');
if (dato[0] !== '1080' || dato[1] !== '1920' || Math.abs(Number(dato[2]) - 2) > 0.1) { console.error('Medidas inesperadas: ' + dato); process.exit(1); }
correr(fs.existsSync(py) ? py : 'python', ['herramientas/qa_video.py', mp4], { stdio: 'inherit' });
fs.rmSync(T, { recursive: true, force: true });
console.log('Video: todo bien en ' + process.platform);
