// Los enlaces que el usuario pone como referencia. El panel los abre con herramientas/leer_enlace.mjs y guarda lo que se ve en
// panel/cache/enlaces/, para que cualquier IA lo tenga delante aunque ella no pueda entrar a internet.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

module.exports = ({ raiz, carpeta, rel, enlace, fallo }) => {
  const LECTOR = path.join(raiz, 'herramientas', 'leer_enlace.mjs'), MAX = 8;
  const dirDe = (url) => path.join(carpeta, crypto.createHash('sha1').update(url).digest('hex').slice(0, 12));
  const datos = (url) => { try { return JSON.parse(fs.readFileSync(path.join(dirDe(url), 'enlace.json'), 'utf8')); } catch { return null; } };

  // También vale "www.tiktok.com/…" o "vt.tiktok.com/…", que es como se pega muchas veces desde el celular.
  const SUELTO = /(?:https?:\/\/|www\.|v[mt]\.tiktok\.com\/|youtu\.be\/)[^\s<>"'`]+/gi;
  const completo = (t) => { const s = String(t || '').trim().slice(0, 2000); return /^[^\s/]+\.[a-z]{2,}(\/|$)/i.test(s) ? enlace('https://' + s) : enlace(s); };
  // Las páginas donde el usuario genera sus clips no son una referencia, y piden su sesión.
  const NO_SON = /^https?:\/\/(localhost|127\.|([\w-]+\.)*(google\.com|labs\.google)\/(?!search)|app\.heygen\.com)/i;
  const deTexto = (t) => (String(t || '').match(SUELTO) || []).map((x) => completo(x.replace(/[.,;:!?)\]}»”’…]+$/, ''))).filter((u) => u && !NO_SON.test(u));
  // Manda la lista de la petición, porque el usuario pudo quitar alguno en el formulario. Si no la hay, los que haya escrito en la idea.
  const dePeticion = (p) => [...new Set(Array.isArray(p.enlaces) ? p.enlaces.map((e) => completo(e?.url || e)) : deTexto(p.idea))].filter(Boolean).slice(0, MAX);
  const lista = (p) => dePeticion(p).map((url) => ({ url, carpeta: rel(dirDe(url)) }));
  // Los que pegue después, al responder o pedir cambios, se suman.
  const suma = (p, nota) => { const l = lista({ enlaces: [...dePeticion(p), ...deTexto(nota)] }); if (l.length) p.enlaces = l; };

  // ---------- leer ----------
  const marchan = new Map(); // enlace -> lectura en curso
  let turno = Promise.resolve();
  // De uno en uno: cada lectura abre un navegador, y a la vez puede haber un video sacándose.
  function leer(url) {
    if (marchan.has(url)) return marchan.get(url).fin;
    const dir = dirDe(url), m = { hijo: null, parada: false };
    m.fin = turno = turno.then(() => new Promise((si) => {
      if (m.parada) return si();
      fs.rmSync(dir, { recursive: true, force: true });
      m.hijo = spawn(process.execPath, [LECTOR, url, '-o', dir], { cwd: raiz, windowsHide: true, stdio: 'ignore', timeout: 110000 });
      m.hijo.on('error', si); m.hijo.on('close', (c, corte) => si(corte && 'Tardó demasiado en abrir.'));
    })).then((motivo) => {
      marchan.delete(url);
      if (m.parada || datos(url)) return;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'enlace.json'), JSON.stringify({ url, leido: 'no', motivo: motivo?.length ? motivo : 'No pude abrirlo.', imagenes: [], visto: new Date().toISOString() }, null, 2) + '\n');
    }).catch((e) => { marchan.delete(url); console.error('No pude leer ' + url + ':', e.message); });
    marchan.set(url, m);
    return m.fin;
  }
  const parar = (urls) => { for (const u of urls) { const m = marchan.get(u); if (m) { m.parada = true; m.hijo?.kill(); } } };
  // Lo ya visto no se vuelve a abrir; lo que no se pudo leer se intenta otra vez a la hora, o cuando el usuario lo pida.
  const visto = (url) => { const d = datos(url); return !!d && (d.leido !== 'no' || Date.now() - Date.parse(d.visto) < 3600000); };

  function ver(url) {
    const d = datos(url), id = path.basename(dirDe(url));
    return { url, id, leyendo: marchan.has(url), leido: d?.leido || '', sitio: d?.sitio || new URL(url).hostname.replace(/^www\./, ''), titulo: d?.titulo || d?.descripcion || '', autor: d?.autor || '', duracion: d?.duracion || 0, dice: !!d?.dice, motivo: d?.motivo || '', portada: fs.existsSync(path.join(dirDe(url), 'portada.jpg')) };
  }
  // Lo pide el formulario en cuanto se pega un enlace, así el usuario sabe antes de empezar si se pudo ver.
  // Con `texto` solo dice qué enlaces hay en él; `solo` es la caja de enlaces, donde vale escribirlo sin https.
  async function mirar({ url: u, texto, solo, otra }) {
    if (typeof texto === 'string') { const uno = solo && completo(texto); return { enlaces: [...new Set(uno ? [uno] : deTexto(texto))].slice(0, MAX).map(ver) }; }
    const url = completo(u);
    if (!url) throw fallo(400, 'Pega el enlace completo, por ejemplo https://www.tiktok.com/…');
    if (otra || !visto(url)) await leer(url);
    return ver(url);
  }
  const portada = (id) => { const f = /^[0-9a-f]{12}$/.test(id || '') && path.join(carpeta, id, 'portada.jpg'); return f && fs.existsSync(f) ? f : ''; };
  return { lista, suma, mirar, portada, leer, parar, de: (p) => dePeticion(p).map(ver), faltan: (p) => dePeticion(p).filter((u) => !visto(u)) };
};
