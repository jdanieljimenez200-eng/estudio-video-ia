// Prueba los clips con Muse: el programa de verdad contra una Meta de mentira, en una carpeta temporal. Sin internet, sin cuenta y sin gastar.
// Lo que más importa es el dinero: se suma todo lo que Meta aceptó, como si lo cobrara todo, y nunca pasa de lo autorizado.
//   node pruebas/clips-muse.mjs
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio clips ñ '));
const PUERTO = 5750 + (process.pid % 400), B = `http://127.0.0.1:${PUERTO}`, CLAVE = 'LLM_1234567890123456_claveDePrueba';
for (const c of ['panel', '.claude/commands', 'marcas/_plantilla-marca', 'CLAUDE.md', 'AGENTS.md', 'docs/GUIA-EDICION.md']) fs.cpSync(path.join(RAIZ, c), path.join(T, c), { recursive: true, filter: (f) => !/[\\/]panel[\\/](cache|registros)/.test(f) });
fs.mkdirSync(path.join(T, 'entrada', 'demo'), { recursive: true });
const clip = path.join(T, 'clip.mp4'); assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=s=90x160:d=1:r=12', '-pix_fmt', 'yuv420p', clip]).status, 0);
const MP4 = fs.readFileSync(clip), WAV = Buffer.concat([Buffer.from('RIFF\xe4\x12\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\xc0\x5d\0\0\x80\xbb\0\0\x02\0\x10\0data\xc0\x12\0\0', 'latin1'), Buffer.alloc(4800)]);

