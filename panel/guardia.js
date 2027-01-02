// El candado de Muse. Las demás IAs traen cómo bloquear carpetas (MOTORES, en servidor.js); Muse Code no, pero antes de usar cada herramienta
// ejecuta lo que diga .muse/hooks.json. El panel lo escribe al lanzarlo, lo quita al terminar, y aquí se decide si puede. El pedido llega en
// JSON por la entrada: salir con 2 y un motivo lo bloquea; salir con 0 lo deja pasar.
//   node panel/guardia.js trabaja|lee [skills que no debe abrir, separadas por comas]     antes de usar una herramienta
//   node panel/guardia.js apunta                                                          después: anota qué skills abrió
// Muse sigue adelante si este programa falla, así que deja escrito cada pedido que revisa: si falta, el panel detiene el trabajo.
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..'), CARPETA = path.join(__dirname, 'cache', 'muse'), AVISOS = path.join(RAIZ, '.muse', 'hooks.json');
const REVISADO = path.join(CARPETA, 'revisado.json'), USADAS = path.join(CARPETA, 'usadas.jsonl'), ENCARGO = path.join(CARPETA, 'encargo.txt');
const INTOCABLES = ['entrada', 'material-externo'];
const LEE = /^(read|view|grep|glob|list|find|search)/i, ESCRIBE = /write|edit|patch|replace|create|delete|move|rename/i, TERMINAL = /^(bash|powershell|shell)$/i;
const plano = (t) => String(t || '').replace(/\\+/g, '/');
// Qué archivos toca un pedido. El contenido que escribe no cuenta: puede mencionar cualquier carpeta.
const rutasDe = (q) => Object.entries(q || {}).filter(([k, v]) => typeof v === 'string' && /path|file|dir|target|dest/i.test(k)).map(([, v]) => v);

// ¿Una orden de terminal borra, mueve o escribe dentro de una carpeta intocable? Leerla, o sacar una copia a otro lado, está bien.
const DENTRO = `["']?(?:[^\\s"'|;&<>]*/)?(?:${INTOCABLES.join('|')})(?:/|["'\\s]|$)`;
const SUCIAS = [
  `(?:^|\\s)(?:cd|pushd|(?:set|push)-location|rm|rmdir|rd|del|erase|mv|move|ren|touch|truncate|tee|chmod|mkdir|(?:sed|perl)\\s+-\\S*i\\S*|(?:remove|move|rename|new)-item|(?:set|add|clear)-content|out-file)\\s(?:[^|;&]*\\s)?${DENTRO}`,
  `>\\s*${DENTRO}`,
  `(?:^|\\s)(?:cp|copy|copy-item|xcopy|robocopy|ffmpeg|install)\\s[^|;&]*\\s(?<!\\s-i\\s+)${DENTRO}[^\\s|;&]*["']?\\s*$`,
].map((x) => new RegExp(x, 'i'));
const ensucia = (orden) => plano(orden).split(/\n|;|&&|\|\|?/).some((x) => SUCIAS.some((re) => re.test(x)));

