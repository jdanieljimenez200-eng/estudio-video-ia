// Los clips con Muse Video 2, de Meta, por su entrada para programas (Model API): sin abrir ninguna ventana, pero con dinero de verdad.
// Meta avisa de lo que gastas y no deja poner un tope, así que lo pone el panel: cada clip se descuenta antes de pedirlo, lo dudoso cuenta como
// gastado y un pedido nunca se repite sin saber qué fue del anterior. El usuario crea una clave y la pega una sola vez; se guarda en .navegador/,
// como la de la voz: las IAs no la leen, el panel no la devuelve y no se publica.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const MODELO = 'muse-video-2.0', PAGINA = 'https://dev.meta.ai/';
const CENTAVOS = 8; // de dólar por segundo de video, según la lista de precios de Meta del 2 de enero de 2027
// Las pruebas usan un servidor propio dentro de esta computadora; fuera de eso, la clave solo viaja a Meta.
const PRUEBA = process.env.ESTUDIO_API_PRUEBA || '', LOCAL = /^http:\/\/127\.0\.0\.1:\d+\/$/.test(PRUEBA);
const API = LOCAL ? PRUEBA + 'meta/' : 'https://api.meta.ai/v1/';
const espera = (s) => new Promise((si) => setTimeout(si, LOCAL ? 5 : s * 1000));
const corto = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const dolares = (c) => 'US$' + (c / 100).toFixed(2);
const falla = (texto, mas) => Object.assign(new Error(texto), { rechazo: false }, mas);

const dura = (s) => Math.min(30, Math.max(4, Math.round(Number(s) || 8))); // lo que admite: de 4 a 30 segundos
const cuesta = (s) => dura(s) * CENTAVOS;
const PROPORCION = { '9:16': '9:16', '16:9': '16:9', '1:1': '1:1', '4:5': '3:4' }; // no hace 4:5: se pide lo más parecido y se recorta al armar el video

// Muse usa cada imagen según lo que diga el texto: hay que nombrarla por su orden y decir para qué es.
function texto(c) {
  const de = (como) => (c.imagenes || []).map((x, i) => (x.como === como ? `@Image${i + 1}` : '')).filter(Boolean), r = de('referencia');
  return [corto(c.texto), ...de('inicio').map((x) => `Open on ${x}.`), ...de('final').map((x) => `End on ${x}.`),
    r.length && `${r.join(' and ')} ${r.length > 1 ? 'are the reference images' : 'is the reference image'}: keep the same people, clothes, products and places.`].filter(Boolean).join(' ');
}
// Las imágenes viajan dentro del pedido. Una foto muy pesada se reduce: el clip sale en 720p y no ganaría nada con más.
function imagen(f) {
  let b = fs.readFileSync(f), tipo = { '.png': 'png', '.webp': 'webp' }[path.extname(f).toLowerCase()] || 'jpeg';
  if (b.length > 5e6) {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', "scale='min(1600,iw)':-2", '-frames:v', '1', '-q:v', '3', '-f', 'mjpeg', '-'], { maxBuffer: 3e7, windowsHide: true });
    if (r.status === 0 && r.stdout.length) { b = r.stdout; tipo = 'jpeg'; }
  }
  return { image_url: `data:image/${tipo};base64,${b.toString('base64')}` };
}

// Lo que contesta Meta, dicho para quien usa el panel. `todo`: afectaría igual a los demás clips. `otra`: segundos tras los que vale la pena repetir.
function motivo(codigo, e = {}) {
  const dice = corto(e.message).slice(0, 300);
  if (e.code === 'content_policy_violation') return { texto: 'Muse no pudo hacerlo: ' + (dice || 'va contra sus normas.'), rechazo: true };
  if (e.code === 'service_overloaded') return { texto: 'Muse está saturado y no empezó el clip. Vuelve a intentarlo en unos minutos.', todo: true, otra: 60 };
  if (codigo === 401) return { texto: 'Meta no reconoce tu clave de Muse. Crea otra en su página y vuelve a conectarla.', todo: true };
  if (codigo === 402) return { texto: 'Meta no pudo cobrar. Revisa tu saldo y tu forma de pago en su página.', todo: true };
  if (codigo === 403) return { texto: 'Meta no deja usar Muse con esa cuenta.' + (dice ? ' Dice: ' + dice : ''), todo: true };
  if (codigo === 429) return { texto: 'Meta pide ir más despacio. Vuelve a intentarlo en unos minutos.', todo: true, otra: 20 };
  if (codigo >= 500) return { texto: 'Meta está saturado ahora mismo. Vuelve a intentarlo en unos minutos.', todo: true, otra: 20 };
  return { texto: 'Muse no pudo hacerlo: ' + (dice || 'no dio ninguna explicación.') };
}

