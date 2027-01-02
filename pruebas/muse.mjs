// Prueba a Muse como IA del panel, con un agente simulado y en una carpeta temporal: node pruebas/muse.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio muse ñ '));
const PUERTO = 5300 + (process.pid % 400), B = `http://127.0.0.1:${PUERTO}`;
for (const c of ['panel', '.claude/commands', 'marcas/_plantilla-marca', 'CLAUDE.md', 'AGENTS.md', 'docs/GUIA-EDICION.md']) fs.cpSync(path.join(RAIZ, c), path.join(T, c), { recursive: true, filter: (f) => !/[\\/]panel[\\/](cache|registros)/.test(f) });
fs.mkdirSync(path.join(T, 'entrada', 'demo'), { recursive: true }); fs.writeFileSync(path.join(T, 'entrada', 'demo', 'crudo.txt'), 'original');
const falso = path.join(T, 'falso.mjs'); fs.copyFileSync(path.join(RAIZ, 'pruebas', 'falso.mjs'), falso);
const p = spawn(process.execPath, ['panel/servidor.js'], { cwd: T, env: { ...process.env, PORT: PUERTO, META_API_KEY: 'clave-del-usuario', PANEL_FALSO: `${process.execPath}|${falso}` }, stdio: ['ignore', 'pipe', 'pipe'] });
let registro = '', mal = 0; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { registro += d; }); p.on('exit', (c, x) => { registro += `\n[el panel terminó: ${c} ${x}]`; });
const W = (ms) => new Promise((r) => setTimeout(r, ms)), paso = async (nombre, f) => { await f(); console.log('  ok  ' + nombre); };
const estado = async () => (await fetch(B + '/api/estado')).json();
async function post(accion, d) { const r = await fetch(`${B}/api/${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B }, body: JSON.stringify(d) }); return { codigo: r.status, ...(await r.json()) }; }
async function libre() { for (let i = 0; i < 120; i++) { await W(250); const s = await estado(); if (!s.agente.actual && !s.agente.cola.length) return s; } throw new Error('El agente simulado no terminó'); }
const pedir = async (idea) => (await post('crear', { marca: 'demo', tipo: 'crear', idea, formato: '9x16' })).id, de = (s, id) => s.peticiones.find((x) => x.id === id);
const lineas = (f) => { try { return fs.readFileSync(path.join(T, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } }, CANDADO = path.join(T, '.muse', 'hooks.json');
const con = async (idea) => { const id = await pedir(idea), n = lineas('muse.jsonl').length; await post('empezar', { id, motor: 'muse' }); const s = await libre(); return { x: de(s, id), usos: lineas('muse.jsonl').slice(n), o: lineas('ordenes.jsonl').at(-1) }; };

try {
  for (let i = 0; ; i++) { try { await estado(); break; } catch (e) { if (i > 40) throw e; await W(250); } }
  await post('marca', { nombre: 'Demo' });
  await paso('el candado distingue leer de tocar, y dice por qué', async () => {
    const G = createRequire(import.meta.url)('../panel/guardia.js'), pide = (tool_name, q, modo = 'trabaja', sin = []) => G.niega(modo, sin, { tool_name, tool_input: typeof q === 'string' ? { command: q } : q, cwd: RAIZ });
    const abs = path.join(RAIZ, 'entrada', 'demo', 'a.mp4');
    for (const c of ['rm -rf entrada/demo', 'rm "entrada/demo/a b.mp4"', 'mv entrada/demo/a.mp4 proyectos/x/', `Remove-Item -Recurse -Force "${path.dirname(abs)}"`, 'Move-Item entrada\\demo\\a.mp4 borradores', 'cp a.mp4 entrada/demo/', 'Copy-Item a.mp4 -Destination entrada\\demo', 'echo x > entrada/demo/a.txt', 'echo x>>./entrada/a.txt', 'ffmpeg -y -i a.mp4 entrada/demo/b.mp4', 'ffmpeg -i entrada/demo/a.mp4 entrada/demo/b.mp4',
      'Set-Content -Path entrada/x.txt -Value hola', "sed -i 's/a/b/' entrada/x.txt", 'cd entrada/demo && rm a.mp4', 'ls; rm material-externo/demo/v.wav', 'mkdir entrada/otra', 'rm "J:/mi carpeta/entrada/demo/a.mp4"', 'del entrada\\demo\\a.mp4']) assert.match(pide('bash', c), /solo lectura/, c);
    for (const c of ['ls entrada/demo', 'Get-ChildItem entrada', 'ffprobe entrada/demo/a.mp4', 'ffmpeg -i entrada/demo/a.mp4 proyectos/demo/a.wav', 'ffmpeg -i entrada/demo/a.mp4', 'cp entrada/demo/a.mp4 proyectos/x/', 'Copy-Item entrada/demo/a.mp4 proyectos/x', 'mkdir proyectos/x && cp material-externo/demo/v.wav proyectos/x/', 'rm proyectos/x/entrada.mp4', 'python herramientas/qa_video.py entrada/demo/a.mp4 > borradores/qa.txt', 'npx hyperframes check proyectos/x', "sed -n '1,9p' entrada/notas.txt"]) assert.equal(pide('powershell', c), '', c);
    assert.match(pide('write_file', { path: 'entrada/demo/a.txt', content: '' }), /solo lectura/); assert.match(pide('edit_file', { file_path: abs, old: 'a', new: 'b' }), /solo lectura/); assert.match(pide('write_file', { path: 'proyectos/../Entrada/a.txt' }), /solo lectura/);
    assert.equal(pide('write_file', { path: 'proyectos/x/index.html', content: '<video src="entrada/demo/a.mp4"> rm entrada/demo .navegador/voz.json' }), ''); assert.equal(pide('read_file', { path: 'entrada/demo/a.txt' }), ''); assert.equal(pide('update_plan', { plan: ['a'] }), '');
    for (const [n, q] of [['read_file', { path: '.navegador/voz.json' }], ['bash', 'cat .navegador/estudio.json'], ['powershell', 'Get-Content "J:\\estudio\\.navegador\\muse.json"'], ['grep', { pattern: 'x', path: '.navegador' }]]) assert.match(pide(n, q), /Nadie la abre/, n);
    for (const n of ['generate_video', 'video_generation', 'mcp__algo__create_video']) assert.match(pide(n, { prompt: 'a dog' }), /los hace el panel/);
    assert.match(pide('read_file', { path: '.claude/skills/figma/SKILL.md' }, 'trabaja', ['figma']), /skill figma/); assert.match(pide('skill', { name: 'figma' }, 'trabaja', ['figma']), /skill figma/); assert.equal(pide('skill', { name: 'figma-mcp' }, 'trabaja', ['figma']), ''); assert.equal(pide('read_file', { path: '.claude/skills/figma-2/SKILL.md' }, 'trabaja', ['figma']), '');
    for (const [n, q] of [['bash', 'ls'], ['write_file', { path: 'proyectos/x' }], ['web_search', { query: 'x' }], ['skill', { name: 'x' }], ['task', { prompt: 'x' }]]) assert.match(pide(n, q, 'lee'), /solo puedes leer/, n); assert.equal(pide('read_file', { path: 'marcas/demo/marca.md' }, 'lee'), ''); assert.equal(pide('grep', { pattern: 'x', path: 'marcas' }, 'lee'), '');
    assert.match(pide('bash', {}) || pide('bash', { command: null }) || 'nada', /nada/); // sin orden no hay nada que bloquear
  });
  await paso('trabaja con el candado puesto: no toca los originales ni gasta en videos, y al terminar lo quita', async () => {
    const { x, usos, o } = await con('TOCA'); assert.equal(x.estado, 'por-aprobar'); assert.equal(x.notas.at(-1).de, 'muse'); assert.equal(fs.readFileSync(path.join(T, 'entrada/demo/crudo.txt'), 'utf8'), 'original');
    assert.deepEqual(usos.map((u) => !!u.no), [true, true, true, true, false, false]); assert.match(usos[2].no, /panel/); assert.ok(!x.notas.some((n) => /ATENCIÓN/.test(n.texto)));
    assert.match(o.candado, /^node ".*\/panel\/guardia\.js" trabaja$/); assert.ok(!fs.existsSync(CANDADO));
  });
  await paso('se le llama con sus controles, sin compartir el trabajo con Meta y sin una clave que cobre aparte', async () => {
    const { o } = await con('Otro'), v = (k) => o.args[o.args.indexOf(k) + 1]; assert.equal(o.args[0], 'exec');
    assert.deepEqual(['--contributor-mode', '--approval-mode', '--approval-judge', '--sandbox-network', '--model'].map(v), ['off', 'on-request', 'on', 'proxy-only', 'muse-spark-1.3']); assert.ok(!/yolo|disable-(sandbox|approval)/.test(o.args.join(' '))); assert.equal(o.clave, '');
  });
  await paso('si Muse no consulta el candado, el panel lo detiene en la primera herramienta', async () => {
    const t = Date.now(), { x } = await con('SIN CANDADO'); assert.ok(Date.now() - t < 20000); assert.match(x.notas.at(-1).texto, /Lo detuve: Muse no está avisando/); assert.ok(!fs.existsSync(CANDADO));
  });
  await paso('respeta los avisos que el usuario tenga en su proyecto, y si no puede poner el candado no empieza', async () => {
    const suyo = { nota: 'mía', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo fin' }] }], PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo antes' }] }] } };
    fs.mkdirSync(path.dirname(CANDADO), { recursive: true }); fs.writeFileSync(CANDADO, JSON.stringify(suyo)); const { o } = await con('Con avisos'); assert.match(o.candado, /guardia/); assert.deepEqual(JSON.parse(fs.readFileSync(CANDADO, 'utf8')), suyo);
    fs.rmSync(path.dirname(CANDADO), { recursive: true }); fs.writeFileSync(path.dirname(CANDADO), 'estorba'); const n = lineas('ordenes.jsonl').length, { x } = await con('Estorbo'); assert.match(x.notas.at(-1).texto, /^No pude empezar/); assert.equal(lineas('ordenes.jsonl').length, n); fs.rmSync(path.dirname(CANDADO));
    assert.equal((await con('Ya sin estorbo')).x.estado, 'por-aprobar');
  });
  await paso('para los copys solo lee: ni terminal, ni internet, ni escribir', async () => {
    const dir = path.join(T, 'salida', 'demo', '2026-01'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'demo_imagen_prueba_2026-01-02_1x1.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
    const clave = (await estado()).entregas[0].clave, n = lineas('muse.jsonl').length; assert.equal((await post('copys', { clave, redes: ['instagram'], motor: 'muse' })).codigo, 200);
    const c = (await libre()).entregas[0].copys, o = lineas('ordenes.jsonl').at(-1); assert.equal(c.de, 'muse'); assert.equal(c.redes.instagram[0].texto, 'Texto de prueba'); assert.deepEqual(lineas('muse.jsonl').slice(n).map((u) => !!u.no), [false, true, true, true]); assert.match(o.candado, / lee$/); assert.equal(o.web, '0');
  });
  await paso('lo que trae textos de desconocidos se le niega, porque podría leer el resto del disco', async () => {
    const s = await estado(); assert.deepEqual(s.agente.motores.filter((m) => !m.fuera).map((m) => m.id), ['muse']);
    for (const [a, d] of [['skillsIA', { q: 'x' }], ['skillAnalizar', { token: 'x' }]]) { const r = await post(a, { ...d, motor: 'muse' }); assert.equal(r.codigo, 400); assert.match(r.error, /Elige otra IA/); }
  });
  await paso('en equipo hace su parte y las demás siguen igual', async () => {
    const id = await pedir('Equipo'), e = { motor: 'equipo', equipo: { guion: 'claude', diseno: 'muse', revision: 'claude' } }; await post('empezar', { id, ...e }); await libre(); await post('cambiar', { id, nota: 'Aprobado. Adelante.' }); await post('empezar', { id, ...e });
    assert.deepEqual(de(await libre(), id).notas.filter((n) => n.de !== 'usuario').map((n) => n.de).slice(0, 2), ['claude', 'muse']);
  });
  console.log('Muse: todo bien en ' + process.platform);
} catch (e) { mal = 1; console.error(e, '\n--- panel ---\n' + registro.slice(-2000)); }
p.kill(); await W(500);
try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* lo limpia el sistema */ }
process.exit(mal);