// ---------- la Meta de mentira: contesta como describe su documentación ----------
const trabajos = [], pedidos = [], veces = {}, primera = (k) => (veces[k] = (veces[k] || 0) + 1) === 1, meta = { sorda: false, suelta: false };
const SUYOS = { model: (v) => v === 'muse-video-2.0', prompt: (v) => !!v, duration: (v) => Number.isInteger(v) && v >= 4 && v <= 30, ratio: (v) => ['16:9', '9:16', '4:3', '3:4', '1:1', '21:9'].includes(v), reference_images: (l) => l.length > 0 && l.length <= 20 && l.every((x) => /^data:image\/(png|jpeg|webp);base64,[\w+/]{40,}=*$/.test(x.image_url)) };
const api = http.createServer(async (q, r) => {
  let t = ''; for await (const x of q) t += x;
  const da = (c, d, h) => { r.writeHead(c, { 'Content-Type': 'application/json', ...h }); r.end(JSON.stringify(d)); }, mal = (c, code, message, h) => da(c, { error: { message, type: 'x', param: null, code } }, h);
  if (!q.url.startsWith('/meta/')) return da(200, q.method === 'GET' ? { name: 'x' } : { steps: [{ type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/wav', data: WAV.toString('base64') }] }] }); // la voz de Google
  if (q.headers.authorization !== 'Bearer ' + CLAVE) return mal(401, 'invalid_api_key', 'Invalid API key');
  const [, id, parte] = /^\/meta\/videos(?:\/(\w+))?(?:\/(content))?(?:\?limit=\d+)?$/.exec(q.url) || [];
  if (q.method === 'POST') {
    const d = JSON.parse(t), hay = (k) => d.prompt.includes(k), n = d.reference_images?.length || 0; pedidos.push(d);
    for (const [k, v] of Object.entries(d)) if (!SUYOS[k]?.(v)) return mal(400, null, 'Invalid value: ' + k);
    if ([...d.prompt.matchAll(/@Image(\d+)/g)].some((m) => m[1] > n)) return mal(400, null, 'Unknown image');
    if (hay('METACOBRO')) return mal(402, 'billing_not_configured', 'Billing account issue.');
    if (hay('METAFOTO')) return mal(400, 'content_policy_violation', 'The reference image was refused.');
    if (hay('METADESPACIO') && primera('despacio')) return mal(429, 'rate_limit_exceeded', 'Slow down', { 'Retry-After': '1' });
    if (hay('METACAIDA') && primera('caida')) return q.socket.destroy(); // no llegó a entrar
    const v = { type: 'video', id: 'video_' + (trabajos.length + 1), object: 'video', model: d.model, status: 'queued', progress: 0, size: '720x1280', seconds: String(d.duration), prompt: d.prompt, n: 0 };
    trabajos.unshift(v);
    if (hay('METACORTE') && primera('corte')) return q.socket.destroy(); // entró, pero la respuesta se perdió
    if (hay('METAMUDA') && primera('muda')) return; // entró, pero no llega a contestar
    if (hay('METADUDA')) { meta.sorda = true; return q.socket.destroy(); }
    return da(200, v);
  }
  if (!id) return meta.sorda ? mal(500, null, 'Internal error') : da(200, { object: 'list', data: trabajos.slice(0, Number(/\d+$/.exec(q.url)[0])), has_more: false });
  const v = trabajos.find((x) => x.id === id), es = (k) => v.prompt.includes(k); if (!v) return mal(404, 'not_found', 'No such video');
  if (parte) { r.writeHead(200, { 'Content-Type': 'video/mp4' }); return r.end(es('METAROTO') && primera('roto') ? 'a medias' : MP4); }
  if (es('METAESPERA') && !meta.suelta) return da(200, { ...v, status: 'in_progress' });
  if (++v.n < 3) return da(200, { ...v, status: v.n > 1 ? 'in_progress' : 'queued' });
  if (es('RECHAZO')) return da(200, { ...v, status: 'failed', error: { code: 'content_policy_violation', message: 'The generated video was blocked.', retryable: false } });
  if (es('METASATURADO') && (v.mal ??= primera('sat' + v.prompt.length))) return da(200, { ...v, status: 'failed', error: { code: 'service_overloaded', message: 'Too busy', retryable: true } });
  da(200, { ...v, status: 'completed', progress: 100 });
});
await new Promise((si) => api.listen(0, '127.0.0.1', si));
const cobrado = () => trabajos.reduce((t, v) => t + v.seconds * 8, 0);

const falso = path.join(T, 'falso.mjs'); fs.copyFileSync(path.join(RAIZ, 'pruebas', 'falso.mjs'), falso);
const p = spawn(process.execPath, ['panel/servidor.js'], { cwd: T, env: { ...process.env, PORT: PUERTO, ESTUDIO_API_PRUEBA: `http://127.0.0.1:${api.address().port}/`, PANEL_FALSO: `${process.execPath}|${falso}` }, stdio: ['ignore', 'pipe', 'pipe'] });
let registro = '', mal = 0; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { registro += d; }); p.on('exit', (c, x) => { registro += `\n[el panel terminó: ${c} ${x}]`; });
const W = (ms) => new Promise((r) => setTimeout(r, ms)), paso = async (nombre, f) => { const t = Date.now(); await f(); console.log('  ok  ' + nombre + (process.env.TIEMPOS ? ` (${((Date.now() - t) / 1000).toFixed(1)} s)` : '')); };
const estado = async () => (await fetch(B + '/api/estado')).json(), de = async (id) => (await estado()).peticiones.find((x) => x.id === id);
async function post(accion, d) { const r = await fetch(`${B}/api/${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B }, body: JSON.stringify(d) }); return { codigo: r.status, ...(await r.json()) }; }
async function libre() { for (let i = 0; i < 400; i++) { await W(60); const s = await estado(); if (!s.agente.actual && !s.agente.cola.length) return s; } throw new Error('El agente simulado no terminó'); }
const guion = async (idea) => { const { id } = await post('crear', { marca: 'demo', tipo: 'crear', idea, formato: '9x16' }); await post('empezar', { id, motor: 'claude' }); await libre(); return id; };
// Autoriza un máximo y devuelve cómo quedó, cuánto aceptó Meta en total y qué dijo el panel.
async function autoriza(id, tope, mas = {}) { const antes = cobrado(), n = pedidos.length, v = (await de(id)).notas.length, r = await post('material', { id, con: 'muse', tope, sigue: { motor: 'claude' }, ...mas }); assert.equal(r.codigo, 200, r.error); await libre(); const x = await de(id); assert.ok(cobrado() - antes <= tope, `aceptó ${cobrado() - antes} con un máximo de ${tope}`); return { x, cobro: cobrado() - antes, pedidos: pedidos.slice(n), dijo: x.notas.slice(v).filter((k) => k.de === 'google').map((k) => k.texto).join('\n') }; }
const hechos = (x) => x.externos.map((y) => !!y.archivo);

try {
  for (let i = 0; ; i++) { try { await estado(); break; } catch (e) { if (i > 40) throw e; await W(250); } }
  await post('marca', { nombre: 'Demo' });
  await paso('calcula el precio, ajusta la duración y nombra cada imagen por su orden', async () => {
    const M = createRequire(import.meta.url)('../panel/muse.js'); assert.deepEqual([8, 2, 45, undefined, 10].map(M.cuesta), [64, 32, 240, 64, 80]); assert.equal(M.dolares(256), 'US$2.56');
    assert.equal(M.texto({ texto: ' A dog\n runs. ', imagenes: [] }), 'A dog runs.');
    assert.equal(M.texto({ texto: 'A dog runs.', imagenes: [{ como: 'referencia' }, { como: 'inicio' }, { como: 'final' }] }), 'A dog runs. Open on @Image2. End on @Image3. @Image1 is the reference image: keep the same people, clothes, products and places.');
  });
  let id = await guion('CLIPS');
  await paso('la clave se comprueba sin gastar, se guarda solo si sirve y el panel no la devuelve', async () => {
    const f = path.join(T, '.navegador', 'muse.json'); assert.equal((await post('material', { id, con: 'muse', tope: 128 })).codigo, 409);
    for (const [clave, dice] of [['hola', /empiezan con LLM_/], ['LLM_1234567890123456_otraQueNoSirve', /no reconoce/]]) { const r = await post('museConectar', { clave }); assert.equal(r.codigo, 400); assert.match(r.error, dice); assert.ok(!fs.existsSync(f)); }
    assert.equal((await post('museConectar', { clave: ` ${CLAVE}\n` })).codigo, 200); assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).clave, CLAVE);
    const s = await estado(); assert.deepEqual(s.agente.google.muse, { conectado: true, centavos: 8 }); assert.ok(!JSON.stringify(s).includes('claveDePrueba')); assert.ok((await (await fetch(B + '/api/equipo')).json()).some((x) => x.nombre === 'Clips de Muse' && x.ok)); assert.equal(pedidos.length, 0);
  });
  await paso('no pide nada sin un máximo, ni usa Muse si no se eligió', async () => {
    assert.deepEqual((await de(id)).enMuse, { clips: 2, pagados: 0, segundos: 16, centavos: 128 });
    for (const tope of [undefined, 0, -1, 2.5, 99999]) assert.equal((await post('material', { id, con: 'muse', tope })).codigo, 400);
    assert.equal((await post('material', { id, tope: 20 })).codigo, 409); assert.equal(pedidos.length, 0); assert.equal((await de(id)).estado, 'por-aprobar');
  });
  await paso('una sola pulsación aprueba, hace la voz y los clips, y el video sigue solo', async () => {
    assert.equal((await post('vozConectar', { clave: 'AIzaClaveDePrueba_1234567890' })).codigo, 200);
    const { x, cobro, pedidos: l, dijo } = await autoriza(id, 128); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.propuesta, 'prueba'); assert.equal(cobro, 128);
    assert.deepEqual(x.externos.slice(1).map((y) => y.archivo), ['material-externo/demo/muse-uno.mp4', 'material-externo/demo/muse-dos.mp4']); assert.ok(fs.readFileSync(path.join(T, x.externos[2].archivo)).equals(MP4)); assert.match(dijo, /Listo: «Voz del video», «Uno», «Dos»[\s\S]*Gasto en Muse: US\$1\.28\./);
    assert.deepEqual(x.muse, { queda: 0, gastado: 128, pedidos: {} }); assert.equal(x.google.gastado, undefined); assert.ok(!fs.existsSync(path.join(T, 'encargos.jsonl')));
    assert.deepEqual([l[0].duration, l[0].ratio, l[0].reference_images], [8, '9:16', undefined]); assert.equal(l[1].reference_images.length, 1); assert.match(l[1].prompt, /^a dog says "Hola" @Image1 is the reference image/); // el cuadro sale del clip anterior; la foto de otra marca no va
  });
  await paso('se detiene al llegar al máximo, y con más permiso sigue donde iba', async () => {
    id = await guion('CLIPS'); let r = await autoriza(id, 70); assert.equal(r.x.estado, 'falta-material'); assert.deepEqual(hechos(r.x), [true, true, false]); assert.match(r.dijo, /«Dos» cuesta US\$0\.64 y de lo que autorizaste quedan US\$0\.06/); assert.deepEqual([r.cobro, r.x.muse.gastado, r.x.enMuse.centavos], [64, 64, 64]);
    r = await autoriza(id, 64); assert.equal(r.x.estado, 'por-aprobar'); assert.deepEqual([r.pedidos.length, r.x.muse.gastado], [1, 128]);
  });
  await paso('si la IA quiere repetir un clip, solo usa lo que sobró del máximo', async () => {
    let r = await autoriza(await guion('CLIPS REPITE'), 192); assert.equal(r.x.estado, 'por-aprobar'); assert.deepEqual([r.cobro, r.x.muse.queda], [192, 0]); assert.match(r.x.externos[1].archivo, /muse-uno-\d\.mp4$/);
    r = await autoriza(await guion('CLIPS REPITE'), 128); assert.equal(r.x.estado, 'falta-material'); assert.equal(r.cobro, 128);
  });
  await paso('si Meta está saturada repite una vez solo si alcanza, y avisa de que quizá cobre el fallido', async () => {
    let r = await autoriza(await guion('CLIPS METASATURADO'), 192); assert.equal(r.x.estado, 'por-aprobar'); assert.equal(r.cobro, 192); assert.match(r.dijo, /hasta US\$1\.92\. Meta no dice si cobra/);
    for (const k of Object.keys(veces)) if (k.startsWith('sat')) delete veces[k];
    r = await autoriza(await guion('CLIPS METASATURADO'), 128); assert.equal(r.x.estado, 'falta-material'); assert.equal(r.cobro, 128); assert.match(r.dijo, /Muse está saturado/); assert.equal(r.x.enMuse.pagados, 0);
  });
  await paso('si la conexión se corta justo al pedirlo, mira si entró y no lo paga dos veces', async () => {
    let r = await autoriza(await guion('CLIPS METACORTE'), 999); assert.equal(r.x.estado, 'por-aprobar'); assert.deepEqual([r.cobro, r.x.muse.gastado], [128, 128]); // entró: lo recoge
    id = await guion('CLIPS METACAIDA'); r = await autoriza(id, 128); assert.equal(r.x.estado, 'falta-material'); assert.match(r.dijo, /No pude conectar con Meta/); assert.deepEqual([r.cobro, r.x.muse.gastado], [64, 64]); // no entró: no se cuenta
    r = await autoriza(id, 64); assert.equal(r.x.estado, 'por-aprobar');
    r = await autoriza(await guion('CLIPS METADUDA'), 999); assert.equal(r.x.estado, 'falta-material'); assert.match(r.dijo, /hasta US\$1\.28[\s\S]*no sé si Meta lo hizo/); assert.deepEqual([r.pedidos.length, r.x.muse.gastado], [2, 128]); meta.sorda = false; // no se sabe: cuenta como gastado y no insiste
  });
  await paso('lo que ya se pagó se recoge después sin pagarlo otra vez', async () => {
    id = await guion('CLIPS METAESPERA'); assert.equal((await post('material', { id, con: 'muse', tope: 128, sigue: { motor: 'claude' } })).codigo, 200);
    for (let i = 0; i < 100 && !/Dos: Muse lo está haciendo/.test((await estado()).agente.actual?.actividad); i++) await W(80); await post('detener', { id }); await libre();
    let x = await de(id); assert.equal(x.estado, 'falta-material'); assert.deepEqual(x.enMuse, { clips: 0, pagados: 1, segundos: 0, centavos: 0 }); assert.match(x.notas.at(-1).texto, /Lo detuviste[\s\S]*US\$1\.28/); meta.suelta = true;
    let r = await autoriza(id, 0); assert.equal(r.x.estado, 'por-aprobar'); assert.deepEqual([r.pedidos.length, r.x.muse.gastado], [0, 128]);
    id = await guion('CLIPS METAROTO'); r = await autoriza(id, 128); assert.equal(r.x.estado, 'falta-material'); assert.match(r.dijo, /no llegó completo/); r = await autoriza(id, 0); assert.equal(r.x.estado, 'por-aprobar'); assert.equal(r.pedidos.length, 0);
  });
  await paso('si lo detienes justo cuando lo pide, lo anota como gastado y te avisa', async () => {
    id = await guion('CLIPS METAMUDA'); assert.equal((await post('material', { id, con: 'muse', tope: 128, sigue: { motor: 'claude' } })).codigo, 200);
    for (let i = 0; i < 100 && !/Dos: se lo pido a Muse/.test((await estado()).agente.actual?.actividad); i++) await W(60); await W(150); await post('detener', { id }); await libre();
    const x = await de(id); assert.equal(x.estado, 'falta-material'); assert.deepEqual([x.muse.gastado, x.muse.queda], [128, 0]); assert.match(x.notas.at(-1).texto, /Lo detuviste[\s\S]*hasta US\$1\.28\.\n[\s\S]*justo cuando le pedía «Dos» a Meta/);
    const r = await autoriza(id, 64); assert.equal(r.x.estado, 'por-aprobar'); assert.equal(r.x.muse.gastado, 192);
  });
  await paso('un rechazo lo corrige la IA, y solo se pide otra vez si alcanza con el máximo', async () => {
    let r = await autoriza(await guion('CLIPS RECHAZO'), 192); assert.equal(r.x.estado, 'por-aprobar'); assert.equal(r.cobro, 192); assert.match(r.dijo, /Muse rechazó «Dos» por su contenido\. Es un filtro de Meta[\s\S]*lo pido otra vez[\s\S]*Meta dice: The generated video/); assert.doesNotMatch(r.dijo, /Google|Flow/);
    id = await guion('CLIPS RECHAZO'); r = await autoriza(id, 128); assert.equal(r.x.estado, 'falta-material'); assert.equal(r.cobro, 128); assert.match(r.dijo, /ya no alcanza con tu máximo/); assert.ok(!/RECHAZO/.test(r.x.externos[2].prompt)); assert.deepEqual(r.x.rechazados, []);
    r = await autoriza(id, 64); assert.equal(r.x.estado, 'por-aprobar');
  });
  await paso('explica un cobro pendiente y una foto rechazada sin contarlos como gasto, y espera si Meta lo pide', async () => {
    let r = await autoriza(await guion('CLIPS METACOBRO'), 128); assert.equal(r.x.estado, 'falta-material'); assert.match(r.dijo, /Gasto en Muse: US\$0\.64\.[\s\S]*Meta no pudo cobrar/); assert.equal(r.x.muse.gastado, 64);
    r = await autoriza(await guion('CLIPS METAFOTO'), 128, { sigue: undefined }); assert.match(r.dijo, /Muse rechazó «Dos»/); assert.deepEqual([r.cobro, r.x.muse.gastado, r.x.rechazados.length], [64, 64, 1]);
    r = await autoriza(await guion('CLIPS METADESPACIO'), 128); assert.equal(r.x.estado, 'por-aprobar');
  });
  await paso('cuando Google pide parar, Muse termina lo que falta y cada permiso va por su lado', async () => {
    await post('conectar', {}); for (let i = 0; i < 30 && !(await estado()).agente.google.conectado; i++) await W(200); await W(300);
    id = await guion('CLIPS FRENO'); assert.equal((await post('material', { id, con: 'flow', tope: 50, sigue: { motor: 'claude' } })).codigo, 200); await libre(); let x = await de(id); assert.equal(x.estado, 'falta-material'); assert.equal(x.google.freno, true); assert.deepEqual([x.google.gastado, x.google.queda, x.muse], [10, 40, undefined]); fs.writeFileSync(path.join(T, x.externos[1].archivo), MP4); // el Flow simulado no deja un video de verdad, y de ahí sale la imagen del siguiente
    const r = await autoriza(id, 128); assert.equal(r.x.estado, 'por-aprobar'); assert.deepEqual([r.x.google.gastado, r.x.google.queda, r.x.muse.gastado], [10, 0, 128]); assert.deepEqual(r.x.externos.slice(1).map((y) => path.basename(y.archivo).replace(/-\d+(?=\.mp4$)/, '')), ['flow-uno.mp4', 'muse-dos.mp4', 'muse-tres.mp4']);
  });
  await paso('quitar la clave la borra de esta computadora', async () => { await post('museQuitar', {}); assert.ok(!fs.existsSync(path.join(T, '.navegador', 'muse.json'))); assert.equal((await estado()).agente.google.muse.conectado, false); });
  console.log('Clips con Muse: todo bien en ' + process.platform);
} catch (e) { mal = 1; console.error(e, '\n--- panel ---\n' + registro.slice(-2000)); }
p.kill(); api.close(); api.closeAllConnections(); await W(500);
try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* lo limpia el sistema */ }
process.exit(mal);