module.exports = (raiz) => {
  const archivo = path.join(raiz, '.navegador', 'muse.json');
  const guardada = () => { try { return String(JSON.parse(fs.readFileSync(archivo, 'utf8')).clave || ''); } catch { return ''; } };

  // Una consulta se repite si se corta. Un pedido nunca se repite a ciegas, porque se podría pagar dos veces: queda como `dudoso`.
  async function pide(ruta, { cuerpo, clave = guardada(), bytes } = {}) {
    for (let i = 0; ; i++) {
      let r, d;
      try {
        r = await fetch(API + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + clave, ...(cuerpo && { 'Content-Type': 'application/json' }) }, body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(120000) });
        if (r.ok && bytes) return Buffer.from(await r.arrayBuffer());
        d = await r.json().catch(() => null);
      } catch {
        if (!cuerpo && i < 3) { await espera([3, 10, 30][i]); continue; }
        throw falla('No pude conectar con Meta. Revisa tu internet y vuelve a intentarlo.', { todo: true, dudoso: !!cuerpo });
      }
      if (r.ok && d) return d;
      // 429 y “service_overloaded” dicen que no lo aceptó; cualquier otro fallo suyo al pedir deja la duda.
      const m = motivo(r.status, d?.error), dudoso = !!cuerpo && (r.ok || (r.status >= 500 && d?.error?.code !== 'service_overloaded'));
      if (!m.otra || dudoso || i >= 2) throw falla(m.texto, { ...m, dudoso, codigo: r.status });
      await espera(Math.min(90, Number(r.headers.get('retry-after')) || m.otra));
    }
  }

  // Comprueba la clave sin gastar nada, mirando tu lista de videos, y la guarda solo si sirve.
  async function conectar(dada) {
    const clave = String(dada || '').trim();
    if (!/^LLM_[\w.~-]{16,400}$/.test(clave)) throw new Error('Eso no parece una clave de Meta: empiezan con LLM_. Cópiala completa y vuelve a pegarla.');
    await pide('videos?limit=1', { clave });
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    fs.writeFileSync(archivo + '.tmp', JSON.stringify({ clave }), { mode: 0o600 });
    fs.renameSync(archivo + '.tmp', archivo);
  }

  // Pide un clip y devuelve su número. Si la conexión se corta justo ahí, mira en tu lista de Meta si alcanzó a entrar.
  async function pedir(cuerpo) {
    const ids = async () => { const l = (await pide('videos?limit=20')).data; return Array.isArray(l) ? l.map((v) => v.id) : null; };
    const antes = await ids();
    try {
      const { id } = await pide('videos', { cuerpo });
      if (!id) throw falla('', { dudoso: true });
      return id;
    } catch (e) {
      if (!e.dudoso) throw e;
      await espera(8);
      const nuevos = antes && (await ids().catch(() => null))?.filter((id) => !antes.includes(id));
      if (nuevos?.length === 1) return nuevos[0];
      if (nuevos?.length === 0) throw falla(e.message || 'Meta contestó algo que no entiendo.', { todo: true }); // no entró: no se pagó
      throw falla('La conexión se cortó al pedirlo y no sé si Meta lo hizo. Lo cuento como gastado. Mira en su página si está antes de pedirlo otra vez.', { todo: true, pagado: true, gasta: true });
    }
  }
  async function aguarda(id, c, cuenta) {
    for (const ini = Date.now(); ; await espera(12)) {
      const v = await pide('videos/' + encodeURIComponent(id)), min = Math.floor((Date.now() - ini) / 60000);
      if (/^(completed|failed)$/.test(v.status)) return v;
      if (min >= 15) throw falla('Muse lleva más de 15 minutos con este clip. Ya está pedido: inténtalo en un rato y lo recojo sin pagarlo otra vez.', { pagado: true });
      cuenta({ paso: `${c.titulo}: Muse lo está haciendo${min ? `, lleva ${min} min` : ''}`, indice: c.indice });
    }
  }

  // Lo que usa `tanda` (navegador.js) para hacer cada clip. `E.pedidos` trae los que ya se pagaron y faltaba recoger.
  const ventana = (E, { cuenta, imagenDe }) => ({
    entra: async () => { if (!guardada()) throw falla('Falta conectar Muse en el panel.', { todo: true }); },
    saldo: async () => null, turno: () => ({ a: 0 }), viva: () => true,
    async haz(c) {
      const precio = cuesta(c.segundos), pedidos = E.pedidos ||= {}, gastado = () => E.tope - E.queda;
      let id = pedidos[c.indice];
      if (!id) {
        if (precio > E.queda) throw falla(`«${c.titulo}» cuesta ${dolares(precio)} y de lo que autorizaste quedan ${dolares(E.queda)}.`, { todo: true });
        const imagenes = (c.imagenes || []).map((x, i) => imagen(imagenDe(E, x, `${c.indice}-${i}`)));
        E.queda -= precio;
        cuenta({ paso: `${c.titulo}: se lo pido a Muse`, pidiendo: true, indice: c.indice, gastado: gastado() }); // antes de pedirlo: si se corta aquí, ya está anotado
        try {
          id = pedidos[c.indice] = await pedir({ model: MODELO, prompt: texto(c), duration: dura(c.segundos), ratio: PROPORCION[c.formato] || '9:16', ...(imagenes.length && { reference_images: imagenes }) });
        } catch (e) { if (!e.gasta) E.queda += precio; cuenta({ pidiendo: false, quiza: !!e.gasta, indice: c.indice, gastado: gastado() }); throw e; }
        cuenta({ pidiendo: false, pedido: id, indice: c.indice }); // se guarda antes que nada: si el panel se cierra, no se paga otra vez
      }
      const suelta = () => { delete pedidos[c.indice]; cuenta({ pedido: '', quiza: true, indice: c.indice }); }; // pedido, sin clip, y quizá cobrado
      const v = await aguarda(id, c, cuenta).catch((e) => { if (e.codigo === 404) { suelta(); throw falla('Meta ya no tiene ese clip. Habría que pedirlo otra vez.', { pagado: true }); } throw Object.assign(e, { pagado: true }); });
      if (v.status === 'failed') {
        suelta();
        // Se repite una sola vez, al final, si Meta dice que puede salir y todavía alcanza con lo autorizado.
        throw falla(motivo(0, v.error).texto, { rechazo: v.error?.code === 'content_policy_violation', pagado: !v.error?.retryable || E.queda < precio });
      }
      cuenta({ paso: `${c.titulo}: lo descargo`, indice: c.indice });
      const b = await pide(`videos/${encodeURIComponent(id)}/content`, { bytes: true }).catch((e) => { throw Object.assign(e, { pagado: true }); });
      if (b.toString('latin1', 4, 8) !== 'ftyp') throw falla('El clip está hecho y pagado, pero no llegó completo. Inténtalo otra vez: lo recojo sin volver a pagarlo.', { pagado: true });
      const f = path.join(E.carpeta, c.nombre + '.mp4');
      fs.writeFileSync(f, b);
      return { archivo: f, creditos: precio, modelo: 'Muse Video 2' };
    },
  });
  return { conectada: () => !!guardada(), conectar, olvidar: () => fs.rmSync(archivo, { force: true }), ventana };
};
Object.assign(module.exports, { CENTAVOS, PAGINA, PAUSA: LOCAL ? 5 : 60000, cuesta, dolares, dura, motivo, texto });
