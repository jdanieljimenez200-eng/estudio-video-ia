// Modelos que se pueden elegir. El nivel (1 a 4) ordena los modelos de una misma IA y mueve la escena de muestra:
// orienta, no es una medición. "ritmo" y "gasto" salen de lo que publica cada proveedor, comparado dentro de su IA.
const fs = require('fs');
const { spawn } = require('child_process');

const CATALOGO = {
  claude: [
    { id: 'haiku', nombre: 'Haiku 5.5', nivel: 1, ritmo: 'El más rápido', gasto: 'Gasta muy poco', para: 'Cambios pequeños y tareas sencillas', espera: 'Ideas correctas y diseño básico. Revisa bien los detalles.' },
    { id: 'sonnet', nombre: 'Sonnet 5.6', nivel: 2, ritmo: 'Rápido', gasto: 'Gasta la mitad que Opus', para: 'Videos con plantilla y ediciones', espera: 'Diseño limpio y ordenado, con movimiento suave.' },
    { id: 'opus', nombre: 'Opus 5.6', nivel: 3, ritmo: 'Velocidad media', gasto: 'Gasto medio', para: 'Guiones, revisión y videos completos', espera: 'Escenas con luz, ritmo y transiciones cuidadas.', sugerido: true },
    { id: 'fable', nombre: 'Fable 5.2', nivel: 4, ritmo: 'Velocidad media', gasto: 'Gasta el doble que Opus', para: 'Videos largos o muy exigentes', espera: 'El acabado más trabajado y consistente de principio a fin.' },
  ],
  antigravity: [
    { id: 'gemini-4-hydrogen-medium', nombre: 'Gemini Hydrogen', nivel: 2, ritmo: 'El más rápido', gasto: 'Gasta menos', grupo: 'Gemini', para: 'Cambios rápidos y pruebas', espera: 'Diseño limpio y movimiento suave, sin mucho detalle.' },
    { id: 'gemini-4-neon-medium', nombre: 'Gemini Neon', nivel: 3, ritmo: 'Velocidad media', gasto: 'Gasto medio', grupo: 'Gemini', para: 'Diseñar un video normal', espera: 'Escenas con luz, ritmo y transiciones cuidadas.', sugerido: true },
    { id: 'gemini-4-carbon-high', nombre: 'Gemini Carbon', nivel: 4, ritmo: 'Lento', gasto: 'Gasta más', grupo: 'Gemini', para: 'Videos complejos', espera: 'El acabado más trabajado de los Gemini.' },
    { id: 'claude-sonnet-5-5-medium', nombre: 'Claude Sonnet 5.5', nivel: 2, ritmo: 'Rápido', gasto: 'Usa otro cupo de tu plan', grupo: 'Claude y GPT', para: 'Seguir cuando se acaba Gemini', espera: 'Diseño limpio y ordenado, con movimiento suave.' },
    { id: 'claude-opus-5-5-medium', nombre: 'Claude Opus 5.5', nivel: 3, ritmo: 'Velocidad media', gasto: 'Usa otro cupo de tu plan', grupo: 'Claude y GPT', para: 'Videos completos cuando se acaba Gemini', espera: 'Escenas con luz, ritmo y transiciones cuidadas.' },
  ],
  codex: [],
  opencode: [], // sale de lo que el usuario tenga conectado en OpenCode
  muse: [
    { id: 'muse-ember-1.1', nombre: 'Muse Ember', nivel: 1, ritmo: 'El más ligero', gasto: 'Gasta muy poco', para: 'Copys y cambios pequeños', espera: 'Ideas correctas y diseño básico. Revisa bien los detalles.' },
    { id: 'muse-spark-1.3', nombre: 'Muse Spark', nivel: 3, ritmo: 'Equilibrado', gasto: 'Gasto medio', para: 'Guiones y videos normales', espera: 'Escenas ordenadas, con ritmo y transiciones cuidadas.', sugerido: true },
    { id: 'muse-wonder-1.0', nombre: 'Muse Wonder', nivel: 4, ritmo: 'El más capaz', gasto: 'Gasta unas 4 veces más que Spark', para: 'Videos largos o muy exigentes', espera: 'El acabado más trabajado de los Muse.' },
  ],
};

