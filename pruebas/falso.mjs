// Agente simulado: responde con el formato de cada IA, sin internet y sin gastar. Lo usan pruebas/panel.mjs y pruebas/skills.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const a = process.argv.slice(2), todo = a.join(' '), AQUI = path.dirname(fileURLToPath(import.meta.url));
if (a[0] === 'navegador') { await ventanaDeGoogle(); process.exit(); }
if (a[0] === 'models') { console.log('demo/modelo-uno\nollama/local:7b\nesto no es un modelo'); process.exit(); }
if (a[0] === 'usage' || a.includes('/usage')) process.exit();
const ia = a[0] === 'run' ? 'opencode' : a[0] === 'exec' ? 'codex' : a.includes('--settings') ? 'antigravity' : 'claude';
const busca = todo.includes('"encontradas":'), repo = todo.includes('"demas":'); // buscar skills y leer un repositorio: trabaja desde una carpeta vacía
fs.appendFileSync(path.join(AQUI, 'ordenes.jsonl'), JSON.stringify({ ia, args: a, permisos: process.env.OPENCODE_CONFIG_CONTENT || '', desde: process.cwd(), aqui: busca || repo ? fs.readdirSync('.') : null }) + '\n');
const dice = (o) => console.log(JSON.stringify(o));
const fin = (t) => ({
  claude: () => dice({ type: 'result', is_error: false, result: t }),
  antigravity: () => dice({ event: 'result', result: { status: 'SUCCESS', response: t } }),
  codex: () => { dice({ item: { type: 'agent_message', text: t } }); dice({ type: 'turn.completed' }); },
  opencode: () => { dice({ type: 'text', part: { text: t } }); dice({ type: 'step_finish', part: { reason: 'stop' } }); },
})[ia]();
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// Lo que cada IA cuenta cuando abre skills: dos de verdad, una bloqueada y una que solo aparece en un listado.
function abreSkills() {
  const f = (id, x) => `.claude/skills/${id}/${x}`, si = [[f('hyperframes', 'SKILL.md')], [f('media-use', 'SKILL.md')], [f('media-use', 'sonidos/golpe.wav')]], no = f('embedded-captions', 'SKILL.md'), mira = 'ls ' + f('figma', 'SKILL.md');
  if (ia === 'claude') {
    const usa = (id, name, input, is_error) => { dice({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } }); dice({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error, content: 'x' }] } }); };
    usa('1', 'Skill', { skill: 'hyperframes' }); usa('2', 'Read', { file_path: path.resolve(si[1][0]) }); usa('3', 'Bash', { command: 'ffmpeg -i ' + si[2][0] + ' a.wav' }); usa('4', 'Skill', { skill: 'embedded-captions' }, true); usa('5', 'Bash', { command: mira }); usa('6', 'Skill', { skill: 'peticiones' });
  } else if (ia === 'codex') for (const [command, exit_code] of [...si.map(([x]) => ['cat ' + x, 0]), ['cat ' + no, 1], [mira, 0]]) dice({ type: 'item.completed', item: { type: 'command_execution', command, exit_code, status: 'completed' } });
  else if (ia === 'antigravity') { for (const [AbsolutePath, state] of [...si.map(([x]) => [path.resolve(x), 'DONE']), [path.resolve(no), 'ERROR']]) dice({ step_update: { step_type: 'tool', state, tool_name: 'view_file', tool_info: { parameters: { AbsolutePath } } } }); dice({ step_update: { step_type: 'tool', state: 'DONE', tool_name: 'run_command', tool_info: { parameters: { CommandLine: mira } } } }); }
  else { dice({ type: 'tool_use', part: { tool: 'skill', state: { status: 'completed', input: { name: 'hyperframes' } } } }); for (const [filePath, status] of [[si[1][0], 'completed'], [si[2][0], 'completed'], [no, 'error']]) dice({ type: 'tool_use', part: { tool: 'read', state: { status, input: { filePath } } } }); }
}
await espera(busca || repo ? 150 : 400);
if (repo) { // dice que sirven las de YouTube, duda de la primera que no lo es y, de paso, se inventa cosas
  const nombre = /^Repositorio: (\S+)\. /m.exec(todo)[1], dentro = todo.split(/=== \w+ ===/)[1], ids = [...dentro.matchAll(/^### (\S+)/gm)].map((m) => m[1]), enlaces = [...dentro.matchAll(/^- ([\w.-]+\/\S+): /gm)].map((m) => m[1]);
  if (/lento/.test(nombre)) await espera(60000);
  const s = (id, sirve, mas) => ({ id, sirve, titulo: 'Título de ' + id, para: 'Para ' + id, porque: 'Porque sí', cuando: 'guion', ...mas }), yt = ids.filter((x) => /youtube/.test(x)), otras = ids.filter((x) => !/youtube/.test(x));
  const skills = ids.length ? [...otras.slice(1, 2).map((x) => s(x, 'no')), ...otras.slice(0, 1).map((x) => s(x, 'quizá', { cuando: 'nunca' })), ...yt.map((x) => s(x, 'sí', { id: x.toUpperCase() })), ...yt.map((x) => s(x, 'no')), s('inventada', 'si'), ...otras.slice(2, 3).map((x) => s(x, 'tal vez')), null] : [...enlaces.slice(0, 2).map((x) => s(x, 'si')), s('nadie/inventado', 'si')];
  fin(/roto/.test(nombre) ? 'No pude, lo siento' : 'Aquí va:\n```json\n' + JSON.stringify({ respuesta: 'Te sirven las de YouTube.', skills, demas: 'De negocios' }) + '\n```');
} else if (busca) {
  if (/"busca":"LENTO/.test(todo)) await espera(60000);
  const r = (repo, skill = '') => ({ repo, skill, titulo: 'Título', para: 'Para algo', porque: 'Por algo' });
  fin(/"busca":"ROTA/.test(todo) ? 'No pude, lo siento' : 'Aquí va:\n```json\n' + JSON.stringify({ respuesta: 'Creo que es la primera.', skills: [r('uno/negocios', 'youtube-retention-pass'), r('https://github.com/dos/youtube-agent-skill'), r('uno/negocios', 'youtube-retention-pass'), r('nadie/inventado'), r('cuatro/youtube-pass-old'), r('../../raro')] }) + '\n```');
} else if (/copys\.md/.test(todo)) {
  const e = JSON.parse(fs.readFileSync(/encargo: (\S+)/.exec(todo)[1], 'utf8'));
  const o = { enfoque: 'Pregunta', titulo: 'Título', texto: 'Texto de prueba', hashtags: ['#a', 'A', '#b', '#c', '#d', '#e', '#f', '#g'] };
  fin('```json\n' + JSON.stringify({ redes: Object.fromEntries(e.redes.map((r) => [r, [o, o]])), aviso: '' }) + '\n```');
} else {
  const id = /petici(?:ones|ón) ([\w-]+)/.exec(todo)[1], f = `peticiones/${id}.json`, p = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (/LENTO/.test(p.idea)) await espera(60000);
  if (/LIMITE/.test(p.idea) && !p.notas.some((n) => n.de === 'panel')) { dice({ type: 'result', is_error: true, result: "You've hit your 5-hour limit · resets 2:30pm (America/Mexico_City) · out of usage credits" }); process.exit(1); }
  if (/FALLA/.test(p.idea) && ia === 'opencode') { dice({ type: 'error', error: { name: 'ProviderError', data: { message: 'Sin saldo en el proveedor' } } }); process.exit(1); }
  if (/TOCA/.test(p.idea)) fs.writeFileSync('entrada/demo/crudo.txt', 'cambiado');
  if (/SKILLS/.test(p.idea)) abreSkills();
  // Corregir el clip que Flow rechazó: bien, cambiando una frase (CAMBIA), sin acertar (TERCO) o sin terminar (TRUENA).
  if (/fase=arreglo/.test(todo)) {
    const x = p.externos.find((y) => !y.archivo && /RECHAZO/.test(y.prompt));
    x.prompt = /TERCO/.test(p.idea) ? x.prompt + ' otra vez' : x.prompt.replace(' RECHAZO', /CAMBIA/.test(p.idea) ? ' says "Adiós"' : ''); x.imagenes = [];
    p.estado = 'en-proceso'; p.propuesta = 'prueba'; p.notas.push({ de: ia, fecha: '2026-01-01T10:00', texto: `Corregí «${x.titulo}»` });
    fs.writeFileSync(f, JSON.stringify(p)); if (/TRUENA/.test(p.idea)) process.exit(1);
    fin('ok'); process.exit();
  }
  p.estado = /OLVIDA/.test(p.idea) ? 'en-proceso' : 'por-aprobar';
  p.propuesta = p.fase === 'guion' ? 'guion' : 'prueba';
  p.sugerencias = ['Aprobado. Haz el final', 'cambios: todo', 7, `Idea de ${ia}`, 'x'.repeat(300), 'Tres', 'Cuatro'];
  // Voz y clips: los pide con el guion (CLIPS), solo la voz al construir (SOLOVOZ) o vuelve a pedir uno que salió mal (REPITE).
  const voz = { herramienta: 'Google AI Studio', titulo: 'Voz del video', prompt: 'Hola a todos', indicaciones: 'Voz Puck, cercana', archivo: '' };
  const malo = /RECHAZO|FRENO/.exec(p.idea)?.[0];
  if (/CLIPS/.test(p.idea) && p.fase === 'guion') p.externos = [voz, ...['Uno', 'Dos', ...(malo === 'FRENO' ? ['Tres'] : [])].map((titulo, i) => ({ herramienta: 'Google Flow', titulo, prompt: 'a dog says "Hola"' + (malo && i === 1 ? ' ' + malo + (/TARDA|PACIENCIA/.test(p.idea) ? ' ' + /TARDA|PACIENCIA/.exec(p.idea)[0] : '') : ''), formato: '9:16', duracion: '8 s', archivo: '', imagenes: i ? [{ de: 2, segundo: 5 }, { ruta: 'entrada/otra/x.png' }] : [] }))];
  if (/SOLOVOZ/.test(p.idea) && p.fase === 'diseno' && !p.externos.length) { p.externos = [voz]; p.estado = 'falta-material'; }
  if (/REPITE/.test(p.idea) && p.fase === 'diseno' && !p.notas.some((n) => /repetir/.test(n.texto))) { p.externos[1].archivo = ''; p.estado = 'falta-material'; p.notas.push({ de: ia, fecha: '2026-01-01T10:00', texto: 'Hay que repetir uno' }); }
  if (/TERCO/.test(p.idea) && p.fase === 'guion' && p.google) p.estado = 'falta-material'; // deja el clip rechazado como estaba
  if (/TERMINA/.test(p.idea)) { p.resultado = `salida/demo/2026-01/demo_reel_${id}_2026-01-03_9x16.mp4`; fs.mkdirSync(path.dirname(p.resultado), { recursive: true }); fs.writeFileSync(p.resultado, 'x'); p.estado = 'lista'; }
  p.notas.push({ de: ia, fecha: '2026-01-01T10:00', texto: `Hecho por ${ia} en ${p.fase}` });
  fs.writeFileSync(f, JSON.stringify(p));
  fin('ok');
}

// La ventana de Google, simulada: cada clip cuesta 10 créditos. `gastado` es siempre el total del encargo.
async function ventanaDeGoogle() {
  const di = (o) => console.log(JSON.stringify(o)), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  if (a[1] === 'entrar') {
    di({ paso: 'Inicia sesión en Google', atencion: true }); await pausa(700);
    fs.mkdirSync('.navegador', { recursive: true }); fs.writeFileSync('.navegador/estudio.json', JSON.stringify({ sesion: 'si', saldo: 100, precios: [{ nombre: 'Bueno', costo: 24 }, { nombre: 'Lite', costo: 10 }] }));
    return di({ listo: true });
  }
  const anota = (x) => { const g = '.navegador/estudio.json'; fs.writeFileSync(g, JSON.stringify({ ...JSON.parse(fs.readFileSync(g, 'utf8')), ...x })); };
  const E = JSON.parse(fs.readFileSync(a[2], 'utf8')); let queda = E.tope + (E.debe?.creditos || 0), debe = null, alto = null;
  fs.appendFileSync('encargos.jsonl', JSON.stringify(E) + '\n');
  // PACIENCIA: Google avisa una vez; el programa deja pasar un rato antes de volver a probar y entonces ya sale bien.
  const con = E.cosas.some((c) => /PACIENCIA/.test(c.texto)), { paciencia = 0 } = con ? JSON.parse(fs.readFileSync('.navegador/estudio.json', 'utf8')) : {};
  if (con && paciencia > Date.now()) { di({ espera: paciencia }); return di({ listo: true }); }
  di({ proyecto: 'https://flow.google.com/project/demo', saldo: 100, gastado: E.tope - queda });
  for (const c of E.cosas) {
    di({ paso: c.titulo + ': 35 %', indice: c.indice }); await pausa(/LENTO/.test(c.texto) ? 60000 : 150);
    const cuesta = c.tipo === 'clip' ? 10 : 0, f = path.join(E.carpeta, c.nombre + (cuesta ? '.mp4' : '.wav'));
    if (alto) { di({ fallo: c.indice, ...alto }); continue; }
    if (/FRENO/.test(c.texto) && !(con && paciencia)) { if (con) anota({ paciencia: Date.now() + 4000 }); di({ fallo: c.indice, motivo: 'Flow no pudo hacerlo: Detectamos actividad inusual.', freno: true, gastado: E.tope - queda }); anota({ freno: Date.now() }); alto = { motivo: 'No lo pedí: Google ya había pedido parar.', freno: true }; continue; }
    if (/RECHAZO/.test(c.texto)) { if (/TARDA/.test(c.texto)) { queda -= 10; debe = { creditos: 10, saldo: 80 }; } di({ fallo: c.indice, motivo: 'Flow no pudo hacerlo: va contra sus políticas', rechazo: true, gastado: E.tope - queda }); continue; }
    if (cuesta > queda) { di({ fallo: c.indice, motivo: `Cada clip cuesta 10 créditos y de los que autorizaste quedan ${queda}.`, gastado: E.tope - queda }); continue; }
    queda -= cuesta; fs.writeFileSync(f, 'archivo de ' + c.titulo); if (cuesta) anota({ freno: 0 }); di({ hecho: c.indice, archivo: f, modelo: 'Lite', gastado: E.tope - queda });
  }
  di({ saldo: 100 - (E.tope - queda), gastado: E.tope - queda, debe }); di({ listo: true });
}
