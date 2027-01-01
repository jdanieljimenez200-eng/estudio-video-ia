// Prueba el lector de enlaces con páginas propias, sin depender de ninguna red social: node pruebas/enlaces.mjs
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'enlaces ñ '));
// Nueve segundos: tres en rojo, tres en verde y tres en azul. Así se sabe si cada cuadro salió de su momento.
execFileSync('ffmpeg', ['-v', 'error', ...['red', 'lime', 'blue'].flatMap((c) => ['-f', 'lavfi', '-i', `color=${c}:s=360x640:r=24:d=3`]), '-filter_complex', '[0][1][2]concat=n=3:v=1[v]', '-map', '[v]', '-c:v', 'libx264', '-g', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(T, 'v.mp4')]);
const video = fs.readFileSync(path.join(T, 'v.mp4')), pedidas = [];
const cookies = '<div id="c"><button onclick="fetch(\'/acepto\')">Aceptar todo</button><button onclick="fetch(\'/rechazo\');c.remove()">Rechazar todo</button></div>';
const pagina = (cabeza, cuerpo) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">${cabeza}</head><body>${cuerpo}</body></html>`;
const PAGINAS = {
  '/reel/uno': pagina('<title>x</title><meta property="og:title" content="Un reel de prueba"><meta property="og:description" content="Descripción de prueba">', '<video src="/v.mp4" muted autoplay playsinline style="width:360px"></video>' + cookies),
  '/tienda': pagina('<title>Velas Lumbre</title>', `<main><h1>Velas de soya</h1>${'<p>Se encienden despacio y huelen a madera.</p>'.repeat(60)}</main>`),
  '/accounts/login/': pagina('<title>Entrar</title>', '<form><input placeholder="Usuario"><button>Entrar</button></form>'),
};
const web = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; pedidas.push(u);
  if (u === '/v.mp4') {
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), de = m ? +m[1] : 0, a = m?.[2] ? +m[2] : video.length - 1;
    r.writeHead(m ? 206 : 200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': a - de + 1, ...(m && { 'Content-Range': `bytes ${de}-${a}/${video.length}` }) }); return r.end(video.subarray(de, a + 1));
  }
  if (u === '/privado') { r.writeHead(302, { Location: '/accounts/login/' }); return r.end(); }
  if (u === '/lista.zip') { r.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename=lista.zip' }); return r.end('PK'); }
  r.writeHead(PAGINAS[u] ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(PAGINAS[u] || 'No está');
});
await new Promise((si) => web.listen(0, '127.0.0.1', si));
const B = `http://127.0.0.1:${web.address().port}`;
const leer = (url, nombre, env = { ESTUDIO_ENLACES_PRUEBA: '1' }) => new Promise((si) => {
  const dir = path.join(T, nombre); let t = '';
  const h = spawn(process.execPath, ['herramientas/leer_enlace.mjs', url, '-o', dir], { cwd: RAIZ, env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'pipe'] });
  h.stderr.on('data', (d) => { t += d; }); h.on('close', () => { if (t) console.error(t); si({ dir, ...JSON.parse(fs.readFileSync(path.join(dir, 'enlace.json'), 'utf8')) }); });
});
const paso = async (nombre, f) => { await f(); console.log('  ok  ' + nombre); };

let mal = 0;
try {
  await Promise.all([paso('de un video saca cuadros de cada momento, sin aceptar cookies', async () => {
    const r = await leer(B + '/reel/uno', 'reel'); assert.equal(r.leido, 'video', r.motivo); assert.deepEqual([r.titulo, r.descripcion, r.duracion, r.medidas], ['Un reel de prueba', 'Descripción de prueba', 9, '360x640']);
    assert.deepEqual(r.imagenes.map((x) => x.archivo), ['inicio.jpg', 'estilo.jpg', 'video-1.jpg']); assert.ok(fs.existsSync(path.join(r.dir, 'portada.jpg'))); assert.ok(!fs.existsSync(path.join(r.dir, '.perfil')));
    const colores = (f, cols, filas) => { const c = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(r.dir, f), '-vf', `scale=${cols}:${filas}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']); return Array.from({ length: cols * filas }, (_, i) => 'RVA'[[0, 1, 2].sort((a, b) => c[i * 3 + b] - c[i * 3 + a])[0]]).join(''); };
    assert.equal(colores('video-1.jpg', 6, 2), 'RRRRVVVVAAAA'); assert.equal(colores('estilo.jpg', 3, 1), 'RVA'); assert.match(colores('inicio.jpg', 6, 2), /^R{8}[RV]VVV$/); // el de 3.0 s cae justo en el cambio de color
    assert.ok(pedidas.includes('/rechazo') && !pedidas.includes('/acepto'));
  }), paso('de una página saca el texto y capturas', async () => {
    const r = await leer(B + '/tienda', 'tienda'); assert.equal(r.leido, 'pagina', r.motivo); assert.equal(r.titulo, 'Velas Lumbre'); assert.match(r.texto, /^Velas de soya/); assert.ok(r.imagenes.length > 1);
  })]);
  await Promise.all([['/privado', /pide iniciar sesión/], ['/no-esta', /ya no existe/], ['/lista.zip', /archivo para descargar/]].map(([u, motivo]) => paso('explica por qué no se pudo ver ' + u, async () => {
    const r = await leer(B + u, u.slice(1)); assert.equal(r.leido, 'no'); assert.match(r.motivo, motivo); assert.deepEqual(r.imagenes, []);
  })));
  await paso('no abre direcciones de la propia computadora ni de la red de casa', async () => {
    const antes = pedidas.length; for (const u of [B + '/tienda', 'http://192.168.1.1/', 'http://localhost:4400/']) assert.match((await leer(u, 'casa', {})).motivo, /tu propia red/); assert.equal(pedidas.length, antes);
  });
  console.log('Enlaces: todo bien en ' + process.platform);
} catch (e) { mal = 1; console.error(e); }
web.close(); web.closeAllConnections();
try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* lo limpia el sistema */ }
process.exit(mal);