// Lo que responde Claude cuando la cuenta no puede usar un modelo. El límite normal del plan no cuenta: ese afecta a todos.
// Quedarse sin plan no es culpa del modelo: eso se arregla esperando (servidor.js).
const porque = (texto) => (/hit your [^·]*limit/i.test(texto) ? '' : /out of usage credits/i.test(texto) ? 'creditos' : /issue with the selected model|may not have access to it/i.test(texto) ? 'plan' : '');
const AVISO = { creditos: 'Sin créditos extra', plan: 'No incluido en tu plan' };
const RELEVO = ['opus', 'sonnet'];

const LOCALES = /^(ollama|lmstudio|lm-studio|llama|llamacpp|llama\.cpp|vllm|local)/i;
function fichaOC(id) {
  const [prov, ...r] = id.split('/'), corto = r.join('/'), local = LOCALES.test(prov), gratis = prov === 'opencode' && /-free$/.test(corto);
  return { id, nombre: corto, grupo: prov, nivel: 0, ritmo: local ? 'Según tu computadora' : prov, gasto: local ? 'Gratis, en tu equipo' : gratis ? 'Gratis; pueden guardar lo que envíes' : prov === 'opencode' ? 'Revisa su precio en opencode.ai' : 'Según tu cuenta', para: '', espera: 'Depende del modelo. Pruébalo primero con un video corto.' };
}

