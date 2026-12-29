// Encontrar skills hechas por otras personas. Dos caminos:
//   directo   al instante y sin gastar el plan: pregunta a skills.sh (el directorio abierto de skills) y a GitHub.
//   con IA    un agente lee lo encontrado, busca en internet lo que falte y lo explica; aquí se comprueba que cada repositorio exista.
// De la PC solo salen las palabras que escribió el usuario. Aquí no se instala nada: eso pasa por la revisión de skills.js.
const fs = require('fs');
const path = require('path');

const PRUEBA = process.env.ESTUDIO_RED_PRUEBA || '', LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(PRUEBA); // las pruebas usan un servidor de mentira
const DIRECTORIO = LOCAL ? PRUEBA + '/directorio' : 'https://skills.sh/api/search', GITHUB = LOCAL ? PRUEBA + '/github' : 'https://api.github.com/search/repositories';
const REPO = /^[\w-][\w.-]*\/[\w.-]+$/;
const MAX = 18;

// Palabras que no ayudan a buscar y las del oficio en inglés, que es como se llaman casi todas las skills.
const VACIAS = new Set('a al algo alguna alguno anda asi aver ayuda busca buscar buscame con como cosas cual cuales de del donde el ella en es esa ese eso esta este esto hacer hagan hay la las le lo los llama llamada mas me mejor mejores mi mis no o otra para parecido pero por que quiero se sea ser si sirva sirve skill skills su sus tiene tipo un una unas uno unos usar ver y ya the for and with that to of my an it is'.split(' '));
const INGLES = Object.fromEntries('anuncio:ad anuncios:ads animacion:animation animaciones:animation animado:animated animados:animated audio:audio canal:channel comerciales:ads cortos:shorts diapositivas:slides edicion:editing editar:editing efectos:effects explicativo:explainer explicativos:explainer fotos:photo ganchos:hook gancho:hook graficos:graphics guion:script guiones:script historia:story historias:story imagen:image imagenes:image marca:brand mercadotecnia:marketing miniatura:thumbnail miniaturas:thumbnail musica:music narracion:narration presentacion:slides presentaciones:slides producto:product productos:product publicar:publish redes:social sociales:media sonido:sound sonidos:sound subtitulo:captions subtitulos:captions tendencia:trends tendencias:trends titulo:title titulos:title transcribir:transcription transiciones:transitions ventas:sales videos:video viral:viral virales:viral voces:voice voz:voice'.split(' ').map((x) => x.split(':')));
// Palabras propias de hacer videos y publicarlos: marcan el tema cuando el resto del nombre se recuerda mal.
const OFICIO = new Set('3d ad ads animated animation audio brand captions channel content creator editing effects explainer facebook graphics hook image instagram linkedin marketing media motion music narration photo podcast reel reels sales script short shorts slides social sound story subtitles thumbnail tiktok title transcription transitions trends video viral voice voiceover youtube'.split(' '));
const ES_DEL_TEMA = /video|youtube|tiktok|instagram|\breels?\b|shorts?\b|caption|subtitle|thumbnail|animat|motion|\bhooks?\b|script|music|audio|sound|voice|podcast|social|creator|content|storytell|film|cinema/;
const OTRO_ALFABETO = /[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/; // cuesta más saber qué hacen
const IGUALES = { yt: 'youtube', ytb: 'youtube', ig: 'instagram', tt: 'tiktok', reels: 'reel', videos: 'video', scripts: 'script', hooks: 'hook' };
const norma = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function palabras(q) {
  const l = norma(q).split(/[^a-z0-9]+/).filter(Boolean), utiles = l.filter((w) => !VACIAS.has(w));
  return [...new Set((utiles.length ? utiles : l).map((w) => INGLES[w] || w))].slice(0, 6);
}
// De 0 a 1, cuánto se parecen dos palabras: para nombres recordados a medias o escritos de oído.
function parecido(a, b) {
  if (a === b) return 1;
  if (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))) return 0.9;
  if (Math.min(a.length, b.length) < 4) return 0;
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, fila[j] + 1, fila[j - 1] + (a[i - 1] !== b[j - 1])); fila = n; }
  const p = 1 - fila[b.length] / Math.max(a.length, b.length);
  return p >= 0.72 ? p : 0;
}
const trozos = (t) => norma(t).split(/[^a-z0-9]+/).filter(Boolean).map((w) => IGUALES[w] || w);
const raizDe = (w) => (w.length > 5 ? w.replace(/(?:ing|ed|er|es|s)$/, '') : w); // passed -> pass