// Devuelve el motivo para negarlo, o '' si puede.
function niega(modo, sin, { tool_name, tool_input, cwd }) {
  const nombre = String(tool_name || ''), q = tool_input || {}, terminal = TERMINAL.test(nombre), rutas = rutasDe(q);
  const donde = terminal ? [q.command] : rutas.length ? rutas : Object.values(q).filter((v) => typeof v === 'string' && v.length < 1000), todo = plano(donde.join('\n'));
  if (/(^|[\s"'=/])\.navegador(\/|["'\s]|$)/m.test(todo)) return 'La carpeta .navegador guarda la sesión y las claves del usuario. Nadie la abre.';
  if (modo === 'lee' && (!LEE.test(nombre) || /web/i.test(nombre))) return 'En este encargo solo puedes leer archivos del estudio y contestar.';
  // Un video gasta dinero o cupo del usuario: lo pide el panel, con el máximo que él haya puesto.
  if (/video/i.test(nombre)) return 'Los clips los hace el panel, con permiso del usuario. Descríbelos en «externos», como dice la sección 4 de peticiones.md.';
  const skill = sin.find((x) => new RegExp(`\\.(claude|agents)/skills/${x}(/|["'\\s]|$)`, 'im').test(todo) || (/skill/i.test(nombre) && Object.values(q).some((v) => String(v).trim().replace(/^\//, '') === x)));
  if (skill) return `El usuario no quiere que uses la skill ${skill} en este video.`;
  const suya = (r) => INTOCABLES.includes(plano(path.relative(RAIZ, path.resolve(cwd || RAIZ, r))).split('/')[0].toLowerCase());
  return (terminal ? ensucia(q.command) : ESCRIBE.test(nombre) && donde.some(suya)) ? 'entrada/ y material-externo/ son de solo lectura. Trabaja desde la carpeta del estudio y escribe en proyectos/ o en borradores/.' : '';
}

// Lo que el usuario tenga en ese archivo por su cuenta se respeta: solo se pone y se quita lo nuestro.
function avisos(nuestros) {
  let d = {}; try { d = JSON.parse(fs.readFileSync(AVISOS, 'utf8')) || {}; } catch { /* todavía no existe */ }
  const h = Object.fromEntries(Object.entries(d.hooks || {}).map(([k, l]) => [k, Array.isArray(l) ? l.filter((g) => !/guardia\.js/.test(JSON.stringify(g))) : l]).filter(([, l]) => !Array.isArray(l) || l.length));
  for (const [k, g] of Object.entries(nuestros)) h[k] = [...(h[k] || []), g];
  if (!Object.keys(h).length && Object.keys(d).every((k) => k === 'hooks')) return fs.rmSync(AVISOS, { force: true });
  fs.mkdirSync(path.dirname(AVISOS), { recursive: true });
  fs.writeFileSync(AVISOS, JSON.stringify({ ...d, hooks: h }, null, 2));
}
// Deja listo el candado y el encargo por escrito; devuelve el archivo del encargo.
function pon(modo, pide, sin = []) {
  const grupo = (orden, mas) => ({ hooks: [{ type: 'command', command: `node "${plano(__filename)}" ${orden}`.trim(), timeout: 20, ...mas }] });
  fs.mkdirSync(CARPETA, { recursive: true });
  for (const f of [REVISADO, USADAS]) fs.rmSync(f, { force: true });
  fs.writeFileSync(ENCARGO, pide);
  avisos({ PreToolUse: grupo(`${modo} ${sin.join(',')}`), PostToolUse: grupo('apunta', { async: true }) });
  return ENCARGO;
}
const quita = () => { try { avisos({}); } catch (e) { console.error('No pude quitar el candado de Muse:', e.message); } };
// El último pedido que pasó por aquí, o null si ninguno.
const revisado = () => { try { return JSON.parse(fs.readFileSync(REVISADO, 'utf8')); } catch { return fs.existsSync(REVISADO) ? {} : null; } };
const usadas = () => { try { return fs.readFileSync(USADAS, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };

module.exports = { niega, pon, quita, revisado, usadas };
if (require.main === module) {
  const [modo, sin = ''] = process.argv.slice(2);
  let d = null; try { d = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { /* sin pedido no se puede decidir */ }
  const { tool_name, tool_input: q } = d || {}, corto = { tool_name, tool_input: { command: q?.command, path: rutasDe(q)[0], skill: q?.skill || q?.name } };
  if (modo === 'apunta') { if (/skill/i.test(tool_name || '') || /skills[\\/]/.test(JSON.stringify(corto))) fs.appendFileSync(USADAS, JSON.stringify(corto) + '\n'); } else {
    let no = 'No pude revisar esta acción.';
    try { fs.writeFileSync(REVISADO, JSON.stringify(corto)); if (d) no = niega(modo, sin.split(',').filter(Boolean), d); } catch { /* lo que no se entiende se niega */ }
    if (no) { process.stderr.write(no + '\n'); process.exitCode = 2; }
  }
}