module.exports = ({ programa, entorno, cwd, archivo }) => {
  let vetados = {};
  try { vetados = JSON.parse(fs.readFileSync(archivo, 'utf8')) || {}; } catch { /* todavía no hay ninguno */ }
  const anotar = (id, motivo) => {
    if (motivo) vetados[id] = { motivo, desde: Date.now() }; else delete vetados[id];
    try { fs.writeFileSync(archivo, JSON.stringify(vetados)); } catch (e) { console.error('No se pudo guardar modelos:', e.message); }
  };
  // Los créditos se recargan: pasadas 5 horas se deja volver a elegir. Lo del plan sigue hasta que se compruebe otra vez.
  const veto = (id) => { const v = vetados[id]; return v && (v.motivo === 'plan' || Date.now() - v.desde < 5 * 3600e3) ? v.motivo : ''; };
  // Siempre hacia abajo: nunca cambia solo a un modelo que gaste más.
  const relevo = (id) => { const n = CATALOGO.claude.find((m) => m.id === id)?.nivel || 0; return RELEVO.find((r) => !veto(r) && CATALOGO.claude.find((m) => m.id === r).nivel < n) || ''; };

  // Antigravity cambia sus modelos a menudo: solo se ofrecen los que su propio programa dice tener hoy.
  let hay = null, visto = 0;
  function comprobar() {
    const cmd = programa('antigravity');
    if (!cmd || Date.now() - visto < 6 * 3600e3) return;
    visto = Date.now();
    const h = spawn(cmd[0], [...cmd.slice(1), 'models'], { env: entorno(), cwd, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 25000 });
    let s = '';
    h.stdout.setEncoding('utf8').on('data', (d) => { s += d; });
    h.on('error', () => {});
    h.on('close', () => { const l = new Set([...s.matchAll(/^([a-z0-9][\w.-]+)\t/gm)].map((m) => m[1])); if (l.size) hay = l; });
  }
  // OpenCode: "proveedor/modelo", uno por línea. Puede haber cientos y no se sabe cuál rinde mejor, así que no se sugiere ninguno.
  let oc = [], ocVisto = 0, ocLeyendo = null;
  function releer() {
    const cmd = programa('opencode');
    if (!cmd) { oc = []; return Promise.resolve(); }
    return ocLeyendo ||= new Promise((listo) => {
      const h = spawn(cmd[0], [...cmd.slice(1), 'models'], { env: entorno(), cwd, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 25000 });
      let s = '';
      const fin = () => { ocVisto = Date.now(); ocLeyendo = null; listo(); };
      h.stdout.setEncoding('utf8').on('data', (d) => { s += d; });
      h.on('error', fin);
      h.on('close', (c) => {
        const l = [...new Set(s.split(/\r?\n/).map((x) => x.trim()).filter((x) => /^[a-z0-9][\w.-]*\/[\w.:@/+-]+$/i.test(x)))];
        if (c === 0 && l.length) oc = l.map(fichaOC);
        fin();
      });
    });
  }
  const de = (ia) => {
    if (ia === 'opencode') { if (Date.now() - ocVisto > 10 * 60e3) releer(); return oc; }
    if (ia === 'antigravity') { comprobar(); return hay ? CATALOGO[ia].filter((m) => hay.has(m.id)) : CATALOGO[ia]; }
    return (CATALOGO[ia] || []).map((m) => (ia === 'claude' && veto(m.id) ? { ...m, veto: AVISO[veto(m.id)], relevo: relevo(m.id) } : m));
  };
  // Un mensaje mínimo, sin herramientas, para saber si la cuenta puede usar ese modelo.
  let probando = false;
  function probar(id) {
    const cmd = programa('claude');
    if (!CATALOGO.claude.some((m) => m.id === id) || !cmd) return Promise.resolve({ error: 'No se puede comprobar ese modelo.' });
    if (probando) return Promise.resolve({ error: 'Ya se está comprobando un modelo.' });
    probando = true;
    return new Promise((listo) => {
      const h = spawn(cmd[0], [...cmd.slice(1), '-p', 'Responde solo: ok', '--model', id, '--effort', 'low', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json'], { env: entorno(), cwd, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 60000 });
      let s = '';
      const fin = (r) => { probando = false; listo(r); };
      h.stdout.setEncoding('utf8').on('data', (d) => { s += d; });
      h.on('error', () => fin({ error: 'No se pudo abrir Claude.' }));
      h.on('close', () => {
        let r; try { r = JSON.parse(s); if (Array.isArray(r)) r = r.find((x) => x.type === 'result'); } catch { /* sin respuesta válida */ }
        const motivo = r?.is_error ? porque(String(r.result)) : '';
        if (r && !r.is_error) { anotar(id, ''); return fin({ ok: true }); }
        if (motivo) { anotar(id, motivo); return fin({ ok: false, aviso: AVISO[motivo] }); }
        fin({ error: 'No se pudo comprobar. ' + String(r?.result || 'Claude no respondió.').slice(0, 200) });
      });
    });
  }
  const sugerido = (ia) => { const l = de(ia); return (l.find((m) => m.sugerido) || l[0])?.id || ''; };
  const elegible = (ia, id) => { if (ia === 'opencode') return (oc.length ? oc.some((m) => m.id === id) : /^[\w.-]+(\/[\w.:@-]+)+$/.test(id || '')) ? id : ''; const l = de(ia), m = l.find((x) => x.id === id) || l.find((x) => x.id === sugerido(ia)); return m?.veto ? m.relevo || m.id : m?.id || ''; };
  return {
    de, sugerido, probar, releer,
    nombre: (id) => CATALOGO.claude.find((m) => m.id === id)?.nombre || id,
    // Si el fallo fue por no poder usar el modelo, lo anota y dice con cuál seguir (o '' si no queda ninguno).
    fallo(id, texto) { const m = id && porque(texto); if (!m) return null; anotar(id, m); return { aviso: AVISO[m], relevo: relevo(id) }; },
    // Un trabajo que terminó bien demuestra que la cuenta sí puede usar ese modelo: el aviso anterior ya no vale.
    bien(id) { if (vetados[id]) anotar(id, ''); },
    // Deja solo modelos conocidos: lo que llega del navegador nunca pasa tal cual a la línea de comandos.
    limpiar: (d) => Object.fromEntries(Object.keys(CATALOGO).map((ia) => [ia, elegible(ia, d?.[ia])]).filter(([, m]) => m)),
    args: (ia, modelos) => (modelos?.[ia] ? ['--model', modelos[ia]] : []),
  };
};
