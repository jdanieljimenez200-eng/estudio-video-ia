// Prueba el panel de principio a fin con agentes simulados, en una carpeta temporal: node pruebas/panel.mjs
import fs from 'node:fs';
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

const falso = path.join(T, 'falso.mjs');
fs.copyFileSync(path.join(RAIZ, 'pruebas', 'falso.mjs'), falso);
const p = spawn(process.execPath, ['panel/servidor.js'], { cwd: T, env: { ...process.env, PORT: PUERTO, PANEL_FALSO: `${process.execPath}|${falso}` }, stdio: ['ignore', 'pipe', 'pipe'] });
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
    const s = await estado(); assert.deepEqual(s.marcas, []); assert.deepEqual(s.agente.motores.map((m) => m.id), ['claude', 'codex', 'antigravity', 'opencode']);
    assert.deepEqual(s.agente.motores[3].modelos.map((m) => m.id), ['demo/modelo-uno', 'ollama/local:7b']);
  });
  await paso('sirve la pantalla y revisa el equipo', async () => {
    for (const u of ['/', '/app.js', '/estilo.css', '/guia.js', '/demo.js', '/sugerencias.js']) assert.equal((await fetch(B + u)).status, 200);
    const l = await (await fetch(B + '/api/equipo')).json(); assert.ok(l.some((x) => x.nombre === 'Node.js')); assert.equal(l.some((x) => x.nombre === 'Carpeta del estudio'), process.platform === 'win32'); assert.ok(l.every((x) => x.ok || x.arreglo));
  });
  await paso('crea una marca y rechaza la repetida', async () => {
    assert.equal((await post('marca', { nombre: 'Demo', c1: '#112233' })).codigo, 200);
    assert.equal((await post('marca', { nombre: 'Demo' })).codigo, 409);
  });
  for (const ia of ['claude', 'codex', 'antigravity', 'opencode']) await paso('trabaja con ' + ia, async () => {
    const id = await pedir('Video ' + ia); assert.equal((await post('empezar', { id, motor: ia, modelos })).codigo, 200);
    const x = de(await libre(), id); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.notas.at(-1).de, ia);
  });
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
  await paso('solo acepta pedidos de esta computadora', async () => {
    assert.equal((await post('crear', {}, 'http://otra.web')).codigo, 403);
    assert.equal((await fetch(B + '/media?r=' + encodeURIComponent('../secreto.png'))).status, 404);
    assert.equal((await post('carpeta', { ruta: '../..' })).codigo, 404);
  });
  console.log('Panel: todo bien en ' + process.platform);
} catch (e) { mal = 1; console.error(e, '\n--- panel ---\n' + registro.slice(-2000)); }
p.kill(); await W(500);
try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* lo limpia el sistema */ }
process.exit(mal);
