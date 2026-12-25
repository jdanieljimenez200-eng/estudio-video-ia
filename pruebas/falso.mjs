// Agente simulado: responde con el formato de cada IA, sin internet y sin gastar. Lo usa pruebas/panel.mjs.
import fs from 'node:fs';
const a = process.argv.slice(2), todo = a.join(' ');
if (a[0] === 'models') { console.log('demo/modelo-uno\nollama/local:7b\nesto no es un modelo'); process.exit(); }
if (a[0] === 'usage' || a.includes('/usage')) process.exit();
const ia = a[0] === 'run' ? 'opencode' : a[0] === 'exec' ? 'codex' : a.includes('--settings') ? 'antigravity' : 'claude';
fs.appendFileSync('ordenes.jsonl', JSON.stringify({ ia, args: a, permisos: process.env.OPENCODE_CONFIG_CONTENT || '' }) + '\n');
const dice = (o) => console.log(JSON.stringify(o));
const fin = (t) => ({
  claude: () => dice({ type: 'result', is_error: false, result: t }),
  antigravity: () => dice({ event: 'result', result: { status: 'SUCCESS', response: t } }),
  codex: () => { dice({ item: { type: 'agent_message', text: t } }); dice({ type: 'turn.completed' }); },
  opencode: () => { dice({ type: 'text', part: { text: t } }); dice({ type: 'step_finish', part: { reason: 'stop' } }); },
})[ia]();
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
await espera(400);
if (/copys\.md/.test(todo)) {
  const e = JSON.parse(fs.readFileSync(/encargo: (\S+)/.exec(todo)[1], 'utf8'));
  const o = { enfoque: 'Pregunta', titulo: 'Título', texto: 'Texto de prueba', hashtags: ['#a', 'A', '#b', '#c', '#d', '#e', '#f', '#g'] };
  fin('```json\n' + JSON.stringify({ redes: Object.fromEntries(e.redes.map((r) => [r, [o, o]])), aviso: '' }) + '\n```');
} else {
  const id = /petici(?:ones|ón) ([\w-]+)/.exec(todo)[1], f = `peticiones/${id}.json`, p = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (/LENTO/.test(p.idea)) await espera(60000);
  if (/FALLA/.test(p.idea) && ia === 'opencode') { dice({ type: 'error', error: { name: 'ProviderError', data: { message: 'Sin saldo en el proveedor' } } }); process.exit(1); }
  if (/TOCA/.test(p.idea)) fs.writeFileSync('entrada/demo/crudo.txt', 'cambiado');
  p.estado = /OLVIDA/.test(p.idea) ? 'en-proceso' : 'por-aprobar';
  p.propuesta = p.fase === 'guion' ? 'guion' : 'prueba';
  p.sugerencias = ['Aprobado. Haz el final', 'cambios: todo', 7, `Idea de ${ia}`, 'x'.repeat(300), 'Tres', 'Cuatro'];
  p.notas.push({ de: ia, fecha: '2026-01-01T10:00', texto: `Hecho por ${ia} en ${p.fase}` });
  fs.writeFileSync(f, JSON.stringify(p));
  fin('ok');
}
