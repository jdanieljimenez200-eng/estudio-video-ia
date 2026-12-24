// Cuánto queda de cada plan. Solo se usan consultas que no gastan: ningún modelo responde nada.
// Claude y Antigravity informan porcentajes, no un número de tokens.
const { spawn } = require('child_process');

const VIGENCIA = 5 * 60000, MINIMO = 20000, LIMITE = 25000;

function correr(cmd, args, env, cwd) {
  return new Promise((ok, mal) => {
    const h = spawn(cmd[0], [...cmd.slice(1), ...args], { env, cwd, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    let s = '';
    const t = setTimeout(() => { h.kill(); mal(new Error('tardó demasiado')); }, LIMITE);
    h.stdout.setEncoding('utf8').on('data', (d) => { s += d; });
    h.on('error', (e) => { clearTimeout(t); mal(e); });
    h.on('close', () => { clearTimeout(t); ok(s); });
  });
}

// "Dec 22, 5:50pm (America/Mexico_City)" → fecha. Claude la da en la hora de esta PC y sin año.
function reinicio(txt, hoy = new Date()) {
  const m = /([A-Z][a-z]{2}) (\d{1,2})(?:,? (?:at )?(\d{1,2})(?::(\d{2}))?\s*(am|pm))?/.exec(txt || '');
  const suelta = !m && /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/.exec(txt || '');
  const hora = (h, ap) => (Number(h) % 12) + (ap === 'pm' ? 12 : 0);
  let d;
  if (m) {
    d = new Date(`${m[1]} ${m[2]}, ${hoy.getFullYear()}`);
    if (m[3]) d.setHours(hora(m[3], m[5]), Number(m[4] || 0));
    if (hoy - d > 30 * 864e5) d.setFullYear(d.getFullYear() + 1);
  } else if (suelta) {
    d = new Date(hoy);
    d.setHours(hora(suelta[1], suelta[3]), Number(suelta[2] || 0), 0, 0);
    if (d < hoy) d.setDate(d.getDate() + 1);
  }
  return d && !isNaN(d) ? d.getTime() : null;
}

function leerClaude(s) {
  const txt = String(JSON.parse(s).result || '');
  return [...txt.matchAll(/^Current (session|week)(?: \(([^)]*)\))?: (\d+(?:\.\d+)?)% used(.*)$/gm)].map(([, tipo, modelo, usado, resto]) => ({
    nombre: tipo === 'session' ? 'Cada 5 horas' : /^all/i.test(modelo || 'all') ? 'Semanal' : 'Semanal · ' + modelo,
    queda: Math.max(0, 100 - Number(usado)), reinicia: reinicio(/resets (.*)$/.exec(resto)?.[1]), corto: tipo === 'session',
  }));
}

function leerAntigravity(s) {
  const grupos = JSON.parse(s).command.data.groups;
  return grupos.flatMap((g) => g.buckets.filter((b) => typeof b.remaining_fraction === 'number').map((b) => ({
    nombre: b.window === '5h' ? 'Cada 5 horas' : 'Semanal', grupo: g.name.replace(/ models$/i, '').replace(/ and /, ' y '),
    queda: Math.round(b.remaining_fraction * 100), reinicia: b.reset_time ? Date.parse(b.reset_time) : null, corto: b.window === '5h',
  }))).sort((a, b) => (a.grupo === b.grupo ? b.corto - a.corto : 0));
}

const CONSULTAS = {
  claude: [['-p', '/usage', '--output-format', 'json'], leerClaude],
  antigravity: [['usage', '--json'], leerAntigravity],
};

// programa(id) → [ejecutable, …] o null. cwd: una carpeta vacía, para no cargar los ajustes del estudio.
module.exports = ({ programa, entorno, cwd }) => {
  const datos = {};
  async function medir(id) {
    const d = datos[id] ||= { visto: 0, limites: [], error: '' };
    if (d.midiendo) return d.midiendo;
    const cmd = programa(id);
    if (!cmd) return;
    const [args, leer] = CONSULTAS[id];
    d.midiendo = correr(cmd, args, entorno(), cwd).then((s) => {
      const l = leer(s);
      if (!l.length) throw new Error('respuesta sin datos');
      Object.assign(d, { limites: l, visto: Date.now(), error: '' });
    }).catch((e) => { d.error = 'No se pudo consultar ahora.'; console.error('Consumo de ' + id + ':', e.message); }).finally(() => { d.intento = Date.now(); d.midiendo = null; });
    return d.midiendo;
  }
  return async function consumo(yaMismo) {
    await Promise.all(Object.keys(CONSULTAS).map((id) => {
      const d = datos[id];
      return !d || Date.now() - (d.intento || 0) > (yaMismo ? MINIMO : VIGENCIA) ? medir(id) : d.midiendo;
    }));
    return Object.fromEntries(Object.entries(datos).map(([id, d]) => [id, { visto: d.visto, limites: d.limites, error: d.error }]));
  };
};
Object.assign(module.exports, { leerClaude, leerAntigravity, reinicio });
