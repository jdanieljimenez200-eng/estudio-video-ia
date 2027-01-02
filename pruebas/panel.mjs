// Prueba el panel de principio a fin con agentes simulados, en una carpeta temporal: node pruebas/panel.mjs
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio prueba ñ '));
const PUERTO = 4490 + (process.pid % 400), B = `http://127.0.0.1:${PUERTO}`;
for (const c of ['panel', '.claude/commands', 'marcas/_plantilla-marca', 'CLAUDE.md', 'AGENTS.md', 'docs/GUIA-EDICION.md']) fs.cpSync(path.join(RAIZ, c), path.join(T, c), { recursive: true, filter: (f) => !/[\\/]panel[\\/](cache|registros)/.test(f) });
fs.mkdirSync(path.join(T, 'entrada', 'demo'), { recursive: true });
fs.writeFileSync(path.join(T, 'entrada', 'demo', 'crudo.txt'), 'original');

// La entrada para programas de Google, simulada con las mismas respuestas que describe su documentación.
const CLAVE = 'AIzaClaveDePrueba_1234567890', pedidas = [], turnos = [];
const wav = () => { const b = Buffer.alloc(4844); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(4836, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(4800, 40); return b; };
const api = http.createServer(async (q, r) => {
  let t = ''; for await (const x of q) t += x;
  const da = (c, d) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(d)); }, mal = (c, message, extra) => da(c, { error: { code: c, message, ...extra } });
  if (q.headers['x-goog-api-key'] !== CLAVE) return mal(400, 'API key not valid. Please pass a valid API key.', { status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] });
  if (q.method === 'GET') return da(200, { name: q.url.slice(1) });
  pedidas.push(JSON.parse(t)); const f = turnos.shift(); if (f) return mal(...f);
  da(200, { steps: [{ type: 'user_input', content: [{ type: 'text', text: 'x' }] }, { type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/wav', data: wav().toString('base64') }] }] });
});
await new Promise((si) => api.listen(0, '127.0.0.1', si));
const conAPI = { ...process.env, ESTUDIO_API_PRUEBA: `http://127.0.0.1:${api.address().port}/` };

// Un aviso viejo sobre dos modelos: el primer trabajo que termine bien con uno debe quitarle el suyo.
fs.mkdirSync(path.join(T, 'panel', 'registros'), { recursive: true });
fs.writeFileSync(path.join(T, 'panel', 'registros', 'modelos.json'), JSON.stringify({ opus: { motivo: 'creditos', desde: Date.now() }, sonnet: { motivo: 'creditos', desde: Date.now() } }));
const conAviso = (s) => s.agente.motores[0].modelos.filter((m) => m.veto).map((m) => m.id);

// El lector de enlaces de verdad se prueba en pruebas/enlaces.mjs; aquí solo importa cuándo lo llama el panel y qué hace con lo que deja.
fs.mkdirSync(path.join(T, 'herramientas'));
fs.writeFileSync(path.join(T, 'herramientas', 'leer_enlace.mjs'), `import fs from 'node:fs';
const [url, , dir] = process.argv.slice(2), bien = !/roto/.test(url); fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync('lecturas.txt', url + '\\n');
await new Promise((si) => setTimeout(si, /lento/.test(url) ? 60000 : 300)); if (/truena/.test(url)) process.exit(1);
if (bien) fs.writeFileSync(dir + '/portada.jpg', 'x');
fs.writeFileSync(dir + '/enlace.json', JSON.stringify({ url, sitio: 'Uno', leido: bien ? 'video' : 'no', titulo: 'Un video', duracion: 21, motivo: bien ? undefined : 'Ese video es privado.', imagenes: [], visto: new Date().toISOString() }));`);
const lecturas = () => fs.readFileSync(path.join(T, 'lecturas.txt'), 'utf8').trim().split('\n');

const falso = path.join(T, 'falso.mjs');
fs.copyFileSync(path.join(RAIZ, 'pruebas', 'falso.mjs'), falso);
const p = spawn(process.execPath, ['panel/servidor.js'], { cwd: T, env: { ...conAPI, PORT: PUERTO, PANEL_FALSO: `${process.execPath}|${falso}` }, stdio: ['ignore', 'pipe', 'pipe'] });
let registro = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { registro += d; });
p.on('exit', (c, x) => { registro += `\n[el panel terminó: ${c} ${x}]`; });
const W = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = async () => (await fetch(B + '/api/estado')).json();
async function post(accion, d, origen = B) { const r = await fetch(`${B}/api/${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origen }, body: JSON.stringify(d) }); return { codigo: r.status, ...(await r.json()) }; }
async function libre() { for (let i = 0; i < 60; i++) { await W(250); const s = await estado(); if (!s.agente.actual && !s.agente.cola.length) return s; } throw new Error('El agente simulado no terminó'); }
const pedir = async (idea) => (await post('crear', { marca: 'demo', tipo: 'crear', idea, formato: '9x16' })).id;
const de = (s, id) => s.peticiones.find((x) => x.id === id);
const ordenes = () => fs.readFileSync(path.join(T, 'ordenes.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const modelos = { opencode: 'ollama/local:7b' };
const paso = async (nombre, f) => { await f(); console.log('  ok  ' + nombre); };

let mal = 0;
try {
  for (let i = 0; ; i++) { try { await estado(); break; } catch (e) { if (i > 40) throw e; await W(250); } }
  await paso('arranca vacío y lee los modelos de OpenCode', async () => {
    await W(1200);
    const s = await estado(); assert.deepEqual(s.marcas, []); assert.deepEqual(conAviso(s), ['sonnet', 'opus']); assert.deepEqual(s.agente.motores.map((m) => m.id), ['claude', 'codex', 'antigravity', 'opencode', 'muse']);
    assert.deepEqual(s.agente.motores[3].modelos.map((m) => m.id), ['demo/modelo-uno', 'ollama/local:7b']);
  });
  await paso('en Borradores no salen los cuadros sueltos ni otro trabajo interno', async () => {
    for (const c of ['blender/escena-1', 'navegador/uno', 'demo-uno']) { const d = path.join(T, 'borradores', c); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'a.png'), 'x'); }
    assert.deepEqual((await estado()).borradores.map((b) => b.id), ['demo-uno']);
  });
  await paso('sirve la pantalla y revisa el equipo', async () => {
    for (const u of ['/', '/app.js', '/estilo.css', '/guia.js', '/demo.js', '/sugerencias.js']) assert.equal((await fetch(B + u)).status, 200);
    const html = await (await fetch(B + '/')).text(); for (const v of ['inicio', 'videos', 'proyectos', 'borradores', 'material', 'virales', 'marcas', 'skills', 'guia']) assert.ok(!html.includes(`id="${v}"`), 'el navegador saltaría a #' + v);
    const l = await (await fetch(B + '/api/equipo')).json(); assert.ok(l.some((x) => x.nombre === 'Node.js')); assert.equal(l.some((x) => x.nombre === 'Carpeta del estudio'), process.platform === 'win32'); assert.ok(l.every((x) => x.ok || x.arreglo));
  });
  await paso('crea una marca y rechaza la repetida', async () => {
    assert.equal((await post('marca', { nombre: 'Demo', c1: '#112233' })).codigo, 200);
    assert.equal((await post('marca', { nombre: 'Demo' })).codigo, 409);
  });
  for (const ia of ['claude', 'codex', 'antigravity', 'opencode', 'muse']) await paso('trabaja con ' + ia, async () => {
    const id = await pedir('Video ' + ia); assert.equal((await post('empezar', { id, motor: ia, modelos })).codigo, 200);
    const x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.notas.at(-1).de, ia);
  });
  await paso('un trabajo que termina bien quita el aviso viejo de ese modelo', async () => assert.deepEqual(conAviso(await estado()), ['sonnet']));
  await paso('las sugerencias de la IA llegan limpias y se van al responder', async () => {
    const id = await pedir('Con sugerencias'); await post('empezar', { id, motor: 'claude' });
    const l = de(await libre(), id).sugerencias; assert.equal(l.length, 3); assert.equal(l[0], 'Idea de claude'); assert.ok(l.every((x) => x.length <= 140 && !/^(aprobado|cambios)/i.test(x)));
    await post('cambiar', { id, nota: 'Otra cosa' }); assert.deepEqual(de(await estado(), id).sugerencias, []);
  });
  await paso('la barra sugiere lo pendiente, lo de la fecha y nunca una aprobación', async () => {
    const S = createRequire(import.meta.url)('../panel/sugerencias.js'), s = await estado(), dia = new Date(2026, 11, 26);
    const l = S.inicio(s, '', dia); assert.equal(l[0].hace, 'peticion'); assert.match(l[0].texto, /^(Ver la prueba|Revisar el guion) de “/); assert.ok(l.some((x) => x.texto === 'Un mensaje de Año Nuevo de Demo'));
    for (const p of s.peticiones) for (const e of ['por-aprobar', 'falta-material', 'lista']) for (const pr of ['guion', 'prueba', 'preguntas', undefined]) for (const x of S.nota({ ...p, sugerencias: [], estado: e, propuesta: pr })) assert.ok(x.texto && !/aprob/i.test(x.texto));
    assert.deepEqual(S.inicio({ ...s, marcas: [], peticiones: [], entregas: [], material: [], virales: [] }, '', dia), []);
    assert.equal(S.ideas(s, 'demo', 'imagen', dia)[0].tipo, 'imagen'); assert.deepEqual(S.ideas(s, 'no-existe'), []);
  });
  await paso('el formulario envía todos sus campos, y la voz y los efectos se guardan', async () => {
    const forma = fs.readFileSync(path.join(T, 'panel', 'index.html'), 'utf8').match(/<form[^>]*id="form"[\s\S]*?<\/form>/)[0], envio = fs.readFileSync(path.join(T, 'panel', 'app.js'), 'utf8').match(/const campos = \{.*\};/)[0];
    for (const [, n] of forma.matchAll(/<(?:select|input|textarea)[^>]* name="(\w+)"/g)) assert.ok(envio.includes(`f.${n}.value`), 'el formulario no envía ' + n);
    const d = { marca: 'demo', tipo: 'crear', idea: 'Con voz', formato: '9x16', voz: 'google', efectos: 'mas', tresd: 'si' }, { id } = await post('crear', d), x = de(await estado(), id); assert.equal(x.voz, 'google'); assert.equal(x.efectos, 'mas'); assert.equal(x.tresd, 'si');
    await post('cambiar', { id, campos: { ...d, efectos: 'inventado', tresd: 'inventado' } }); assert.equal(de(await estado(), id).efectos, ''); assert.equal(de(await estado(), id).tresd, '');
  });
  await paso('encuentra los enlaces que se escriben en una idea, y solo los de internet', async () => {
    const urls = async (d) => (await post('enlace', d)).enlaces.map((e) => e.url), uno = 'https://www.tiktok.com/@a/video/1';
    assert.deepEqual(await urls({ texto: `Algo así (${uno}), o como www.ejemplo.com/pagina. El clip sale de https://labs.google/fx y el panel está en http://localhost:4400/` }), [uno, 'https://www.ejemplo.com/pagina']);
    assert.deepEqual(await urls({ texto: 'Dura 2.5 s y cuesta $1.200' }), []); assert.deepEqual(await urls({ texto: 'ejemplo.com/otra', solo: true }), ['https://ejemplo.com/otra']);
    for (const url of ['', 'no es un enlace', 'file:///c:/secreto', 'javascript:alert(1)']) assert.equal((await post('enlace', { url })).codigo, 400);
  });
  await paso('los enlaces se ven antes de llamar a la IA, una sola vez, y le llegan en la petición', async () => {
    const uno = 'https://www.tiktok.com/@a/video/1', dos = 'https://youtu.be/dos', guardada = () => JSON.parse(fs.readFileSync(path.join(T, 'peticiones', id + '.json'), 'utf8'));
    const id = await pedir('Con el ritmo de ' + uno), antes = ordenes().length; assert.equal(de(await estado(), id).enlaces[0].leido, '');
    await post('empezar', { id, motor: 'claude' }); assert.equal((await estado()).agente.actual.fase, 'enlaces'); assert.equal(ordenes().length, antes);
    let x = de(await libre(), id); assert.equal(x.notas.at(-1).de, 'claude'); assert.deepEqual([x.enlaces[0].leido, x.enlaces[0].duracion], ['video', 21]); assert.ok(fs.existsSync(path.join(T, guardada().enlaces[0].carpeta, 'enlace.json')));
    assert.equal((await fetch(B + '/enlace?id=' + x.enlaces[0].id)).status, 200); for (const raro of ['../../CLAUDE', 'aaaaaaaaaaaa', '']) assert.equal((await fetch(B + '/enlace?id=' + encodeURIComponent(raro))).status, 404);
    await post('cambiar', { id, nota: `Cambios: mejor como ${dos}.` }); await post('empezar', { id, motor: 'claude' });
    x = de(await libre(), id); assert.deepEqual(x.enlaces.map((e) => [e.url, e.leido]), [[uno, 'video'], [dos, 'video']]); assert.equal(lecturas().filter((u) => u === uno).length, 1);
    await post('cambiar', { id, campos: { marca: 'demo', tipo: 'crear', idea: 'Con el ritmo de ' + uno, enlaces: [dos] } }); assert.deepEqual(guardada().enlaces.map((e) => e.url), [dos]);
  });
  await paso('un enlace que no se deja ver no frena el video; uno lento se puede detener', async () => {
    const id = await pedir('Como https://uno.test/roto y https://uno.test/truena'); await post('empezar', { id, motor: 'claude' });
    const x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.deepEqual(x.enlaces.map((e) => e.motivo), ['Ese video es privado.', 'No pude abrirlo.']);
    const otro = await pedir('Como https://uno.test/lento'), antes = ordenes().length; await post('empezar', { id: otro, motor: 'claude' }); await W(500); await post('detener', { id: otro });
    assert.equal(de(await libre(), otro).estado, 'nueva'); assert.equal(ordenes().length, antes);
  });
  await paso('cada video muestra la revisión de su sonido', async () => {
    const v = 'demo_reel_sonido_2026-01-02_9x16.mp4', dir = path.join(T, 'salida', 'demo'), puntos = [{ nombre: 'Voz', bien: true, texto: 'se entiende 95 de 100' }];
    fs.mkdirSync(path.join(dir, '2026-01'), { recursive: true }); fs.mkdirSync(path.join(dir, 'sonido'), { recursive: true });
    for (const n of [v, v.replace('.mp4', '_v2.mp4'), v.replace('.mp4', '_v3.mp4')]) fs.writeFileSync(path.join(dir, '2026-01', n), 'x');
    fs.writeFileSync(path.join(dir, 'sonido', v + '.json'), JSON.stringify({ puntos })); fs.writeFileSync(path.join(dir, 'sonido', v.replace('.mp4', '_v2.mp4') + '.json'), '{roto');
    const g = (await estado()).entregas.filter((e) => e.tema === 'sonido'); assert.equal(g.length, 1); assert.deepEqual(g[0].versiones.map((x) => [x.version, x.sonido?.puntos || null]), [[3, null], [2, null], [1, puntos]]);
    fs.rmSync(dir, { recursive: true });
  });
  await paso('OpenCode recibe su modelo y entrada/ bloqueada', async () => {
    const o = ordenes().find((x) => x.ia === 'opencode'), r = JSON.parse(o.permisos).permission.edit;
    assert.ok(o.args.join(' ').endsWith('--model ollama/local:7b')); assert.equal(r['entrada/*'], 'deny'); assert.equal(r['*/entrada/*'], 'deny'); assert.equal(Object.keys(r)[0], '*');
  });
  await paso('OpenCode sin modelo o con uno desconocido no empieza', async () => {
    const id = await pedir('Sin modelo');
    for (const m of [undefined, {}, { opencode: 'otro/raro' }, { opencode: '--auto' }]) assert.equal((await post('empezar', { id, motor: 'opencode', modelos: m })).codigo, 400);
  });
  await paso('si el agente olvida avisar, la petición igual pasa a “Te toca a ti”', async () => {
    const id = await pedir('OLVIDA'); await post('empezar', { id, motor: 'opencode', modelos });
    assert.equal(de(await libre(), id).estado, 'por-aprobar');
  });
  await paso('un fallo del proveedor se explica en la petición', async () => {
    const id = await pedir('FALLA'); await post('empezar', { id, motor: 'opencode', modelos });
    assert.match(de(await libre(), id).notas.at(-1).texto, /Sin saldo en el proveedor/);
  });
  await paso('si se acaba el plan de la IA, espera a que se renueve y sigue solo', async () => {
    const C = createRequire(import.meta.url)('../panel/consumo.js'), dia = new Date(2026, 11, 25, 14, 20), en = (t) => new Date(C.reinicio(t, dia)).toString().slice(4, 21);
    assert.equal(en('2:30pm (America/Mexico_City)'), 'Dec 25 2026 14:30'); assert.equal(en('9am'), 'Dec 26 2026 09:00'); assert.equal(en('Dec 27, 5pm'), 'Dec 27 2026 17:00');
    const pausada = async (id) => { for (let i = 0; i < 100 && !de(await estado(), id).reanuda; i++) await W(40); };
    const id = await pedir('LIMITE'); await post('empezar', { id, motor: 'claude' }); await pausada(id);
    let x = de(await estado(), id); assert.ok(x.reanuda?.a > 0); assert.equal(x.notas.at(-1).de, 'panel'); assert.match(x.notas.at(-1).texto, /Se renueva[\s\S]*2:30[\s\S]*sigo solo/);
    for (let i = 0; i < 30 && (await estado()).peticiones.find((y) => y.id === id).estado !== 'por-aprobar'; i++) await W(200);
    x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.reanuda, undefined); assert.equal(x.notas.at(-1).de, 'claude');
    const otro = await pedir('LIMITE'); await post('empezar', { id: otro, motor: 'claude' }); await pausada(otro); await post('detener', { id: otro }); await W(1300);
    x = de(await estado(), otro); assert.equal(x.reanuda, undefined); assert.equal(x.notas.length, 1);
  });
  await paso('el equipo reparte las fases', async () => {
    const id = await pedir('Equipo'), equipo = { guion: 'opencode', diseno: 'codex', revision: 'claude' };
    await post('empezar', { id, motor: 'equipo', equipo, modelos }); await libre();
    await post('cambiar', { id, nota: 'Aprobado. Adelante.' }); await post('empezar', { id, motor: 'equipo', equipo, modelos });
    assert.deepEqual(de(await libre(), id).notas.filter((n) => n.de !== 'usuario').map((n) => n.de).slice(0, 2), ['opencode', 'codex']);
  });
  await paso('detener corta el trabajo', async () => {
    const id = await pedir('LENTO'); await post('empezar', { id, motor: 'claude' }); await W(900); await post('detener', { id });
    assert.match(de(await libre(), id).notas.at(-1).texto, /Detenido/);
  });
  await paso('avisa si cambia algo en entrada/', async () => {
    const id = await pedir('TOCA'); await post('empezar', { id, motor: 'claude' });
    assert.match(de(await libre(), id).notas.map((n) => n.texto).join(' '), /ATENCIÓN[\s\S]*crudo\.txt/);
  });
  await paso('copys con OpenCode, solo lectura y con tope de hashtags', async () => {
    const dir = path.join(T, 'salida', 'demo', '2026-01'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'demo_imagen_prueba_2026-01-02_1x1.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
    const clave = (await estado()).entregas[0].clave;
    assert.equal((await post('copys', { clave, redes: ['instagram', 'youtube'], motor: 'opencode' })).codigo, 400);
    await post('copys', { clave, redes: ['instagram', 'youtube'], motor: 'opencode', modelos });
    const c = (await libre()).entregas[0].copys; assert.equal(c.de, 'opencode'); assert.equal(c.redes.instagram[0].hashtags.length, 5); assert.equal(c.redes.youtube[0].hashtags.length, 3);
    assert.equal(JSON.parse(ordenes().at(-1).permisos).permission.edit, 'deny');
  });
  const encargos = () => fs.readFileSync(path.join(T, 'encargos.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), sigue = { motor: 'claude' }, EQ = { guion: 'opencode', diseno: 'codex', revision: 'claude' }, EN = { motor: 'equipo', equipo: EQ, modelos };
  await paso('la voz se conecta una vez con una clave gratis, que nunca sale del equipo', async () => {
    const id = await pedir('SOLOVOZ'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('cambiar', { id, nota: 'Aprobado.' }); await post('empezar', { id, motor: 'claude' });
    assert.equal(de(await libre(), id).estado, 'falta-material'); assert.match((await post('material', { id, sigue })).error, /Conecta primero la voz/);
    for (const clave of ['', 'corta', 'con espacios y <signos> raros 123', 'AIzaOtraClaveQueNoSirve_000000']) assert.equal((await post('vozConectar', { clave })).codigo, 400);
    assert.equal((await estado()).agente.google.voz, false); assert.equal(pedidas.length, 0);
    const r = await post('vozConectar', { clave: ` ${CLAVE}\n` }); assert.equal(r.codigo, 200); assert.equal((await fetch(B + '/media?r=' + encodeURIComponent(r.muestra))).status, 200);
    const s = await estado(); assert.equal(s.agente.google.voz, true); assert.ok(!JSON.stringify([r, s, await (await fetch(B + '/api/equipo')).json()]).includes(CLAVE)); assert.equal((await fetch(B + '/media?r=.navegador/voz.json')).status, 404);
    assert.equal((await post('material', { id, sigue })).codigo, 200); const x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.externos[0].archivo, `material-externo/demo/voz-${id}.wav`);
  });
  await paso('la voz de verdad: texto intacto, estilo aparte, y explica lo que diga Google', async () => {
    const hace = (cosa, ...f) => {
      const dir = path.join(T, 'borradores', 'v'); fs.mkdirSync(dir, { recursive: true }); turnos.push(...f);
      fs.writeFileSync(path.join(dir, 'e.json'), JSON.stringify({ carpeta: dir, cosas: [{ indice: 0, tipo: 'voz', titulo: 'Voz', nombre: 'v', texto: 'Hola. <short pause> ¿Qué tal, niño?', ...cosa }] }));
      return new Promise((si) => { let t = ''; const h = spawn(process.execPath, ['panel/navegador.js', 'hacer', path.join(dir, 'e.json')], { cwd: T, env: conAPI, stdio: ['ignore', 'pipe', 'inherit'] }); h.stdout.on('data', (d) => { t += d; }); h.on('close', () => si(t.trim().split('\n').map((l) => JSON.parse(l)))); });
    };
    let l = await hace({ voz: 'Puck', estilo: 'Cercano,\n tranquilo' }), o = pedidas.at(-1); const b = fs.readFileSync(l.find((x) => x.archivo).archivo);
    assert.equal(l.at(-1).listo, true); assert.deepEqual([b.readUInt32LE(28), b.readUInt16LE(32)], [48000, 2]);
    assert.deepEqual(o.input[0].content[0], { type: 'text', text: 'Hola. <short pause> ¿Qué tal, niño?', annotations: [{ type: 'speech_metadata', style: 'Cercano, tranquilo' }] });
    assert.deepEqual([o.generation_config.speech_config, o.response_format, o.store], [[{ voice: 'Puck' }], { type: 'audio' }, false]);
    l = await hace({}, [503, 'overloaded'], [429, 'Quota', { details: [{ retryDelay: '3s' }] }]); assert.ok(l.some((x) => x.archivo)); assert.equal(pedidas.at(-1).generation_config.speech_config[0].voice, 'Kore');
    const falla = async (c, ...f) => (await hace(c, ...f)).find((x) => x.fallo === 0).motivo;
    assert.match(await falla({}, [429, 'Quota', { details: [{ quotaId: 'GenerateRequestsPerDayPerProject-FreeTier' }] }]), /cuota gratis de voz de hoy/); assert.match(await falla({ voz: 'Pepe' }, [400, 'Voice Pepe is not supported']), /«Pepe»/);
    assert.match(await falla({}, [403, 'Your API key was reported as leaked']), /Crea otra/); assert.equal(turnos.length, 0);
  });
  await paso('la ventana de Google se conecta una vez y no trabaja sin sesión ni sin tope', async () => {
    const id = await pedir('CLIPS'); await post('empezar', { id, motor: 'claude' });
    const s = await libre(); assert.equal(s.agente.google.conectado, false); assert.equal(de(s, id).externos.length, 3);
    assert.equal((await post('material', { id, tope: 20, sigue })).codigo, 409);
    assert.equal((await post('conectar', {})).codigo, 200); for (let i = 0; i < 60 && !/Inicia/.test((await estado()).agente.google.entrando); i++) await W(40); assert.match((await estado()).agente.google.entrando, /Inicia sesión/); assert.equal((await post('conectar', {})).codigo, 409);
    for (let i = 0; i < 20 && !(await estado()).agente.google.conectado; i++) await W(200);
    await W(300); const g = (await estado()).agente.google; assert.equal(g.conectado, true); assert.equal(g.saldo, 100); assert.equal(g.entrando, '');
    for (const tope of [undefined, 0, -5, 2.5, 99999]) assert.equal((await post('material', { id, tope, sigue })).codigo, 400);
    assert.equal(de(await estado(), id).estado, 'por-aprobar');
  });
  await paso('una sola pulsación aprueba, genera la voz y los clips, y el video sigue solo', async () => {
    const id = (await estado()).peticiones.find((x) => x.idea === 'CLIPS').id; assert.equal((await post('material', { id, tope: 25, nota: 'Me gusta.', sigue })).codigo, 200);
    const x = de(await libre(), id), e = encargos().at(-1); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.propuesta, 'prueba'); assert.equal(x.fase, 'diseno');
    assert.deepEqual(x.externos.map((y) => y.archivo), [`material-externo/demo/voz-${id}.wav`, 'material-externo/demo/flow-uno.mp4', 'material-externo/demo/flow-dos.mp4']);
    assert.ok(x.notas.some((n) => n.de === 'usuario' && n.texto === 'Aprobado. Me gusta.')); assert.ok(x.notas.some((n) => n.de === 'google' && /Créditos de Flow gastados: 20/.test(n.texto)));
    assert.equal(e.tope, 25); assert.equal(e.cosas[0].voz, 'Puck'); assert.equal(e.cosas[1].segundos, 8); assert.deepEqual(e.cosas[2].imagenes, [{ indice: 1, como: 'referencia', segundo: 5 }]);
    assert.equal(x.google.queda, 5); assert.equal(x.google.proyecto, 'https://flow.google.com/project/demo');
  });
  await paso('un clip que salió mal se repite solo mientras quede permiso, y nunca pasa del tope', async () => {
    const id = await pedir('CLIPS REPITE'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('material', { id, tope: 30, sigue });
    let x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.google.gastado, 30); assert.equal(x.google.queda, 0); assert.match(x.externos[1].archivo, /flow-uno-\d\.mp4$/); assert.equal(encargos().at(-1).cosas.length, 1);
    const otro = await pedir('CLIPS'); await post('empezar', { id: otro, motor: 'claude' }); await libre(); await post('material', { id: otro, tope: 15, sigue });
    x = de(await libre(), otro); assert.equal(x.estado, 'falta-material'); assert.equal(x.google.gastado, 10); assert.match(x.notas.at(-1).texto, /«Dos»[\s\S]*de los que autorizaste quedan 5/);
  });
  await paso('la voz es gratis: el estudio la hace sin preguntar; sin una IA que siga, un rechazo espera al usuario', async () => {
    const id = await pedir('SOLOVOZ'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('cambiar', { id, nota: 'Aprobado.' }); await post('empezar', { id, motor: 'claude' });
    let x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.externos[0].archivo, `material-externo/demo/voz-${id}.wav`); assert.equal(encargos().at(-1).tope, 0);
    const otro = await pedir('CLIPS RECHAZO'); await post('empezar', { id: otro, motor: 'claude' }); await libre(); await post('material', { id: otro, tope: 40 });
    x = de(await libre(), otro); assert.equal(x.estado, 'falta-material'); assert.ok(x.externos[1].archivo && !x.externos[2].archivo); assert.deepEqual(x.rechazados, [2]); assert.equal(x.google.queda, 30);
    assert.match(x.notas.at(-1).texto, /Google Flow rechazó «Dos» por su contenido[\s\S]*Que la IA lo resuelva[\s\S]*Flow dice: va contra sus políticas/); assert.doesNotMatch(x.notas.at(-1).texto, /No se pudo hacer/);
    const S = createRequire(import.meta.url)('../panel/sugerencias.js'); assert.match(S.nota({ ...x, sugerencias: [] })[0].texto, /sin la imagen de referencia/);
  });
  await paso('lo que Flow rechazó pasa a la IA y no se vuelve a pedir igual sin que lo diga el usuario', async () => {
    const id = await pedir('CLIPS RECHAZO TERCO'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('material', { id, tope: 40 }); await libre();
    const n = encargos().length; await post('cambiar', { id, estado: 'en-proceso', nota: 'Flow rechazó «Dos» por su contenido. Propón cómo resolverlo.' }); await post('empezar', { id, motor: 'claude' });
    let x = de(await libre(), id); assert.equal(x.fase, 'guion'); assert.equal(x.notas.at(-1).de, 'claude'); assert.equal(x.estado, 'falta-material'); assert.deepEqual(x.rechazados, [2]); assert.equal(encargos().length, n);
    await post('material', { id, tope: 40 }); x = de(await libre(), id); assert.equal(encargos().length, n + 1); assert.deepEqual(x.rechazados, [2]); // el usuario sí puede insistir
    const f = path.join(T, 'peticiones', id + '.json'), g = JSON.parse(fs.readFileSync(f, 'utf8')); g.externos[2].imagenes = []; fs.writeFileSync(f, JSON.stringify(g)); assert.deepEqual(de(await estado(), id).rechazados, []); // si cambia, deja de contar
  });
  const arreglos = (id) => ordenes().filter((o) => o.args.join(' ').includes(id) && o.args.join(' ').includes('fase=arreglo')).length;
  await paso('un clip que Flow rechaza se corrige solo, sin permiso nuevo ni pasar del máximo, y el video sigue', async () => {
    const id = await pedir('CLIPS RECHAZO'); await post('empezar', { id, motor: 'claude' }); await libre(); const n = encargos().length; await post('material', { id, tope: 20, sigue });
    let x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.propuesta, 'prueba'); assert.equal(x.fase, 'diseno'); assert.ok(x.externos.every((y) => y.archivo));
    assert.equal(arreglos(id), 1); assert.equal(encargos().length, n + 2); assert.equal(encargos().at(-1).cosas.length, 1); assert.equal(encargos().at(-1).tope, 10); assert.equal(x.google.gastado, 20); assert.equal(x.google.queda, 0); assert.equal(x.google.arreglar, undefined);
    assert.equal(x.notas.filter((y) => y.de === 'usuario').length, 1); assert.match(x.notas.find((y) => y.de === 'google').texto, /rechazó «Dos»[\s\S]*lo pido otra vez sin pasar de tu máximo/); assert.equal(x.notas.find((y) => /Corregí/.test(y.texto)).fase, 'arreglo');
    const e = await pedir('CLIPS RECHAZO'); await post('empezar', { id: e, ...EN }); await libre(); await post('material', { id: e, tope: 20, sigue: EN });
    x = de(await libre(), e); assert.equal(x.fase, 'diseno'); assert.equal(ordenes().filter((o) => o.args.join(' ').includes(e)).map((o) => o.ia + ' ' + /fase=(\w+)/.exec(o.args.join(' '))[1]).join(', '), 'opencode guion, opencode arreglo, codex diseno');
  });
  await paso('si Flow tampoco acepta la corrección, o cambió algo aprobado, propone y decide el usuario', async () => {
    for (const [idea, veces, clips] of [['CLIPS RECHAZO TERCO', 2, 2], ['CLIPS RECHAZO CAMBIA', 1, 1]]) {
      const id = await pedir(idea); await post('empezar', { id, motor: 'claude' }); await libre(); const n = encargos().length; await post('material', { id, tope: 40, sigue });
      const x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar', idea); assert.equal(x.propuesta, 'guion'); assert.equal(x.fase, 'guion'); assert.equal(x.google.gastado, 10); assert.equal(arreglos(id), veces); assert.equal(encargos().length, n + clips); assert.ok(!x.externos[2].archivo);
    }
  });
  await paso('si la corrección se corta, todo queda como lo aprobó el usuario', async () => {
    const id = await pedir('CLIPS RECHAZO TRUENA'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('material', { id, tope: 40, sigue });
    let x = de(await libre(), id); assert.equal(x.estado, 'falta-material'); assert.match(x.externos[2].prompt, /RECHAZO/); assert.deepEqual(x.rechazados, [2]); assert.equal(x.propuesta, 'guion'); assert.equal(x.google.arreglar, undefined); assert.equal(arreglos(id), 1);
    const f = path.join(T, 'peticiones', id + '.json'), g = JSON.parse(fs.readFileSync(f, 'utf8')); g.externos[2].prompt = 'a dog says "Hola"'; g.idea = 'CLIPS'; fs.writeFileSync(f, JSON.stringify(g));
    await post('material', { id, tope: 40, sigue }); x = de(await libre(), id); assert.equal(x.fase, 'diseno'); assert.equal(x.propuesta, 'prueba'); // el guion seguía aprobado: no se vuelve a proponer
  });
  await paso('si Google pide parar, no insiste; los clips subidos a mano bastan para seguir', async () => {
    const id = await pedir('CLIPS FRENO'); await post('empezar', { id, motor: 'claude' }); await libre(); const n = encargos().length, o = ordenes().length; await post('material', { id, tope: 40, sigue });
    let x = de(await libre(), id); assert.equal(x.estado, 'falta-material'); assert.equal(x.google.freno, true); assert.equal(x.google.gastado, 10); assert.equal(x.google.queda, 30); assert.equal(encargos().length, n + 1); assert.equal(ordenes().length, o); assert.deepEqual(x.rechazados, []);
    assert.match(x.notas.at(-1).texto, /Google pidió parar y no hice «Dos», «Tres»[\s\S]*Flow dice: Detectamos actividad inusual/); assert.doesNotMatch(x.notas.at(-1).texto, /No se pudo hacer/);
    const S = createRequire(import.meta.url)('../panel/sugerencias.js'); assert.match(S.nota({ ...x, sugerencias: [] })[0].texto, /gráficos/);
    for (const i of [2, 3]) { const ruta = `material-externo/demo/a-mano-${i}.mp4`; fs.writeFileSync(path.join(T, ruta), 'x'); assert.equal((await post('externo', { id, indice: i, ruta })).codigo, 200); }
    await post('cambiar', { id, estado: 'en-proceso', nota: 'Material subido.' }); await post('empezar', { id, motor: 'claude' });
    x = de(await libre(), id); assert.equal(x.fase, 'diseno'); assert.equal(x.propuesta, 'prueba'); assert.equal(encargos().length, n + 1);
    const rep = await pedir('CLIPS REPITE'), f = path.join(T, 'peticiones', rep + '.json'); await post('empezar', { id: rep, motor: 'claude' }); await libre(); // tampoco insiste solo en otro video
    const g = JSON.parse(fs.readFileSync(f, 'utf8')); for (const y of g.externos) { const ruta = `material-externo/demo/r-${y.titulo[0]}.${/Voz/.test(y.titulo) ? 'wav' : 'mp4'}`; fs.writeFileSync(path.join(T, ruta), 'x'); y.archivo = ruta; } g.google = { queda: 30, gastado: 0 }; fs.writeFileSync(f, JSON.stringify(g));
    await post('cambiar', { id: rep, nota: 'Aprobado.' }); await post('empezar', { id: rep, motor: 'claude' }); x = de(await libre(), rep); assert.equal(x.estado, 'falta-material'); assert.equal(encargos().length, n + 1); assert.equal((await estado()).agente.google.freno, true);
    const sin = await pedir('CLIPS FRENO'); await post('empezar', { id: sin, motor: 'claude' }); await libre(); await post('material', { id: sin, tope: 40, sigue }); await libre();
    await post('cambiar', { id: sin, estado: 'en-proceso', nota: 'Google pidió parar. Propón cómo terminar el video sin los clips que faltan. Falta generar: 3, 4.' }); await post('empezar', { id: sin, motor: 'claude' }); assert.equal(de(await libre(), sin).fase, 'guion');
  });
  await paso('si el usuario pide probar otra vez, espera a que toque sin ocupar la cola, y el video sigue solo', async () => {
    const id = await pedir('CLIPS FRENO PACIENCIA'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('material', { id, tope: 40, sigue }); assert.equal(de(await libre(), id).estado, 'falta-material');
    const g = (await estado()).agente.google; assert.ok(g.libre > Date.now()); assert.equal(g.tardan.length, 20); assert.ok(g.tardan[0] >= 30 && g.tardan[1] > g.tardan[0]); // lo que tardará, con sus pausas
    await post('material', { id, tope: 40, sigue }); let s = await libre(), x = de(s, id); assert.equal(s.agente.actual, null); assert.equal(x.estado, 'en-proceso'); assert.deepEqual(x.reanuda.turno, { material: true });
    assert.match(x.notas.at(-1).texto, /^Google pidió parar hace poco\. Vuelvo a probar a las .* con un solo clip/);
    await post('detener', { id }); x = de(await estado(), id); assert.equal(x.estado, 'falta-material'); assert.equal(x.reanuda, undefined); // “No seguir”
    await post('material', { id, tope: 40, sigue }); for (let i = 0; i < 60 && de(await estado(), id).fase !== 'diseno'; i++) await W(250); x = de(await libre(), id);
    assert.equal(x.propuesta, 'prueba'); assert.equal(x.reanuda, undefined); assert.ok(x.externos.every((y) => y.archivo)); assert.equal(x.google.gastado, 30);
    // Si mientras espera sube él lo que falta, el video sigue sin pedir nada más a Google.
    const o = await pedir('CLIPS'), f = path.join(T, 'peticiones', o + '.json'); await post('empezar', { id: o, motor: 'claude' }); await libre(); const n = encargos().length, h = JSON.parse(fs.readFileSync(f, 'utf8'));
    Object.assign(h, { estado: 'en-proceso', google: { queda: 20, gastado: 0, sigue }, reanuda: { a: Date.now() + 9e6, turno: { material: true } } }); h.notas.push({ de: 'usuario', fecha: '2026-01-01T10:00', texto: 'Aprobado.' }); fs.writeFileSync(f, JSON.stringify(h));
    for (const i of [0, 1, 2]) { const ruta = `material-externo/demo/espera-${i}.${i ? 'mp4' : 'wav'}`; fs.writeFileSync(path.join(T, ruta), 'x'); assert.equal((await post('externo', { id: o, indice: i, ruta })).codigo, 200); }
    for (let i = 0; i < 60 && de(await estado(), o).fase !== 'diseno'; i++) await W(250); x = de(await libre(), o); assert.equal(x.propuesta, 'prueba'); assert.equal(encargos().length, n);
  });
  await paso('lo que Flow tarda en devolver cuenta como gastado, y se reconoce la siguiente vez', async () => {
    const id = await pedir('CLIPS RECHAZO TARDA'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('material', { id, tope: 20 });
    let x = de(await libre(), id); assert.equal(x.google.gastado, 20); assert.equal(x.google.queda, 0); assert.deepEqual(x.google.debe, { creditos: 10, saldo: 80 }); assert.match(x.notas.at(-1).texto, /todavía no devuelve 10 créditos/);
    const f = path.join(T, 'peticiones', id + '.json'), g = JSON.parse(fs.readFileSync(f, 'utf8')); g.externos[2].prompt = 'a dog'; fs.writeFileSync(f, JSON.stringify(g));
    await post('material', { id, tope: 10 }); let y = await libre(); x = de(y, id); assert.equal(encargos().at(-1).debe, undefined); assert.equal(x.google.gastado, 20); assert.equal(x.google.queda, 0); assert.equal(x.google.debe, undefined); assert.equal(x.google.debia, undefined); // un permiso nuevo es un máximo nuevo
    assert.equal(y.agente.google.freno, false);
    const o = await pedir('CLIPS RECHAZO TARDA'); await post('empezar', { id: o, motor: 'claude' }); await libre(); await post('material', { id: o, tope: 20, sigue }); // dentro del mismo permiso sí se reconoce
    x = de(await libre(), o); assert.deepEqual(encargos().at(-1).debe, { creditos: 10, saldo: 80 }); assert.equal(encargos().at(-1).tope, 0); assert.ok(x.externos.every((z) => z.archivo)); assert.equal(x.google.gastado, 20); assert.equal(x.google.queda, 0); assert.equal(x.fase, 'diseno');
  });
  await paso('quitar la clave de la voz la borra del equipo', async () => {
    assert.equal((await post('vozQuitar', {})).codigo, 200); assert.equal((await estado()).agente.google.voz, false); assert.ok(!fs.existsSync(path.join(T, '.navegador', 'voz.json')));
    const id = await pedir('CLIPS'); await post('empezar', { id, motor: 'claude' }); await libre(); await post('material', { id, tope: 20, sigue });
    const x = de(await libre(), id); assert.equal(x.estado, 'falta-material'); assert.deepEqual(x.externos.map((y) => !!y.archivo), [false, true, true]); assert.match(x.notas.at(-1).texto, /Conectar la voz/);
  });
  await paso('una versión nueva entra sola: sin cortar un trabajo, a la par de la pantalla, y solo si arranca', async () => {
    const app = path.join(T, 'panel', 'app.js'), motor = path.join(T, 'panel', 'servidor.js'), buena = fs.readFileSync(motor, 'utf8'), v1 = (await estado()).version, pantalla = async () => /versión de prueba/.test(await (await fetch(B + '/app.js')).text());
    const cambia = async (v) => { for (let i = 0; i < 60; i++) { await W(250); try { if ((await estado()).version !== v) return; } catch { /* justo está cambiando */ } } throw new Error('No pasó a la versión nueva'); };
    assert.ok(v1); const id = await pedir('LENTO'); await post('empezar', { id, motor: 'claude' }); await W(600);
    fs.appendFileSync(app, '\n// versión de prueba\n'); await W(2000);
    const s = await estado(); assert.deepEqual([s.version, s.agente.actual.id, await pantalla()], [v1, id, false]); // con un trabajo en marcha todo sigue igual
    await post('detener', { id }); await cambia(v1); assert.ok(await pantalla()); assert.equal(p.exitCode, null);
    const v2 = (await estado()).version; fs.writeFileSync(motor, buena + '\nesto no es un programa('); await W(2500);
    assert.equal((await estado()).version, v2); assert.match(registro, /no arranca/); // la rota se queda fuera
    fs.writeFileSync(motor, buena); await cambia(v2); const n = await pedir('Después de actualizar'); assert.ok(de(await estado(), n));
  });
  await paso('solo acepta pedidos de esta computadora', async () => {
    assert.equal((await post('crear', {}, 'http://otra.web')).codigo, 403);
    assert.equal((await fetch(B + '/media?r=' + encodeURIComponent('../secreto.png'))).status, 404);
    assert.equal((await post('carpeta', { ruta: '../..' })).codigo, 404);
  });
  console.log('Panel: todo bien en ' + process.platform);
} catch (e) { mal = 1; console.error(e, '\n--- panel ---\n' + registro.slice(-2000)); }
p.kill(); api.close(); await W(500);
try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* lo limpia el sistema */ }
process.exit(mal);
