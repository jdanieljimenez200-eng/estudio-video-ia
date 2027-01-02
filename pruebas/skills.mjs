// Prueba las skills del panel: elegirlas, bloquearlas, saber cuáles abrió cada IA, encontrar nuevas y ver cuáles de un repositorio sirven. Sin internet y sin gastar: node pruebas/skills.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { githubLocal, redDePrueba } from './red.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'estudio skills ñ ')));
const PUERTO = 4900 + (process.pid % 400), B = `http://127.0.0.1:${PUERTO}`, IAS = ['claude', 'codex', 'antigravity', 'opencode'];
for (const c of ['panel', '.claude/commands', 'marcas/_plantilla-marca', 'CLAUDE.md', 'AGENTS.md', 'docs/GUIA-EDICION.md']) fs.cpSync(path.join(RAIZ, c), path.join(T, c), { recursive: true, filter: (f) => !/[\\/]panel[\\/](cache|registros)/.test(f) });
const pon = (f, t) => { const x = path.join(T, f); fs.mkdirSync(path.dirname(x), { recursive: true }); fs.writeFileSync(x, typeof t === 'string' ? t : JSON.stringify(t)); };
const lee = (f) => { try { return JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')); } catch { return null; } };
const hay = (f) => fs.existsSync(path.join(T, f));
const guia = (id) => `---\nname: ${id}\ndescription: Para ${id}\n---\n\nPasos de ${id}.\n`;
for (const id of ['hyperframes', 'media-use', 'embedded-captions', 'figma', 'motion-graphics', 'slideshow', 'general-video', 'music-to-video', 'faceless-explainer']) pon(`.claude/skills/${id}/SKILL.md`, guia(id));
pon('.agents/skills/animacion-3d-cine/SKILL.md', guia('animacion-3d-cine'));
fs.mkdirSync(path.join(T, 'entrada'), { recursive: true });
fs.copyFileSync(path.join(RAIZ, 'pruebas', 'falso.mjs'), path.join(T, 'falso.mjs'));

const red = await redDePrueba(), github = githubLocal();
const p = spawn(process.execPath, ['panel/servidor.js'], { cwd: T, env: { ...process.env, ...github.env, ESTUDIO_RED_PRUEBA: red.url, PORT: PUERTO, PANEL_FALSO: `${process.execPath}|${path.join(T, 'falso.mjs')}` }, stdio: ['ignore', 'pipe', 'pipe'] });
let registro = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { registro += d; });
p.on('exit', (c, x) => { registro += `\n[el panel terminó: ${c} ${x}]`; });
const W = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = async () => (await fetch(B + '/api/estado')).json();
async function post(accion, d) { const r = await fetch(`${B}/api/${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B }, body: JSON.stringify(d) }); return { codigo: r.status, ...(await r.json()) }; }
async function libre() { for (let i = 0; i < 100; i++) { await W(150); const s = await estado(); if (!s.agente.actual && !s.agente.cola.length && !s.descubrir.comprobando) return s; } throw new Error('El agente simulado no terminó'); }
const pedir = async (idea, mas) => (await post('crear', { marca: 'demo', tipo: 'crear', idea, formato: '9x16', ...mas })).id;
const de = (s, id) => s.peticiones.find((x) => x.id === id), skill = (s, id) => s.skills.find((x) => x.id === id);
const orden = () => JSON.parse(fs.readFileSync(path.join(T, 'ordenes.jsonl'), 'utf8').trim().split('\n').at(-1));
const modelos = { opencode: 'ollama/local:7b' };
const paso = async (nombre, f) => { await f(); console.log('  ok  ' + nombre); };

let mal = 0;
try {
  for (let i = 0; ; i++) { try { await estado(); break; } catch (e) { if (i > 40) throw e; await W(250); } }
  await W(900); assert.equal((await post('marca', { nombre: 'Demo' })).codigo, 200);

  await paso('se ven en español; las básicas no se apagan y las demás sí', async () => {
    const s = await estado(); assert.equal(skill(s, 'embedded-captions').nombre, 'Subtítulos'); assert.equal(skill(s, 'hyperframes').base, true); assert.equal(skill(s, 'figma').base, false);
    assert.equal((await post('skillEncender', { id: 'hyperframes', activa: false })).codigo, 403); assert.equal((await post('skillEncender', { id: '../..', activa: false })).codigo, 400);
    assert.equal((await post('skillEncender', { id: 'figma', activa: false })).codigo, 200); assert.equal(skill(await estado(), 'figma').activa, false); assert.ok(hay('.claude/skills/figma/SKILL.md'));
    assert.deepEqual(lee('skills-apagadas/estudio.json'), ['figma']);
  });
  await paso('una propia se escribe para todas las IAs, se apaga y vuelve igual', async () => {
    assert.equal((await post('skill', { nombre: 'Gancho en dos segundos', descripcion: 'Para el arranque', cuerpo: 'Empieza fuerte.' })).id, 'gancho-en-dos-segundos');
    const sitios = ['.claude', '.agents'].map((c) => c + '/skills/gancho-en-dos-segundos/SKILL.md'), antes = fs.readFileSync(path.join(T, sitios[0]), 'utf8'); assert.ok(sitios.every(hay));
    await post('skillEncender', { id: 'gancho-en-dos-segundos', activa: false }); assert.ok(!sitios.some(hay)); assert.equal(skill(await estado(), 'gancho-en-dos-segundos').activa, false);
    await post('skillEncender', { id: 'gancho-en-dos-segundos', activa: true }); assert.ok(sitios.every((f) => fs.readFileSync(path.join(T, f), 'utf8') === antes));
  });
  await paso('la petición guarda solo skills que existen, sin las básicas y con un máximo de cinco', async () => {
    const id = await pedir('Con skills', { skills: { usar: ['gancho-en-dos-segundos', 'no-existe', 'hyperframes', 'figma', 'slideshow', 'slideshow', 7], evitar: ['embedded-captions', 'media-use', 'slideshow', null] } });
    assert.deepEqual(de(await estado(), id).skills, { usar: ['gancho-en-dos-segundos'], evitar: ['embedded-captions', 'slideshow'] });
    await post('cambiar', { id, campos: { marca: 'demo', tipo: 'crear', idea: 'x', formato: '9x16', skills: { usar: ['motion-graphics', 'slideshow', 'general-video', 'music-to-video', 'faceless-explainer', 'animacion-3d-cine'], evitar: 'todo' } } });
    const x = de(await estado(), id).skills; assert.equal(x.usar.length, 5); assert.deepEqual(x.evitar, []);
    const otra = await pedir('Sin elegir'); assert.deepEqual(de(await estado(), otra).skills, { usar: [], evitar: [] });
  });
  const bloquea = { // cómo se le cierra a cada IA una skill que no se quiere
    claude: (o, id) => { const l = o.args[o.args.indexOf('--disallowedTools') + 1].split(','); return [`Skill(${id})`, `Read(/.claude/skills/${id}/**)`, `Read(/.agents/skills/${id}/**)`].every((x) => l.includes(x)); },
    codex: (o, id) => o.args.some((x) => x.startsWith('skills.config=') && x.includes(`{name="${id}",enabled=false}`)),
    antigravity: (o, id) => JSON.parse(o.args[o.args.indexOf('--settings') + 1]).permissions.deny.includes(`read_file(${path.join(T, '.claude/skills', id).split(path.sep).join('/')})`),
    muse: (o, id) => o.candado.split(' ').at(-1).split(',').includes(id),
    opencode: (o, id) => { const q = JSON.parse(o.permisos).permission; return q.skill[id] === 'deny' && Object.keys(q.skill)[0] === '*' && q.read[`.agents/skills/${id}/*`] === 'deny' && q.edit['entrada/*'] === 'deny'; },
  };
  for (const ia of [...IAS, 'muse']) await paso(`${ia}: sabe cuáles usar, tiene cerradas las otras y se anota solo lo que abrió`, async () => {
    const id = await pedir('SKILLS', { skills: { usar: ['motion-graphics'], evitar: ['embedded-captions'] } }); await post('empezar', { id, motor: ia, modelos });
    const x = de(await libre(), id), o = orden(), dicho = o.args.join(' '); assert.equal(o.ia, ia);
    assert.match(dicho, /con-skills=motion-graphics\b/); assert.match(dicho, /sin-skills=(embedded-captions,figma|figma,embedded-captions)\b/);
    for (const s of ['embedded-captions', 'figma']) assert.ok(bloquea[ia](o, s), `${ia} no tiene cerrada ${s}`); assert.ok(!bloquea[ia](o, 'motion-graphics'));
    assert.deepEqual(x.usadas.map((s) => [s.id, s.como]).sort(), [['hyperframes', ['guia']], ['media-use', ['archivos', 'guia']]]); assert.ok(x.usadas.every((s) => s.de.join() === ia));
  });
  await paso('en equipo se suma lo que abrió cada quien, con su fase', async () => {
    const id = await pedir('SKILLS'), equipo = { guion: 'opencode', diseno: 'codex', revision: 'claude' };
    await post('empezar', { id, motor: 'equipo', equipo, modelos }); await libre(); await post('cambiar', { id, nota: 'Aprobado. Adelante.' }); await post('empezar', { id, motor: 'equipo', equipo, modelos });
    const s = de(await libre(), id).usadas.find((x) => x.id === 'hyperframes'); assert.deepEqual([s.de, s.fases], [['opencode', 'codex'], ['guion', 'diseno']]);
  });
  await paso('al entregar queda junto al video, y no cambia lo de los anteriores', async () => {
    pon('salida/demo/2026-01/demo_reel_viejo_2026-01-01_9x16.mp4', 'x'); fs.utimesSync(path.join(T, 'salida/demo/2026-01/demo_reel_viejo_2026-01-01_9x16.mp4'), 1, 1);
    const id = await pedir('SKILLS TERMINA uno', { skills: { usar: ['motion-graphics'], evitar: [] } }); await post('empezar', { id, motor: 'claude' });
    const s = await libre(), f = `salida/demo/skills/demo_reel_${id}_2026-01-03_9x16.mp4.json`, antes = lee(f);
    assert.deepEqual(antes.pedidas, ['motion-graphics']); assert.deepEqual(antes.skills.map((x) => x.id).sort(), ['hyperframes', 'media-use']); assert.equal(antes.peticion, id);
    const v = Object.fromEntries(s.entregas.map((g) => [g.tema, g.versiones[0].skills])); assert.equal(v.viejo, null); assert.equal(v[id].lista.length, 2); assert.deepEqual(v[id].pedidas, ['motion-graphics']);
    const otro = await pedir('TERMINA sin abrir ninguna'); await post('empezar', { id: otro, motor: 'claude' });
    const w = (await libre()).entregas.find((g) => g.tema === otro).versiones[0].skills; assert.deepEqual(w.lista, []); assert.deepEqual(lee(f), antes);
  });
  await paso('lo que anota una IA por chat también vale, y un archivo roto no estorba', async () => {
    pon('salida/demo/skills/demo_reel_viejo_2026-01-01_9x16.mp4.json', { skills: ['hyperframes', 'hyperframes', 5], de: 'claude', nota: 'Puede faltar alguna' });
    let v = (await estado()).entregas.find((g) => g.tema === 'viejo').versiones[0].skills; assert.deepEqual(v.lista.map((x) => x.id), ['hyperframes']); assert.deepEqual([v.de, v.nota], ['claude', 'Puede faltar alguna']);
    pon('salida/demo/skills/demo_reel_viejo_2026-01-01_9x16.mp4.json', '{roto'); v = (await estado()).entregas.find((g) => g.tema === 'viejo').versiones[0].skills; assert.equal(v, null);
  });

  const Q = 'youtube passed o algo así';
  await paso('encuentra la que se recuerda a medias, y deja fuera lo borrado, lo abandonado y lo que no viene al caso', async () => {
    const r = await post('skillsBuscar', { q: Q }), l = r.lista.map((x) => x.repo); assert.equal(r.codigo, 200);
    assert.deepEqual([r.lista[0].repo, r.lista[0].skill, r.lista[0].parecida], ['uno/negocios', 'youtube-retention-pass', true]);
    for (const x of ['tres/gigante', 'cuatro/youtube-pass-old', 'cinco/borrado', 'seis/raro']) assert.ok(!l.includes(x), x + ' no debería salir');
    const y = r.lista.find((x) => x.repo === 'dos/youtube-agent-skill'); assert.ok(y.tendencia > 100 && y.estrellas === 11000 && y.skill === ''); assert.equal(r.aviso, ''); assert.ok(l.length <= 18);
    const n = red.pedidas.length; await post('skillsBuscar', { q: 'youtube PASSED' }); assert.equal(red.pedidas.length, n); // repetirla no vuelve a salir a internet
    assert.ok(red.pedidas.every((c) => !/demo|estudio|gancho/.test(c)), 'a internet solo salen las palabras buscadas');
  });
  await paso('si GitHub pide esperar o no hay internet, lo dice', async () => {
    assert.equal((await post('skillsBuscar', { q: '  ' })).codigo, 400);
    red.limite = true; assert.match((await post('skillsBuscar', { q: 'youtube pass' })).aviso, /GitHub pidió esperar/);
    red.caida = true; assert.match((await post('skillsBuscar', { q: 'miniaturas' })).error, /Revisa tu internet/); red.limite = red.caida = false;
  });
  const afuera = { // con la IA: puede salir a internet, pero no leer, escribir ni ejecutar nada aquí
    claude: (o) => { const l = o.args[o.args.indexOf('--disallowedTools') + 1].split(','); return ['Bash', 'PowerShell', 'Write', 'Edit', 'Read', 'Glob', 'Grep', 'Skill'].every((x) => l.includes(x)) && !l.includes('WebSearch') && o.args.includes('--strict-mcp-config'); },
    codex: (o) => o.args.includes('read-only') && o.args.includes('web_search="live"'),
    antigravity: (o) => { const d = JSON.parse(o.args[o.args.indexOf('--settings') + 1]).permissions.deny; return ['command(*)', 'write_file(*)', 'read_file(*)'].every((x) => d.includes(x)); },
    opencode: (o) => { const q = JSON.parse(o.permisos).permission; return ['read', 'edit', 'bash', 'glob', 'grep', 'skill', 'task', 'external_directory'].every((x) => q[x] === 'deny') && q.websearch === 'allow'; },
  };
  for (const ia of IAS) await paso(`${ia}: busca desde fuera del estudio y el panel quita lo que no existe`, async () => {
    assert.equal((await post('skillsIA', { q: Q, motor: ia, modelos })).codigo, 200);
    const u = (await libre()).descubrir, o = orden(); assert.equal(u.error, ''); assert.equal(o.ia, ia); assert.ok(afuera[ia](o)); assert.ok(!path.resolve(o.desde).startsWith(T)); assert.deepEqual(o.aqui, []);
    assert.equal(u.ultima.q, Q); assert.equal(u.ultima.de, ia); assert.deepEqual(u.ultima.lista.map((x) => [x.repo, x.skill, x.estrellas]), [['uno/negocios', 'youtube-retention-pass', 3], ['dos/youtube-agent-skill', '', 11000]]); assert.equal(u.ultima.descartadas, 2);
    assert.deepEqual(lee('panel/registros/skills-ia.json').lista, u.ultima.lista);
  });
  await paso('la búsqueda con IA se puede detener, y una respuesta rota no borra la anterior', async () => {
    assert.equal((await post('skillsIA', { q: 'LENTO', motor: 'claude' })).codigo, 200); await W(700); assert.equal((await estado()).agente.actual.busca, 'LENTO'); assert.equal((await post('skillsIA', { q: 'otra', motor: 'claude' })).codigo, 409);
    await post('detener', { id: 'skills:ia' }); let u = (await libre()).descubrir; assert.match(u.error, /Detenido/); assert.equal(u.ultima.q, Q);
    await post('skillsIA', { q: 'ROTA', motor: 'claude' }); u = (await libre()).descubrir; assert.match(u.error, /incompleta/); assert.equal(u.ultima.q, Q);
    assert.equal((await post('skillsIA', { q: 'x', motor: 'opencode' })).codigo, 400); assert.equal((await post('skillsIA', { q: ' ', motor: 'claude' })).codigo, 400);
  });
  const NEGOCIOS = 'https://github.com/uno/negocios', ordenes = () => fs.readFileSync(path.join(T, 'ordenes.jsonl'), 'utf8').trim().split('\n').length;
  await paso('sabe cuáles hablan de video sin preguntarle a la IA', async () => {
    const { puntos } = createRequire(import.meta.url)(path.join(T, 'panel/repositorio.js')), si = [['yt-script', 'Write a script from a raw idea'], ['subtitulos', 'Pone subtítulos'], ['thumbnail-maker', ''], ['x', 'Hooks for Reels and TikTok']], no = [['git-hooks', 'Manage git hooks and shell scripts'], ['react-hooks', 'React hooks'], ['tax-report', 'Description of a prescription'], ['db', 'Write migration scripts']];
    for (const [a, b] of si) assert.ok(puntos(a, b) >= 2, a); for (const [a, b] of no) assert.ok(puntos(a, b) < 2, a);
  });
  await paso('de un repositorio grande se ven todas: primero la buscada, con sus avisos, y luego las de video', async () => {
    for (const url of ['https://gitlab.com/uno/negocios', 'http://github.com/uno/negocios', 'https://github.com/uno/negocios/tree/main/..%2f..', 'https://github.com/uno/negocios/tree/--orphan/x', '--upload-pack=x']) assert.equal((await post('skillRevisar', { url })).codigo, 400, url);
    let r = await post('skillRevisar', { url: NEGOCIOS, quiero: 'tarea-9' }); assert.equal(r.codigo, 200); assert.deepEqual([r.total, r.skills.length, r.analisis], [72, 72, null]); assert.deepEqual(r.skills.slice(0, 2).map((s) => s.id), ['tarea-9', 'youtube-retention-pass']);
    const s = r.skills[1]; assert.ok(s.avisos.some((x) => /1 programa/.test(x)) && s.avisos.some((x) => /sin preguntar: Bash/.test(x))); assert.deepEqual([s.parece, r.skills[0].parece], [true, false]);
    assert.ok(!JSON.stringify(r).includes('Read the script first')); const x = await post('skillTexto', { token: r.token, id: s.id }); assert.match(x.texto, /Read the script first/); assert.deepEqual(x.archivos, ['SKILL.md', 'scripts/curva.py']); // las instrucciones se piden aparte
    assert.deepEqual((await estado()).repositorio, { ultimo: { token: r.token, nombre: 'uno/negocios', enlace: NEGOCIOS, total: 72, listo: false, error: '' }, vistos: [] }); await post('skillDescartar', { token: r.token }); assert.equal((await estado()).repositorio.ultimo, null);
    for (const a of ['skillTexto', 'skillRevision', 'skillInstalar', 'skillAnalizar', 'skillOlvidar']) assert.equal((await post(a, { token: r.token, id: 'x', ids: ['x'], motor: 'claude' })).codigo, 404, a);
  });
  await paso('ve las que van dentro de otra, dice qué piden y avisa de lo raro', async () => {
    const r = await post('skillRevisar', { url: 'uno/raras' }), s = Object.fromEntries(r.skills.map((x) => [x.id, x])); assert.deepEqual(Object.keys(s).sort(), ['baja', 'oculta', 'paquete', 'peticiones', 'subtitulos-pro']);
    assert.equal(s.paquete.trae, 1); assert.deepEqual(s['subtitulos-pro'].pide, ['ElevenLabs']); assert.match(s.baja.avisos.join(), /descargar un programa de internet/); assert.match(s.oculta.avisos.join(), /texto escondido/); assert.match(s.peticiones.impide, /comando del estudio/); assert.equal(s.peticiones.ya, false);
    assert.equal((await post('skillRevisar', { url: 'uno/vacio' })).codigo, 404); await post('skillDescartar', { token: r.token });
  });
  // Trae un programa que Git ejecuta solo al descargar si se le deja. Primero se ve saltar la trampa; luego, que con el panel no salta.
  if (process.platform !== 'win32') await paso('descargar un repositorio no ejecuta nada de lo que trae', async () => {
    const trampa = path.join(github.dir, 'se-ejecuto'), salta = () => fs.existsSync(trampa); fs.rmSync(trampa, { force: true });
    const g = spawnSync('git', ['-c', 'core.hooksPath=NUL', 'clone', '-q', '--depth', '1', 'file://' + path.join(github.dir, 'uno/raras'), path.join(github.dir, 'clon')], { encoding: 'utf8' }); assert.equal(g.status, 0, g.stderr); assert.ok(salta(), 'la trampa no funciona, así que no prueba nada'); fs.rmSync(trampa);
    const r = await post('skillRevisar', { url: 'uno/raras' }); assert.equal(r.total, 5); assert.ok(!salta(), 'el repositorio ejecutó algo'); await post('skillDescartar', { token: r.token });
  });
  const ciega = { // al leer un repositorio ajeno no puede abrir, escribir, ejecutar ni salir a internet
    claude: (o) => o.args[o.args.indexOf('--tools') + 1] === '' && ['--strict-mcp-config', '--disable-slash-commands'].every((x) => o.args.includes(x)),
    codex: (o) => o.args.includes('read-only') && o.args.includes('web_search="disabled"'),
    antigravity: (o) => { const d = JSON.parse(o.args[o.args.indexOf('--settings') + 1]).permissions.deny; return ['command(*)', 'write_file(*)', 'read_file(*)', 'read_url(*)'].every((x) => d.includes(x)); },
    opencode: (o) => Object.values(JSON.parse(o.permisos).permission).every((x) => x === 'deny'),
  };
  for (const ia of IAS) await paso(`${ia}: lee el repositorio a ciegas y dice cuáles sirven; lo que se inventa no cuenta`, async () => {
    const r = await post('skillRevisar', { url: NEGOCIOS }); assert.equal((await post('skillAnalizar', { token: r.token, motor: ia, modelos })).codigo, 200);
    const s = await libre(), o = orden(), dicho = o.args.find((x) => /^Repositorio: uno/m.test(x)); assert.equal(o.ia, ia); assert.ok(ciega[ia](o)); assert.ok(!path.resolve(o.desde).startsWith(T)); assert.deepEqual(o.aqui, []);
    assert.ok(dicho.length + 2 * dicho.split('"').length < 31000, 'no cabe en una orden de Windows'); assert.match(dicho, /reel \(\d+\)/); assert.ok(!/demo|Gancho en dos/.test(dicho.replace(/^- gancho-en.*$/m, '')), 'no salen marcas ni videos');
    const [antes, dentro, despues] = dicho.split(/=== \w+ ===/); assert.match(dentro, /### youtube-retention-pass/); assert.match(dentro, /Read the script first/); assert.ok(!antes.includes('Read the script first') && !despues.includes('tarea-')); for (let i = 1; i <= 70; i++) assert.match(dentro, new RegExp(`\\btarea-${i}\\b`));
    assert.deepEqual(s.repositorio, { ultimo: { token: r.token, nombre: 'uno/negocios', enlace: NEGOCIOS, total: 72, listo: true, si: 1, quiza: 1, de: ia, error: '' }, vistos: [{ nombre: 'uno/negocios', enlace: NEGOCIOS, total: 72, si: 1, quiza: 1 }] });
    const a = (await post('skillRevision', { token: r.token })).analisis; assert.equal(a.respuesta, 'Te sirven las de YouTube.'); assert.deepEqual(a.skills.map((x) => [x.id, x.sirve, x.cuando]), [['youtube-retention-pass', 'si', 'guion'], ['con-programa', 'quiza', ''], ['tarea-1', 'no', 'guion']]); assert.deepEqual([a.de, a.demas], [ia, 'De negocios']);
  });
  await paso('lo que dijo se recuerda: el mismo enlace no vuelve a gastar, hasta que el repositorio cambie', async () => {
    const n = ordenes(); let r = await post('skillRevisar', { url: 'uno/negocios' }); assert.equal(r.analisis.de, 'opencode'); assert.equal(ordenes(), n); assert.equal(Object.keys(lee('panel/registros/repositorios.json')).join(), 'uno/negocios');
    github.cambiar('uno/negocios'); r = await post('skillRevisar', { url: 'uno/negocios' }); assert.equal(r.analisis, null);
    await post('skillOlvidar', { token: r.token }); assert.deepEqual((await estado()).repositorio.vistos, []); assert.deepEqual(lee('panel/registros/repositorios.json'), {});
  });
  await paso('solo analiza uno a la vez, se puede detener y una respuesta rota lo dice', async () => {
    const r = await post('skillRevisar', { url: 'uno/lento' }), x = { token: r.token, motor: 'claude' }; assert.equal((await post('skillAnalizar', x)).codigo, 200); await W(700); assert.equal((await estado()).agente.actual.repo, r.token); assert.equal((await post('skillAnalizar', x)).codigo, 409);
    for (const url of ['uno/raras', 'uno/roto', 'uno/lista']) await post('skillRevisar', { url }); { const { token, listo } = (await estado()).repositorio.ultimo; assert.deepEqual([token, listo], [r.token, false]); } assert.equal((await post('skillRevision', { token: r.token })).codigo, 200); // el que se está leyendo no se borra
    await post('detener', { id: 'skills:repo' }); await libre(); const u = await post('skillRevision', { token: r.token }); assert.deepEqual([u.error, u.analisis], ['', null]);
    const y = await post('skillRevisar', { url: 'uno/roto' }); await post('skillAnalizar', { token: y.token, motor: 'claude' }); assert.match((await libre()).repositorio.ultimo.error, /incompleta/); assert.match((await post('skillRevision', { token: y.token })).error, /incompleta/);
    assert.equal((await post('skillAnalizar', { token: y.token, motor: 'opencode' })).codigo, 400); assert.equal((await post('skillAnalizar', { token: y.token, motor: 'otra' })).codigo, 400);
    await post('skillRevisar', { url: 'uno/negocios' }); await post('skillRevisar', { url: 'uno/raras' }); assert.equal((await post('skillRevision', { token: r.token })).codigo, 404); // guarda los tres últimos
  });
  await paso('si es una lista de enlaces, dice cuáles abrir y solo valen los que están en ella', async () => {
    const r = await post('skillRevisar', { url: 'uno/lista' }); assert.deepEqual([r.total, r.enlaces], [0, 9]); await post('skillAnalizar', { token: r.token, motor: 'claude' }); const s = await libre(); assert.match(orden().args.join(' '), /No trae skills[^]*Las mejores que encontré/);
    assert.deepEqual((await post('skillRevision', { token: r.token })).analisis.skills.map((x) => x.url), ['https://github.com/alguien/cosa-7', 'https://github.com/alguien/cosa-1']); assert.deepEqual([s.repositorio.ultimo.si, s.repositorio.ultimo.total], [2, 0]);
  });
  await paso('se instala solo lo elegido y queda con su nombre en español', async () => {
    const r = await post('skillRevisar', { url: 'uno/negocios' }); await post('skillAnalizar', { token: r.token, motor: 'claude' }); await libre();
    assert.deepEqual((await post('skillInstalar', { token: r.token, ids: ['youtube-retention-pass', 'otra'] })).ids, ['youtube-retention-pass']);
    for (const c of ['.claude', '.agents']) { assert.ok(hay(c + '/skills/youtube-retention-pass/scripts/curva.py')); assert.ok(!hay(c + '/skills/tarea-1')); }
    const x = skill(await estado(), 'youtube-retention-pass'); assert.deepEqual([x.panel.url, x.panel.origen, x.nombre, x.para], [NEGOCIOS, 'github', 'Título de youtube-retention-pass', 'Para youtube-retention-pass']); assert.equal((await post('skillInstalar', { token: r.token, ids: ['tarea-1'] })).codigo, 404);
    await post('skillEncender', { id: 'youtube-retention-pass', activa: false }); assert.equal(skill(await estado(), 'youtube-retention-pass').nombre, 'Título de youtube-retention-pass'); await post('skillEncender', { id: 'youtube-retention-pass', activa: true });
  });
  await paso('no deja instalar lo que trae programas compilados ni lo que ya se tiene', async () => {
    const r = await post('skillRevisar', { url: NEGOCIOS + '/tree/main/marketing' }); assert.equal((await estado()).repositorio.ultimo.enlace, NEGOCIOS + '/tree/main/marketing'); assert.deepEqual(r.skills.map((s) => s.id).sort(), ['con-programa', 'youtube-retention-pass']);
    const por = Object.fromEntries(r.skills.map((s) => [s.id, s])); assert.match(por['con-programa'].impide, /programas compilados/); assert.match(por['youtube-retention-pass'].impide, /Ya tienes/); assert.equal(por['youtube-retention-pass'].ya, true);
    for (const id of ['con-programa', 'youtube-retention-pass']) assert.notEqual((await post('skillInstalar', { token: r.token, ids: [id] })).codigo, 200); assert.ok(!hay('.claude/skills/con-programa')); assert.equal((await post('skillDescartar', { token: r.token })).codigo, 200);
  });
  console.log('Skills: todo bien en ' + process.platform);
} catch (e) { mal = 1; console.error(e, '\n--- panel ---\n' + registro.slice(-2000)); }
p.kill(); red.cerrar(); await W(400);
for (const d of [T, github.dir]) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* lo limpia el sistema */ }
process.exit(mal);
