// Saca un video de 2 segundos por las dos vías (prueba y final) y comprueba que quedaron bien e iguales: node pruebas/render.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WIN = process.platform === 'win32';
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'video prueba ñ '));
const venv = path.join(RAIZ, '.venv', WIN ? 'Scripts/python.exe' : 'bin/python'), py = fs.existsSync(venv) ? venv : 'python';
const falla = (m) => { console.error(m); process.exit(1); };
const correr = (exe, args, mas) => { const r = spawnSync(exe, args, { cwd: RAIZ, encoding: 'utf8', timeout: 240000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, ...mas }); if (r.status !== 0) { console.error(r.error || '', r.stdout, r.stderr); process.exit(1); } return r.stdout || ''; };
const P = path.join(T, 'proyecto');
fs.mkdirSync(P);
correr('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2:sample_rate=48000', '-af', 'volume=-12dB', path.join(P, 'tono.wav')]);
// Las rayas centradas, la pegada a la derecha y la de todo el ancho delatan cualquier píxel que se mueva.
const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html,body{margin:0}#root{position:relative;width:1080px;height:1920px;background:#1e5b8a;overflow:hidden}
#c{position:absolute;left:340px;top:760px;width:400px;height:400px;border-radius:50%;background:#ffd27a}
.r{background:repeating-linear-gradient(90deg,#fff 0 8px,#0b2a40 8px 16px);height:160px}
#m{position:absolute;inset:0;display:flex;justify-content:center;align-items:flex-start;padding-top:300px}#m .r{width:640px}
#d{position:absolute;right:0;top:1300px;width:320px}#t{position:absolute;left:0;top:1600px;width:100%;text-align:right;font:700 90px sans-serif;color:#fff}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="2" data-width="1080" data-height="1920"><div id="m"><div class="r"></div></div><div id="d" class="r"></div><div id="t">orilla</div><div id="c" class="clip" data-start="0" data-duration="2" data-track-index="0"></div><audio id="a" src="tono.wav" data-start="0" data-duration="2" data-track-index="1" data-volume="1"></audio></div>
<script>
// Línea de tiempo mínima, para no depender de internet: mueve el círculo según el segundo que pida el motor.
let ahora = 0; const c = document.getElementById('c');
const ir = (t) => { if (t === undefined) return ahora; ahora = t; c.style.transform = 'translateX(' + (t * 200 - 200) + 'px)'; return linea; };
const linea = { duration: () => 2, totalDuration: () => 2, time: ir, totalTime: ir, seek: ir, pause: () => linea, play: () => linea, paused: () => true, progress: () => ahora / 2, timeScale: () => 1, getChildren: () => [], add: () => linea, set: () => linea, kill: () => linea };
window.__timelines = { main: linea }; ir(0);
</script>
</body></html>`;
fs.writeFileSync(path.join(P, 'index.html'), html);

function sacar(nombre, crf) {
  const mp4 = path.join(T, nombre + '.mp4'), t0 = Date.now();
  correr(py, ['herramientas/render_mp4.py', P, '-o', mp4, '--crf', crf], { stdio: 'inherit' });
  const v = JSON.parse(correr('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,color_space,color_primaries,color_transfer:format=duration', '-of', 'json', mp4]));
  const s = v.streams.find((x) => x.codec_type === 'video');
  if (s.width !== 1080 || s.height !== 1920 || Math.abs(Number(v.format.duration) - 2) > 0.1) falla(`${nombre}: medidas inesperadas ${JSON.stringify(v)}`);
  if ([s.color_space, s.color_primaries, s.color_transfer].some((x) => x !== 'bt709')) falla(`${nombre}: le falta decir su espacio de color ${JSON.stringify(s)}`);
  if (!v.streams.some((x) => x.codec_type === 'audio')) falla(nombre + ': salió sin sonido');
  correr(py, ['herramientas/qa_video.py', mp4], { stdio: 'inherit' });
  const lufs = Number(correr(py, ['-c', 'import sys; sys.path.insert(0, "herramientas"); import render_mp4; print(render_mp4.medir(sys.argv[1])[0])', mp4]));
  if (Math.abs(lufs + 14) > 1) falla(`${nombre}: volumen ${lufs} LUFS`);
  console.log(`  ok  ${nombre}: ${((Date.now() - t0) / 1000).toFixed(0)} s, ${lufs} LUFS`);
  return mp4;
}
const prueba = sacar('prueba', '23'), final = sacar('final', '12');
if (fs.readdirSync(P).some((f) => f.startsWith('.prueba-'))) falla('Quedó la copia temporal en el proyecto');
const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', prueba, '-i', final, '-lavfi', '[0:v][1:v]psnr', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const db = Number(/average:([\d.]+|inf)/.exec(r)?.[1].replace('inf', '99'));
if (!(db > 32)) falla(`La prueba no se ve como el final: ${db} dB`);
console.log(`  ok  la prueba y el final se ven igual (${db.toFixed(1)} dB)`);
// Con un clip vertical, la prueba lo lee desde una copia unos píxeles más ancha: ni franja negra ni cambios en el proyecto.
correr('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30', '-t', '2', '-pix_fmt', 'yuv420p', path.join(P, 'clip.mp4')]);
fs.writeFileSync(path.join(P, 'index.html'), html.replace('<div id="m">', '<video id="v" class="clip" src="clip.mp4" muted playsinline data-start="0" data-duration="2" data-track-index="3" style="position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover"></video><div id="m">'));
const huella = () => fs.readdirSync(P).sort().map((f) => { const s = fs.statSync(path.join(P, f)); return [f, s.size, s.mtimeMs, s.nlink].join(); }).join('|'), antes = huella();
const decide = correr(py, ['-c', 'import sys; sys.path.insert(0, "herramientas"); import render_mp4 as r; c, f = r.espejo(sys.argv[1], sys.argv[2]); print(f, c != sys.argv[1], r.medidas(c + "/clip.mp4")[:2])', P, path.join(T, 'gemela')]).trim();
if (decide !== 'jpg True (1088, 1934)') falla('No preparó bien la copia del clip: ' + decide);
fs.rmSync(path.join(T, 'gemela'), { recursive: true });
sacar('prueba-con-clip', '23');
if (huella() !== antes) falla('La prueba cambió el proyecto');
console.log('  ok  con un clip vertical no hay franja negra y el proyecto queda intacto');
fs.rmSync(path.join(P, 'clip.mp4'));
// Un diseño que depende del ancho de la ventana no puede usar el lienzo ancho.
const admite = () => correr(py, ['-c', 'import sys; sys.path.insert(0, "herramientas"); import render_mp4; print(render_mp4.lienzo_ancho(sys.argv[1]) is not None)', P]).trim();
if (admite() !== 'True') falla('Un diseño normal debería usar la vía rápida');
for (const x of ['#c{width:40vw}', '#c{position:fixed}', '@media (max-width:1080px){#c{top:0}}']) {
  fs.writeFileSync(path.join(P, 'index.html'), html.replace('</style>', x + '</style>'));
  if (admite() !== 'False') falla('Debería ir por la vía exacta: ' + x);
}
console.log('  ok  si el diseño depende de la ventana, usa la vía exacta');
// El final va con un solo proceso, que es cuando HyperFrames captura rápido, menos si el diseño se lo impide o lo elige quien lo pide.
const procesos = (...extra) => correr(py, ['-c', 'import sys; sys.path.insert(0, "herramientas"); import render_mp4, types; print(*render_mp4.procesos(types.SimpleNamespace(proyecto=sys.argv[1], k4=False, extra=sys.argv[2:])))', P, ...extra]).trim().split('\n').pop();
fs.writeFileSync(path.join(P, 'index.html'), html);
if (procesos() !== '--workers 1') falla('El final debería ir con un proceso');
if (procesos('--workers=3') !== '') falla('No respetó los procesos pedidos');
for (const x of ['#c{mix-blend-mode:screen}', '#m{perspective:900px}', 'body{background:linear-gradient(#fff,#000)}']) {
  fs.writeFileSync(path.join(P, 'index.html'), html.replace('</style>', x + '</style>'));
  if (procesos().startsWith('--workers')) falla('Aquí no hay captura rápida: los procesos los decide HyperFrames: ' + x);
}
console.log('  ok  el final usa un proceso cuando así va más rápido');
fs.rmSync(T, { recursive: true, force: true });
console.log('Video: todo bien en ' + process.platform);
