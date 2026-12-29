// La voz de Google por su entrada para programas (la API de Gemini): no abre ninguna ventana y entra en su nivel gratuito.
// Google rechaza la voz cuando su página la maneja un programa, así que el usuario crea una clave gratis una sola vez y la pega en
// el panel. Se guarda en .navegador/, junto a la sesión: las IAs no la leen, el panel nunca la devuelve y no se publica.
const fs = require('fs');
const path = require('path');

const MODELO = 'gemini-3.8-flash-tts', PAGINA = 'https://aistudio.google.com/apikey';
// Las pruebas usan un servidor propio dentro de esta computadora; fuera de eso, la clave solo viaja a Google.
const PRUEBA = process.env.ESTUDIO_API_PRUEBA || '', LOCAL = /^http:\/\/127\.0\.0\.1:\d+\/$/.test(PRUEBA);
const API = LOCAL ? PRUEBA : 'https://generativelanguage.googleapis.com/v1beta/';
const espera = (s) => new Promise((si) => setTimeout(si, LOCAL ? 5 : s * 1000));
const corto = (t) => String(t || '').replace(/\s+/g, ' ').trim();

// Google escribe a veces mal la velocidad en la cabecera de sus WAV y algunos programas saltan al doble. Los datos están bien.
function arreglaWav(b) {
  if (b.length < 44 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 12, 16) !== 'fmt ' || b.readUInt16LE(20) !== 1) return b;
  const bloque = b.readUInt16LE(22) * b.readUInt16LE(34) / 8;
  b.writeUInt32LE(b.readUInt32LE(24) * bloque, 28); b.writeUInt16LE(bloque, 32);
  return b;
}

// Lo que contesta Google, dicho para quien usa el panel. `otra`: segundos tras los que vale la pena repetir.
function motivo(codigo, d, voz) {
  const todo = JSON.stringify(d || ''), dice = corto(d?.error?.message).slice(0, 300);
  if (/API_KEY_INVALID|API key (not valid|expired)/i.test(todo)) return { texto: 'Google no reconoce esa clave. Cópiala completa y vuelve a conectarla.' };
  if (/location is not supported/i.test(todo)) return { texto: 'Google todavía no ofrece esta voz en tu país.' };
  if (codigo === 429) {
    if (/PerDay/i.test(todo)) return { texto: 'Ya usaste la cuota gratis de voz de hoy. Vuelve a intentarlo mañana.' };
    return { texto: 'Google dice que ya usaste tu cuota gratis de voz por ahora. Vuelve a intentarlo más tarde.', otra: Math.min(65, Number(/"retryDelay":"(\d+)/.exec(todo)?.[1]) + 2 || 30) };
  }
  if (codigo === 401 || codigo === 403) return { texto: `Google no deja usar esa clave. Crea otra en su página y vuelve a conectarla.${dice ? ' Dice: ' + dice : ''}` };
  if (voz && codigo < 500 && /\bvoice/i.test(dice)) return { texto: `Google no aceptó la voz «${voz}». Pide otra en tu respuesta. Dice: ${dice}` };
  if (codigo >= 500) return { texto: 'Google está saturado ahora mismo. Vuelve a intentarlo en unos minutos.', otra: 8 };
  return { texto: 'Google no pudo hacer la voz.' + (dice ? ' Dice: ' + dice : '') };
}

module.exports = (raiz) => {
  const archivo = path.join(raiz, '.navegador', 'voz.json');
  const clave = () => { try { return String(JSON.parse(fs.readFileSync(archivo, 'utf8')).clave || ''); } catch { return ''; } };

  async function pide(ruta, c, cuerpo, voz) {
    for (let i = 0; ; i++) {
      let r, d;
      try {
        r = await fetch(API + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-goog-api-key': c, ...(cuerpo && { 'Content-Type': 'application/json' }) }, body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(cuerpo ? 300000 : 20000) });
        d = await r.json().catch(() => null);
      } catch (e) { throw new Error(e.name === 'TimeoutError' ? 'Google tardó demasiado en contestar. Vuelve a intentarlo.' : 'No pude conectar con Google. Revisa tu internet.'); }
      if (r.ok && d) return d;
      const m = motivo(r.status, d, voz);
      if (!m.otra || i >= 2) throw new Error(m.texto);
      await espera(m.otra);
    }
  }

  // Comprueba la clave sin gastar cuota y la guarda solo si sirve.
  async function conectar(texto) {
    const c = String(texto || '').trim();
    if (!/^[\w.-]{20,300}$/.test(c)) throw new Error('Eso no parece una clave de Google. Cópiala completa y vuelve a pegarla.');
    await pide('models/' + MODELO, c);
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    fs.writeFileSync(archivo + '.tmp', JSON.stringify({ clave: c }), { mode: 0o600 });
    fs.renameSync(archivo + '.tmp', archivo);
  }
  // Convierte un texto en un WAV. El modelo lee en voz alta, tal cual, todo lo que haya en el texto (salvo <short pause>, <sigh>…):
  // por eso las indicaciones van aparte, en el estilo.
  async function habla({ texto, voz, estilo }) {
    const c = clave();
    if (!c) throw new Error('Falta conectar la voz de Google en el panel. Es gratis y se hace una sola vez.');
    const usa = corto(voz) || 'Kore', modo = corto(estilo);
    const d = await pide('interactions', c, {
      model: MODELO, store: false,
      input: [{ type: 'user_input', content: [{ type: 'text', text: String(texto || '').trim(), ...(modo && { annotations: [{ type: 'speech_metadata', style: modo }] }) }] }],
      response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: usa }] },
    }, usa);
    const audio = (d.steps || []).flatMap((x) => x.content || []).filter((x) => x?.type === 'audio' && x.data).at(-1), b = audio && Buffer.from(audio.data, 'base64');
    if (!b || b.length < 1000 || b.toString('latin1', 0, 4) !== 'RIFF') throw new Error('Google contestó sin audio. Vuelve a intentarlo.');
    return arreglaWav(b);
  }
  return { PAGINA, conectada: () => !!clave(), conectar, habla, olvidar: () => fs.rmSync(archivo, { force: true }) };
};
Object.assign(module.exports, { arreglaWav, motivo });