module.exports = ({ raiz, archivo, fallo, texto, ahora, skills }) => {
  const recientes = new Map(); // búsqueda -> resultado, diez minutos
  let ultima = null, error = '', comprobando = false;
  try { const u = JSON.parse(fs.readFileSync(archivo, 'utf8')); if (Array.isArray(u.lista)) ultima = u; } catch { /* todavía no hay búsquedas */ }

  // null si el sitio no responde; "limite" cuando GitHub pide esperar (sin cuenta deja pocas consultas por minuto).
  async function pide(url) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'estudio-video-ia', Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
      if (r.status === 403 || r.status === 429) return { limite: true };
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }
  const enDirectorio = (c) => pide(`${DIRECTORIO}?q=${encodeURIComponent(c)}&limit=30`);
  const enGitHub = (c, porEstrellas = true) => pide(`${GITHUB}?q=${encodeURIComponent(c)}${porEstrellas ? '&sort=stars&order=desc' : ''}&per_page=30`);
  const deGitHub = (r) => {
    const dias = Math.max(1, (Date.now() - Date.parse(r.created_at)) / 864e5), porDia = r.stargazers_count / Math.max(7, dias);
    return { repo: r.full_name, descripcion: texto(r.description, 300), estrellas: r.stargazers_count || 0, creada: String(r.created_at || '').slice(0, 10), movida: String(r.pushed_at || '').slice(0, 10), licencia: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : '', archivada: !!r.archived, tendencia: porDia >= 20 && dias < 240 ? Math.round(porDia) : 0 };
  };
  // Ficha de varios repositorios en una sola consulta. Los que no vuelven no existen o son privados.
  async function fichas(repos) {
    const r = await enGitHub(repos.slice(0, 30).map((x) => 'repo:' + x).join(' '));
    return r?.items ? new Map(r.items.map((x) => [x.full_name.toLowerCase(), deGitHub(x)])) : null;
  }

  async function buscar(q) {
    const ws = palabras(texto(q, 120)), clave = ws.join(' ');
    if (!clave) throw fallo(400, 'Escribe qué buscas.');
    const previo = recientes.get(clave);
    if (previo && Date.now() - previo.desde < 600e3) return previo.r;
    // Si el nombre se recuerda a medias, ayuda buscar también por la raíz de cada palabra y solo por el tema.
    const tema = ws.filter((w) => OFICIO.has(w)).join(' ') || [...ws].sort((x, y) => y.length - x.length)[0], filtro = ' skill in:name,description,topics';
    const [dir, gs] = await Promise.all([
      Promise.all([...new Set([clave, ws.map(raizDe).join(' '), tema])].map(enDirectorio)),
      Promise.all([enGitHub(clave + filtro, clave === tema), ...(clave === tema ? [] : [enGitHub(tema + filtro)])]),
    ]);
    if (dir.every((r) => !r?.skills) && gs.every((r) => !r?.items)) throw fallo(502, gs.some((r) => r?.limite) ? 'GitHub pide esperar un minuto antes de buscar otra vez.' : 'No pude conectar con skills.sh ni con GitHub. Revisa tu internet e inténtalo de nuevo.');
    const repos = new Map(), de = (n) => { const k = n.toLowerCase(); if (!repos.has(k)) repos.set(k, { repo: n, descripcion: '', skills: new Map() }); return repos.get(k); };
    for (const r of dir) for (const s of r?.skills || []) if (REPO.test(s.source) && typeof s.skillId === 'string') de(s.source).skills.set(s.skillId, { id: s.skillId.slice(0, 80), instalaciones: Number(s.installs) || 0 });
    for (const r of gs) for (const x of r?.items || []) if (REPO.test(x.full_name)) Object.assign(de(x.full_name), deGitHub(x));
    // Lo que solo está en el directorio se completa con su ficha de GitHub: primero lo que más se parece y más se usa.
    const previos = [...repos.values()].filter((x) => x.estrellas === undefined);
    for (const x of previos) x.puntos = puntuar(x, ws);
    const pedir = previos.sort((a, b) => b.puntos - a.puntos).slice(0, 30), datos = pedir.length ? await fichas(pedir.map((x) => x.repo)) : new Map();
    if (datos) for (const x of pedir) { const y = datos.get(x.repo.toLowerCase()); if (y) Object.assign(x, y); else x.falta = true; }
    const lista = [...repos.values()].filter((x) => !x.falta && !x.archivada && (datos === null || x.estrellas !== undefined) && (x.puntos = puntuar(x, ws)) > 0);
    for (const x of lista) { // si el parecido está en una de sus skills, esa es la que se enseña; si está en el repositorio, el repositorio
      const l = [...x.skills.values()].sort((a, b) => b.cerca - a.cerca || b.instalaciones - a.instalaciones);
      x.skill = l[0]?.cerca > 0 ? l[0].id : ''; x.skills = l.slice(0, 5).map(({ cerca: _, ...s }) => s);
    }
    const r = { q: texto(q, 120), usado: clave, lista: lista.sort((a, b) => b.puntos - a.puntos).slice(0, MAX).map(({ puntos: _, archivada: __, ...x }) => x), aviso: !dir.some((x) => x?.skills) ? 'skills.sh no respondió: esto es solo lo de GitHub.' : datos === null || gs.some((x) => x?.limite) ? 'GitHub pidió esperar un minuto: pueden faltar estrellas y algunos resultados.' : '' };
    if (!r.aviso) recientes.set(clave, { r, desde: Date.now() });
    return r;
  }
  // Primero lo que se llama igual o parecido; después, cuánto se usa. Lo que no menciona nada de lo buscado queda fuera (0).
  function puntuar(x, ws) {
    const deRepo = trozos(x.repo.split('/')[1]), ficha = norma(x.descripcion), l = [...x.skills.values()], junto = (ts) => ws.map((w) => Math.max(0, ...ts.map((t) => parecido(IGUALES[w] || w, t))));
    for (const s of l) s.cerca = junto(trozos(s.id)).reduce((a, b) => a + b, 0);
    const mejor = Math.max(0, ...l.map((s) => s.cerca)), usos = Math.max(0, ...l.filter((s) => s.cerca >= mejor).map((s) => s.instalaciones));
    // Las palabras cuentan juntas solo si están en el mismo nombre: el del repositorio o el de una de sus skills.
    const nombres = [junto(deRepo), ...l.map((s) => junto([...trozos(s.id), ...deRepo]))].sort((a, b) => b.reduce((n, v) => n + v, 0) - a.reduce((n, v) => n + v, 0))[0];
    const tiene = ws.reduce((n, w, i) => n + Math.max(nombres[i], ficha.includes(w) ? 0.5 : 0), 0) / ws.length;
    if (!tiene) return 0;
    x.parecida = ws.length > 1 && nombres.every(Boolean);
    return tiene * 1.6 + (x.parecida ? 1.2 : 0) + (ES_DEL_TEMA.test(ficha + ' ' + norma(x.repo)) ? 0.5 : 0) - (OTRO_ALFABETO.test(ficha) ? 0.4 : 0) + 1.1 * Math.log10(1 + (x.estrellas || 0)) / 5 + 0.7 * Math.log10(1 + usos) / 5;
  }

  // ---------- con la IA ----------
  // Lo que se le pide va entero en el mensaje: ese agente sale a internet y por eso no puede leer nada del estudio.
  async function encargo(q) {
    const busca = texto(q, 200);
    if (!busca) throw fallo(400, 'Escribe qué buscas.');
    let guia = ''; try { guia = fs.readFileSync(path.join(raiz, '.claude', 'commands', 'skills-virales.md'), 'utf8').replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, ''); } catch { throw fallo(500, 'No encuentro .claude/commands/skills-virales.md.'); }
    const previas = await buscar(busca).catch(() => ({ lista: [] }));
    const encontradas = previas.lista.slice(0, 14).map((x) => ({ repo: x.repo, estrellas: x.estrellas, desde: x.creada, de: x.descripcion.slice(0, 160), skills: x.skills.slice(0, 3).map((s) => `${s.id} (${s.instalaciones} instalaciones)`) }));
    error = '';
    return { busca, mensaje: guia.replace('$ARGUMENTS', () => JSON.stringify({ busca, encontradas, tiene: skills.listar().map((s) => s.id) })).trim() };
  }
  async function cerrar(busca, de, salida) {
    let r; try { r = JSON.parse(salida.slice(salida.indexOf('{'), salida.lastIndexOf('}') + 1)); } catch { error = 'La respuesta llegó incompleta. Vuelve a intentarlo.'; return; }
    const vistos = new Set(), l = (Array.isArray(r.skills) ? r.skills : []).map((x) => ({ repo: String(x?.repo || '').trim().replace(/^https:\/\/github\.com\//i, '').replace(/\.git$|\/$/g, ''), skill: /^[\w][\w.-]{0,79}$/.test(x?.skill || '') ? x.skill : '', titulo: texto(x?.titulo, 80), para: texto(x?.para, 240), porque: texto(x?.porque, 240) }))
      .filter((x) => REPO.test(x.repo) && !vistos.has((x.repo + x.skill).toLowerCase()) && vistos.add((x.repo + x.skill).toLowerCase())).slice(0, 10);
    comprobando = true;
    try {
      const datos = l.length ? await fichas([...new Set(l.map((x) => x.repo))]) : new Map(), previas = recientes.get(palabras(texto(busca, 120)).join(' '))?.r.lista || [];
      const lista = l.map((x) => { const y = datos?.get(x.repo.toLowerCase()), z = previas.find((p) => p.repo.toLowerCase() === x.repo.toLowerCase()); return { ...x, ...y, skills: z?.skills || [], existe: datos ? !!y : null }; }).filter((x) => x.existe !== false && !x.archivada);
      ultima = { q: busca, fecha: ahora(), de, respuesta: texto(r.respuesta, 600), lista, descartadas: l.length - lista.length, aviso: datos ? '' : 'No pude comprobarlas en GitHub ahora. Al pulsar “Revisar” se comprueba cada una.' };
      fs.writeFileSync(archivo + '.tmp', JSON.stringify(ultima, null, 2) + '\n'); fs.renameSync(archivo + '.tmp', archivo);
    } catch (e) { error = 'No pude guardar lo que encontró: ' + e.message; } finally { comprobando = false; }
  }
  return { buscar, encargo, cerrar, fallo: (t) => { error = t; }, estado: () => ({ ultima, error, comprobando }) };
};
