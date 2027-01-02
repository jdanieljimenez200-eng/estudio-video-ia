{
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const media = (r) => '/media?r=' + encodeURIComponent(r);
const mini = (r) => '/mini?r=' + encodeURIComponent(r);
const ESTADOS = { nueva: 'Nueva', 'en-proceso': 'En proceso', 'por-aprobar': 'Por aprobar', 'falta-material': 'Falta material', lista: 'Lista' };
const COLUMNAS = [
  ['Nuevas', 'var(--ink2)', ['nueva'], 'Tus ideas guardadas esperan aquí hasta que pulses “Empezar ya”.'],
  ['En proceso', 'var(--acento)', ['en-proceso'], 'Lo que se está trabajando.'],
  ['Te toca a ti', 'var(--naranja)', ['por-aprobar', 'falta-material'], 'Guiones y pruebas por aprobar, o algo que falta para seguir.'],
  ['Listas', 'var(--verde)', ['lista'], 'Videos ya entregados.'],
];
const TIPOS = { crear: 'Video desde cero', editar: 'Editar un video', shorts: 'Sacar shorts', imagen: 'Post de imagen', virales: 'Buscar tendencias' };
const TIPOS_FORM = ['crear', 'editar', 'shorts', 'imagen'];
const FORMATOS = ['9x16', '4x5', '1x1', '16x9'];
const VISTAS = { videos: 'Entregas', proyectos: 'Proyectos', borradores: 'Borradores', material: 'Material' };
const TITULOS = { inicio: 'Inicio', ...VISTAS, virales: 'Virales', marcas: 'Marcas', skills: 'Skills', guia: 'Guía' };
// Páginas de las herramientas externas que un agente puede pedir. El enlace sale de aquí, nunca de lo que escriba el agente.
const EXTERNAS = { 'google flow': 'https://flow.google.com/', gemini: 'https://gemini.google.com/', capcut: 'https://www.capcut.com/', elevenlabs: 'https://elevenlabs.io/', heygen: 'https://app.heygen.com/', canva: 'https://www.canva.com/', 'google ai studio': 'https://aistudio.google.com/generate-speech', voicebox: 'https://github.com/jamiepine/voicebox', voicestudio: 'https://github.com/debpalash/VoiceStudio', 'fish audio': 'https://fish.audio/' };
// Quién pone la voz: valor → [nombre, cómo se lee en la ficha, nota del formulario]. HeyGen la genera el agente; las demás, el usuario.
const VOCES = {
  ia: ['HeyGen', 'voz de HeyGen', 'La genera el agente con tu cuenta. El plan gratis da pocos segundos al mes.'],
  google: ['Google AI Studio', 'voz de Google AI Studio', 'Gratis con tu cuenta de Google y con límite diario. El estudio la genera solo. Google puede usar lo que escribas para mejorar sus modelos.'],
  voicebox: ['Voicebox', 'voz de Voicebox', 'Gratis y sin límite. Es un programa que se instala y trabaja dentro de tu computadora.'],
  voicestudio: ['VoiceStudio', 'voz de VoiceStudio', 'Gratis y sin límite. Se instala en tu computadora y ocupa unos 10 GB.'],
  fish: ['Fish Audio', 'voz de Fish Audio', 'Ojo: su plan gratis es solo para uso personal. Para videos de un negocio pide un plan de pago.'],
  propia: ['La grabo yo', 'voz grabada por ti', 'Grábala con el celular en un lugar sin ruido.'],
  no: ['Sin voz', 'sin voz', ''],
};
const notaVoz = () => { const v = $('#f-voz').value, n = $('#f-voznota'); n.textContent = [VOCES[v]?.[2], ['', 'ia', 'no'].includes(v) ? '' : v === 'google' ? '' : 'Al aprobar el guion te damos el texto exacto, y tú subes el audio aquí.'].filter(Boolean).join(' '); n.hidden = !n.textContent; };
const ICONOS = {
  inicio: '<path d="M4 11l8-7 8 7v8a1.500 1.500 0 0 1-1.500 1.500h-4V15h-5v5.500h-4A1.500 1.500 0 0 1 4 19z"/>',
  videos: '<rect x="3.500" y="4.500" width="17" height="15" rx="3"/><path d="M10 9v6l5-3z"/>',
  proyectos: '<path d="M3.500 7.500a2 2 0 0 1 2-2h4l2 2.500h7a2 2 0 0 1 2 2v7.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  borradores: '<path d="M6 3.500h8l4.500 4.500v11a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 19V5A1.500 1.500 0 0 1 6 3.500zM14 3.500V8h4.500M8 12.500h7M8 16h5"/>',
  material: '<rect x="3.500" y="4.500" width="17" height="15" rx="3"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="m4 17 5-4.500 3.500 3 3-2.500 4.500 4"/>',
  virales: '<path d="M4 16.500l5-5 3.500 3.500L20 7.500M14.500 7.500H20V13"/>',
  marcas: '<path d="M12.500 3.500H19A1.500 1.500 0 0 1 20.500 5v6.500l-8.400 8.400a1.500 1.500 0 0 1-2.100 0L4.100 14a1.500 1.500 0 0 1 0-2.100z"/><circle cx="16" cy="8" r="1.300"/>',
  skills: '<path d="M12 3.500l2 5.500 5.500 2-5.500 2-2 5.500-2-5.500-5.500-2 5.500-2zM18.500 15.500v5M16 18h5"/>',
  guia: '<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
  subir: '<path d="M12 15.500V4.500M7.500 9 12 4.500 16.500 9M4.500 15v3a1.500 1.500 0 0 0 1.500 1.500h12a1.500 1.500 0 0 0 1.500-1.500v-3"/>',
  enlace: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700L12 17"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', editar: '<path d="M4.500 19.500l1-4L16 5l3 3L8.500 18.500zM14 7l3 3"/>', shorts: '<path d="M7 8.500 19 18M7 15.500 19 6"/><circle cx="5.500" cy="7" r="2"/><circle cx="5.500" cy="17" r="2"/>',
};
const icono = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;
const PAGINA = 60;
let D = null, firma = '', vista = 'inicio', limite = PAGINA, elegidos = [], editando = null, abierta = null, reloj, detalle = '', subiendo = 0, sucio = false, edicion = null;
let motor = localStorage.getItem('panel-motor') || 'claude';
let equipo = { guion: 'claude', diseno: 'antigravity', revision: 'claude' };
try { Object.assign(equipo, JSON.parse(localStorage.getItem('panel-equipo'))); } catch { /* ajuste dañado: se usa el de siempre */ }
let modelos = {};
try { modelos = JSON.parse(localStorage.getItem('panel-modelos')) || {}; } catch { /* ajuste dañado: se usa el sugerido */ }
let filtro = localStorage.getItem('panel-marca') || '';

// ---------- tema de la marca ----------
// Los colores salen de la ficha; aquí solo se ajusta la claridad de los textos para que siempre se lean.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mezcla = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const luz = (h) => rgb(h).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const legible = (c, fondos, hacia, min = 4.8) => { let r = c; for (let t = 0; t <= 1 && fondos.some((f) => contraste(r, f) < min); t += 0.05) r = mezcla(c, hacia, t); return r; };
// El color principal de cada marca, como punto en las listas.
const punto = (m) => { const c = m.tema && (m.tema.principal || m.colores.find((h) => { const v = rgb(h); return Math.max(...v) - Math.min(...v) > 40; })); return /^#[0-9a-f]{3,8}$/i.test(c || '') ? ` style="--punto:${c}"` : ''; };
function temaDe(slug) {
  const m = D?.marcas.find((x) => x.slug === slug), t = m?.tema;
  if (!t) return null;
  const saturado = (h) => { const c = rgb(h); return Math.max(...c) - Math.min(...c) > 40; };
  const P = t.principal || m.colores.find(saturado); if (!P) return null;
  let F = t.fondo || (matchMedia('(prefers-color-scheme:dark)').matches ? '#1b1b1d' : '#f5f5f7'), osc = luz(F) < 0.18;
  while (osc ? luz(F) > 0.02 : luz(F) < 0.74) F = mezcla(F, osc ? '#000000' : '#ffffff', 0.08); // un fondo de tono medio no deja leer
  const punta = osc ? '#ffffff' : '#000000', ink = legible(t.texto && contraste(t.texto, F) > 7 ? t.texto : mezcla(osc ? '#ffffff' : '#17171a', P, 0.05), [F], punta, 9);
  const carta = osc ? mezcla(mezcla(F, '#ffffff', 0.09), P, 0.04) : mezcla(F, '#ffffff', 0.75), carta2 = osc ? mezcla(mezcla(F, '#ffffff', 0.14), P, 0.05) : mezcla(F, P, 0.07);
  const fondos = [F, carta, carta2], acento = legible(P, [F], punta, 1.8);
  const blanco = contraste(acento, '#ffffff') >= 4.5, sobre = blanco ? '#ffffff' : '#141414', S = t.segundo || P;
  return { 'color-scheme': osc ? 'dark' : 'light', '--fondo': F, '--barra': F + 'e6', '--lateral': mezcla(F, P, osc ? 0.07 : 0.05) + 'c0', '--carta': carta, '--carta2': carta2, '--campo': osc ? mezcla(F, '#ffffff', 0.05) : '#ffffff',
    '--ink': ink, '--ink2': legible(mezcla(ink, F, 0.38), fondos, punta), '--linea': ink + '24', '--linea2': ink + '48',
    '--acento': blanco ? acento : legible(acento, ['#141414'], '#ffffff', 5), '--acento-h': mezcla(acento, blanco ? '#000000' : '#ffffff', 0.16), '--acento-t': legible(P, [mezcla(F, P, 0.14), mezcla(carta, P, 0.14), mezcla(carta2, P, 0.14)], punta), '--sobre': sobre,
    '--suave': P + '24', '--foco': P + 'a0', '--luz1': P + (osc ? '55' : '4d'), '--luz2': S + (osc ? '3d' : '4d'), '--app1': mezcla(acento, '#ffffff', 0.18), '--app2': acento };
}
const CLAVES = ['color-scheme', ...'fondo barra lateral carta carta2 campo ink ink2 linea linea2 acento acento-h acento-t sobre suave foco luz1 luz2 app1 app2'.split(' ').map((k) => '--' + k)];
const vestir = (el, t) => { for (const k of CLAVES) t?.[k] ? el.style.setProperty(k, t[k]) : el.style.removeProperty(k); };
function pintarTema() {
  const t = temaDe(vista === 'marcas' && detalle ? detalle : filtro);
  vestir(document.documentElement, t); localStorage.setItem('panel-tema', JSON.stringify(t));
  vestir($('#hoja'), temaDe($('#f-marca').value));
}
try { vestir(document.documentElement, JSON.parse(localStorage.getItem('panel-tema'))); } catch { /* sin tema guardado */ }
// Modo claro, oscuro o automático, y barra lateral plegada: se recuerdan al volver a abrir el panel.
{
  const modo = $('#' + (['t-claro', 't-oscuro'].includes(localStorage.getItem('panel-modo')) ? localStorage.getItem('panel-modo') : 't-auto')), barra = $('#ui-colapso');
  modo.checked = true; barra.checked = localStorage.getItem('panel-barra') === '1';
  document.querySelectorAll('[name=ui-tema]').forEach((x) => x.addEventListener('change', () => localStorage.setItem('panel-modo', x.id)));
  barra.addEventListener('change', () => localStorage.setItem('panel-barra', barra.checked ? '1' : ''));
}

const titulo = (t) => { const s = String(t).replace(/[-_]/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
const nombreMarca = (s) => D.marcas.find((m) => m.slug === s)?.nombre || 'Sin marca';
const fecha = (v) => { const d = typeof v === 'string' ? new Date(v.length === 10 ? v + 'T00:00' : v) : new Date(v); return isNaN(d) ? '' : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
const peso = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const deMarca = (l) => filtro ? l.filter((x) => x.marca === filtro) : l;

function avisar(t, deshacer) { const a = $('#aviso'); a.textContent = t; if (deshacer) a.insertAdjacentHTML('beforeend', '<button class="btn llano" data-deshacer>Deshacer</button>'); if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); clearTimeout(reloj); reloj = setTimeout(() => a.hidePopover(), deshacer ? 10000 : 4500); }
// ---------- ayudas con signo de interrogación ----------
const AYUDAS = {
  marca: 'Para qué empresa es. El video usará solo el logo, los colores, la música y el tono de esa marca.',
  tipo: '<b>Video desde cero:</b> se crea con tu idea. <b>Editar un video:</b> arregla uno que ya grabaste. <b>Sacar shorts:</b> corta los mejores momentos de uno largo. <b>Post de imagen:</b> una foto fija para publicar.',
  idea: 'Cuenta con tus palabras qué quieres lograr, qué debe decir y qué no debe aparecer. Mientras más claro, mejor sale el guion. Primero te enseña el guion para que lo apruebes.',
  enlaces: 'Un video que te gusta, para que el tuyo <b>se vea</b> y <b>enganche</b> parecido. De cada enlace se toman dos cosas: <b>el estilo visual</b> (tipo de imagen, encuadre, colores, letras y ritmo) y <b>el gancho</b> (cómo atrapa en los primeros segundos). El tema sale de tu idea, no del enlace. Nunca se copian sus frases, su música ni sus imágenes. Si quieres <b>editar</b> un video tuyo, súbelo en Material.',
  formato: 'La forma del video. 9:16 llena la pantalla del celular; 4:5 y 1:1 son para el feed; 16:9 es horizontal, para YouTube o televisión.',
  duracion: 'Es opcional. Escribe cuántos segundos quieres, por ejemplo “30 s”. Si lo dejas vacío, el guion propone la duración y tú la apruebas.',
  voz: 'Quién narra el video. <b>HeyGen</b> y <b>Google</b> son automáticas: tú no haces nada. Con las demás te damos el texto, lo conviertes en voz en esa herramienta y subes el audio. <b>Sin voz:</b> solo textos, música y efectos.',
  efectos: 'Los golpes, barridos y clics que acompañan la imagen. <b>Los justos:</b> suenan solo en lo importante. <b>Más llamativos:</b> más seguidos y más fuertes, para videos rápidos. <b>Sin efectos:</b> solo voz y música.',
  tresd: 'Tomas hechas con Blender: un frasco, un logo o un texto con volumen y luz de estudio. Es gratis y se calcula en tu computadora, así que el video tarda más. <b>Solo si ayudan:</b> la IA lo propone en el guion cuando vale la pena.',
  sonido: 'Se mide al terminar el video: que el volumen sea el de las redes, que la voz se entienda y que cada efecto caiga con su imagen. Solo mide; no cambia nada.',
  entrega: 'Es opcional. Sirve para recordarte la fecha; no programa ni publica nada.',
  versiones: 'Elige una o varias. Todas salen del mismo video aprobado. Podrás cambiarlo al aprobar la prueba.',
  copys: 'El texto para publicar tu video, adaptado a cada red, con sus hashtags. Elige dónde publicas y se escriben solos al entregar el final. No publica nada: tú copias y pegas.',
  skills: 'Guías que la IA consulta para trabajar mejor. <b>Automático:</b> ella elige según el video. <b>Usar:</b> le pides que la abra. <b>No usar:</b> se la bloqueamos en este video.',
  skillsusadas: 'Las que la IA abrió de verdad mientras hacía el video. <b>Siguió sus instrucciones:</b> leyó esa guía. <b>Usó sus archivos:</b> tomó de ahí sonidos, plantillas o programas. Los videos de antes de esta función salen sin registro.',
  descubrir: '<b>Buscar</b> es al instante y no gasta nada: mira en GitHub y en skills.sh, el directorio abierto de skills. <b>Que la busque la IA</b> tarda alrededor de un minuto y gasta un poco de tu plan: busca también en internet y te explica cada una en español. Nada se instala sin que lo revises.',
  repositorio: 'La IA lee las skills del repositorio y las compara con lo que tu estudio ya sabe hacer. Tarda menos de un minuto y gasta un poco de tu plan. No puede abrir tus archivos ni ejecutar nada mientras lee. Si vuelves a pegar el mismo enlace, verás lo que dijo sin gastar otra vez.',
  material: 'Fotos, videos o logos que quieres que aparezcan. Primero súbelos en la sección Material.',
  peticiones: 'Cada tarjeta es un trabajo. Avanza de Nuevas a Listas; cuando esté en “Te toca a ti”, ábrela para aprobar o responder.',
  virales: 'Videos de otras cuentas que te sirven de inspiración. “Adaptar a mi marca” crea una petición con esa idea; nunca se copia el video.',
  equipo: 'Reparte el trabajo: una IA escribe el guion, otra diseña y otra revisa. Cada una gasta de su propio plan.',
  consumo: 'Cuánto te queda de cada plan antes de que tengas que esperar. Se renueva solo, a la hora indicada.',
  modelo: 'Los modelos ligeros van rápido y gastan poco. Los potentes cuidan más el detalle, pero tardan o gastan más.',
  chrome: 'Los dos usan tu navegador (Chrome, Brave, Edge…) y tu cuenta de Google: la cuota o los créditos que se gastan son los mismos. Cambia de qué plan sale el trabajo de la IA. Claude se conecta con su extensión; Antigravity, con la depuración remota del navegador.',
  opencode: 'Aquí salen los modelos de las cuentas que conectaste. <b>Los gratuitos pueden guardar lo que envías para mejorar el modelo</b>: no los uses con datos privados de tus clientes. Los demás cobran según tu cuenta.',
  ritmo: 'Entre un clip y otro espera 2 minutos. Espera 5 si el anterior no salió, si ya van 6 en 24 horas o si Google avisó ese día de actividad inusual. Son tiempos prudentes: Google no publica sus límites y puede avisar de todos modos.',
  clipsde: '<b>Google Flow</b> usa los créditos de tu plan de Google. <b>Muse</b> es el generador de Meta: no usa créditos, cobra en dólares cada segundo de video a la tarjeta que pongas en su página. Sirve sobre todo cuando Google pide parar o se te acaban los créditos.',
  topemuse: 'Lo máximo que se puede gastar en Muse para este video, sin contar impuestos. El estudio descuenta cada clip antes de pedirlo y se detiene al llegar. Si un clip ya empezado no sale, también lo cuenta como gastado, porque Meta no dice si lo cobra.',
  tope: 'Lo máximo que se puede gastar de tus créditos de Google Flow. Si hace falta más, no genera nada más y te avisa.',
  calidad: 'Todos los clips salen del mismo modelo, para que se parezcan. <b>Más barata:</b> el que menos créditos pide. <b>Mejor:</b> el mejor que quepa en tu máximo.',
};
const ayuda = (k, texto) => `<button type="button" class="ayuda" data-ayuda="${k}" ${texto ? `data-texto="${esc(texto)}"` : ''} aria-label="Ayuda">?</button>`;
function verAyuda(b) {
  const p = $('#pista-ayuda'), t = b.dataset.texto;
  if (t) p.textContent = t; else p.innerHTML = AYUDAS[b.dataset.ayuda] || '';
  if (p.matches(':popover-open')) p.hidePopover();
  p.showPopover(); p.de = b; b.setAttribute('aria-describedby', 'pista-ayuda');
  const r = b.getBoundingClientRect(), a = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(12, Math.min(innerWidth - a - 12, r.left + r.width / 2 - a / 2)) + 'px';
  p.style.top = (r.top - h - 9 > 8 ? r.top - h - 9 : r.bottom + 9) + 'px';
}
function quitarAyuda() { const p = $('#pista-ayuda'); if (p.matches(':popover-open')) p.hidePopover(); p.de?.removeAttribute('aria-describedby'); p.de = null; }
document.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('.ayuda'); if (b) { if ($('#pista-ayuda').de !== b) verAyuda(b); } else if ($('#pista-ayuda').de && $('#pista-ayuda').de !== document.activeElement) quitarAyuda(); });
document.addEventListener('focusin', (e) => { const b = e.target.closest?.('.ayuda'); if (b?.matches(':focus-visible')) verAyuda(b); else if (!b) quitarAyuda(); });
document.addEventListener('scroll', quitarAyuda, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#pista-ayuda').de) { e.preventDefault(); e.stopPropagation(); quitarAyuda(); } }, true);
document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.ayuda')) quitarAyuda(); });

// ---------- lupa sobre las fotos ----------
let conLupa = localStorage.getItem('panel-lupa') !== '0', aumento = 2.5;
const BOTON_LUPA = () => `<button type="button" class="b-lupa" data-lupa aria-pressed="${conLupa}" title="Lupa: pasa el mouse por la foto; con la rueda acercas más"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M10.5 8v5M8 10.5h5"/></svg>Lupa</button>`;
const fotoDe = (e) => (conLupa && e.target.matches?.('.visor img') ? e.target : null);
function moverLupa(img, x, y) {
  const l = $('#lupa'), r = img.getBoundingClientRect(), k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const an = img.naturalWidth * k, al = img.naturalHeight * k, px = x - r.left - (r.width - an) / 2, py = y - r.top - (r.height - al) / 2; // la foto puede no llenar su caja
  if (!(px >= 0 && py >= 0 && px <= an && py <= al)) return quitarLupa();
  if (l.src !== img.src) { l.src = img.src; l.style.backgroundImage = `url("${img.src}")`; }
  if (!l.matches(':popover-open')) l.showPopover();
  const d = l.offsetWidth / 2;
  l.style.backgroundSize = `${an * aumento}px ${al * aumento}px`;
  l.style.backgroundPosition = `${d - px * aumento}px ${d - py * aumento}px`;
  l.style.transform = `translate(${x - d}px,${y - d}px)`;
}
function quitarLupa() { const l = $('#lupa'); if (l.matches(':popover-open')) l.hidePopover(); }
document.addEventListener('pointermove', (e) => { const i = e.pointerType === 'mouse' && fotoDe(e); if (i && i.naturalWidth) moverLupa(i, e.clientX, e.clientY); else quitarLupa(); });
document.addEventListener('wheel', (e) => { const i = fotoDe(e); if (!i || !$('#lupa').matches(':popover-open')) return; e.preventDefault(); aumento = Math.min(8, Math.max(1.5, aumento * (e.deltaY < 0 ? 1.18 : 1 / 1.18))); moverLupa(i, e.clientX, e.clientY); }, { passive: false });
document.addEventListener('pointerleave', quitarLupa); document.addEventListener('keydown', quitarLupa);

// ---------- sugerencias en las cajas de texto ----------
// Se ven en gris mientras la caja está vacía. Tab o → la escriben, ↑ ↓ cambian de sugerencia y Esc la quita. Nada se envía sin que el usuario la acepte.
const enGris = new Map(); // id de la caja -> { l: sugerencias, i: la que se ve, normal: texto de ayuda de siempre }
let sinSug = false;
const sugVista = (c) => { const s = enGris.get(c.id); return s && !c.value ? s.l[s.i] : undefined; };
function sugerir(c, l, normal) {
  const antes = enGris.get(c.id), previa = antes?.l[antes.i]?.texto;
  if (sinSug && c.id === 'spot-idea') l = [];
  enGris.set(c.id, { l, i: Math.max(0, l.findIndex((x) => x.texto === previa)), normal }); // al refrescar se queda la que estaba viendo
  pintarSug(c);
}
function pintarSug(c) {
  const { l, i, normal } = enGris.get(c.id), pie = $(`[data-sugde="${c.id}"]`), otra = l.length > 1;
  c.placeholder = l[i]?.texto || normal;
  c.setAttribute('aria-description', l[i] ? `Sugerencia. Pulsa Tab para usarla${otra ? ', flecha abajo para ver otra' : ''}.` : '');
  pie.hidden = !l[i];
  const h = `<button type="button" data-usasug="${c.id}" title="Usar esta sugerencia" aria-label="Usar la sugerencia"><kbd>Tab</kbd><i>usar</i></button>${otra ? `<button type="button" data-otrasug="${c.id}" title="Ver otra sugerencia" aria-label="Ver otra sugerencia"><kbd>↓</kbd><i>otra</i></button>` : ''}`;
  if (pie.dataset.h !== h) { pie.innerHTML = h; pie.dataset.h = h; }
}
function usarSug(c) { const s = sugVista(c); if (s) { c.value = s.texto; c.dispatchEvent(new Event('input', { bubbles: true })); } c.focus(); }
function otraSug(c, n = 1) { const s = enGris.get(c.id); s.i = (s.i + n + s.l.length) % s.l.length; pintarSug(c); c.focus(); }
document.addEventListener('keydown', (e) => {
  const c = e.target;
  if (!enGris.has(c.id) || !sugVista(c) || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing) return;
  if (e.key === 'Tab' || e.key === 'ArrowRight') { e.preventDefault(); usarSug(c); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); otraSug(c, e.key === 'ArrowDown' ? 1 : -1); }
  else if (e.key === 'Escape' && c.id === 'spot-idea') { sinSug = true; sugerir(c, [], enGris.get(c.id).normal); }
});

// ---------- eliminar y vaciar (se puede deshacer: el servidor solo los aparta) ----------
let quitado = null;
const listas = () => deMarca(D.peticiones).filter((p) => p.estado === 'lista' && situacion(p.id) !== 'trabajando');
const cuantos = (r) => { const n = r.peticiones.length + r.virales.length, s = n === 1 ? '' : 's'; return r.virales.length ? `${n} viral${n === 1 ? '' : 'es'} eliminado${s}` : `${n} ${n === 1 ? 'petición eliminada' : 'peticiones eliminadas'}`; };
async function quitar(que) {
  const r = await api('quitar', que); if (!r) return;
  if ($('#dlg').open) $('#dlg').close();
  if (!r.peticiones.length && !r.virales.length) return avisar('No se eliminó nada: está en marcha o ya no existe.');
  quitado = r; avisar(cuantos(r) + '.', true);
}
function vaciar(tipo) {
  const v = tipo === 'virales', l = v ? deMarca(D.virales) : listas(); if (!l.length) return;
  const n = l.length, donde = filtro ? ` de ${esc(nombreMarca(filtro))}` : new Set(l.map((x) => x.marca)).size > 1 ? ' de todas las marcas' : '';
  porVaciar = v ? { virales: l.map(({ id, marca }) => ({ id, marca })) } : { peticiones: l.map((p) => p.id) };
  mostrar(`<div class="dlg">${CERRAR}<h2>${v ? 'Vaciar virales' : 'Vaciar listas'}</h2><p class="idea">Se ${n === 1 ? 'eliminará' : 'eliminarán'} ${n} ${v ? (n === 1 ? 'viral' : 'virales') : (n === 1 ? 'petición lista' : 'peticiones listas')}${donde}. ${v ? 'Los enlaces y sus notas dejarán de verse aquí.' : 'Tus videos no se borran: siguen en Entregas.'}</p><div class="fila"><button class="btn peligro" data-vaciarya>Eliminar ${n}</button><button class="btn llano" data-cerrar>Cancelar</button></div></div>`, true);
}
let porVaciar = null;
async function copiar(t) { try { await navigator.clipboard.writeText(t); avisar('Copiado: ' + t); } catch { avisar('No se pudo copiar. Texto: ' + t); } }
async function api(accion, datos) {
  try {
    const r = await fetch('/api/' + accion, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    if (!['carpeta', 'enlace', 'skillRevision', 'skillTexto'].includes(accion)) await cargar();
    return j;
  } catch (e) { avisar(e instanceof TypeError ? 'El panel no responde.' : e.message); return null; }
}

const situacion = (id) => D.agente.actual?.id === id ? 'trabajando' : D.agente.cola.some((x) => x.id === id) ? 'cola' : '';
const NOMBRES = { claude: 'Claude', codex: 'Codex', antigravity: 'Antigravity', opencode: 'OpenCode', muse: 'Muse', equipo: 'El equipo', google: 'El estudio', panel: 'El estudio', usuario: 'Tú' };
const PUESTOS = { guion: ['Guion', 'Propone la historia y los textos'], diseno: ['Diseño', 'Construye el video y saca la prueba'], revision: ['Revisión', 'Corrige la prueba y hace el video final'] };
const FASES = [['guion', 'Guion'], ['diseno', 'Diseño'], ['revision', 'Revisión'], ['final', 'Final']];
const HACE = { guion: 'escribiendo el guion', arreglo: 'corrigiendo lo que se rechazó', diseno: 'diseñando', revision: 'revisando', final: 'haciendo el final', flow: 'generando en Flow', voz: 'generando la voz', material: 'generando la voz y los clips', copys: 'escribiendo los copys', skills: 'buscando skills', repo: 'leyendo un repositorio de skills', enlaces: 'viendo tus enlaces' };
// Se acabó el plan de la IA: el panel espera a que se renueve y sigue solo.
const aLas = (t) => { const d = new Date(t), h = d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'a las ' + h : `el ${d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}, ${h}`; };
const haciendo = (a) => `${esc(NOMBRES[a.motor])} está ${HACE[a.fase] || 'trabajando'}${a.modelo ? ` con ${esc(nombreModelo(a.motor, a.modelo) || a.modelo)}` : ''}`;
const chip = (p) => ({ trabajando: `<span class="chip">${esc(NOMBRES[D.agente.actual?.motor])} ${HACE[D.agente.actual?.fase] || 'trabajando'}</span>`, cola: '<span class="chip">En cola</span>' }[situacion(p.id)] || (p.reanuda ? `<span class="chip nar">Sigue ${esc(aLas(p.reanuda.a))}</span>` : '') || { 'por-aprobar': '<span class="chip nar">Por aprobar</span>', 'falta-material': '<span class="chip nar">Falta material</span>' }[p.estado] || '');
const elegido = () => {
  const l = D.agente.motores;
  if (motor === 'equipo') { const falta = Object.values(equipo).map((x) => l.find((m) => m.id === x)).find((m) => !m?.listo); return { id: 'equipo', nombre: 'El equipo', listo: !falta, falta }; }
  return l.find((m) => m.id === motor) || l[0];
};
// ---------- modelo de cada IA ----------
const listaModelos = (ia) => D.agente.motores.find((m) => m.id === ia)?.modelos || [];
const modeloDe = (ia) => { if (ia === 'opencode') return listaModelos(ia).find((x) => x.id === modelos[ia]); const l = listaModelos(ia), m = l.find((x) => x.id === modelos[ia]) || l.find((x) => x.sugerido) || l[0]; return m?.veto && m.relevo ? l.find((x) => x.id === m.relevo) : m; };
const modelosElegidos = () => Object.fromEntries(D.agente.motores.map((m) => [m.id, modeloDe(m.id)?.id]).filter(([, m]) => m));
const nombreModelo = (ia, id) => listaModelos(ia).find((m) => m.id === id)?.nombre || '';
const quienDisena = () => motor === 'equipo' ? equipo.diseno : elegido().id;
function pintarModelo() {
  soltarVetado();
  const l = usados().map((ia) => [ia, modeloDe(ia)]).filter(([, m]) => m), m = modeloDe(quienDisena());
  const elegir = sinModelo();
  $('#b-modelo').hidden = !l.length && !elegir;
  $('#b-modelo').innerHTML = [...l.map(([, x]) => esc(x.nombre)), elegir && 'Elegir modelo de OpenCode'].filter(Boolean).join(' · ') + '<span class="sr-only">. Cambiar modelo</span>';
  $('#muestra').hidden = !m?.nivel;
  if (m?.nivel) { $('#muestra canvas').dataset.demo = m.nivel; $('#muestra b').textContent = m.nombre; $('#muestra').setAttribute('aria-label', `Resultado esperado con ${m.nombre}: ${m.espera} Cambiar modelo`); DEMO.arrancar(); }
}
// Si el modelo guardado dejó de estar disponible, se queda el relevo: no vuelve solo al que gasta más.
function soltarVetado() { const m = listaModelos('claude').find((x) => x.id === modelos.claude); if (m?.veto) { modelos.claude = modeloDe('claude').id; localStorage.setItem('panel-modelos', JSON.stringify(modelos)); } }
async function probarModelo(id, boton) {
  boton.disabled = true; boton.textContent = 'Comprobando…';
  const r = await api('probarmodelo', { modelo: id });
  if (r) avisar(r.error || (r.ok ? `${nombreModelo('claude', id)} ya está disponible.` : `${nombreModelo('claude', id)}: ${r.aviso.toLowerCase()}.`));
  if ($('#dlg .mods')) verModelos('claude');
}
// OpenCode puede traer cientos de modelos: se agrupan por proveedor y se buscan. No se sugiere ninguno.
function verModelosOC() {
  const l = listaModelos('opencode'), m = modeloDe('opencode'), x = D.agente.motores.find((y) => y.id === 'opencode');
  const fila = (o) => `<button class="mod ${o === m ? 'si' : ''}" role="radio" aria-checked="${o === m}" data-modelo="${esc(o.id)}" data-ia="opencode" data-busca="${esc(norma(o.id))}"><span class="mod-n"><b>${esc(o.nombre)}</b></span><small>${esc(o.gasto)}</small></button>`;
  mostrar(`<div class="dlg modelos-oc">${CERRAR}<h2>Elige el modelo ${ayuda('opencode')}</h2>
    <div class="vers">${D.agente.motores.map((y) => `<button class="btn ${y.id === 'opencode' ? 'si' : ''}" aria-pressed="${y.id === 'opencode'}" data-modelos="${y.id}">${esc(y.nombre)}</button>`).join('')}</div>
    <p class="sua">OpenCode conecta casi cualquier IA: OpenRouter, DeepSeek, modelos de tu propia computadora y muchas más. Para un video completo elige un modelo potente; los pequeños suelen quedarse a medias.</p>
    ${!x?.instalado ? '<div class="fila"><button class="btn pri" data-instalar="opencode">Activar OpenCode</button></div>' : `<div class="fila"><input type="search" id="oc-busca" placeholder="Buscar modelo o proveedor" aria-label="Buscar modelo"><button class="btn" data-instalar="opencode">Conectar otra IA</button><button class="btn" data-releer>Actualizar lista</button></div>
    ${l.length ? Object.entries(Object.groupBy(l, (o) => o.grupo)).map(([g, os]) => `<section class="oc-g"><h3>${esc(g)}</h3><div class="mods" role="radiogroup" aria-label="${esc(g)}">${os.map(fila).join('')}</div></section>`).join('') + '<p class="sua" id="oc-nada" hidden>Ningún modelo coincide.</p>' : '<p class="idea">Leyendo tus modelos… Si no aparecen, pulsa “Actualizar lista”.</p>'}`}</div>`, true);
}
const laIA = () => elegido().id === 'equipo' ? equipo.guion : elegido().id; // para un encargo suelto trabaja una sola
// Para lo que trae textos de desconocidos (buscar skills, leer un repositorio): si la elegida no puede hacerlo sin riesgo, lo hace otra que esté lista.
const iaFuera = () => { const l = D.agente.motores, m = laIA(); return l.find((x) => x.id === m)?.fuera !== false ? m : (l.find((x) => x.fuera && iaLista(x.id)) || l.find((x) => x.fuera)).id; };
const iaLista = (m = laIA()) => !!D.agente.motores.find((x) => x.id === m)?.listo && !sinModelo([m]);
const prepararIA = (m = laIA()) => D.agente.motores.find((x) => x.id === m)?.listo ? verModelos(m) : instalar(m);
const sinModelo = (ias = usados()) => ias.includes('opencode') && !!D.agente.motores.find((m) => m.id === 'opencode')?.listo && !modeloDe('opencode');
function verModelos(ia) {
  ia = ia || (sinModelo() ? 'opencode' : quienDisena());
  if (ia === 'opencode') return verModelosOC();
  const l = listaModelos(ia), m = modeloDe(ia);
  mostrar(`<div class="dlg modelos"><div class="mod-ver">${m ? `<canvas data-demo="${m.nivel}" width="270" height="480" aria-hidden="true"></canvas><p class="sua chico">Muestra ilustrativa dibujada por el panel, no por el modelo. El resultado real depende también de tu idea, la marca y tus grabaciones.</p>` : ''}</div><div>${CERRAR}<h2>Elige el modelo ${ayuda('modelo')}</h2>
    <div class="vers">${D.agente.motores.map((x) => `<button class="btn ${x.id === ia ? 'si' : ''}" aria-pressed="${x.id === ia}" data-modelos="${x.id}">${esc(x.nombre)}</button>`).join('')}</div>
    ${m ? `<div class="mods" role="radiogroup" aria-label="Modelo">${l.map((x) => `<button class="mod ${x === m ? 'si' : ''}" role="radio" aria-checked="${x === m}" data-modelo="${esc(x.id)}" data-ia="${ia}" ${x.veto ? 'disabled' : ''}><span class="mod-n"><b>${esc(x.nombre)}</b>${x.veto ? `<i class="chip veto">${esc(x.veto)}</i>` : x.sugerido ? '<i class="chip">Sugerido</i>' : ''}<span class="nivel" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i class="${n <= x.nivel ? 'on' : ''}"></i>`).join('')}</span></span><span>${esc(x.para)}</span><small>${esc(x.ritmo)} · ${esc(x.gasto)}</small></button>${x.veto ? `<button class="btn llano comprobar" data-probarmodelo="${esc(x.id)}">Comprobar ${esc(x.nombre)} otra vez</button>` : ''}`).join('')}</div>
    <div class="esperar" aria-live="polite"><b>Qué esperar de ${esc(m.nombre)}</b><p>${esc(m.espera)}</p></div>` : `<p class="idea">Cuando actives ${esc(NOMBRES[ia])} aparecerán aquí sus modelos.</p>`}</div></div>`);
  DEMO.arrancar();
}
const quienTrabaja = () => { const m = elegido(); return { motor: m.id, equipo: m.id === 'equipo' ? equipo : undefined, modelos: modelosElegidos() }; };
async function empezar(id) {
  const m = elegido();
  if (!m.listo) { instalar(); return; }
  if (sinModelo()) { verModelos('opencode'); avisar('Elige un modelo de OpenCode y vuelve a pulsar “Empezar ya”.'); return; }
  const r = await api('empezar', { id, ...quienTrabaja() });
  if (r) avisar(r.espera ? 'En cola: empieza cuando termine la petición actual.' : m.nombre + ' ya está trabajando en ella.');
  return r;
}
const SIS = () => D.agente.sistema || 'windows';
const INSTALA_CLAUDE = 'curl -fsSL https://claude.ai/install.sh | bash', OPENCODE = [['Instalar OpenCode', 'npm install -g opencode-ai'], ['Conectar tu IA (elige el proveedor de la lista)', 'opencode auth login']];
const PASOS_UNIX = { claude: [['Instalar Claude Code', INSTALA_CLAUDE], ['Iniciar sesión con tu cuenta', '~/.local/bin/claude auth login']], codex: [['Instalar Codex', 'npm install -g @openai/codex'], ['Iniciar sesión con tu cuenta de ChatGPT', 'codex login']], antigravity: [['Abrir Antigravity e iniciar sesión', 'agy']], opencode: OPENCODE, muse: [['Instalar Muse Code', 'curl -fsSL https://dev.meta.ai/install.sh | bash'], ['Abrir Muse e iniciar sesión con tu cuenta de Meta', '~/.local/bin/muse']] };
const PASOS = {
  claude: [['Instalar Claude Code', 'irm https://claude.ai/install.ps1 | iex'], ['Iniciar sesión con tu cuenta', '& "$HOME\\.local\\bin\\claude.exe" auth login']],
  codex: [['Iniciar sesión con tu cuenta de ChatGPT', '& (Get-ChildItem "$env:LOCALAPPDATA\\OpenAI\\Codex\\bin\\*\\codex.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName login']],
  antigravity: [['Abrir Antigravity e iniciar sesión', '& "$env:LOCALAPPDATA\\agy\\bin\\agy.exe"']],
  // El atajo .cmd evita el bloqueo de scripts que trae PowerShell de fábrica.
  opencode: OPENCODE.map(([t, c]) => [t, c.replace(/^(npm|opencode)/, '$1.cmd')]),
  muse: [['Instalar Muse Code', 'irm https://dev.meta.ai/install.ps1 | iex'], ['Abrir Muse e iniciar sesión con tu cuenta de Meta', '& "$env:LOCALAPPDATA\\Programs\\muse\\muse.cmd"']],
};
function instalar(cual) {
  const m = D.agente.motores.find((x) => x.id === cual) || elegido().falta || elegido(), win = SIS() === 'windows', pasos = (win ? PASOS : PASOS_UNIX)[m.id];
  const falta = m.instalado ? '' : { claude: '', codex: win ? 'Primero instala la app de Codex desde la página de OpenAI. ' : '', opencode: '', muse: '', antigravity: 'Primero instala Antigravity CLI desde antigravity.google. ' }[m.id];
  mostrar(`<div class="dlg">${CERRAR}<h2>${m.listo ? 'Conectar otra IA' : 'Activar ' + esc(m.nombre)}</h2><p class="idea">${falta}Se hace una sola vez. Abre ${win ? 'PowerShell desde el menú Inicio' : 'la Terminal'} y pega ${pasos.length > 1 ? 'estos comandos, uno por uno' : 'este comando'}.</p>
    ${pasos.map(([t, c]) => `<div class="grupo"><h3>${esc(t)}</h3><div class="fila" style="margin:0"><code>${esc(c)}</code><button class="btn" data-copiar="${esc(c)}">Copiar</button></div></div>`).join('')}${m.id === 'opencode' ? '<div class="grupo"><h3>Usar modelos de tu computadora</h3><p class="sua">Instala Ollama o LM Studio y descarga un modelo. Luego conéctalo siguiendo <a href="https://opencode.ai/docs/providers/" target="_blank" rel="noopener noreferrer">la guía de OpenCode</a>. No sale nada de tu equipo, pero necesitas una computadora potente.</p></div>' : m.id === 'muse' ? '<div class="grupo"><h3>Antes de activarla</h3><p class="sua"><b>Es nueva y todavía no se ha probado con una cuenta real.</b> Es la IA de Meta y necesita su propia suscripción: mira los planes en <a href="https://dev.meta.ai/docs/muse-code" target="_blank" rel="noopener noreferrer">su página</a>. De fábrica, Meta puede entrenar su IA con lo que le envías. El estudio apaga eso en cada video, aunque así el plan rinde menos. Si abres Muse por tu cuenta, apágalo tú en sus ajustes: se llama Contributor mode.</p></div>' : ''}<p class="idea">Después vuelve aquí: el panel lo detecta en unos segundos. Tus contraseñas y claves las guarda ${esc(m.nombre)}; el panel nunca las ve.</p></div>`);
}

// ---------- cuánto queda de cada plan ----------
let gasto = null, gastoVisto = 0;
const usados = () => motor === 'equipo' ? [...new Set(Object.values(equipo))] : [elegido().id];
// Antigravity reparte su plan en dos grupos: cuenta el del modelo elegido.
const propios = (id) => (gasto?.[id]?.limites || []).filter((l) => !l.grupo || l.grupo === (modeloDe(id)?.grupo || 'Gemini'));
const nivel = (q) => q <= 10 ? 'poco' : q <= 30 ? 'medio' : '';
const barra = (l) => `<span class="barra ${nivel(l.queda)}"><i style="width:${l.queda}%"></i></span>`;
const cuando = (t) => { if (!t) return ''; const m = Math.round((t - Date.now()) / 60000); return m <= 0 ? 'ya se renovó' : m < 60 ? `se renueva en ${m} min` : m < 1440 ? `se renueva en ${Math.floor(m / 60)} h ${m % 60} min` : 'se renueva el ' + new Date(t).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
async function medirGasto(ya) {
  if (!ya && Date.now() - gastoVisto < 5 * 60000) return;
  gastoVisto = Date.now();
  try { const r = await fetch('/api/consumo' + (ya ? '?ya' : '')); if (r.ok) { gasto = await r.json(); pintarConsumo(); if ($('#dlg .gastos')) verConsumo(); } } catch { /* sin panel: ya lo avisa la franja de arriba */ }
}
function pintarConsumo() {
  // Lo que antes frena el trabajo es el límite más bajo de cada agente.
  const l = usados().map((id) => [id, propios(id).toSorted((a, b) => a.queda - b.queda)[0]]).filter(([, x]) => x);
  $('#b-consumo').hidden = !gasto;
  $('#b-consumo').innerHTML = l.map(([id, x]) => `<span class="linea-c"><span>${esc(NOMBRES[id])}</span><b>${x.queda}%</b></span>${barra(x)}`).join('') || 'Ver consumo';
  $('#b-consumo').setAttribute('aria-label', 'Ver cuánto queda. ' + l.map(([id, x]) => `${NOMBRES[id]}: queda ${x.queda}%`).join('. '));
}
function verConsumo() {
  const fila = (m) => {
    const d = gasto?.[m.id], ls = d?.limites || [];
    const por = Object.entries(Object.groupBy(ls, (x) => x.grupo || ''));
    return `<div class="grupo"><h3>${esc(m.nombre)}</h3>${ls.length ? por.map(([g, l]) => (g ? `<p class="sua chico gr">Modelos ${esc(g)}</p>` : '') + l.map((x) => `<div class="limite"><div class="linea-c"><span>${esc(x.nombre)}</span><b>Queda ${x.queda}%</b></div>${barra(x)}<small>${esc(cuando(x.reinicia) || 'sin usar')}</small></div>`).join('')).join('') + (d.error ? `<p class="sua chico">${esc(d.error)} Este dato es de las ${new Date(d.visto).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}.</p>` : '') : `<p class="sua">${!m.listo ? 'Falta activarlo.' : m.id === 'opencode' ? 'Depende de cada proveedor. Míralo en su página; con modelos de tu computadora no se gasta nada.' : ['codex', 'muse'].includes(m.id) ? 'El panel todavía no puede consultar su consumo.' : esc(d?.error || 'Consultando…')}</p>`}</div>`;
  };
  mostrar(`<div class="dlg gastos">${CERRAR}<h2>Cuánto te queda ${ayuda('consumo')}</h2><p class="sua">Los planes informan un porcentaje, no un número de tokens. Consultarlo no gasta nada.</p>${D.agente.motores.map(fila).join('')}<div class="fila"><button class="btn" data-medir>Actualizar</button></div></div>`, true);
}

function verEquipo() {
  mostrar(`<form class="dlg form" data-guardaequipo><div><button type="button" class="btn llano cierra" data-cerrar>Cancelar</button><h2>Trabajar en equipo ${ayuda('equipo')}</h2><p class="sua">Cada agente hace la parte que mejor le va. Tú sigues aprobando el guion y la prueba; del diseño a la revisión pasan solos.</p></div>
    ${Object.entries(PUESTOS).map(([k, [t, ay]]) => `<label class="campo"><span>${t}</span><select name="${k}">${D.agente.motores.map((m) => `<option value="${m.id}" ${m.id === equipo[k] ? 'selected' : ''}>${esc(m.nombre)}${m.listo ? '' : ' (falta activar)'}</option>`).join('')}</select><small>${ay}</small></label>`).join('')}
    <div class="fila"><button class="btn pri">Usar este equipo</button></div></form>`, true);
}

// ---------- piezas ----------
const img = (r) => `<img loading="lazy" src="${esc(mini(r))}" alt="">`;
function pieza({ attr, ruta, nombre, sub, chapa, audio, extra = '' }) {
  return `<button class="pieza ${extra}" ${attr}><span class="marco ${ruta ? '' : 'falla'} ${audio ? 'audio' : ''}">${ruta ? img(ruta) : ''}${chapa ? `<span class="chapa">${esc(chapa)}</span>` : ''}</span><b>${esc(nombre)}</b><small>${esc(sub)}</small></button>`;
}
const piezaEntrega = (g) => pieza({ attr: `data-entrega="${esc(g.clave)}"`, ruta: g.versiones[0].ruta, nombre: titulo(g.tema), sub: [fecha(g.fecha), filtro ? '' : nombreMarca(g.marca)].filter(Boolean).join(' · '), chapa: g.versiones[0].tipo === 'image' ? 'Imagen' : (g.versiones[0].duracion.match(/[\d.]+ ?s/) || ['Video'])[0].replace(/\.0+ /, ' ') });
const piezaProyecto = (p) => pieza({ attr: `data-proyecto="${esc(p.id)}"`, ruta: (p.previews[0] || p.hojas[0])?.ruta, nombre: titulo(p.nombre), sub: [fecha(p.fecha), filtro ? '' : nombreMarca(p.marca)].filter(Boolean).join(' · '), chapa: p.previews.length ? (p.previews.length === 1 ? '1 prueba' : p.previews.length + ' pruebas') : '' });
const cuenta = (n, uno, varios) => n ? n + ' ' + (n === 1 ? uno : varios) : '';
const partes = (b) => [cuenta(b.videos, 'video', 'videos'), cuenta(b.imagenes, 'imagen', 'imágenes'), cuenta(b.audios, 'audio', 'audios')].filter(Boolean);
const piezaBorrador = (b) => pieza({ attr: `data-borrador="${esc(b.id)}"`, ruta: b.portada, nombre: titulo(b.nombre), sub: [fecha(b.fecha), filtro ? '' : nombreMarca(b.marca)].filter(Boolean).join(' · '), chapa: partes(b)[0] });
const piezaMaterial = (m, extra) => pieza({ attr: `data-material="${esc(m.ruta)}"`, ruta: m.tipo === 'audio' ? null : m.ruta, nombre: m.nombre, sub: [fecha(m.fecha), peso(m.peso), filtro ? '' : nombreMarca(m.marca)].filter(Boolean).join(' · '), chapa: m.externo ? 'Subido por ti' : { video: 'Video', image: 'Imagen' }[m.tipo], audio: m.tipo === 'audio', extra });

// ---------- vistas ----------
const fmt = (f) => String(f || '').replace(/^(\d+)x(\d+)$/, '$1:$2');
const contar = (l, uno, varios) => l.length + ' ' + (l.length === 1 ? uno : varios);
function pintar(forzar) {
  if (!D) return;
  pintarTema();
  const turno = deMarca(D.peticiones).filter((p) => /por-aprobar|falta-material/.test(p.estado)).length;
  const grupo = (t, l) => (t ? `<h4>${t}</h4>` : '') + l.map((v) => `<a href="#${v}" class="${v === vista ? 'si' : ''}" ${v === vista ? 'aria-current="page"' : ''}>${icono(v)}${TITULOS[v]}${v === 'inicio' && turno ? `<span class="ojo" title="Te toca a ti">${turno}</span>` : ''}</a>`).join('');
  $('#nav').innerHTML = grupo('', ['inicio']) + grupo('Biblioteca', ['videos', 'proyectos', 'borradores', 'material']) + grupo('Estudio', ['virales', 'marcas', 'skills', 'guia']);
  for (const v of ['inicio', 'virales', 'marcas', 'skills', 'guia']) $('#v-' + v).hidden = vista !== v;
  $('#v-lista').hidden = !VISTAS[vista];
  const enVideos = vista === 'skills' && detalle === 'videos';
  $('#c-buscar').hidden = !VISTAS[vista] && !['virales', 'guia'].includes(vista) && !(vista === 'skills' && detalle !== 'descubrir');
  $('#filtro').hidden = ['guia', 'marcas', 'skills'].includes(vista) && !enVideos;
  $('#titulo').textContent = TITULOS[vista];
  pintarMotor();
  if (vista === 'inicio') pintarInicio(); else if (vista === 'marcas') pintarMarcas(forzar); else if (vista === 'virales') pintarVirales(); else if (vista === 'skills') pintarSkills(); else if (vista === 'guia') { if (forzar) pintarGuia(); } else pintarLista();
}
function pintarMotor() {
  const a = D.agente, m = elegido();
  if (!$('#motor').matches(':focus-within')) $('#motor').innerHTML = `<option value="equipo" ${m.id === 'equipo' ? 'selected' : ''}>En equipo</option>` + a.motores.map((x) => `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${esc(x.nombre)}${x.listo ? '' : ' (falta activar)'}</option>`).join('');
  $('#estado-agente').innerHTML = a.actual ? `<i class="pto va"></i>${haciendo(a.actual)}` : m.id === 'equipo' && m.listo ? `<i class="pto"></i><span class="sr-only">${Object.entries(PUESTOS).map(([k, [t]]) => `${t}: ${esc(NOMBRES[equipo[k]])}`).join('. ')}</span>` : m.listo ? `<i class="pto"></i><span class="sr-only">${esc(m.nombre)} está libre</span>` : `<i class="pto no"></i>Falta un paso. <button class="btn llano" style="min-height:30px;padding:2px 6px" data-instalar>Activar${m.falta ? ' ' + esc(m.falta.nombre) : 'lo'}</button>`;
  $('#b-equipo').hidden = m.id !== 'equipo';
  $('.motor').classList.toggle('quieto', !a.actual && !!m.listo); $('.motor').classList.toggle('en-equipo', m.id === 'equipo');
  pintarConsumo(); pintarModelo();
}
// ---------- bienvenida y revisión del equipo ----------
// Se ve hasta que exista la primera petición; después no vuelve aunque se vacíe el tablero.
function pintarBienvenida() {
  if (D.peticiones.length || D.entregas.length) localStorage.setItem('panel-bienvenida', 'hecha');
  const ver = !D.marcas.length || localStorage.getItem('panel-bienvenida') !== 'hecha', ia = elegido().listo && !sinModelo(), marca = D.marcas.length > 0;
  $('#bienvenida').hidden = !ver;
  for (const s of document.querySelectorAll('#v-inicio>section:not(#bienvenida):not(.foco)')) s.hidden = ver;
  $('.foco').classList.toggle('nuevo', ver);
  if (ver) $('#saludo').textContent = 'Te damos la bienvenida. Tres pasos y tu primer video.';
  if (!ver) return;
  const ahora = !ia ? 0 : !marca ? 1 : 2;
  const pasos = [['Elige tu IA', ia ? `${elegido().nombre} ya puede trabajar. Puedes cambiarla abajo a la izquierda.` : 'Elige con cuál trabajar en “Trabajar con” y actívala. Vale Claude, Codex, Antigravity, Muse o casi cualquier otra con OpenCode.', ia ? '' : `<button class="btn pri" ${elegido().listo ? 'data-modelos' : 'data-instalar'}>${elegido().listo ? 'Elegir modelo' : 'Activar ' + esc(elegido().falta?.nombre || elegido().nombre)}</button>`],
    ['Crea tu marca', marca ? `${D.marcas[0].nombre} está lista. Sube su logo y su música en Marcas.` : 'Nombre, colores y tono. Todos los videos usarán esos datos.', marca ? '' : `<button class="btn ${ahora === 1 ? 'pri' : ''}" data-nuevamarca>Crear marca</button>`],
    ['Pide tu primer video', 'Escribe la idea. Primero te enseña el guion y nada se construye sin que lo apruebes.', marca ? `<button class="btn ${ahora === 2 ? 'pri' : ''}" data-pedir="${esc(D.marcas[0].slug)}">Pedir video</button>` : '']];
  const h = `<ol class="bien">${pasos.map(([t, d, b], i) => `<li class="${i < ahora ? 'ya' : i === ahora ? 'va' : ''}"><i aria-hidden="true">${i < ahora ? '✓' : i + 1}</i><h3>${t}${i < ahora ? '<span class="sr-only"> (hecho)</span>' : ''}</h3><p>${esc(d)}</p>${b}</li>`).join('')}</ol><p class="sua">¿Algo no funciona? <button class="btn llano" data-revisar>Revisar mi equipo</button></p>`;
  if ($('#bienvenida').dataset.h !== h) { $('#bienvenida').innerHTML = h; $('#bienvenida').dataset.h = h; }
}
async function verRevision() {
  mostrar(`<div class="dlg revision">${CERRAR}<h2>Revisar mi equipo</h2><p class="sua">Comprobando los programas que usa el estudio…</p></div>`, true);
  let l; try { const r = await fetch('/api/equipo'); if (!r.ok) throw 0; l = await r.json(); } catch { if ($('#dlg .revision')) $('#dlg .revision .sua').textContent = 'No se pudo revisar. Cierra la ventana negra del panel y vuelve a abrirlo.'; return; }
  if (!$('#dlg .revision')) return;
  const ias = D.agente.motores.filter((m) => m.listo), falta = l.filter((x) => !x.ok && !x.opcional).length + (ias.length ? 0 : 1);
  const fila = (x) => `<li class="${x.ok ? 'ok' : x.opcional ? 'op' : 'no'}"><i aria-hidden="true">${x.ok ? '✓' : x.opcional ? '–' : '!'}</i><div><b>${esc(x.nombre)}</b><span>${esc(x.ok ? x.detalle || 'Listo' : x.opcional ? 'Opcional' : x.detalle || 'Falta')}</span><small>${esc(x.ok ? x.para : x.para + '. ' + x.arreglo)}</small>${x.accion && !x.ok ? `<button class="btn" data-${x.accion[0]}>${esc(x.accion[1])}</button>` : ''}</div></li>`;
  $('#dlg .revision').innerHTML = `${CERRAR}<h2>Revisar mi equipo</h2><p class="sua">${falta ? (falta === 1 ? 'Falta una cosa' : `Faltan ${falta} cosas`) + ' para hacer videos.' : 'Todo listo para hacer videos.'}</p><ul class="rev">${fila({ nombre: 'Tu IA', ok: ias.length > 0, detalle: ias.map((m) => m.nombre).join(', '), para: 'Escribe los guiones y construye los videos', arreglo: 'Activa al menos una en “Trabajar con”.' })}${l.map(fila).join('')}</ul><div class="fila"><button class="btn" data-revisar>Revisar otra vez</button></div>`;
}
function pintarInicio() {
  const h = new Date().getHours(), ps = deMarca(D.peticiones), a = D.agente;
  $('#saludo').textContent = (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches') + '. ¿Qué hacemos hoy?';
  pintarBienvenida();
  sugerir($('#spot-idea'), SUGERENCIAS.inicio(D, filtro), 'Escribe la idea de tu próximo video');
  $('#vivo').innerHTML = a.actual ? `<button class="vivo" data-${a.actual.copys ? `copys="${esc(a.actual.copys)}"` : a.actual.repo ? 'verrepo' : a.actual.busca ? 'irdescubrir' : `peticion="${esc(a.actual.id)}"`}${a.actual.atencion ? ' data-ojo' : ''}><i class="pto va"></i><div><b>${haciendo(a.actual)}${a.cola.length ? ` · ${a.cola.length} en cola` : ''}</b><span>${esc(a.actual.actividad)}</span></div></button>` : '';
  $('#tablero').innerHTML = COLUMNAS.map(([nom, color, estados, vacio]) => {
    const l = ps.filter((p) => estados.includes(p.estado === 'nueva' && situacion(p.id) === 'trabajando' ? 'en-proceso' : p.estado));
    const fin = estados.includes('lista');
    return `<div class="col" style="--c:${color}"><h3>${nom}${fin && l.length ? '<button class="btn llano vaciar" data-vaciar="listas">Vaciar</button>' : ''}<span>${l.length}</span></h3>${l.map((p) => `${fin ? '<div class="con-x">' : ''}<button class="ficha" data-peticion="${esc(p.id)}">${estados.includes('por-aprobar') ? vistaPrevia(p) : ''}${chip(p)}<small>${esc(nombreMarca(p.marca))}</small><p>${esc(p.idea)}</p><small>${esc([TIPOS[p.tipo], p.tipo === 'virales' ? '' : fmt(p.formato), p.entrega && 'para el ' + fecha(p.entrega)].filter(Boolean).join(' · '))}</small></button>${fin ? `<button class="quita" data-quitapeticion="${esc(p.id)}" title="Eliminar" aria-label="Eliminar petición: ${esc(p.idea.slice(0, 60))}">×</button></div>` : ''}`).join('') || `<p class="vacio">${vacio}</p>`}</div>`;
  }).join('');
  $('#ultimas').innerHTML = deMarca(D.entregas).slice(0, 12).map(piezaEntrega).join('') || '<p class="sua">Todavía no hay entregas.</p>';
}
// Lo último que hay que revisar: el video si lo hay; si no, la imagen que acompaña al guion.
const vistaPrevia = (p) => p.medios[0] ? `<span class="previa ${p.medios[0].tipo === 'video' ? 'vid' : ''}"><img loading="lazy" src="${esc(mini(p.medios[0].ruta))}" alt=""></span>` : '';
const buscado = () => $('#buscar').value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_]/g, ' ');
const norma = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_]/g, ' ');
function pintarLista() {
  const q = buscado();
  const [todo, pinta, txt] = { videos: [D.entregas, piezaEntrega, (g) => g.tema + ' ' + g.tipo + ' ' + g.versiones[0].descripcion], proyectos: [D.proyectos, piezaProyecto, (p) => p.nombre], borradores: [D.borradores, piezaBorrador, (b) => b.nombre], material: [D.material, (m) => piezaMaterial(m, ''), (m) => m.nombre] }[vista];
  const l = deMarca(todo).filter((x) => !q || norma(txt(x)).includes(q));
  $('#titulo').innerHTML = `${VISTAS[vista]}<small>${l.length}</small>`;
  const zona = vista === 'material' && !q ? (filtro ? zonaHTML({ destino: 'externo', marca: filtro, texto: 'Subir material', sub: 'Clips de Google Flow, fotos, audios' }) : '') : '';
  $('#lista').innerHTML = zona + l.slice(0, limite).map(pinta).join('') + (l.length ? '' : `<div class="nada"><h3>${q ? 'Nada coincide con tu búsqueda' : 'Aquí no hay nada todavía'}</h3></div>`);
  $('#mas').hidden = l.length <= limite;
}

// ---------- subir archivos ----------
const zonaHTML = ({ destino, marca, texto, sub, id = '', indice = '', acepta = '', varios = true }) => `<label class="zona" data-destino="${destino}" data-marca="${esc(marca)}" data-id="${esc(id)}" data-indice="${indice}">${icono('subir')}<b>${esc(texto)}</b><small>${esc(sub)}</small><input type="file" ${varios ? 'multiple' : ''} ${acepta ? `accept="${acepta}"` : ''}></label>`;
function subirUno(archivo, marca, destino, nombre, avance) {
  return new Promise((ok, mal) => {
    const x = new XMLHttpRequest();
    x.open('PUT', '/api/subir?' + new URLSearchParams({ marca, destino, nombre: nombre || archivo.name }));
    x.upload.onprogress = (e) => e.lengthComputable && avance?.(Math.round(e.loaded / e.total * 100));
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { /* respuesta vacía */ } x.status === 200 ? ok(j.ruta) : mal(new Error(j.error || 'No se pudo subir.')); };
    x.onerror = () => mal(new Error('Se cortó la subida.'));
    x.send(archivo);
  });
}
async function recibir(zona, archivos) {
  const d = { ...zona.dataset }, txt = $('small', zona);
  if (!archivos.length) return;
  subiendo++;
  let bien = 0;
  try {
    for (const a of archivos) {
      const ruta = await subirUno(a, d.marca, d.destino, '', (n) => { txt.textContent = `${a.name}: ${n} %`; });
      bien++;
      if (d.id) { await api('externo', { id: d.id, indice: Number(d.indice), ruta }); break; }
    }
    avisar(bien === 1 ? 'Archivo subido.' : bien + ' archivos subidos.');
  } catch (e) { avisar(e.message); }
  subiendo--;
  firma = ''; await cargar();
  if (d.id && $('#dlg').open) verPeticion(d.id);
}
for (const ev of ['dragover', 'dragleave', 'drop']) document.addEventListener(ev, (e) => {
  const z = e.target.closest?.('.zona');
  if (ev !== 'dragleave' && e.dataTransfer?.types.includes('Files')) e.preventDefault(); // que soltar fuera no abra el archivo
  if (!z) return;
  z.classList.toggle('sobre', ev === 'dragover');
  if (ev === 'drop') recibir(z, [...e.dataTransfer.files]);
});

// ---------- virales ----------
const plataforma = (u) => { try { const h = new URL(u).hostname; return /tiktok/.test(h) ? 'TikTok' : /instagram/.test(h) ? 'Instagram' : /youtu/.test(h) ? 'YouTube' : /facebook|fb\./.test(h) ? 'Facebook' : h.replace('www.', ''); } catch { return 'Enlace'; } };
function pintarVirales() {
  $('#b-vaciavirales').hidden = !deMarca(D.virales).length || !!buscado();
  const q = buscado(), l = deMarca(D.virales).filter((v) => !q || norma([v.titulo, v.gancho, v.porque, v.adaptar, v.cuenta].join(' ')).includes(q));
  const dato = (t, x) => x ? `<div><dt>${t}</dt><dd>${esc(x)}</dd></div>` : '';
  $('#vir-lista').innerHTML = l.map((v) => `<article><span class="chip">${esc(plataforma(v.url))}</span> <span class="sua chico">${esc([filtro ? '' : nombreMarca(v.marca), fecha(v.fecha), v.origen && v.origen !== 'usuario' ? 'Encontrado por ' + (NOMBRES[v.origen] || v.origen) : ''].filter(Boolean).join(' · '))}</span>
    <h3>${esc(v.titulo || 'Sin título')}</h3>${v.cuenta ? `<p class="sua chico">${esc(v.cuenta)}</p>` : ''}
    <dl>${dato('Gancho', v.gancho)}${dato('Por qué funciona', v.porque)}${dato('Cómo adaptarlo', v.adaptar)}${dato('Evitar', v.evitar)}</dl>
    <div class="fila"><button class="btn pri" data-adaptar="${esc(v.id)}" data-marca="${esc(v.marca)}">Adaptar a mi marca</button>${v.url ? `<a class="btn" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Ver video</a>` : ''}<button class="btn llano" data-viral="${esc(v.id)}" data-marca="${esc(v.marca)}">Anotar</button><button class="btn llano rojo" data-quitaviral="${esc(v.id)}" data-marca="${esc(v.marca)}">Eliminar</button></div></article>`).join('')
    || `<div class="nada"><h3>${q ? 'Nada coincide con tu búsqueda' : 'Tu colección de virales está vacía'}</h3>${q ? '' : '<p class="sua">Guarda un enlace arriba, o pulsa “Buscar tendencias” para que el agente encuentre ejemplos de tu giro y te explique por qué funcionan.</p>'}</div>`;
}
function verViral(id, marca) {
  const v = D.virales.find((x) => x.id === id && x.marca === marca); if (!v) return;
  const c = (k, t, ay) => `<label class="campo"><span>${t}</span><textarea name="${k}" maxlength="1500" style="min-height:64px" placeholder="${ay}">${esc(v[k])}</textarea></label>`;
  mostrar(`<form class="dlg form" data-guardaviral="${esc(id)}" data-marca="${esc(marca)}"><div><button type="button" class="btn llano cierra" data-cerrar>Cancelar</button><h2>Anotar viral</h2><p class="sua"><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.url)}</a></p></div>
    <label class="campo"><span>Título</span><input name="titulo" maxlength="200" value="${esc(v.titulo)}" placeholder="De qué trata"></label><label class="campo"><span>Cuenta</span><input name="cuenta" maxlength="100" value="${esc(v.cuenta)}" placeholder="@cuenta"></label>
    ${c('gancho', 'Gancho', 'Qué pasa en los primeros 2 segundos')}${c('porque', 'Por qué funciona', 'Qué te hizo quedarte a verlo')}${c('adaptar', 'Cómo adaptarlo', 'Cómo se vería en tu marca')}${c('evitar', 'Evitar', 'Lo que no va con tu marca')}
    <div class="fila"><button class="btn pri">Guardar</button><button type="button" class="btn llano" data-quitaviral="${esc(id)}" data-marca="${esc(marca)}">Eliminar</button></div></form>`, true);
}
// ---------- skills ----------
const ORIGEN = (s) => !s.panel ? 'Del estudio' : s.panel.origen === 'github' ? 'GitHub' : 'Escrita por ti';
const nombreSkill = (id) => D.skills.find((x) => x.id === id)?.nombre || bonito(String(id).split(':').pop());
const bonito = (id) => titulo(id).replace(/\byoutube\b|^yt\b/gi, 'YouTube').replace(/\btiktok\b/gi, 'TikTok').replace(/\b(seo|ugc|ai|3d)\b/gi, (x) => x.toUpperCase());
// Redibuja solo si algo cambió, y sin repetir la animación de entrada.
const pon = (el, h) => { if (el.puesto === h) return; el.classList.toggle('quieta', el.puesto !== undefined); el.innerHTML = h; el.puesto = h; };
// Lo que abrió la IA en una entrega, sumando sus versiones. null: nadie lo anotó.
const usadasEn = (g) => g.versiones.some((v) => v.skills) ? [...new Set(g.versiones.flatMap((v) => (v.skills?.lista || []).map((s) => s.id)))] : null;
const vecesUsada = (l) => { const m = new Map(); for (const g of l) for (const id of usadasEn(g) || []) m.set(id, (m.get(id) || 0) + 1); return m; };
const PESTANAS = [['', 'Mis skills'], ['videos', 'En cada video'], ['descubrir', 'Descubrir']];
let porSkill = '', directa = null, pediIA = false, todasSk = false;
function pintarSkills() {
  const tab = PESTANAS.some(([k]) => k === detalle) ? detalle : '';
  pon($('#s-tabs'), PESTANAS.map(([k, t]) => `<a class="btn ${k === tab ? 'si' : ''}" href="#skills${k && '/' + k}" ${k === tab ? 'aria-current="page"' : ''}>${t}</a>`).join(''));
  for (const [k] of PESTANAS) $('#s-' + (k || 'mias')).hidden = k !== tab;
  ({ '': pintarMias, videos: pintarUsadas, descubrir: pintarDescubrir })[tab]();
}
function pintarMias() {
  const q = buscado(), veces = vecesUsada(D.entregas), l = D.skills.filter((s) => !q || norma([s.id, s.nombre, s.para, s.descripcion].join(' ')).includes(q));
  const tarjeta = (s) => { const n = veces.get(s.id), nom = esc(nombreSkill(s.id)); return `<article class="ficha skill ${s.activa ? '' : 'apagada'}"><button class="skill-ver" data-verskill="${esc(s.id)}"><b>${nom}</b><p>${esc(s.para || s.descripcion || 'Sin descripción')}</p><small>${esc([s.activa ? '' : 'Apagada', s.panel ? ORIGEN(s) : '', n ? `Usada en ${n} ${n === 1 ? 'entrega' : 'entregas'}` : ''].filter(Boolean).join(' · '))}</small></button>${s.base ? '' : `<button type="button" role="switch" class="int" aria-checked="${s.activa}" data-enciende="${esc(s.id)}" aria-label="Usar ${nom}" title="${s.activa ? 'Apagar' : 'Encender'}"></button>`}</article>`; };
  const grupo = (t, ay, x) => x.length ? `<section><div class="tit"><h2>${t}</h2><span class="sua">${ay}</span></div><div class="sks">${x.map(tarjeta).join('')}</div></section>` : '';
  pon($('#s-lista'), grupo('Las que añadiste', 'Apágalas o enciéndelas cuando quieras', l.filter((s) => s.panel)) + grupo('Opcionales del estudio', 'La IA abre una cuando el video lo pide. Apaga las que no quieras', l.filter((s) => !s.panel && !s.base)) + grupo('Siempre encendidas', 'Hacen funcionar todos los videos', l.filter((s) => s.base)) || '<div class="nada"><h3>Nada coincide con tu búsqueda</h3></div>');
}
// Qué skills abrió la IA en cada entrega.
function pintarUsadas() {
  const q = buscado(), todas = deMarca(D.entregas), veces = [...vecesUsada(todas)].sort((x, y) => y[1] - x[1]);
  if (!veces.some(([id]) => id === porSkill)) porSkill = '';
  const l = todas.map((g) => [g, usadasEn(g)]).filter(([g, u]) => (!porSkill || u?.includes(porSkill)) && (!q || norma([g.tema, ...(u || []).map((id) => id + ' ' + nombreSkill(id))].join(' ')).includes(q)));
  const fila = ([g, u]) => `<button class="sk-fila" data-entrega="${esc(g.clave)}"><img loading="lazy" src="${esc(mini(g.versiones[0].ruta))}" alt=""><span><b>${esc(titulo(g.tema))}</b><small>${esc([filtro ? '' : nombreMarca(g.marca), fecha(g.fecha)].filter(Boolean).join(' · '))}</small></span><span class="sk-chips">${!u ? '' : u.length ? u.map((id) => `<span class="chip">${esc(nombreSkill(id))}</span>`).join('') : '<span class="sua chico">No abrió ninguna</span>'}</span></button>`;
  const con = l.filter(([, u]) => u), sin = l.filter(([, u]) => !u);
  pon($('#s-videos'), `<div class="tit"><h2>Skills usadas en cada video</h2>${ayuda('skillsusadas')}</div>
    ${veces.length ? `<div class="vers sk-filtro" role="group" aria-label="Ver los que usaron una skill"><button class="btn ${porSkill ? '' : 'si'}" aria-pressed="${!porSkill}" data-porskill="">Todos</button>${veces.map(([id, n]) => `<button class="btn ${porSkill === id ? 'si' : ''}" aria-pressed="${porSkill === id}" data-porskill="${esc(id)}">${esc(nombreSkill(id))} <span>${n}</span></button>`).join('')}</div>` : ''}
    ${con.length ? `<div class="lista sk-lista">${con.map(fila).join('')}</div>` : `<div class="nada"><h3>${q ? 'Nada coincide con tu búsqueda' : 'Todavía no hay videos con registro'}</h3>${q ? '' : '<p class="sua">Al terminar tu próximo video, aquí verás qué skills abrió la IA para hacerlo.</p>'}</div>`}
    ${sin.length ? `<details class="antes" ${q && !con.length ? 'open' : ''}><summary>${contar(sin, 'entrega sin registro', 'entregas sin registro')}</summary><p class="sua chico">Son de antes de que el estudio lo anotara, así que no se puede saber con certeza.</p><div class="lista sk-lista">${sin.map(fila).join('')}</div></details>` : ''}`);
}

// ---------- descubrir skills de otras personas ----------
const TEMAS_SK = ['YouTube', 'Reels y TikTok', 'Guiones y ganchos', 'Subtítulos', 'Motion graphics', 'Animación 3D', 'Música y sonido', 'Miniaturas'];
const miles = (n) => Number(n || 0).toLocaleString('es-MX');
const HYPERFRAMES = 'heygen-com/hyperframes';
function hallazgoHTML(x) {
  const repo = x.repo.split('/')[1], una = x.skill || '', deAqui = x.repo.toLowerCase(), estudio = deAqui === HYPERFRAMES;
  const tengo = D.skills.filter((s) => s.panel?.url?.toLowerCase() === 'https://github.com/' + deAqui).map((s) => s.id), mia = tengo.find((id) => id === (una || repo).toLowerCase());
  const usos = x.skills.find((s) => s.id === una)?.instalaciones ?? Math.max(0, ...x.skills.map((s) => s.instalaciones)), poca = x.estrellas < 20 && usos < 100;
  const chip = (t, c = '', ay = '') => `<span class="chip ${c}" ${ay ? `title="${esc(ay)}"` : ''}>${t}</span>`;
  const chips = [estudio ? chip('La trae el estudio') : mia ? chip('Ya la tienes') : tengo.length ? chip('Ya usas algo de aquí') : '', x.parecida ? chip('Nombre parecido') : '', x.tendencia ? chip('En tendencia', '', `Unas ${miles(x.tendencia)} estrellas al día desde que salió`) : '', poca ? chip('Poco conocida', 'nar', 'La usa poca gente todavía: revísala con calma') : ''].join('');
  const datos = [x.estrellas === undefined ? '' : `★ ${miles(x.estrellas)}`, usos ? `${miles(usos)} ${usos === 1 ? 'instalación' : 'instalaciones'}` : '', x.creada && 'desde ' + new Date(x.creada + 'T00:00').toLocaleDateString('es-MX', { month: 'short', year: 'numeric' }), x.licencia && 'licencia ' + x.licencia].filter(Boolean).join(' · ');
  return `<article>${chips ? `<div class="sk-chips">${chips}</div>` : ''}<h3>${esc(x.titulo || bonito(una || repo))}</h3><p class="sua chico">${esc(x.repo)}${una && una !== repo ? ` · ${esc(una)}` : ''}</p>
    <p class="sk-para">${esc(x.para || x.descripcion || 'Su autor no escribió una descripción. Ábrela en GitHub para saber más.')}</p>${x.porque ? `<p class="sua chico">${esc(x.porque)}</p>` : ''}<p class="sk-datos">${esc(datos)}</p>
    <div class="fila">${mia ? `<button class="btn" data-verskill="${esc(mia)}">Ver la mía</button>` : estudio ? '' : `<button class="btn pri" data-traerskill="${esc(x.repo)}" data-quiero="${esc(una)}">${una ? 'Revisar' : 'Analizar'}</button>`}<a class="btn" href="https://github.com/${esc(x.repo)}" target="_blank" rel="noopener noreferrer">Ver en GitHub</a></div></article>`;
}
function pintarDescubrir() {
  pon($('#sk-repos'), D.repositorio?.vistos.length ? '<span class="sua chico">Ya analizados:</span>' + reposVistos() : '');
  pon($('#sk-temas'), TEMAS_SK.map((t) => `<button type="button" class="btn" data-temask="${t}">${t}</button>`).join(''));
  const b = D.descubrir, s = situacion('skills:ia'), va = s || b?.comprobando;
  if (!b) return pon($('#s-hallado'), '<div class="nota">Para usar el buscador, cierra la ventana negra del panel y vuelve a abrirlo.</div>');
  if (pediIA && !va) { pediIA = false; if (!b.error) directa = null; } // ya contestó: lo suyo pasa a primer plano
  const ia = b.ultima, bloqueIA = !ia ? '' : `<div class="tit"><h2>La IA buscó «${esc(ia.q)}»</h2><span class="sua">${esc([fecha(ia.fecha), ia.descartadas && `quitó ${ia.descartadas} que ya no ${ia.descartadas === 1 ? 'existe' : 'existen'}`].filter(Boolean).join(' · '))}</span></div>${ia.respuesta ? `<div class="nota sk-dijo"><b>${esc(NOMBRES[ia.de] || 'La IA')}</b>${esc(ia.respuesta)}</div>` : ''}${ia.aviso ? `<p class="sua chico">${esc(ia.aviso)}</p>` : ''}<div class="vir">${ia.lista.map(hallazgoHTML).join('')}</div>`;
  const nada = `<div class="nada"><h3>No encontré nada con ese nombre</h3><p class="sua">Prueba con otra palabra, o pulsa “Que la busque la IA”: ella también busca en internet y prueba con nombres parecidos.</p></div>`;
  pon($('#s-hallado'), `${tarjetaRepo()}${va ? `<div class="vivo"><i class="pto va"></i><div><b>${s === 'cola' ? 'En cola' : s ? haciendo(D.agente.actual) : 'Casi listo'}</b><span>${esc(s === 'cola' ? 'Empieza cuando termine lo actual.' : s ? D.agente.actual.actividad.replace(/^[`{].*/s, 'Escribiendo la respuesta…') : 'Comprobando cada una en GitHub…')}</span></div>${s ? `<button class="btn" data-detener="skills:ia">${s === 'cola' ? 'Quitar' : 'Detener'}</button>` : ''}</div>` : ''}
    ${b.error && !va ? `<div class="nota"><b>No se pudo buscar con la IA</b>${esc(b.error)}</div>` : ''}
    ${directa ? `<section><div class="tit"><h2>Resultados de «${esc(directa.q)}»</h2><span class="sua">Las descripciones son de sus autores</span></div>${directa.aviso ? `<p class="sua chico">${esc(directa.aviso)}</p>` : ''}${directa.lista.length ? `<div class="vir">${directa.lista.slice(0, todasSk ? 99 : 9).map(hallazgoHTML).join('')}</div>${directa.lista.length > 9 && !todasSk ? `<div class="fila" style="justify-content:center"><button class="btn" data-todassk>Mostrar ${directa.lista.length - 9} más</button></div>` : ''}` : nada}</section>` : ''}
    ${!ia ? '' : directa ? `<details class="antes"><summary>Lo último que encontró la IA: «${esc(ia.q)}»</summary>${bloqueIA}</details>` : `<section>${bloqueIA}</section>`}`);
}
async function buscarSkills(conIA) {
  const c = $('#sk-q'), q = c.value.trim(); if (!q) { c.focus(); return avisar('Escribe qué buscas o toca un tema.'); }
  const m = iaFuera();
  if (/github\.com\/[\w.-]+\/[\w.-]+/i.test(q)) { if (await traerRepo(q, $('#busca-sk .btn.pri'))) c.form.reset(); return; }
  if (conIA && !iaLista(m)) return prepararIA(m);
  const bs = [...document.querySelectorAll('#busca-sk .btn,#sk-temas .btn')], b = $('#busca-sk .btn' + (conIA ? '[data-buscaia]' : '.pri')), dice = b.textContent;
  bs.forEach((x) => { x.disabled = true; }); b.textContent = 'Buscando…';
  // Lo inmediato se enseña siempre; mientras la IA trabaja ya hay algo que mirar.
  const r = await api('skillsBuscar', { q }); if (r) { directa = r; todasSk = false; }
  if (conIA) { const e = await api('skillsIA', { q, motor: m, modelos: modelosElegidos() }); if (e) { pediIA = true; avisar(e.espera ? 'En cola: empieza cuando termine lo actual.' : NOMBRES[m] + ' ya está buscando en internet.'); } }
  bs.forEach((x) => { x.disabled = false; }); b.textContent = dice; pintarDescubrir();
}

// ---------- un repositorio de GitHub: qué trae y cuáles de sus skills sirven aquí ----------
const SIRVEN = [['si', 'Te sirven'], ['quiza', 'Podrían servirte'], ['no', 'Parecen de video, pero aquí no ayudan']];
const CUANDO = { idea: 'para las ideas', guion: 'para el guion', voz: 'para la voz', imagen: 'para las imágenes', montaje: 'para el montaje', sonido: 'para el sonido', revision: 'para revisar', publicar: 'para publicar' };
let repo = null; // el que se está viendo. Cerrar el cuadro no lo pierde: queda en Descubrir
async function traerRepo(url, b, quiero = '') {
  const dice = b.textContent; b.disabled = true; b.textContent = 'Trayendo…';
  const r = await api('skillRevisar', { url, quiero });
  if (b.isConnected) { b.disabled = false; b.textContent = dice; }
  if (!r) return false;
  const analiza = !r.analisis && !quiero && iaLista(iaFuera());
  repo = { ...r, quiero: quiero.toLowerCase(), va: analiza };
  verRepo(); if (analiza) analizarRepo();
  return true;
}
async function analizarRepo() {
  const este = repo, m = iaFuera(); if (!iaLista(m)) return prepararIA(m);
  este.va = true; este.error = ''; pintarRepo();
  const r = await api('skillAnalizar', { token: este.token, motor: m, modelos: modelosElegidos() });
  if (!r) este.va = false; else este.analisis = null;
  if (repo === este) seguirRepo();
}
async function abrirRepo() {
  const u = D.repositorio?.ultimo, r = u && await api('skillRevision', { token: u.token }); if (!r) return;
  repo = { ...r, quiero: '', va: enAnalisis(r.token) }; verRepo();
}
const enAnalisis = (token) => D.agente.actual?.repo === token || D.agente.cola.some((x) => x.repo === token);
// Mientras la IA lee, el cuadro se actualiza solo; lo que ya marcaste se queda marcado.
async function seguirRepo() {
  const este = repo; if (!este || !$('#r-dijo')) return;
  if (este.va && !enAnalisis(este.token)) { const r = await api('skillRevision', { token: este.token }); este.va = false; if (r) Object.assign(este, r); if (repo !== este) return; }
  pintarRepo();
}
function soltarRepo() { const r = repo; repo = null; if (!r.analisis && !r.va) api('skillDescartar', { token: r.token }); }
function verRepo() {
  mostrar(`<form class="dlg" data-instalaskills><button type="button" class="btn llano cierra" data-cerrar>Cerrar</button><h2>${esc(bonito(repo.nombre.split('/')[1]))}</h2>
    <p class="sua"><a href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer">${esc(repo.url.replace('https://', ''))}</a> · ${repo.total ? contar(repo.skills, 'skill', 'skills') : 'no trae skills'}</p>
    <div id="r-dijo" aria-live="polite"></div><div id="r-lista"></div>${repo.total ? '<p class="sua chico" id="r-confia">Una skill da instrucciones a tus agentes, y ellos trabajan en tu PC. Instala solo las de gente en la que confíes.</p><div class="fila mando"><button class="btn pri" id="r-instala">Instalar</button></div>' : ''}</form>`);
  pintarRepo();
}
function filaRepo(x, d) {
  const mia = x.ya, nom = esc(d?.titulo || bonito(x.id)), datos = [d?.titulo && x.id, CUANDO[d?.cuando], x.trae && `trae ${x.trae} dentro`, x.pide.length && 'usa una clave de ' + conY(x.pide)].filter(Boolean).join(' · ');
  const cuerpo = `<span><b>${nom}${mia ? ' <span class="chip">Ya la tienes</span>' : ''}</b>${datos ? `<span class="sua chico">${esc(datos)}</span>` : ''}<span class="que ${d ? '' : 'corta'}">${esc(d?.para || x.descripcion || 'Su autor no escribió una descripción.')}</span>${d?.porque ? `<span class="sua chico que">${esc(d.porque)}</span>` : ''}</span>`;
  return `<div class="cand">${mia ? `<div class="mia"><i aria-hidden="true">✓</i>${cuerpo}<button type="button" role="switch" class="int" data-enciende="${esc(x.id)}" aria-label="Usar ${nom}"></button></div>` : `<label><input type="checkbox" name="ids" value="${esc(x.id)}" ${x.impide ? 'disabled' : ''}>${cuerpo}</label>`}
    ${mia ? '' : x.impide ? `<p class="chico ojo2">No se puede instalar. ${esc(x.impide)}</p>` : x.avisos.map((a) => `<p class="chico ojo2">${esc(a)}</p>`).join('') + (d?.sirve === 'si' && (x.avisos.length || x.pide.length) ? '<p class="sua chico que porque">Por eso no va marcada. Si confías en su autor, márcala tú.</p>' : '')}
    <details data-lee="${esc(x.id)}"><summary>Leer sus instrucciones${x.total > 1 ? ` y ver sus ${x.total} archivos` : ''}</summary><p class="sua chico">Abriendo…</p></details></div>`;
}
function pintarRepo() {
  const r = repo, a = r.va ? null : r.analisis, m = iaFuera(), ia = esc(NOMBRES[m]), act = D.agente.actual?.repo === r.token ? D.agente.actual : null, cola = !act && enAnalisis(r.token), por = new Map(r.skills.map((x) => [x.id, x]));
  const lee = r.total ? `las ${r.total} skills` : 'su explicación', boton = (t, c = '') => `<button type="button" class="btn ${c}" data-analizarepo>${t}</button>`, otra = `<div class="fila">${boton('Volver a analizar', 'llano')}<button type="button" class="btn llano" data-olvidarepo>Olvidar este repositorio</button></div>`;
  pon($('#r-dijo'), r.va ? `<div class="vivo"><i class="pto va"></i><div><b>${cola ? 'En cola' : `${act ? esc(NOMBRES[act.motor]) : ia} está leyendo ${r.total === 1 ? 'la skill' : lee}`}</b><span>${esc(cola ? 'Empieza cuando termine lo actual. Mientras, puedes verlas aquí abajo.' : (act?.actividad || 'Empezando…').replace(/^[`{].*/s, 'Escribiendo lo que encontró…'))}</span></div><button type="button" class="btn" data-detener="skills:repo">${cola ? 'Quitar' : 'Detener'}</button></div>`
    : a ? `<div class="nota sk-dijo"><b>${esc(NOMBRES[a.de] || 'La IA')}</b>${esc(a.respuesta || 'Esto es lo que encontré.')}</div>`
    : `<div class="nota sk-dijo"><b>${r.error ? 'No se pudo analizar' : r.total === 1 ? '¿Te sirve?' : r.total ? '¿Cuáles te sirven?' : '¿Te sirve?'}</b>${esc(r.error || (iaLista(m) ? `${NOMBRES[m]} puede leer ${r.total === 1 ? 'la skill' : lee} y decírtelo en español.` : 'Activa una IA y te lo dirá en español, después de leer ' + (r.total === 1 ? 'la skill' : lee) + '.'))}</div><div class="fila">${boton(!iaLista(m) ? 'Activar una IA' : r.error ? 'Intentar otra vez' : `Que ${r.total === 1 ? 'la' : r.total ? 'las' : 'la'} lea ${ia}`, 'pri')}${ayuda('repositorio')}</div>`);
  // Un repositorio sin skills: lo que la IA recomienda abrir de su lista de enlaces.
  if (!r.total) return pon($('#r-lista'), (a?.skills || []).filter((x) => x.sirve !== 'no').map((x) => `<div class="grupo"><h3>${esc(x.titulo || x.id)}</h3><p>${esc(x.para)}</p><p class="sua chico">${esc([x.id, x.porque].filter(Boolean).join(' · '))}</p><div class="fila"><button type="button" class="btn pri" data-abrerepo="${esc(x.url)}">Analizar</button><a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Ver en GitHub</a></div></div>`).join('') + (a ? otra : ''));
  const lista = (l) => `<div class="lista">${l.map(([x, d]) => filaRepo(x, d)).join('')}</div>`, grupo = (t, l) => l.length ? `<div class="grupo"><h3>${t} <span class="sua chico">${l.length}</span></h3>${lista(l)}</div>` : '';
  const dichas = (a?.skills || []).filter((x) => por.has(x.id)).map((d) => [por.get(d.id), d]), vistas = new Set(dichas.map(([x]) => x.id)), pedida = por.get(r.quiero), grupos = [];
  if (pedida && !vistas.has(r.quiero)) { vistas.add(r.quiero); grupos.push(grupo('La que buscabas', [[pedida]])); }
  for (const [k, n] of SIRVEN) grupos.push(grupo(n, dichas.filter(([, d]) => d.sirve === k)));
  let resto = r.skills.filter((x) => !vistas.has(x.id));
  if (!a && !pedida) { const v = resto.filter((x) => x.parece); if (resto.length <= 12 || !v.length) { grupos.push(`<div class="grupo">${lista(resto.map((x) => [x]))}</div>`); resto = []; } else { grupos.push(grupo('Las que hablan de video', v.map((x) => [x]))); resto = resto.filter((x) => !x.parece); } }
  pon($('#r-lista'), grupos.join('') + (resto.length ? `<details class="antes"><summary>${vistas.size || !a ? 'Las demás' : 'Ver lo que trae'} (${resto.length})${a?.demas ? `<span class="sua chico"> · ${esc(a.demas)}</span>` : ''}</summary>${lista(resto.map((x) => [x]))}</details>` : '') + (a ? otra : ''));
  // De entrada van marcadas las que sirven y no piden nada raro. En cuanto tocas una casilla, mandas tú.
  const puede = r.skills.filter((x) => !x.impide); $('#r-confia').hidden = $('#r-instala').parentElement.hidden = !puede.length;
  if (!r.tocado) r.marcadas = new Set((a ? dichas.filter(([x, d]) => !x.impide && (d.sirve === 'si' && !x.avisos.length && !x.pide.length || x.id === r.quiero && d.sirve !== 'no')).map(([x]) => x) : puede.filter((x) => puede.length === 1 || x.id === r.quiero)).map((x) => x.id));
  for (const c of document.querySelectorAll('#r-lista [name=ids]')) c.checked = r.marcadas.has(c.value);
  for (const b of document.querySelectorAll('#r-lista [data-enciende]')) { const s = D.skills.find((x) => x.id === b.dataset.enciende); b.hidden = !s || s.base; b.setAttribute('aria-checked', !!s?.activa); }
  contarRepo();
}
function contarRepo() { const n = repo.marcadas.size; $('#r-instala').textContent = n ? `Instalar ${n} ${n === 1 ? 'skill' : 'skills'}` : 'Instalar'; }
async function leerSkillDe(d) {
  if (!d.open || d.dataset.leida) return; d.dataset.leida = 1;
  const r = await api('skillTexto', { token: repo.token, id: d.dataset.lee }); if (!r) { delete d.dataset.leida; d.open = false; return; }
  d.lastElementChild.outerHTML = `<div><pre>${esc(r.texto)}</pre>${r.archivos.length > 1 ? `<p class="chico sua">${r.archivos.map((a) => `<code>${esc(a)}</code>`).join('<br>')}</p>` : ''}</div>`;
}
const sirvenDe = (r) => [r.si && `${r.si} te ${r.si === 1 ? 'sirve' : 'sirven'}`, r.quiza && `${r.quiza} ${r.quiza === 1 ? 'podría' : 'podrían'} servirte`].filter(Boolean).join(' · ') || 'ninguna te hace falta';
// Mientras la IA lee, o si algo salió mal, se ve en Descubrir aunque cierres el cuadro.
function tarjetaRepo() {
  const r = D.repositorio?.ultimo, s = situacion('skills:repo');
  if (s) return `<div class="vivo"><i class="pto va"></i><div><b>${s === 'cola' ? 'En cola' : haciendo(D.agente.actual)}</b><span>${esc(r?.nombre || '')}</span></div><button class="btn" data-verrepo>Ver</button></div>`;
  return r?.error ? `<div class="grupo sk-repo"><div><h3>No se pudo analizar ${esc(r.nombre)}</h3><p class="sua">${esc(r.error)}</p></div><div class="fila"><button class="btn pri" data-verrepo>Ver</button><button class="btn" data-quitarepo>Quitar</button></div></div>` : '';
}
const reposVistos = () => (D.repositorio?.vistos || []).map((r) => `<button type="button" class="btn" data-abrerepo="${esc(r.enlace)}" title="${esc(`${r.nombre}: ${sirvenDe(r)}`)}">${esc(r.nombre.split('/')[1])}${r.si ? ` <span>${r.si} ${r.si === 1 ? 'sirve' : 'sirven'}</span>` : ''}</button>`).join('');

// ---------- skills de un video o de una petición ----------
const COMO = { guia: 'siguió sus instrucciones', archivos: 'usó sus archivos' };
const conY = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1);
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// `sinAbrir`: las que el usuario pidió y la IA no abrió. `vetadas`: las que no quiso.
function skillsHTML(lista, { sinAbrir = [], vetadas = [], de = '', nota = '', abierto = false } = {}) {
  const fila = (s) => `<li class="ok"><i aria-hidden="true">✓</i><div><b>${esc(nombreSkill(s.id))}</b><small>${esc([mayus(conY((s.como || []).map((k) => COMO[k]).filter(Boolean)) || 'la abrió para este video'), conY([...new Set([...(s.de || []), ...(de ? [de] : [])])].map((x) => NOMBRES[x] || x)), conY((s.fases || []).map((k) => (FASES.find(([x]) => x === k)?.[1] || '').toLowerCase()).filter(Boolean))].filter(Boolean).join(' · '))}</small></div></li>`;
  const aviso = (id, i, t) => `<li class="${i === '!' ? 'no' : 'op'}"><i aria-hidden="true">${i}</i><div><b>${esc(nombreSkill(id))}</b><small>${t}</small></div></li>`;
  const filas = [...sinAbrir.map((id) => aviso(id, '!', 'La pediste y la IA no la abrió.')), ...lista.map(fila), ...vetadas.map((id) => aviso(id, '–', 'No la quisiste en este video.'))];
  return `<details class="antes" ${abierto || sinAbrir.length ? 'open' : ''} data-skills><summary>Skills usadas<span>: ${lista.length ? esc(lista.map((s) => nombreSkill(s.id)).join(', ')) : 'ninguna'}</span></summary>${filas.length ? `<ul class="rev">${filas.join('')}</ul>` : '<p class="sua chico">La IA hizo este video sin abrir ninguna.</p>'}${nota ? `<p class="sua chico">${esc(nota)}</p>` : ''}</details>`;
}
const skillsEntrega = (v) => v.skills ? skillsHTML(v.skills.lista, { de: v.skills.de, nota: v.skills.nota, sinAbrir: v.skills.pedidas.filter((id) => !v.skills.lista.some((s) => s.id === id)) }) : `<p class="sua chico sk-sin">Skills usadas: no quedó registrado ${ayuda('skillsusadas')}</p>`;
function skillsPeticion(p, s) {
  if (p.tipo === 'virales') return '';
  const { usar = [], evitar = [] } = p.skills || {}, vivas = s === 'trabajando' ? D.agente.actual.skills || [] : [];
  const lista = [...(p.usadas || []), ...vivas.filter((id) => !p.usadas?.some((x) => x.id === id)).map((id) => ({ id }))], pendiente = usar.filter((id) => !lista.some((x) => x.id === id));
  // Antes de la prueba todavía puede abrirla: solo se avisa cuando ya hay algo hecho.
  const hecho = !s && (p.estado === 'lista' || p.propuesta === 'prueba') && !!p.usadas;
  if (!lista.length && !p.usadas) return usar.length || evitar.length ? `<p class="sua chico sk-sin">${[usar.length && 'Usará: ' + usar.map(nombreSkill).map(esc).join(', '), evitar.length && 'No usará: ' + evitar.map(nombreSkill).map(esc).join(', ')].filter(Boolean).join(' · ')}</p>` : '';
  return skillsHTML(lista, { sinAbrir: hecho ? pendiente : [], vetadas: evitar, abierto: abierta === p.id && !!$('#dlg [data-skills]')?.open });
}

// ---------- elegir skills para una petición ----------
let elegidasSk = { usar: [], evitar: [] };
const MAX_USAR = 5;
function pintarSkillsForm() {
  const { usar, evitar } = elegidasSk;
  $('#f-sksel').innerHTML = [...usar.map((id) => `<span class="chip">Usar ${esc(nombreSkill(id))}</span>`), ...evitar.map((id) => `<span class="chip nar">Sin ${esc(nombreSkill(id))}</span>`)].join('') || '<span class="sua chico">Automático: la IA abre las que el video necesita.</span>';
  $('#f-skills').textContent = usar.length + evitar.length ? 'Cambiar skills' : 'Elegir skills';
}
function elegirSkills() {
  const l = D.skills.filter((s) => !s.base && s.activa), apagadas = D.skills.filter((s) => !s.activa);
  const fila = (s) => { const v = elegidasSk.usar.includes(s.id) ? 'usar' : elegidasSk.evitar.includes(s.id) ? 'evitar' : '', nom = esc(nombreSkill(s.id)); return `<div class="sk-op"><div><b>${nom}</b><small>${esc(s.para || s.descripcion)}</small></div><div class="seg" role="radiogroup" aria-label="${nom}">${[['', 'Automático'], ['usar', 'Usar'], ['evitar', 'No usar']].map(([k, t]) => `<label><input type="radio" name="sk-${esc(s.id)}" value="${k}" data-skde="${esc(s.id)}" ${k === v ? 'checked' : ''}>${t}</label>`).join('')}</div></div>`; };
  const grupo = (t, x) => x.length ? `<div class="grupo"><h3>${t}</h3><div class="lista">${x.map(fila).join('')}</div></div>` : '';
  mostrar(`<div class="dlg" id="elector-sk"><div class="tit"><h2>Skills para este video</h2><button class="btn pri der" data-cerrar>Listo</button></div><p class="sua">En automático, la IA abre las que necesita. Elige “Usar” para pedirle una, o “No usar” para bloqueársela solo en este video.</p>
    ${grupo('Las que añadiste', l.filter((s) => s.panel)) + grupo('Del estudio', l.filter((s) => !s.panel)) || '<div class="nada"><h3>No hay skills para elegir</h3></div>'}
    ${apagadas.length ? `<p class="sua chico" style="margin-top:16px">Apagadas en todos los videos: ${apagadas.map((s) => esc(nombreSkill(s.id))).join(', ')}. Enciéndelas en Skills para poder elegirlas.</p>` : ''}</div>`);
}
async function verSkill(id) {
  const s = D.skills.find((x) => x.id === id); if (!s) return;
  let v; try { const r = await fetch('/api/skill?id=' + encodeURIComponent(id)); v = await r.json(); if (!r.ok) throw new Error(v.error); } catch (e) { return avisar(e.message); }
  const p = s.panel, usos = D.entregas.filter((g) => usadasEn(g)?.includes(id));
  mostrar(`<div class="dlg">${CERRAR}<h2>${esc(nombreSkill(id))}</h2><p class="sua">${esc([ORIGEN(s), p?.fecha && 'añadida el ' + fecha(p.fecha), s.base ? 'siempre encendida' : s.activa ? '' : 'apagada', s.nombre && id].filter(Boolean).join(' · '))}</p>${p?.url ? `<p class="chico"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.url)}</a></p>` : ''}
    <p class="idea">${esc(s.para || s.descripcion)}</p>
    <div class="fila">${s.base ? '' : s.activa ? `<button class="btn pri" data-usarskill="${esc(id)}">Usar en una petición</button>` : `<button class="btn pri" data-encender="${esc(id)}">Encender</button>`}${p?.origen === 'escrita' && s.activa ? `<button class="btn" data-escribir="${esc(id)}">Editar</button>` : ''}${!s.base && s.activa ? `<button class="btn" data-apagar="${esc(id)}">Apagar</button>` : ''}</div>
    ${usos.length ? `<div class="grupo" style="margin-top:20px"><h3>Usada en ${contar(usos, 'entrega', 'entregas')}</h3><div class="rej tira">${usos.slice(0, 6).map(piezaEntrega).join('')}</div></div>` : ''}
    <h3 style="margin:26px 0 10px">Lo que lee la IA</h3><div class="texto">${mdSimple(v.cuerpo)}</div>
    ${v.archivos.length > 1 ? `<div class="grupo"><h3>Archivos <span class="sua chico">${v.archivos.length}</span></h3><p class="chico sua">${v.archivos.slice(0, 60).map((a) => `<code>${esc(a)}</code>`).join('<br>')}</p></div>` : ''}</div>`);
}
async function escribirSkill(id) {
  let v = {}; if (id) try { v = await (await fetch('/api/skill?id=' + encodeURIComponent(id))).json(); } catch { return avisar('El panel no responde.'); }
  mostrar(`<form class="dlg form" data-guardaskill="${esc(id || '')}"><div><button type="button" class="btn llano cierra" data-cerrar>Cancelar</button><h2>${id ? 'Editar skill' : 'Escribir una skill'}</h2><p class="sua">Una skill es una receta que los agentes consultan cuando el trabajo la necesita.</p></div>
    ${id ? '' : '<label class="campo"><span>Nombre</span><input name="nombre" required maxlength="60" placeholder="Ej. Ganchos de 2 segundos" autocomplete="off"></label>'}
    <label class="campo"><span>Cuándo usarla</span><textarea name="descripcion" required maxlength="1000" style="min-height:72px" placeholder="Ej. Úsala siempre que haya que escribir el inicio de un reel">${esc(v.descripcion)}</textarea><small>El agente lee esto para decidir si la abre.</small></label>
    <label class="campo"><span>Instrucciones</span><textarea name="cuerpo" required maxlength="60000" style="min-height:220px" placeholder="Explica paso a paso qué hacer, qué evitar y da uno o dos ejemplos">${esc(v.cuerpo)}</textarea></label>
    <div class="fila"><button class="btn pri">${id ? 'Guardar cambios' : 'Crear skill'}</button></div></form>`, true);
}

// ---------- marcas ----------
const logoDe = (m) => { const l = m.logos.find((x) => /principal/.test(x.nombre)) || m.logos[0]; return l ? `<div class="logo ${/oro|blanco\./.test(l.nombre) && !/fondo/.test(l.nombre) ? 'osc' : ''}"><img src="${esc(media(l.ruta))}" alt="Logo de ${esc(m.nombre)}"></div>` : '<div class="logo">Sin logo</div>'; };
const resumen = (m) => [[D.entregas, 'entrega', 'entregas'], [D.proyectos, 'proyecto', 'proyectos'], [D.material, 'archivo', 'archivos']].map(([l, a, b]) => contar(l.filter((e) => e.marca === m.slug), a, b)).join(' · ');
// "Sitio web: …" -> etiqueta; lo que venga después del hueco es una aclaración.
const etiqueta = (t) => { const [a, ...b] = t.split('…'), c = b.join(' ').replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim(); return `<b style="font-weight:600">${esc(a.replace(/[:\s]+$/, '') || c)}</b>${a.trim() && c ? `<br><span class="sua chico">${esc(c)}</span>` : ''}`; };
function pintarMarcas(forzar) {
  if (!forzar && [...document.querySelectorAll('#v-marcas audio')].some((a) => !a.paused)) return; // no cortar la música
  const m = D.marcas.find((x) => x.slug === detalle);
  if (!m) {
    $('#v-marcas').innerHTML = `<div class="mar">${D.marcas.map((x) => { const n = x.pendientes.length + x.faltan.length; return `<button class="abre" data-abremarca="${esc(x.slug)}">${logoDe(x)}<b>${esc(x.nombre)}</b><small>${n ? `${n} ${n === 1 ? 'dato' : 'datos'} por completar` : 'Ficha completa'} · ${contar(D.entregas.filter((e) => e.marca === x.slug), 'entrega', 'entregas')}</small><div class="tonos">${x.colores.slice(0, 7).map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div></button>`; }).join('')}<button class="mas" data-nuevamarca>${icono('mas')}Nueva marca</button></div>`;
    return;
  }
  $('#titulo').innerHTML = `Marcas<small>${esc(m.nombre)}</small>`;
  const vacio = (t) => `<p class="sua">${t}</p>`;
  const z = (destino, texto, sub, acepta) => zonaHTML({ destino, marca: m.slug, texto, sub, acepta });
  $('#v-marcas').innerHTML = `<div class="cabm">${logoDe(m)}<div><h2>${esc(m.nombre)}</h2><p class="sua">${resumen(m)}</p><div class="fila"><button class="btn pri" data-pedir="${esc(m.slug)}">Pedir un video</button><button class="btn" data-carpeta="marcas/${esc(m.slug)}">Abrir carpeta</button><a class="btn llano" href="#marcas">Todas las marcas</a></div></div></div>
    ${m.pendientes.length || m.faltan.length ? `<div class="grupo"><h3>Por completar</h3>${m.faltan.length ? `<p class="sua" style="margin-bottom:8px">Falta subir: ${esc(m.faltan.join(', ').toLowerCase())}.</p>` : ''}<div class="lista">${m.pendientes.map((p, i) => `<form class="llena" data-llena="${i}"><label for="p${i}">${etiqueta(p.texto)}</label><input id="p${i}" data-fijo required maxlength="400" autocomplete="off" ${/#\[PENDIENTE/.test(p.linea) ? 'placeholder="#1E6E5E"' : ''}><button class="btn">Guardar</button></form>`).join('')}</div></div>` : ''}
    <div class="grupo"><h3>Colores</h3><div class="colores">${m.colores.map((c) => `<button class="color" data-copiar="${esc(c)}" title="Copiar ${esc(c)}"><i style="background:${esc(c)}"></i>${esc(c)}</button>`).join('') || vacio('Sin colores en la ficha.')}</div></div>
    <div class="grupo"><h3>Subir archivos</h3><div class="zonas">${z('logos', 'Logos', 'PNG o SVG sin fondo', '.png,.svg,.jpg,.jpeg,.webp')}${z('musica', 'Música', 'Solo con licencia', '.mp3,.wav,.m4a,.ogg')}${z('fuentes', 'Fuentes', 'TTF, OTF o WOFF', '.ttf,.otf,.woff,.woff2')}${z('recursos', 'Fotos y recursos', 'Productos, fondos, efectos')}${z('referencias', 'Referencias', 'Videos con el estilo que te gusta')}</div></div>
    <div class="grupo"><h3>Plantillas aprobadas</h3><div class="lista">${m.plantillas.map((p) => `<div><b>${esc(titulo(p.nombre))}</b> <span class="sua chico">${esc(p.formato)}</span><p class="chico">${esc(p.descripcion)}</p></div>`).join('') || vacio('Ninguna todavía. Cuando un video te encante, pide guardarlo como plantilla.')}</div></div>
    <div class="grupo"><h3>Música</h3><div class="lista">${m.musica.map((a) => `<div class="pista"><span>${esc(titulo(a.nombre.replace(/\.[^.]+$/, '')))}</span><audio controls preload="none" src="${esc(media(a.ruta))}"></audio></div>`).join('') || vacio('Sin música.')}</div></div>
    ${m.referencias.length ? `<div class="grupo"><h3>Referencias de estilo</h3><div class="rej tira">${m.referencias.map((r) => pieza({ attr: `data-ver="${esc(r.ruta)}"`, ruta: r.tipo === 'audio' ? null : r.ruta, nombre: r.nombre, sub: 'Solo inspiración', audio: r.tipo === 'audio' })).join('')}</div></div>` : ''}`;
}

// Alta de marca en 4 pasos. Lo que quede vacío se guarda como pendiente en la ficha.
const COLORES = [['c1', 'Principal'], ['c2', 'Secundario'], ['c3', 'Acento'], ['c4', 'Fondo'], ['c5', 'Texto']];
let paso = 0, logoNuevo = null;
function abrirAlta() {
  paso = 0; logoNuevo = null;
  const c = (k, t, ph = '', ex = '') => `<label class="campo"><span>${t}</span><input name="${k}" id="m-${k}" placeholder="${ph}" autocomplete="off" ${ex}></label>`;
  const op = (k, t, l) => `<label class="campo"><span>${t}</span><select name="${k}"><option value="">Lo decido después</option>${l.map((x) => `<option>${x}</option>`).join('')}</select></label>`;
  $('#alta').innerHTML = `<form class="dlg" id="f-alta" novalidate><button type="button" class="btn llano cierra" data-cerraralta>Cancelar</button><h2 id="m-tit">Nueva marca</h2><div class="avance" style="margin-top:16px">${'<i></i>'.repeat(4)}</div>
    <div class="form" data-paso><h3>Quién es</h3>${c('nombre', 'Nombre de la marca', 'Ej. Café Luna', 'required maxlength="80"')}<p class="sua chico" id="m-carpeta">Lo demás es opcional: puedes completarlo cuando quieras.</p>${c('dedica', 'A qué se dedica', 'En una o dos frases')}<div class="dos">${c('web', 'Sitio web')}${c('eslogan', 'Eslogan')}</div>${c('publico', 'A quién le vende', 'Edad, perfil, intereses')}${c('lugar', 'Dónde está', 'Ciudad y país')}</div>
    <div class="form" data-paso><h3>Cómo se ve</h3><label class="zona" id="z-logo">${icono('subir')}<b>Elige el logo</b><small>PNG o SVG sin fondo</small><input type="file" id="m-logo" accept=".png,.svg,.jpg,.jpeg,.webp"></label><div id="m-sug"></div><div class="dos">${COLORES.map(([k, t]) => `<div class="campo"><span>${t}</span><div class="tono"><input type="color" data-de="${k}" value="#888888" aria-label="Elegir color ${t.toLowerCase()}"><input name="${k}" id="m-${k}" placeholder="Sin definir" maxlength="7" aria-label="Código del color ${t.toLowerCase()}"></div></div>`).join('')}</div></div>
    <div class="form" data-paso><h3>Cómo habla</h3><div class="dos">${op('tono', 'Tono', ['Cercano', 'Divertido', 'Premium', 'Serio y profesional', 'Juvenil', 'Técnico', 'Inspirador'])}${op('trato', 'Le habla de', ['tú', 'usted', 'vos'])}</div>${c('cta', 'Llamado a la acción', 'Ej. Agenda por WhatsApp')}<label class="campo"><span>Nunca hacer</span><textarea name="nunca" placeholder="Una regla por línea" maxlength="2000"></textarea></label></div>
    <div class="form" data-paso><h3>Dónde está</h3><div class="dos">${c('instagram', 'Instagram', '@usuario')}${c('tiktok', 'TikTok', '@usuario')}${c('facebook', 'Facebook')}${c('youtube', 'YouTube')}</div>${c('whatsapp', 'WhatsApp')}</div>
    <div class="fila" style="margin-top:24px"><button class="btn pri" id="m-sig">Siguiente</button><button type="button" class="btn" id="m-atras">Atrás</button></div></form>`;
  verPaso(); $('#alta').showModal();
}
function verPaso() {
  document.querySelectorAll('#alta [data-paso]').forEach((x, i) => { x.hidden = i !== paso; });
  document.querySelectorAll('#alta .avance i').forEach((x, i) => x.classList.toggle('si', i <= paso));
  $('#m-sig').textContent = paso === 3 ? 'Crear marca' : 'Siguiente'; $('#m-atras').hidden = !paso;
}
// Colores más presentes del logo; el usuario decide cuáles usar.
async function coloresDe(archivo) {
  const u = URL.createObjectURL(archivo), im = new Image(); im.src = u;
  try { await im.decode(); } catch { return []; } finally { URL.revokeObjectURL(u); }
  const c = document.createElement('canvas'); c.width = c.height = 72;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 72, 72);
  const px = x.getImageData(0, 0, 72, 72).data, cubos = new Map();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const k = [px[i], px[i + 1], px[i + 2]].map((v) => v >> 5).join();
    const b = cubos.get(k) || [0, 0, 0, 0]; b[0]++; for (let j = 0; j < 3; j++) b[j + 1] += px[i + j]; cubos.set(k, b);
  }
  const sal = [], total = [...cubos.values()].reduce((a, b) => a + b[0], 0);
  for (const [n, r, g, b] of [...cubos.values()].sort((a, b) => b[0] - a[0])) {
    if (n < total * 0.03) break; // bordes suavizados, no colores del logo
    const p = [r / n, g / n, b / n];
    if (sal.every((q) => Math.hypot(...p.map((v, i) => v - q[i])) > 48)) sal.push(p);
    if (sal.length === 7) break;
  }
  return sal.map((p) => '#' + p.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase());
}

// ---------- guía ----------
// Con nota=true es lo que escribe una IA en una petición: se respetan sus saltos de línea y también sus títulos principales.
function mdSimple(md, nota = false) {
  const t = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/(^|\s)_([^_]+)_/g, '$1<i>$2</i>');
  const out = []; let lista = '', tabla = [], bloque = null, seguido = false;
  const cierra = () => { if (lista) { out.push(`</${lista}>`); lista = ''; } if (tabla.length) { const [h, , ...f] = tabla; out.push(`<div class="tab"><table><tr>${h.map((c) => `<th>${t(c)}</th>`).join('')}</tr>${f.map((r) => `<tr>${r.map((c) => `<td>${t(c)}</td>`).join('')}</tr>`).join('')}</table></div>`); tabla = []; } };
  for (const l of md.split(/\r?\n/)) {
    const sigue = seguido; seguido = false;
    if (/^\s*```/.test(l)) { if (bloque) { out.push(`<pre>${esc(bloque.join('\n'))}</pre>`); bloque = null; } else { cierra(); bloque = []; } continue; }
    if (bloque) { bloque.push(l); continue; }
    if (/^\|/.test(l)) { if (lista) cierra(); tabla.push(l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    const li = l.match(/^(?:([-*•])|(\d+)[.)])\s+(.*)/), h = l.match(/^(#{1,4})\s+(.*)/);
    if (li) { const tipo = li[1] ? 'ul' : 'ol'; if (lista !== tipo) { cierra(); out.push(`<${tipo}>`); lista = tipo; } out.push(`<li${li[2] ? ` value="${Number(li[2])}"` : ''}>${t(li[3])}</li>`); continue; }
    if (lista && /^\s+\S/.test(l)) { const sub = /^\s+[-*•]\s+(.*)/.exec(l); out.push(out.pop().slice(0, -5) + (sub ? '<br>– ' + t(sub[1]) : ' ' + t(l.trim())) + '</li>'); continue; }
    cierra();
    if (h) { if (nota || h[1].length > 1) out.push(`<h3>${t(h[2])}</h3>`); } else if (/^>/.test(l)) out.push(`<blockquote>${t(l.replace(/^>\s?/, ''))}</blockquote>`); else if (l.trim() && !/^-{3,}$/.test(l)) { seguido = nota; out.push(sigue ? out.pop().slice(0, -4) + '<br>' + t(l) + '</p>' : `<p>${t(l)}</p>`); }
  }
  if (bloque) out.push(`<pre>${esc(bloque.join('\n'))}</pre>`);
  cierra();
  return out.join('').replace(/<\/blockquote><blockquote>/g, ' ');
}
async function pintarGuia() {
  if (edicion === null) { try { edicion = (await (await fetch('/api/guia')).json()).edicion || ''; } catch { edicion = ''; } }
  if (vista !== 'guia') return;
  const q = buscado();
  const todo = [...GUIA, ...(edicion ? [{ id: 'catalogo', titulo: 'Todo lo que puedes pedir', html: mdSimple(edicion) }] : [])];
  const limpio = (h) => norma(h.replace(/<[^>]+>/g, ' '));
  const l = todo.filter((x) => !q || norma(x.titulo).includes(q) || limpio(x.html).includes(q));
  $('#v-guia').innerHTML = `<div class="indice">${l.map((x) => `<a href="#guia/${x.id}">${esc(x.titulo)}</a>`).join('')}</div><div class="texto">${l.map((x) => `<article id="g-${x.id}"><h2>${esc(x.titulo)}</h2>${x.html}</article>`).join('') || '<p class="sua">No encontré eso en la guía.</p>'}</div>`;
  if (detalle) document.getElementById('g-' + detalle)?.scrollIntoView();
}

// ---------- diálogos ----------
const CERRAR = '<button class="btn llano cierra" data-cerrar>Cerrar</button>';
const EFECTOS = { mas: 'más efectos de sonido', no: 'sin efectos de sonido' }, TRESD = { si: 'con escenas 3D', no: 'sin 3D' };
// ---------- versiones del video final ----------
const VERSIONES = [
  ['normal', 'Normal', 'Full HD, máxima calidad', 'El video completo en Full HD. Es la medida con la que se publica en Instagram, TikTok, Facebook y YouTube.'],
  ['4k', '4K', 'Pantallas grandes', 'El doble de ancho y de alto. Los textos y gráficos ganan nitidez; una grabación que no sea 4K solo se agranda. Tarda bastante más y pesa mucho más. Las redes suelen reducirlo a Full HD.'],
  ['sin-musica', 'Sin música', 'Para usar audio de la red', 'El mismo video con voz y efectos, pero sin la canción, para que agregues un audio de tendencia dentro de Instagram o TikTok.'],
  ['ligero', 'Ligero', 'Para WhatsApp', 'La misma medida con menos peso, para enviarlo rápido por WhatsApp o correo. Se pierde un poco de calidad.'],
];
const eligeVersiones = (l, id = '') => VERSIONES.map(([k, t, sub, ay]) => `<label class="ver-op"><input type="checkbox" name="versiones" value="${k}" ${(l?.length ? l : ['normal']).includes(k) ? 'checked' : ''} ${id ? `data-versionde="${esc(id)}"` : ''}><span><b>${t}</b><small>${sub}</small></span>${ayuda('', ay)}</label>`).join('');
const marcadas = (caja) => [...caja.querySelectorAll('[name=versiones]:checked')].map((x) => x.value);

const visor = (m) => `<div class="visor">${m.tipo === 'video' ? `<video controls autoplay playsinline src="${esc(media(m.ruta))}"></video>` : m.tipo === 'audio' ? `<audio controls autoplay src="${esc(media(m.ruta))}"></audio>` : `<img src="${esc(media(m.ruta))}" alt="">${BOTON_LUPA()}`}</div>`;
const mostrar = (html, angosto) => { const d = $('#dlg'); if (repo && !html.includes('data-instalaskills')) soltarRepo(); d.classList.toggle('angosto', !!angosto); d.innerHTML = html; abierta = null; copysAbierto = null; if (!d.open) d.showModal(); d.scrollTop = 0; };
// ---------- copys con hashtags ----------
const REDES = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['facebook', 'Facebook'], ['youtube', 'YouTube']];
let copysAbierto = null, porCopiar = {};
const eligeRedes = (l) => REDES.map(([k, t]) => `<label class="ver-op"><input type="checkbox" name="copys" value="${k}" ${l?.includes(k) ? 'checked' : ''}><span><b>${t}</b></span></label>`).join('');
const redesMarcadas = (caja) => [...caja.querySelectorAll('[name=copys]:checked')].map((x) => x.value);
const redesUsuales = () => { try { return JSON.parse(localStorage.getItem('panel-redes')) || ['instagram', 'tiktok']; } catch { return ['instagram', 'tiktok']; } };
function verCopys(clave, red, otros) {
  const g = D.entregas.find((x) => x.clave === clave); if (!g) return; if (!D.agente.fallosCopys) return avisar('Para usar los copys, cierra la ventana negra del panel y vuelve a abrirlo.');
  const id = 'copys:' + clave, s = situacion(id), c = g.copys, hay = REDES.filter(([k]) => c?.redes[k]?.length), falla = D.agente.fallosCopys[clave];
  red = hay.some(([k]) => k === red) ? red : hay[0]?.[0];
  porCopiar = {};
  const boton = (k, t, v, pri) => { porCopiar[k] = v; return `<button type="button" class="btn ${pri ? 'pri' : ''}" data-copiacopy="${k}">${t}</button>`; };
  const opcion = (o, i) => `<div class="grupo copy"><h3>${esc(o.enfoque || 'Opción ' + (i + 1))}</h3>${o.titulo ? `<p class="copy-tit">${esc(o.titulo)}</p>` : ''}<p class="copy-txt">${esc(o.texto)}</p><p class="copy-tags">${esc(o.hashtags.join(' '))}</p>
    <div class="fila">${o.titulo ? boton(i + 't', 'Copiar título', o.titulo) : ''}${boton(i + 'c', o.titulo ? 'Copiar descripción' : 'Copiar todo', [o.texto, o.hashtags.join(' ')].filter(Boolean).join('\n\n'), true)}${o.hashtags.length ? boton(i + 'h', 'Solo hashtags', o.hashtags.join(' ')) : ''}<span class="sua chico">${[o.texto, o.hashtags.join(' ')].join('\n\n').trim().length} caracteres</span></div></div>`;
  const pide = `<form class="form" data-pidecopys="${esc(clave)}"><fieldset><legend>¿Dónde lo vas a publicar? ${ayuda('copys')}</legend><div class="versiones">${eligeRedes(hay.length ? hay.map(([k]) => k) : redesUsuales())}</div></fieldset>
    <label class="campo"><span>¿Algo que deba decir?</span><textarea name="indicaciones" maxlength="1000" style="min-height:72px" placeholder="Opcional: más corto, menciona la promoción de diciembre, sin emojis"></textarea></label>
    <div class="fila"><button class="btn pri">${hay.length ? 'Escribir otros' : 'Escribir copys'}</button><span class="sua chico">Gasta de tu plan. No publica nada.</span></div></form>`;
  const alto = copysAbierto?.clave === clave ? $('#dlg').scrollTop : 0;
  mostrar(`<div class="dlg copys"><div><button type="button" class="btn llano cierra" data-entrega="${esc(clave)}">Volver</button><h2>Copys y hashtags</h2><p class="sua">${esc([titulo(g.tema), nombreMarca(g.marca)].join(' · '))}</p></div>
    ${s ? `<div class="vivo"><i class="pto va"></i><div><b>${s === 'cola' ? 'En cola' : haciendo(D.agente.actual)}</b><span>${esc(s === 'cola' ? 'Empieza cuando termine lo actual.' : D.agente.actual.actividad)}</span></div><button class="btn" data-detener="${esc(id)}">${s === 'cola' ? 'Quitar' : 'Detener'}</button></div>` : ''}
    ${falla && !s ? `<div class="nota"><b>No se pudieron escribir</b>${esc(falla)}</div>` : ''}
    ${hay.length ? `<div class="vers">${hay.map(([k, t]) => `<button class="btn ${k === red ? 'si' : ''}" aria-pressed="${k === red}" data-copys="${esc(clave)}" data-red="${k}">${t}</button>`).join('')}</div>${c.aviso ? `<p class="sua chico" style="margin-top:12px">${esc(c.aviso)}</p>` : ''}<div class="copy-lista">${c.redes[red].map(opcion).join('')}</div>${s ? '' : `<details class="antes" ${otros ? 'open' : ''}><summary>Escribir otros</summary>${pide}</details>`}` : s ? '' : pide}</div>`, true);
  copysAbierto = { clave, red }; $('#dlg').scrollTop = alto;
}
const sonidoHTML = (v, g) => {
  if (!v.sonido) return '';
  const mal = v.sonido.puntos.filter((p) => !p.bien), bien = v.sonido.puntos.filter((p) => p.bien);
  // Si hay algo por revisar, lo que está bien se resume en una línea.
  const lista = mal.length && bien.length ? [...mal, { bien: true, nombre: 'Lo demás está bien', texto: bien.map((p) => p.nombre).join(' · ') }] : v.sonido.puntos;
  return `<details class="antes" ${mal.length ? 'open' : ''}><summary>Sonido: ${mal.length ? contar(mal, 'cosa por revisar', 'cosas por revisar') : 'todo bien'}</summary><ul class="rev">${lista.map((p) => `<li class="${p.bien ? 'ok' : 'no'}"><i aria-hidden="true">${p.bien ? '✓' : '!'}</i><div><b>${esc(p.nombre)}</b><small>${esc(p.texto)}</small></div></li>`).join('')}</ul>
    ${mal.length ? `<div class="fila"><button class="btn" data-cambios="${esc(v.ruta)}" data-marca="${esc(g.marca)}" data-formato="${esc(g.formato)}" data-idea="${esc('Cambios: arregla el sonido y deja la imagen igual. ' + mal.map((p) => p.nombre + ': ' + p.texto + '.').join(' '))}">Pedir que lo arregle</button>${ayuda('sonido')}</div>` : ''}</details>`;
};
function verEntrega(clave, i = 0) {
  const g = D.entregas.find((x) => x.clave === clave); if (!g) return;
  const v = g.versiones[i];
  const ext = (x) => x.nombre.split('.').pop().toLowerCase();
  const nom = (x) => [x.variante ? titulo(x.variante) : 'Completa', x.version > 1 || g.versiones.some((o) => o.variante === x.variante && o.version > 1) ? 'v' + x.version : '', x.tipo === 'image' ? ext(x).toUpperCase() : ''].filter(Boolean).join(' ');
  mostrar(`<div class="dlg par">${visor(v)}<div>${CERRAR}<h2>${esc(titulo(g.tema))}</h2><p class="sua">${esc([nombreMarca(g.marca), titulo(g.tipo), g.formato, v.duracion, fecha(g.fecha), peso(v.peso)].filter(Boolean).join(' · '))}</p>
    ${g.versiones.length > 1 ? `<div class="vers">${g.versiones.map((x, n) => `<button class="btn ${n === i ? 'si' : ''}" aria-pressed="${n === i}" data-entrega="${esc(clave)}" data-n="${n}">${esc(nom(x))}</button>`).join('')}</div>` : ''}
    <p class="idea">${esc(v.descripcion || 'Este archivo no tiene descripción en el registro.')}</p>${sonidoHTML(v, g)}${skillsEntrega(v)}
    <div class="fila"><button class="btn pri" data-cambios="${esc(v.ruta)}" data-marca="${esc(g.marca)}" data-formato="${esc(g.formato)}">Pedir cambios</button><button class="btn" data-copys="${esc(clave)}">Copys y hashtags</button><button class="btn" data-carpeta="${esc(v.ruta)}">Abrir carpeta</button><button class="btn" data-copiar="${esc(v.ruta)}">Copiar ruta</button></div></div></div>`);
}
function verProyecto(id, i = 0) {
  const p = D.proyectos.find((x) => x.id === id); if (!p) return;
  const vs = [...p.previews, ...p.hojas], v = vs[i];
  mostrar(`<div class="dlg ${v ? 'par' : ''}">${v ? visor(v) : ''}<div>${CERRAR}<h2>${esc(titulo(p.nombre))}</h2><p class="sua">${esc(nombreMarca(p.marca) + ' · última actividad ' + fecha(p.fecha))}</p>
    ${vs.length ? `<div class="vers">${vs.map((x, n) => `<button class="btn ${n === i ? 'si' : ''}" aria-pressed="${n === i}" data-proyecto="${esc(id)}" data-n="${n}">${esc(x.nombre.replace(/\.[^.]+$/, ''))}</button>`).join('')}</div>` : '<p class="idea">Este proyecto no tiene pruebas guardadas en borradores.</p>'}
    <div class="fila">${p.marca ? `<button class="btn pri" data-cambios="${esc(p.ruta)}" data-marca="${esc(p.marca)}">Pedir cambios</button>` : ''}<button class="btn" data-carpeta="${esc(p.ruta)}">Abrir carpeta</button><button class="btn" data-copiar="npx hyperframes preview ${esc(p.ruta)}">Copiar comando de vista previa</button></div></div></div>`);
}
// Carpeta de borradores: primero los videos y luego las imágenes, separados por subcarpeta.
let borr = null;
async function verBorrador(id) {
  const b = D.borradores.find((x) => x.id === id); if (!b) return;
  if (borr?.id !== id || borr.fecha !== b.fecha) {
    try { const r = await fetch('/api/borrador?id=' + encodeURIComponent(id)); if (!r.ok) throw 0; borr = { id, fecha: b.fecha, grupos: await r.json() }; }
    catch { return avisar('No se pudo abrir ese borrador.'); }
  }
  const carpeta = id === '.' ? 'borradores' : 'borradores/' + id;
  mostrar(`<div class="dlg">${CERRAR}<h2>${esc(titulo(b.nombre))}</h2><p class="sua">${esc([nombreMarca(b.marca), ...partes(b), fecha(b.fecha)].join(' · '))}</p>
    <div class="fila"><button class="btn" data-carpeta="${esc(carpeta)}">Abrir carpeta</button></div>
    ${borr.grupos.map((g, gi) => { const max = g.todo ? Infinity : 24; return `<div class="grupo" style="margin-top:16px"><h3>${esc(g.carpeta || 'Principal')} <span class="sua chico">${g.archivos.length}</span></h3><div class="rej tira">${g.archivos.slice(0, max).map((m, i) => pieza({ attr: `data-hoja="${gi},${i}"`, ruta: m.tipo === 'audio' ? null : m.ruta, nombre: m.nombre, sub: peso(m.peso), chapa: { video: 'Video' }[m.tipo], audio: m.tipo === 'audio' })).join('')}</div>${g.archivos.length > max ? `<div class="fila"><button class="btn" data-todo="${gi}">Ver los ${g.archivos.length}</button></div>` : ''}</div>`; }).join('')}</div>`);
}
function verHoja(gi, i) {
  const l = borr.grupos[gi].archivos, m = l[i], b = D.borradores.find((x) => x.id === borr.id);
  mostrar(`<div class="dlg par">${visor(m)}<div>${CERRAR}<h2 style="overflow-wrap:anywhere">${esc(m.nombre)}</h2><p class="sua">${esc([titulo(b.nombre), `${i + 1} de ${l.length}`, fecha(m.fecha), peso(m.peso)].join(' · '))}</p>
    <div class="fila"><button class="btn" data-borrador="${esc(b.id)}">Volver</button><button class="btn" data-hoja="${gi},${i - 1}" ${i ? '' : 'disabled'}>Anterior</button><button class="btn" data-hoja="${gi},${i + 1}" ${i < l.length - 1 ? '' : 'disabled'}>Siguiente</button></div>
    <div class="fila">${b.marca ? `<button class="btn pri" data-cambios="${esc(m.ruta)}" data-marca="${esc(b.marca)}">Pedir cambios</button>` : ''}<button class="btn" data-carpeta="${esc(m.ruta)}">Abrir carpeta</button><button class="btn" data-copiar="${esc(m.ruta)}">Copiar ruta</button></div></div></div>`);
}
function verMaterial(ruta) {
  const m = D.material.find((x) => x.ruta === ruta) || D.marcas.flatMap((x) => x.referencias).find((x) => x.ruta === ruta); if (!m) return;
  mostrar(`<div class="dlg par">${visor(m)}<div>${CERRAR}<h2 style="overflow-wrap:anywhere">${esc(m.nombre)}</h2><p class="sua">${esc([m.marca !== undefined ? nombreMarca(m.marca) : 'Referencia', fecha(m.fecha), peso(m.peso)].join(' · '))}</p>
    ${m.marca === null ? '<p class="idea">Está fuera de las carpetas de marca. Para usarlo, muévelo tú a la carpeta de su marca dentro de “entrada”.</p>' : ''}
    <div class="fila">${m.marca ? `<button class="btn pri" data-usar="${esc(m.ruta)}" data-marca="${esc(m.marca)}">Usar en una petición</button>` : ''}<button class="btn" data-carpeta="${esc(m.ruta)}">Abrir carpeta</button><button class="btn" data-copiar="${esc(m.ruta)}">Copiar ruta</button></div></div></div>`);
}
const esFlow = (x) => /^google flow$/i.test(String(x.herramienta || '').trim());
const esVozGoogle = (x) => /^google ai studio$/i.test(String(x.herramienta || '').trim()), conChrome = (x) => esFlow(x) || esVozGoogle(x);
const clipEnMarcha = (p, i) => {
  const a = D.agente, t = a.actual?.id === p.id ? a.actual : null, falta = porHacer(p).includes(p.externos[i]);
  if (t?.fase === 'material') return !falta ? '' : t.clip === i ? /\d+ %/.exec(t.actividad)?.[0] || 'En marcha' : 'En espera';
  return t && t.clip === i ? 'Generando…' : a.cola.some((x) => x.id === p.id && (x.clip === i || (x.material && falta))) ? 'En cola' : '';
};
// ---------- la voz y los clips que hace el propio estudio con Google ----------
const delEstudio = (x) => conChrome(x) && !!x.prompt, porHacer = (p) => p.externos.filter((x) => delEstudio(x) && !x.archivo);
const puedeGenerar = (p) => porHacer(p).length > 0 && (p.estado === 'falta-material' || (p.estado === 'por-aprobar' && p.propuesta !== 'preguntas'));
// Si el video ya tiene clips, los que faltan salen con la misma calidad para que se parezcan, salvo que el usuario elija otra.
const elegida = {}, calidad = (p) => elegida[p.id] ?? (p.google?.calidad && p.externos.some((x) => esFlow(x) && x.archivo) ? p.google.calidad : localStorage.getItem('panel-calidad') === 'mejor' ? 'mejor' : 'barato');
// Lo que cuesta un clip en tu cuenta; antes de haberlo leído, una cifra aproximada.
const precioClip = (k) => { const l = D.agente.google.precios.map((x) => x.costo).filter(Number.isFinite); return l.length ? Math[k === 'mejor' ? 'max' : 'min'](...l) : { barato: 10, mejor: 24 }[k]; };
// Quién hace los clips de este video. Muse cuesta dinero: nunca sale elegido solo, ni por haberlo usado en otro.
const haceClips = {}, conMuse = (p) => (haceClips[p.id] ?? p.google?.con) === 'muse', dolares = (c) => 'US$' + (c / 100).toFixed(2), rechazo = (p) => (p.google?.con === 'muse' ? 'Muse' : 'Google Flow');
const topes = {}, topeDe = (p) => topes[p.id] ?? (conMuse(p) ? (p.enMuse.centavos / 100).toFixed(2) : porHacer(p).filter(esFlow).length * precioClip(calidad(p)));
// Falta la clave gratis de la voz: se conecta una sola vez.
const sinVoz = (p) => !D.agente.google.voz && porHacer(p).some(esVozGoogle);
// Clips que Flow rechazó por su contenido y siguen escritos igual.
const rechazados = (p) => p.rechazados || [], uno = (l, a, b) => (l.length === 1 ? a : b);
// Google pidió parar: el estudio no insiste, y lo que falta lo hace el usuario o se resuelve sin clips.
const frenado = (p) => !conMuse(p) && p.estado === 'falta-material' && !!(p.google?.freno || D.agente.google.freno) && porHacer(p).some(esFlow);
const queHace = (p) => { const l = porHacer(p), v = l.filter(esVozGoogle).length, c = l.length - v; return [v && (v === 1 ? 'la voz' : v + ' voces'), c && (c === 1 ? 'un clip' : c + ' clips')].filter(Boolean).join(' y '); };
function googleHTML(p, s) {
  const suyas = p.externos.map((x, i) => [x, i]).filter(([x]) => delEstudio(x)); if (!suyas.length) return '';
  const g = D.agente.google, faltan = porHacer(p), clips = faltan.filter(esFlow).length, toca = !s && puedeGenerar(p), no = rechazados(p), alto = toca && frenado(p), muse = conMuse(p), listo = muse ? g.muse.conectado : g.conectado, e = p.enMuse;
  const conecta = !g.navegador ? `<p class="sua">Falta un navegador compatible. Instala uno y vuelve aquí.</p><div class="fila"><a class="btn" href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer">Chrome</a><a class="btn" href="https://brave.com/es/" target="_blank" rel="noopener noreferrer">Brave</a></div>`
    : g.entrando ? `<div class="vivo" data-ojo><i class="pto va"></i><div><b>Conectando con Google</b><span>${esc(g.entrando)}.</span></div></div>`
    : `<p class="sua"><b>Solo la primera vez:</b> conecta tu cuenta de Google. Se abre una ventana de ${esc(g.navegador)} aparte, solo para el estudio. Inicia sesión ahí y ciérrala; el panel nunca ve tu contraseña.</p>${g.aviso ? `<p class="sua" role="status">${esc(g.aviso)}</p>` : ''}`;
  return `<div class="grupo" style="margin-top:16px"><h3>Voz y clips</h3><p class="sua">${alto ? `${clips === 1 ? 'Falta un clip. Súbelo a su recuadro' : `Faltan ${clips} clips. Súbelos a su recuadro`}, pulsa “Ya subí el material” y el video sigue solo.` : faltan.length ? `El estudio genera ${queHace(p)}, guarda cada archivo aquí y sigue con el video. Tú no copias ni subes nada.` : 'El estudio ya lo generó todo y lo guardó aquí.'}</p>
    ${alto ? `<div class="vivo" data-ojo><i class="pto"></i><div><b>Google pidió parar</b><span>Su ayuda recomienda esperar un poco y apagar la VPN, si usas una. El estudio no insiste sin que tú lo digas. Si no quieres esperar, copia cada texto, haz el clip en Flow con tu navegador de siempre${p.google?.modelo ? ` y el modelo ${esc(p.google.modelo)}` : ''}, y sube aquí el archivo. También puedes hacerlos con Muse, que es de pago, o pedir que la IA termine el video sin ellos.</span></div></div>` : ''}
    ${toca && no.length ? `<div class="vivo" data-ojo><i class="pto"></i><div><b>${rechazo(p)} rechazó ${uno(no, 'un clip', no.length + ' clips')}</b><span>Es un filtro de ${p.google?.con === 'muse' ? 'Meta' : 'Google'}, no un error del panel. ${uno(no, 'Si lo pides igual, lo normal es que lo vuelva a rechazar', 'Si los pides igual, lo normal es que los vuelva a rechazar')}. Deja que la IA proponga otra forma${p.google?.con === 'muse' ? '' : ', o prueba con la otra calidad, que usa un modelo distinto'}.</span></div></div>` : ''}
    ${toca && clips ? `<div class="form" style="margin:14px 0"><fieldset><legend>Quién hace los clips ${ayuda('clipsde')}</legend><div class="seg">${[['flow', 'Google Flow · tus créditos'], ['muse', 'Muse, de Meta · de pago']].map(([k, t]) => `<label><input type="radio" name="g-con" value="${k}" ${(k === 'muse') === muse ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset></div>` : ''}
    ${toca && !listo && clips ? (muse ? `<p class="sua"><b>Solo la primera vez:</b> conecta Muse con una clave de tu cuenta de Meta. Meta cobra ${g.muse.centavos} centavos de dólar por segundo de video. Conectarla no cuesta nada, y aquí tú pones el máximo de cada video.</p>` : conecta) : ''}
    ${toca && (listo || !clips) && sinVoz(p) ? '<div class="vivo" data-ojo><i class="pto"></i><div><b>Falta conectar la voz</b><span>Es gratis, se hace una sola vez y toma dos minutos. Desde entonces el estudio narra todos tus videos solo.</span></div></div>' : ''}
    ${toca && listo && clips && muse ? `<div class="form creditos"><label class="campo"><span>Máximo que puede gastar, en dólares ${ayuda('topemuse')}</span><input id="g-tope" type="number" min="${e.clips ? '0.01' : '0'}" max="200" step="0.01" inputmode="decimal" value="${esc(topeDe(p))}"><small>${e.clips ? `${e.clips === 1 ? 'Un clip' : e.clips + ' clips'}, ${e.segundos} segundos: ${dolares(e.centavos)}. ` : ''}${e.pagados ? `${e.pagados === 1 ? 'Un clip ya está pedido y pagado: solo falta recogerlo.' : e.pagados + ' clips ya están pedidos y pagados: solo falta recogerlos.'} ` : ''}${p.muse?.gastado ? `Este video ya lleva ${dolares(p.muse.gastado)}. ` : ''}${faltan.length > clips ? 'La voz es gratis.' : ''}</small></label></div><p class="sua chico ritmo">${clips === 1 ? 'Tarda' : 'Los hace de uno en uno. Cada uno tarda'} de 1 a 4 minutos y sale en 720p. Puedes seguir usando la computadora.</p>` : ''}
    ${toca && listo && clips && !muse ? `${alto ? `<details class="plegado" style="margin:10px 0 14px" data-clip="probar" ${clipsAbiertos.includes('probar') ? 'open' : ''}><summary>Que el estudio lo intente otra vez</summary>` : ''}<div class="form creditos"><fieldset><legend>Calidad de los clips ${ayuda('calidad')}</legend><div class="seg">${[['barato', 'Más barata'], ['mejor', 'Mejor']].map(([k, t]) => `<label><input type="radio" name="g-calidad" value="${k}" ${k === calidad(p) ? 'checked' : ''}><span>${t} · ${precioClip(k)} créditos por clip</span></label>`).join('')}</div></fieldset>
      <label class="campo"><span>Máximo de créditos que puede gastar ${ayuda('tope')}</span><input id="g-tope" type="number" min="1" max="5000" step="1" inputmode="numeric" value="${topeDe(p)}"><small>${g.saldo === null ? '' : `Te quedan ${g.saldo}. `}${faltan.length > clips ? 'La voz es gratis.' : ''}</small></label></div>${alto ? '' : `<p class="sua chico ritmo">${clips === 1 ? 'Tarda' : 'Los pide de uno en uno, con una pausa entre ellos para no ir más rápido de lo que Google permite. Tarda'} unos ${g.tardan[Math.min(clips, g.tardan.length) - 1]} minutos, y puedes seguir usando la computadora. ${ayuda('ritmo')}</p>`}${alto ? `<div class="fila"><button class="btn" data-generar="${esc(p.id)}">Probar otra vez</button><span class="sua chico">Pide un solo clip ${g.libre > Date.now() + 60000 ? esc(aLas(g.libre)) : 'ahora'} y, si sale bien, sigue con los demás, con unos minutos entre cada uno. Si Google vuelve a avisar, se detiene ahí.</span></div></details>` : ''}` : ''}
    <div class="lista">${suyas.map(([x, i]) => clipHTML(p, x, i)).join('')}</div></div>`;
}
// La clave gratis de la voz. El usuario la crea y la pega una sola vez; el panel la comprueba y no la vuelve a enseñar.
function verVoz(volver = '') {
  const si = D.agente.google.voz;
  mostrar(`<form class="dlg form" data-clavevoz="${esc(volver)}"><div>${volver ? `<button type="button" class="btn llano cierra" data-peticion="${esc(volver)}">Volver</button>` : CERRAR.replace('<button', '<button type="button"')}<h2>${si ? 'La voz de Google' : 'Conectar la voz de Google'}</h2><p class="sua">${si ? 'Está conectada. El estudio crea cada voz solo, gratis y sin abrir ninguna página. Solo necesitas esto para cambiar la clave.' : 'Se hace una sola vez y es gratis. Desde entonces el estudio crea cada voz solo, sin abrir ninguna página.'}</p></div>
    <ol class="pasos"><li><b>Abre la página de claves de Google</b> con tu cuenta.<div class="fila"><a class="btn" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Abrir la página</a></div></li>
      <li>Pulsa <b>Create API key</b> (Crear clave) y <b>copia la clave</b>.</li>
      <li><label class="campo"><span>Pégala aquí</span><input name="clave" type="password" autocomplete="off" spellcheck="false" maxlength="300" required></label></li></ol>
    <p class="sua chico">Se guarda solo en esta computadora: las IAs no pueden leerla y nunca se publica. Para que la voz sea siempre gratis, no actives la facturación (“Set up billing”) en esa página.</p>
    <div class="fila"><button class="btn pri">Guardar y probar</button>${si ? '<button type="button" class="btn llano peligro" data-quitavoz>Quitar la clave</button>' : ''}</div></form>`, true);
}
// La clave de Muse, igual que la de la voz. No hace una prueba, porque costaría dinero.
function verMuse(volver = '') {
  const { conectado: si, centavos } = D.agente.google.muse;
  mostrar(`<form class="dlg form" data-clavemuse="${esc(volver)}"><div>${volver ? `<button type="button" class="btn llano cierra" data-peticion="${esc(volver)}">Volver</button>` : CERRAR.replace('<button', '<button type="button"')}<h2>${si ? 'Los clips de Muse' : 'Conectar Muse'}</h2><p class="sua">${si ? 'Está conectado. Solo necesitas esto para cambiar la clave.' : `Es el generador de video de Meta. Cobra ${centavos} centavos de dólar por segundo: un clip de 8 segundos sale en ${dolares(8 * centavos)}, sin contar impuestos. Conectarlo no cuesta nada.`}</p>${si ? '' : `<p class="sua"><b>Es nuevo y todavía no se ha probado con una cuenta real.</b> Empieza con un solo clip: pon ${dolares(8 * centavos)} de máximo y se detendrá ahí.</p>`}</div>
    <ol class="pasos"><li><b>Entra en la página de Meta para programadores</b> con tu cuenta y pon ahí tu forma de pago.<div class="fila"><a class="btn" href="https://dev.meta.ai/" target="_blank" rel="noopener noreferrer">Abrir la página</a></div></li>
      <li>En <b>API keys</b>, pulsa <b>Create API key</b> y <b>copia la clave</b>. Solo se ve una vez.</li>
      <li><label class="campo"><span>Pégala aquí</span><input name="clave" type="password" autocomplete="off" spellcheck="false" maxlength="420" required></label></li></ol>
    <p class="sua chico">Se guarda solo en esta computadora: las IAs no pueden leerla y nunca se publica. Meta guarda 30 días cada video terminado; los textos y las imágenes que envías también llegan a sus servidores.</p>
    <div class="fila"><button class="btn pri">Guardar y comprobar</button>${si ? '<button type="button" class="btn llano peligro" data-quitamuse>Quitar la clave</button>' : ''}</div></form>`, true);
}
function vozLista(r, volver) {
  mostrar(`<div class="dlg">${CERRAR}<h2>${r.muestra ? 'La voz ya funciona' : 'La clave quedó guardada'}</h2><p class="sua">${r.muestra ? 'Así suena. Cada video puede usar una voz distinta.' : `La clave es buena, pero la prueba no salió: ${esc(r.aviso)}`}</p>${r.muestra ? `<audio controls autoplay src="${esc(media(r.muestra))}&amp;t=${Date.now()}" style="width:100%;margin-top:16px"></audio>` : ''}
    <div class="fila">${volver ? `<button class="btn pri" data-peticion="${esc(volver)}">Volver al video</button>` : '<button class="btn pri" data-cerrar>Listo</button>'}</div></div>`, true);
}
const nombreNav = () => {
  const l = D?.agente?.navegadores || [];
  return l.length === 1 ? l[0].nombre : l.length > 1 ? `tu navegador (${l.map((n) => n.nombre).join(', ')})` : 'tu navegador';
};
function verFlow(id, i) {
  const x = D.peticiones.find((p) => p.id === id)?.externos[i]; if (!x) return;
  const voz = esVozGoogle(x), sitio = voz ? 'Google AI Studio' : 'Google Flow';
  const navs = D.agente.navegadores || [], nomNav = navs.length === 1 ? navs[0].nombre : 'tu navegador';
  const inspects = navs.length ? navs : [{ nombre: 'Chrome', inspect: 'chrome://inspect/#remote-debugging' }, { nombre: 'Brave', inspect: 'brave://inspect/#remote-debugging' }, { nombre: 'Edge', inspect: 'edge://inspect/#remote-debugging' }];
  const listos = ['claude', 'antigravity'].filter((k) => D.agente.motores.find((m) => m.id === k)?.listo), quien = listos.includes(localStorage.getItem('panel-chrome')) ? localStorage.getItem('panel-chrome') : listos[0];
  mostrar(`<form class="dlg form" data-flow="${esc(id)}" data-indice="${i}"><div><button type="button" class="btn llano cierra" data-peticion="${esc(id)}">Volver</button><h2>Generar con ${esc(nomNav)}</h2><p class="sua">${voz ? `Abre ${sitio} en una pestaña nueva de ${esc(nombreNav())}, genera esta voz una sola vez con tu <b>cuota gratis</b> y la guarda en la petición.` : `Abre ${sitio} en una pestaña nueva de ${esc(nombreNav())} y genera este clip una sola vez, <b>con tus créditos</b>.`}</p></div>
    ${D.agente.chrome ? '' : '<div class="grupo"><h3>Falta un navegador compatible</h3><p class="sua chico">Instala Google Chrome, Brave, Microsoft Edge o Vivaldi, inicia sesión en Google y vuelve aquí.</p><div class="fila"><a class="btn" href="https://brave.com/es/" target="_blank" rel="noopener noreferrer">Brave</a><a class="btn" href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer">Chrome</a></div></div>'}
    <fieldset><legend>Quién lo hace ${ayuda('chrome')}</legend><div class="seg" data-quien>${['claude', 'antigravity'].map((k) => `<label><input type="radio" name="motor" value="${k}" ${k === quien ? 'checked' : ''} ${listos.includes(k) ? '' : 'disabled'}><span>${esc(NOMBRES[k])}</span></label>`).join('')}</div></fieldset>
    <div class="grupo"><h3>${i + 1}. ${esc(x.titulo || 'Clip')}</h3><p class="sua chico">${esc([x.formato, x.duracion].filter(Boolean).join(' · '))}</p><p class="idea" style="overflow-wrap:anywhere;white-space:pre-wrap">${esc(x.prompt)}</p></div>
    ${voz ? '' : `<label class="campo"><span>Máximo de créditos para este clip ${ayuda('tope')}</span><input name="tope" type="number" min="1" max="1000" step="1" required value="${esc(localStorage.getItem('panel-tope') || 20)}" inputmode="numeric"><small>Si Flow pide más, no genera nada y te avisa.</small></label>`}
    <p class="sua chico solo-claude">Antes: deja ${esc(nombreNav())} abierto, con la <a href="https://claude.ai/chrome" target="_blank" rel="noopener noreferrer">extensión de Claude</a> conectada (sirve en Chrome, Brave, Edge y otros navegadores Chromium) y tu sesión de ${sitio} iniciada. Si es la primera vez que lo conectas en Brave o Edge, reinicia el navegador tras activarlo. No cierres esa pestaña mientras trabaja.</p>
    <div class="solo-agy"><p class="sua chico">Antes: deja ${esc(nombreNav())} abierto con tu sesión de ${sitio} iniciada y activa “Allow remote debugging” en la dirección de tu navegador. Al empezar te pedirá permiso: tienes 60 segundos para aceptar frente a la PC.</p>
      <div class="fila">${inspects.map((n) => `<button type="button" class="btn" data-copiar="${esc(n.inspect)}">Copiar dirección (${esc(n.nombre)})</button>`).join('')}</div><p class="sua chico" style="margin-top:8px">Mientras esté activo, un programa autorizado puede controlar ese navegador. Desactívalo al terminar.</p></div>
    <div class="fila"><button class="btn pri" ${D.agente.chrome && listos.length ? '' : 'disabled'}>${voz ? 'Generar la voz' : 'Generar y gastar mis créditos'}</button></div></form>`, true);
}
function clipHTML(p, x, i) {
  const pide = String(x.herramienta || 'Herramienta externa'), url = EXTERNAS[pide.toLowerCase()], nom = esFlow(x) && (x.archivo ? /\/muse-[^/]*$/.test(x.archivo) : conMuse(p)) ? 'Muse' : pide;
  const etqNav = (D.agente.navegadores || []).length === 1 ? 'Generar con mi ' + D.agente.navegadores[0].nombre : 'Generar con mi navegador';
  const suya = delEstudio(x), va = clipEnMarcha(p, i), id = esc(p.id), f = x.archivo || '';
  const zona = () => zonaHTML({ destino: 'externo', marca: p.marca, id: p.id, indice: i, varios: false, texto: 'Subir aquí', sub: 'Arrastra el archivo' });
  const texto = `${x.indicaciones ? `<p class="sua chico" style="margin-top:4px">${esc(x.indicaciones)}</p>` : ''}${x.prompt ? `<pre>${esc(x.prompt)}</pre>` : ''}
    <div class="fila" style="margin-top:8px">${x.prompt ? `<button class="btn" data-copiarclip="${i}" data-id="${id}">Copiar texto</button>` : ''}${url && !f ? `<a class="btn" href="${url}" target="_blank" rel="noopener noreferrer">Abrir ${esc(pide)}</a>` : ''}${suya && !f && !va && p.estado === 'falta-material' && !(esFlow(x) && (frenado(p) || conMuse(p))) ? `<button class="btn" data-verflow="${i}" data-id="${id}">${esc(etqNav)}</button>` : ''}</div>`;
  const visto = /\.(mp3|wav|m4a|ogg)$/i.test(f) ? `<audio controls preload="metadata" src="${esc(media(f))}"></audio>` : /\.(mp4|mov|webm|m4v)$/i.test(f) ? `<video controls playsinline preload="none" poster="${esc(mini(f))}" src="${esc(media(f))}"></video>` : `<img src="${esc(mini(f))}" alt="">`;
  // Lo que hace el estudio enseña solo su estado; el texto y la forma manual quedan plegados para quien los quiera.
  return `<div class="ext"><div><b>${i + 1}. ${esc(x.titulo || 'Clip')}</b> <span class="sua chico">${esc([nom, x.formato, x.duracion].filter(Boolean).join(' · '))}</span>
    ${suya ? `<details class="plegado" data-clip="${i}" ${clipsAbiertos.includes(String(i)) ? 'open' : ''}><summary>${f || va ? 'Ver el texto' : 'Ver el texto, o hacerlo yo'}</summary>${texto}${f || va ? '' : zona()}</details>` : texto}</div>
    <div>${f ? `${visto}<p class="chico" style="overflow-wrap:anywhere;margin-top:6px">${esc(f.split('/').pop())}</p>${situacion(p.id) ? '' : `<button class="btn llano" data-quitarclip="${i}" data-id="${id}">${suya ? 'Repetir' : 'Cambiar'}</button>`}` : va ? `<span class="chip">${esc(va)}</span>` : suya ? `<span class="chip nar">${rechazados(p).includes(i) ? rechazo(p).split(' ').at(-1) + ' lo rechazó' : 'Por generar'}</span>` : zona()}</div></div>`;
}
let clipsAbiertos = [];
let medio = null; // prueba que se está viendo dentro de la petición
const visorPeticion = (m) => m.tipo === 'video' ? `<div class="visor"><video controls playsinline preload="metadata" poster="${esc(mini(m.ruta))}" src="${esc(media(m.ruta))}" data-ruta="${esc(m.ruta)}"></video></div>` : `<div class="visor"><img src="${esc(media(m.ruta))}" alt="Imagen que acompaña a la propuesta">${BOTON_LUPA()}</div>`;
const pasosEquipo = (p) => { if (!p.equipo || !p.fase) return ''; const n = p.estado === 'lista' ? 4 : FASES.findIndex(([k]) => k === p.fase); return `<ol class="equipo">${FASES.map(([k, t], i) => `<li class="${i < n ? 'ya' : i === n ? 'va' : ''}" ${i === n ? 'aria-current="step"' : ''}><b>${t}</b><small>${esc(NOMBRES[p.equipo[k === 'final' ? 'revision' : k]])}</small></li>`).join('')}</ol>`; };
const notaHTML = (n) => `<div class="nota ${n.de === 'usuario' ? 'yo' : ''}"><b>${esc(NOMBRES[n.de] || n.de)} · ${esc(fecha(n.fecha))}</b>${n.de === 'usuario' ? esc(n.texto) : `<div class="fmt">${mdSimple(n.texto, true)}</div>`}</div>`;
const entregaDe = (p) => D.entregas.find((g) => g.versiones.some((v) => v.ruta === p.resultado));
const NOTA_NORMAL = 'Comentarios, cambios o respuestas a sus preguntas';
function verPeticion(id) {
  const p = D.peticiones.find((x) => x.id === id); if (!p) return;
  // Al redibujar se conserva el mismo reproductor, para no perder el punto donde iba.
  const previo = abierta === id ? $('#dlg .visor video') : null;
  clipsAbiertos = abierta === id ? [...document.querySelectorAll('#dlg .plegado[open]')].map((e) => e.dataset.clip) : frenado(p) ? ['probar', String(p.externos.findIndex((x) => esFlow(x) && !x.archivo))] : [];
  if (abierta !== id) medio = null;
  const m = p.medios.find((x) => x.ruta === medio) || p.medios[0];
  // Lo último que dijo el agente va primero; lo anterior queda plegado para llegar pronto a los botones.
  const antes = abierta === id && $('#dlg .antes')?.open, viejas = p.notas.slice(0, Math.max(0, p.notas.findLastIndex((n) => n.de !== 'usuario')));
  const s = situacion(id), alto = abierta === id ? $('#dlg').scrollTop : 0, B = (k, t, c = 'pri') => `<button class="btn ${c}" data-${k}="${esc(id)}">${t}</button>`;
  // Una sola pulsación: aprueba, genera la voz y los clips, y el video sigue solo.
  const guion = p.propuesta === 'guion', freno = frenado(p), no = p.estado === 'falta-material' && rechazados(p).length, tuyos = p.externos.map((x, i) => [x, i]).filter(([x]) => !delEstudio(x));
  const clips = porHacer(p).some(esFlow), hasta = clips && conMuse(p) && p.enMuse.clips ? (x) => `<span>${x} · hasta <b class="hasta">${dolares(topeDe(p) * 100)}</b></span>` : (x) => x, generar = !puedeGenerar(p) ? '' : clips && conMuse(p) && !D.agente.google.muse.conectado ? B('conectamuse', 'Conectar Muse') : clips && !conMuse(p) && !D.agente.google.conectado ? (D.agente.google.entrando || !D.agente.google.navegador ? '' : B('conectar', 'Conectar con Google'))
    : sinVoz(p) ? B('conectavoz', 'Conectar la voz') + (clips ? B('generar', hasta('Generar solo los clips'), '') : '')
    : freno ? '' // va plegado, junto a los clips
    : no ? B('generar', hasta(uno(rechazados(p), 'Pedirlo otra vez', 'Pedirlos otra vez')), '')
    : B('generar', hasta(p.estado === 'falta-material' ? 'Generar y seguir' : guion ? 'Aprobar y generar todo' : 'Generar y rehacer la prueba'));
  const principal = s ? B('detener', s === 'cola' ? 'Quitar de la cola' : 'Detener', '')
    : p.reanuda ? (p.reanuda.turno?.material ? '' : B('empezar', 'Continuar ya')) + B('detener', 'No seguir', '')
    : { nueva: B('empezar', 'Empezar ya'), 'en-proceso': B('empezar', 'Continuar'), 'por-aprobar': (generar || (puedeGenerar(p) ? '' : B('aprobar', 'Aprobar y continuar'))) + B('corregir', 'Pedir cambios', '') + (puedeGenerar(p) ? B('aprobar', guion ? 'Aprobar sin generar' : 'Aprobar así', 'llano') : ''), 'falta-material': freno ? generar + B('materiallisto', 'Terminar sin esos clips', '') : no ? B('materiallisto', 'Que la IA lo resuelva') + generar : generar + B('materiallisto', puedeGenerar(p) ? 'Seguir sin eso' : 'Ya subí el material', generar ? 'llano' : 'pri'), lista: B('corregir', 'Pedir cambios') }[p.estado];
  mostrar(`<div class="dlg ${m ? 'par' : ''}">${m ? `<div class="lado">${visorPeticion(m)}${p.medios.length > 1 ? `<div class="vers">${p.medios.map((x) => `<button class="btn ${x === m ? 'si' : ''}" aria-pressed="${x === m}" data-medio="${esc(x.ruta)}">${esc(x.nombre.replace(/\.[^.]+$/, ''))}</button>`).join('')}</div>` : ''}<div class="fila"><button class="btn llano" data-carpeta="${esc(m.ruta)}">Abrir carpeta</button></div></div>` : ''}<div>${CERRAR}<h2>${esc(TIPOS[p.tipo] || 'Petición')}</h2><p class="sua">${esc([ESTADOS[p.estado], nombreMarca(p.marca), p.tipo === 'virales' ? '' : fmt(p.formato), p.duracion, p.versiones?.join() === 'normal' ? '' : p.versiones?.map((k) => VERSIONES.find(([x]) => x === k)?.[1]).join(' + '), VOCES[p.voz]?.[1], EFECTOS[p.efectos], TRESD[p.tresd], p.copys?.length && p.estado !== 'lista' && 'con copys', p.entrega && 'para el ' + fecha(p.entrega), 'creada el ' + fecha(p.creada)].filter(Boolean).join(' · '))}</p>
    ${pasosEquipo(p)}${viejas.length ? `<details class="antes" ${antes ? 'open' : ''}><summary>Ver la idea y ${viejas.length === 1 ? 'la nota anterior' : 'las ' + viejas.length + ' notas anteriores'}</summary><p class="idea">${esc(p.idea)}</p>${viejas.map(notaHTML).join('')}</details>` : `<p class="idea">${esc(p.idea)}</p>`}
    ${p.enlaces?.length ? `<div class="grupo"><h3>Referencia visual y gancho ${ayuda('enlaces')}</h3><div class="enlaces">${p.enlaces.map((e) => enlaceHTML(e)).join('')}</div></div>` : ''}
    ${p.archivos.length ? `<div class="grupo"><h3>Material elegido</h3><div class="lista chico">${p.archivos.map((a) => `<div><code>${esc(a)}</code></div>`).join('')}</div></div>` : ''}
    ${p.resultado ? `<div class="grupo"><h3>Resultado</h3><code>${esc(p.resultado)}</code><div class="fila"><button class="btn" data-carpeta="${esc(p.resultado)}">Abrir carpeta</button>${entregaDe(p) ? `<button class="btn" data-copys="${esc(entregaDe(p).clave)}">Copys y hashtags</button>` : ''}</div></div>` : ''}
    ${p.notas.slice(viejas.length).map(notaHTML).join('')}
    ${googleHTML(p, s)}
    ${skillsPeticion(p, s)}
    ${tuyos.length ? `<div class="grupo" style="margin-top:16px"><h3>Material que tienes que generar</h3><p class="sua" style="margin-bottom:8px">Esto no lo puede hacer el estudio. Copia cada texto, genera el archivo en su herramienta, descárgalo y súbelo aquí.</p><div class="lista">${tuyos.map(([x, i]) => clipHTML(p, x, i)).join('')}</div></div>` : ''}
    ${s ? `<div class="vivo" ${s === 'trabajando' && D.agente.actual.atencion ? 'data-ojo' : ''}><i class="pto va"></i><div><b>${s === 'cola' ? 'En cola' : haciendo(D.agente.actual)}</b><span>${esc(s === 'cola' ? 'Empieza cuando termine la petición actual.' : D.agente.actual.actividad)}</span></div></div>` : ''}
    ${p.reanuda && !s ? `<div class="vivo" data-ojo><i class="pto"></i><div>${p.reanuda.turno?.material ? `<b>En pausa: Google pidió parar</b><span>Vuelve a probar ${esc(aLas(p.reanuda.a))} con un solo clip y, si sale bien, sigue con los demás. Deja el panel abierto. Si mientras tanto subes tú los que faltan, el video sigue con esos.</span>` : `<b>En pausa: se acabó tu plan por ahora</b><span>Sigue solo ${esc(aLas(p.reanuda.a))}; deja el panel abierto. Si tienes prisa, elige otra IA en Inicio y pulsa “Continuar ya”.</span>`}</div></div>` : ''}
    ${p.estado === 'por-aprobar' && p.propuesta === 'prueba' && !s && p.tipo !== 'imagen' ? `<fieldset style="margin-top:18px"><legend>Versiones que quieres recibir ${ayuda('versiones')}</legend><div class="versiones">${eligeVersiones(p.versiones, id)}</div></fieldset>` : ''}
    ${p.rota ? '' : `<label class="campo" style="margin-top:18px"><span>Tu respuesta</span><textarea id="nota" maxlength="3000" style="min-height:72px" placeholder="${NOTA_NORMAL}"></textarea><span class="sug" data-sugde="nota" hidden></span></label>
    <div class="fila mando">${principal}<button class="btn" data-nota="${esc(id)}">Guardar nota</button></div>
    <div class="fila"><label class="sua chico" style="display:flex;align-items:center;gap:8px">Estado <select id="estado" data-estado="${esc(id)}">${Object.entries(ESTADOS).map(([k, n]) => `<option value="${k}" ${k === p.estado ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="btn llano" data-editar="${esc(id)}">Editar</button><button class="btn llano" data-archivar="${esc(id)}">Archivar</button></div>`}</div></div>`);
  if ($('#nota')) sugerir($('#nota'), s ? [] : SUGERENCIAS.nota(p), NOTA_NORMAL);
  const nuevo = $('#dlg .visor video');
  if (previo && nuevo && previo.dataset.ruta === nuevo.dataset.ruta) nuevo.replaceWith(previo);
  abierta = id; $('#dlg').scrollTop = alto;
}
function elegirArchivos() {
  const marca = $('#f-marca').value;
  if (!marca) { avisar('Primero elige la marca.'); $('#f-marca').focus(); return; }
  const l = D.material.filter((m) => m.marca === marca);
  mostrar(`<div class="dlg" id="elector"><div class="tit"><h2>Material de ${esc(nombreMarca(marca))}</h2><button class="btn pri der" data-cerrar>Listo</button></div><div class="rej">${l.map((m) => piezaMaterial(m, elegidos.includes(m.ruta) ? 'si' : '')).join('') || '<p class="sua">Esta marca todavía no tiene material.</p>'}</div></div>`);
}

// ---------- formulario ----------
const SUGERENCIAS_TIPO = {
  editar: [
    ['Cortar silencios + subtítulos', 'Quita silencios y muletillas, añade subtítulos dinámicos con el estilo de la marca y cuida el ritmo.'],
    ['Gancho en primeros 2 s', 'Pon un gancho visual y textual fuerte en los primeros 2 segundos para retener la atención.'],
    ['Zooms + música de marca', 'Aplica zooms suaves en las frases clave, música de la marca debajo de la voz y transiciones limpias.'],
    ['Cierre con llamado a la acción', 'Cierra con el logo y el llamado a la acción claro de la marca.'],
  ],
  shorts: [
    ['Top 3 mejores momentos', 'Extrae los 3 mejores clips de 25 a 45 segundos con mayor potencial de retención.'],
    ['Abrir con la frase más fuerte', 'Empieza cada short directo con la pregunta o afirmación más impactante, sin introducción lenta.'],
    ['Reencuadre + subtítulos dinámicos', 'Adapta el encuadre al hablante, añade subtítulos palabra por palabra y título gancho arriba.'],
    ['Ritmo ágil + CTA breve', 'Elimina pausas entre ideas, destaca palabras clave con el color de acento y cierra con CTA breve.'],
  ],
};
const PLACEHOLDERS_IDEA = {
  crear: 'Objetivo, mensaje principal, qué debe aparecer y qué no',
  editar: 'Qué recortar, qué destacar, estilo de subtítulos, música y cierre',
  shorts: 'Cuántos shorts sacar, duración de cada uno, enfoque del gancho y subtítulos',
  imagen: 'Mensaje principal, elementos visuales que deben aparecer y llamado a la acción',
};
const INFO_FORMATOS = {
  '9x16': ['9:16', 'Reels · Shorts'],
  '4x5': ['4:5', 'Feed vertical'],
  '1x1': ['1:1', 'Cuadrado'],
  '16x9': ['16:9', 'Horizontal'],
};
let fuenteVideos = 'material';

function videosDeMarca(marca) {
  if (!D || !marca) return { material: [], entregas: [] };
  const material = D.material.filter((m) => m.marca === marca && m.tipo === 'video').map((m) => ({
    ruta: m.ruta,
    nombre: m.nombre.replace(/\.[^.]+$/, ''),
    sub: [fecha(m.fecha), peso(m.peso)].filter(Boolean).join(' · '),
    chapa: m.externo ? 'Subido' : 'Crudo',
  }));
  const entregas = D.entregas.filter((g) => g.marca === marca && g.versiones[0]?.tipo === 'video').map((g) => {
    const v = g.versiones[0];
    return {
      ruta: v.ruta,
      nombre: titulo(g.tema),
      sub: [fmt(g.formato), fecha(g.fecha)].filter(Boolean).join(' · '),
      chapa: (v.duracion.match(/[\d.]+ ?s/) || ['Entrega'])[0].replace(/\.0+ /, ' '),
    };
  });
  return { material, entregas };
}

function ajustarFuenteVideos() {
  const marca = $('#f-marca').value;
  if (!D || !marca) return;
  if (elegidos.some((r) => r.startsWith('salida/'))) { fuenteVideos = 'entregas'; return; }
  if (elegidos.some((r) => /^(entrada|material-externo)\//.test(r))) { fuenteVideos = 'material'; return; }
  const { material, entregas } = videosDeMarca(marca);
  if (!material.length && entregas.length) fuenteVideos = 'entregas';
  else if (material.length) fuenteVideos = 'material';
}

function pintarVideosMarca() {
  const tipo = $('#form').tipo?.value || 'crear';
  const caja = $('#c-videos-marca');
  const mostrarCaja = tipo === 'editar' || tipo === 'shorts';
  caja.hidden = !mostrarCaja;
  if (!mostrarCaja) return;
  const marca = $('#f-marca').value;
  const tit = tipo === 'shorts' ? 'Video base para sacar shorts' : 'Elige un video de la marca';
  if (!marca) {
    caja.innerHTML = `<div class="asist-cab"><b>${tit}</b></div><p class="asist-vacio">Primero elige una marca arriba para ver sus videos disponibles.</p>`;
    return;
  }
  const { material, entregas } = videosDeMarca(marca);
  const lista = fuenteVideos === 'entregas' ? entregas : material;
  const nSel = elegidos.filter((r) => /\.(mp4|mov|webm|m4v)$/i.test(r)).length;
  caja.innerHTML = `<div class="asist-cab">
      <div><b>${tit}</b>${nSel ? ` <span class="chip">${nSel} ${nSel === 1 ? 'elegido' : 'elegidos'}</span>` : ''}</div>
      <div class="asist-tabs" role="tablist" aria-label="Origen de videos">
        <button type="button" role="tab" aria-selected="${fuenteVideos === 'material'}" class="${fuenteVideos === 'material' ? 'si' : ''}" data-tabvideo="material">Material <span>${material.length}</span></button>
        <button type="button" role="tab" aria-selected="${fuenteVideos === 'entregas'}" class="${fuenteVideos === 'entregas' ? 'si' : ''}" data-tabvideo="entregas">Entregas <span>${entregas.length}</span></button>
      </div>
    </div>
    ${lista.length ? `<div class="tira-videos">${lista.slice(0, 24).map((v) => {
      const si = elegidos.includes(v.ruta);
      return `<button type="button" class="vid-item ${si ? 'si' : ''}" aria-pressed="${si}" data-elegirvideo="${esc(v.ruta)}">
        <span class="vid-mini"><img loading="lazy" src="${esc(mini(v.ruta))}" alt=""><span class="chapa">${esc(v.chapa)}</span></span>
        <b>${esc(v.nombre)}</b><small>${esc(v.sub)}</small>
      </button>`;
    }).join('')}</div>` : `<div class="asist-vacio"><span>No hay videos en ${fuenteVideos === 'entregas' ? 'Entregas' : 'Material'} de ${esc(nombreMarca(marca))}.</span>${(fuenteVideos === 'material' && entregas.length) ? '<button type="button" class="btn llano chico" data-tabvideo="entregas">Ver entregas anteriores</button>' : (fuenteVideos === 'entregas' && material.length) ? '<button type="button" class="btn llano chico" data-tabvideo="material">Ver material crudo</button>' : ''}</div>`}`;
}

function pintarSugerencias() {
  const tipo = $('#form').tipo?.value || 'crear';
  const sugs = SUGERENCIAS_TIPO[tipo];
  const caja = $('#c-sugerencias');
  const marca = $('#f-marca').value;
  sugerir($('#f-idea'), !marca ? [] : sugs ? sugs.map(([, texto]) => ({ texto })) : SUGERENCIAS.ideas(D, marca, tipo), PLACEHOLDERS_IDEA[tipo] || PLACEHOLDERS_IDEA.crear);
  caja.hidden = !sugs;
  if (!sugs) return;
  const actual = $('#f-idea').value;
  caja.innerHTML = `<div class="sug-cab"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9zM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg><span>Sugerencias para ${tipo === 'shorts' ? 'sacar shorts' : 'editar'}</span><small>Pulsa para añadir o quitar</small></div>
    <div class="sug-lista">${sugs.map(([etq, txt]) => {
      const activa = actual.includes(txt);
      return `<button type="button" class="sug-chip ${activa ? 'activa' : ''}" aria-pressed="${activa}" data-sugidea="${esc(txt)}">${esc(etq)}</button>`;
    }).join('')}</div>`;
}

function pintarAsistenteTipo() {
  pintarVideosMarca();
  pintarSugerencias();
}

function pintarElegidos() {
  $('#f-sel').innerHTML = elegidos.map((r) => /\.(png|jpe?g|webp|gif|mp4|mov|webm|m4v)$/i.test(r) ? `<img src="${esc(mini(r))}" alt="${esc(r)}" title="${esc(r)}">` : `<code class="chico">${esc(r)}</code>`).join('');
  $('#f-elegir').textContent = elegidos.length ? `Cambiar archivos (${elegidos.length})` : 'Elegir archivos';
  if (!$('#c-videos-marca').hidden) pintarVideosMarca();
}

// ---------- enlaces de referencia ----------
// El servidor los abre (panel/enlaces.js). Aquí se enseña qué se pudo ver de cada uno, antes de pedir el video.
const MAX_ENLACES = 8;
let enlacesForm = [], quitadosForm = new Set();
const minutos = (s) => s < 60 ? Math.round(s) + ' s' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} min`;
const vistoDe = (e) => e.leyendo ? 'Viéndolo…' : !e.leido ? 'Se verá al empezar' : e.leido === 'video' ? ['Video visto', minutos(e.duracion), e.dice && 'con lo que dice'].filter(Boolean).join(' · ') : e.motivo || 'Página leída';
const enlaceHTML = (e, form) => `<div class="enl ${e.leyendo ? 'va' : ''}">${e.portada ? `<img src="/enlace?id=${esc(e.id)}" alt="">` : `<i>${icono('enlace')}</i>`}
  <div><a href="${esc(e.url)}" target="_blank" rel="noreferrer" title="${esc(e.url)}">${esc(e.titulo || e.url.replace(/^https?:\/\/(www\.)?/, ''))}</a><span>${esc(e.sitio)} · ${esc(vistoDe(e))}</span></div>
  ${e.leido === 'no' && !e.leyendo ? `<button type="button" class="btn" data-reenlace="${esc(e.url)}">Reintentar</button>` : ''}${form ? `<button type="button" class="btn llano red" data-quitaenlace="${esc(e.url)}" aria-label="Quitar este enlace" title="Quitar">×</button>` : ''}</div>`;
const pintarEnlaces = () => { $('#f-enlaces').innerHTML = enlacesForm.map((e) => enlaceHTML(e, true)).join(''); };
async function verEnlace(url, otra) {
  const e = enlacesForm.find((x) => x.url === url); if (!e) return;
  e.leyendo = true; pintarEnlaces();
  Object.assign(e, await api('enlace', { url, otra }) || { leido: 'no', motivo: 'No pude abrirlo.' }, { leyendo: false });
  if (enlacesForm.includes(e)) pintarEnlaces();
}
// Lo que se dice debajo de la caja: para qué sirve o, si algo falló, qué enlace se quedó fuera.
const notaEnlace = (mal = '') => { const n = $('#f-enlacenota'); n.textContent = mal || 'De aquí se toman cómo se ve y cómo engancha al empezar. El tema lo pones tú en la idea.'; n.classList.toggle('rojo', !!mal); };
const sinLeer = () => (D.version ? 'El panel no pudo leer el enlace, así que no se envió nada. Inténtalo otra vez, o bórralo para seguir sin él.' : 'El panel que está encendido es de una versión anterior y no puede leer enlaces. Cierra su ventana negra, vuelve a abrirlo y envía otra vez: lo que escribiste sigue aquí.');
// Suma los que haya en un texto y devuelve cuántos son, o null si el panel no contestó. Los que el usuario quitó no vuelven solos por seguir escritos en la idea.
async function sumarEnlaces(texto, solo) {
  if (!/[^\s.]\.[^\s.]/.test(texto)) return 0;
  const r = await api('enlace', { texto, solo }); if (!r) return null;
  const l = r.enlaces.filter((e) => solo || !quitadosForm.has(e.url)), nuevos = l.filter((e) => !enlacesForm.some((x) => x.url === e.url));
  if (enlacesForm.length + nuevos.length > MAX_ENLACES) avisar(`Caben ${MAX_ENLACES} enlaces por petición.`);
  nuevos.length = Math.min(nuevos.length, MAX_ENLACES - enlacesForm.length);
  enlacesForm.push(...nuevos); if (nuevos.length) pintarEnlaces();
  for (const e of nuevos) { quitadosForm.delete(e.url); if (!e.leido) verEnlace(e.url); }
  return l.length;
}
// Añade lo que haya en la caja. Devuelve false si se quedó fuera: entonces lo dice ahí mismo y no se pide el video sin él.
async function ponerEnlace() {
  const c = $('#f-enlace'), t = c.value.trim(); if (!t) return true;
  const n = await sumarEnlaces(t, true);
  if (n) { c.value = ''; notaEnlace(); return true; }
  notaEnlace(n === 0 ? 'Este enlace no está completo. Pégalo entero, por ejemplo https://www.tiktok.com/…, o bórralo para seguir sin él.' : sinLeer());
  c.focus(); return false;
}
// Al abrir el formulario: los que ya tenía la petición y, si es nueva, los que vengan escritos en la idea.
async function abrirEnlaces(c, id) {
  const l = enlacesForm = (c.enlaces || []).map((e) => ({ ...e })), q = quitadosForm = new Set(); pintarEnlaces(); $('#f-enlace').value = ''; notaEnlace();
  for (const e of l) if (!e.leido) verEnlace(e.url);
  if (!id) return sumarEnlaces(c.idea || '');
  for (const e of (await api('enlace', { texto: c.idea || '' }))?.enlaces || []) if (!l.some((x) => x.url === e.url)) q.add(e.url);
}
$('#f-enlazar').addEventListener('click', () => ($('#f-enlace').value.trim() ? ponerEnlace() : $('#f-enlace').focus()));
$('#f-enlace').addEventListener('input', () => notaEnlace());
$('#f-enlace').addEventListener('keydown', (e) => { if (e.key === 'Enter') ponerEnlace(); });
$('#f-enlace').addEventListener('paste', () => setTimeout(ponerEnlace));
$('#f-idea').addEventListener('paste', () => setTimeout(() => sumarEnlaces($('#f-idea').value)));
$('#f-idea').addEventListener('change', () => sumarEnlaces($('#f-idea').value));

function llenar(c, id = null) {
  editando = id;
  const f = $('#form'); f.reset();
  f.marca.value = c.marca || ''; f.idea.value = c.idea || ''; f.duracion.value = c.duracion || ''; f.entrega.value = c.entrega || ''; f.voz.value = c.voz || ''; f.efectos.value = c.efectos || ''; f.tresd.value = c.tresd || ''; $('#c-tresd').hidden = !D.agente.blender; $('#f-versiones').innerHTML = eligeVersiones(c.versiones); $('#f-copys').innerHTML = eligeRedes(c.copys); notaVoz();
  f.tipo.value = TIPOS_FORM.includes(c.tipo) ? c.tipo : 'crear'; f.formato.value = FORMATOS.includes(c.formato) ? c.formato : '9x16';
  elegidos = [...(c.archivos || [])]; elegidasSk = { usar: [...(c.skills?.usar || [])], evitar: [...(c.skills?.evitar || [])] }; pintarSkillsForm(); ajustarFuenteVideos(); pintarElegidos(); pintarAsistenteTipo(); pintarTema();
  abrirEnlaces(c, id);
  $('#f-tit').textContent = id ? 'Editar petición' : 'Nueva petición';
  $('#f-guardar').textContent = id ? 'Guardar cambios' : 'Solo guardar'; $('#f-ya').hidden = !!id;
}
function pedir(c, id) { if (!D.marcas.length) { ACCIONES.nuevamarca(''); return avisar('Primero crea tu marca: el video usará su logo y sus colores.'); } $('#dlg').close(); llenar(c, id); if (!$('#hoja').open) $('#hoja').showModal(); (c.marca ? $('#f-idea') : $('#f-marca')).focus(); }
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, id = editando, frenar = (x) => { $('#f-guardar').disabled = $('#f-ya').disabled = x; };
  frenar(true);
  if (await sumarEnlaces(f.idea.value) === null) { notaEnlace(sinLeer()); $('#f-enlacenota').scrollIntoView({ block: 'center' }); return frenar(false); }
  if (!await ponerEnlace()) return frenar(false);
  const campos = { marca: f.marca.value, tipo: id && D.peticiones.find((p) => p.id === id)?.tipo === 'virales' ? 'virales' : f.tipo.value, idea: f.idea.value, formato: f.formato.value, duracion: f.duracion.value, entrega: f.entrega.value, voz: f.voz.value, efectos: f.efectos.value, tresd: f.tresd.value, archivos: elegidos, enlaces: enlacesForm.map((x) => x.url), versiones: marcadas(f), copys: redesMarcadas(f), skills: elegidasSk };
  const ya = e.submitter?.id === 'f-ya';
  const r = await (id ? api('cambiar', { id, campos }) : api('crear', campos));
  frenar(false);
  if (r) { $('#hoja').close(); $('#spot-idea').value = ''; avisar(id ? 'Cambios guardados.' : 'Petición guardada.'); if (ya) await empezar(r.id); }
});
$('#f-marca').addEventListener('change', () => { if (elegidos.length) avisar('Quité los archivos: eran de otra marca.'); elegidos = []; ajustarFuenteVideos(); pintarElegidos(); pintarAsistenteTipo(); pintarTema(); });
$('#f-tipos').addEventListener('change', () => { ajustarFuenteVideos(); pintarAsistenteTipo(); });
$('#f-idea').addEventListener('input', () => { if (!$('#c-sugerencias').hidden) pintarSugerencias(); });
// Enter en un campo corto no debe arrancar un agente por accidente.
$('#form').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });
$('#f-elegir').addEventListener('click', elegirArchivos);
$('#f-skills').addEventListener('click', elegirSkills);

// ---------- eventos ----------
const nota = () => $('#nota')?.value.trim() || '';
const ACCIONES = {
  cerrar: () => $('#dlg').close(), cerrarhoja: () => $('#hoja').close(), cerraralta: () => $('#alta').close(),
  copiar: (v) => copiar(v),
  copys: (v, d) => verCopys(v, d.red),
  copiacopy: async (v) => { try { await navigator.clipboard.writeText(porCopiar[v]); avisar('Copiado. Ya puedes pegarlo.'); } catch { avisar('No se pudo copiar. Selecciona el texto y usa Ctrl + C.'); } },
  carpeta: async (v) => { if (await api('carpeta', { ruta: v })) avisar('Abriendo la carpeta en la PC…'); },
  entrega: (v, d) => verEntrega(v, Number(d.n || 0)), proyecto: (v, d) => verProyecto(v, Number(d.n || 0)),
  borrador: (v) => verBorrador(v), hoja: (v) => verHoja(...v.split(',').map(Number)), todo: (v) => { borr.grupos[v].todo = true; verBorrador(borr.id); },
  peticion: (v) => verPeticion(v), medio: (v) => { medio = v; verPeticion(abierta); }, equipo: () => verEquipo(),
  verskill: (v) => verSkill(v), escribir: (v) => escribirSkill(v),
  usarskill: (v) => pedir({ marca: filtro, skills: { usar: [v] } }),
  async enciende(v, d, b) {
    const si = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', si); await new Promise((r) => setTimeout(r, 200)); // deja ver el movimiento antes de redibujar
    if (await api('skillEncender', { id: v, activa: si })) avisar(si ? `${nombreSkill(v)}: encendida.` : `${nombreSkill(v)}: apagada en todos los videos.`); else b.setAttribute('aria-checked', !si);
  },
  porskill: (v) => { porSkill = v; pintarUsadas(); },
  irdescubrir: () => { location.hash = '#skills/descubrir'; },
  todassk: () => { todasSk = true; pintarDescubrir(); },
  temask: (v) => { $('#sk-q').value = v; buscarSkills(); }, buscaia: () => buscarSkills(true),
  traerskill: (v, d, b) => traerRepo('https://github.com/' + v, b, d.quiero), abrerepo: (v, d, b) => D.repositorio?.ultimo?.enlace === v ? abrirRepo() : traerRepo(v, b),
  verrepo: () => abrirRepo(), analizarepo: () => analizarRepo(), quitarepo: () => api('skillDescartar', { token: D.repositorio.ultimo.token }),
  olvidarepo: async () => { const { token } = repo; if (await api('skillOlvidar', { token })) { repo = null; $('#dlg').close(); avisar('Listo. Si vuelves a pegar el enlace, tu IA lo leerá otra vez.'); } },
  apagar: async (v) => { if (await api('skillEncender', { id: v, activa: false })) { $('#dlg').close(); avisar('Skill apagada. Los agentes ya no la usan.'); } },
  encender: async (v) => { if (await api('skillEncender', { id: v, activa: true })) { $('#dlg').close(); avisar('Skill encendida.'); } }, ver: (v) => verMaterial(v),
  material(v, d, b) {
    if (!b.closest('#elector')) return verMaterial(v);
    const si = !elegidos.includes(v);
    elegidos = si ? [...elegidos, v] : elegidos.filter((x) => x !== v);
    b.classList.toggle('si', si); b.setAttribute('aria-pressed', si); pintarElegidos();
  },
  tabvideo(v) { fuenteVideos = v; pintarVideosMarca(); },
  elegirvideo(v) {
    const si = !elegidos.includes(v);
    elegidos = si ? [...elegidos, v] : elegidos.filter((x) => x !== v);
    pintarElegidos();
  },
  sugidea(v) {
    const el = $('#f-idea');
    if (el.value.includes(v)) {
      el.value = el.value.replace(v, '').replace(/\n{3,}/g, '\n\n').replace(/^[ \t]+|[ \t]+$/gm, '').trim();
    } else {
      const base = el.value.trim();
      el.value = base ? (base.endsWith(':') ? base + ' ' + v : base + '\n' + v) : v;
    }
    pintarSugerencias();
    el.focus();
  },
  usasug: (v) => usarSug($('#' + v)), otrasug: (v) => otraSug($('#' + v)),
  pedir: (v, d) => pedir({ marca: v || filtro, tipo: d.tipo }),
  usar: (v, d) => pedir({ marca: d.marca, tipo: /\.(mp4|mov|webm|m4v)$/i.test(v) ? 'editar' : 'crear', archivos: [v] }),
  cambios: (v, d) => pedir({ marca: d.marca, tipo: /\.(png|jpe?g|webp)$/i.test(v) ? 'imagen' : 'editar', formato: d.formato, archivos: [v], idea: d.idea || 'Cambios: ' }),
  editar: (v) => pedir(D.peticiones.find((p) => p.id === v), v),
  async nota(v) { if (!nota()) return $('#nota').focus(); if (await api('cambiar', { id: v, nota: nota() })) verPeticion(v); },
  async aprobar(v) { if (await api('cambiar', { id: v, estado: 'en-proceso', nota: ('Aprobado. ' + nota()).trim() })) await seguir(v); },
  async corregir(v) { if (!nota()) { avisar('Escribe qué quieres cambiar.'); return $('#nota').focus(); } if (await api('cambiar', { id: v, estado: 'en-proceso', nota: 'Cambios: ' + nota() })) await seguir(v); },
  async materiallisto(v) {
    const p = D.peticiones.find((x) => x.id === v), faltan = p.externos.map((x, i) => (x.archivo ? 0 : i + 1)).filter(Boolean), alto = frenado(p), no = alto ? [] : rechazados(p).map((i) => `«${p.externos[i].titulo || 'Clip ' + (i + 1)}»`);
    if (!no.length && !alto && faltan.length === p.externos.length && faltan.length && !nota()) return avisar('Sube al menos un archivo, o escribe cómo quieres seguir.');
    if (await api('cambiar', { id: v, estado: 'en-proceso', nota: [no.length ? `${rechazo(D.peticiones.find((x) => x.id === v)).split(' ').at(-1)} rechazó ${no.join(', ')} por su contenido. Propón cómo resolverlo.` : alto ? 'Google pidió parar. Propón cómo terminar el video sin los clips que faltan.' : 'Material subido.', faltan.length ? `${no.length || alto ? 'Falta generar' : 'No pude generar'}: ${faltan.join(', ')}.` : '', nota()].filter(Boolean).join(' ') })) await seguir(v);
  },
  empezar: (v) => empezar(v),
  conectar: async () => { if (await api('conectar', {})) avisar('Inicia sesión en la ventana que se abrió y ciérrala al terminar.'); },
  conectavoz: (v) => verVoz(v),
  quitavoz: async () => { if (await api('vozQuitar', {})) { avisar('Clave quitada de esta computadora.'); $('#dlg').close(); } },
  conectamuse: (v) => verMuse(v),
  quitamuse: async () => { if (await api('museQuitar', {})) { avisar('Clave quitada de esta computadora.'); $('#dlg').close(); } },
  async generar(v) {
    if (!elegido().listo) return instalar();
    if (sinModelo()) { verModelos('opencode'); return avisar('Elige un modelo de OpenCode y vuelve a pulsar el botón.'); }
    const caja = $('#g-tope'); if (caja && !caja.reportValidity()) return;
    const p = D.peticiones.find((x) => x.id === v), muse = conMuse(p), tope = Number(caja?.value || 0);
    const r = await api('material', { id: v, nota: nota(), con: muse ? 'muse' : 'flow', tope: muse ? Math.round(tope * 100) : tope, calidad: calidad(p), sigue: quienTrabaja() });
    if (!r) return;
    delete topes[v]; delete haceClips[v]; if ($('#nota')) $('#nota').value = '';
    avisar(r.espera ? 'En cola: empieza cuando termine lo actual.' : 'El estudio ya está en ello. Puedes seguir usando la PC.'); verPeticion(v);
  },
  detener: async (v) => { if (await api('detener', { id: v })) { avisar('Detenida.'); if (abierta === v) verPeticion(v); } },
  modelos: (v) => verModelos(v),
  modelo: (v, d) => { modelos[d.ia] = v; localStorage.setItem('panel-modelos', JSON.stringify(modelos)); const alto = $('#dlg').scrollTop; verModelos(d.ia); $('#dlg').scrollTop = alto; $('#dlg [aria-checked=true]')?.focus(); pintarMotor(); },
  probarmodelo: (v, d, b) => probarModelo(v, b || document.activeElement),
  instalar: (v) => instalar(v), revisar: () => verRevision(),
  releer: async (v, d, b) => { b.disabled = true; b.textContent = 'Leyendo…'; await api('releermodelos', {}); await cargar(); if ($('#dlg .modelos-oc')) verModelos('opencode'); },
  consumo: () => { verConsumo(); medirGasto(); }, medir: async () => { avisar('Consultando…'); await medirGasto(true); },
  archivar: async (v) => { if (await api('archivar', { id: v })) { $('#dlg').close(); avisar('Petición archivada.'); } },
  verflow: (v, d) => verFlow(d.id, Number(v)),
  copiarclip: (v, d) => copiar(D.peticiones.find((p) => p.id === d.id).externos[v].prompt),
  quitarclip: async (v, d) => { if (await api('externo', { id: d.id, indice: Number(v), ruta: '' })) verPeticion(d.id); },
  abremarca: (v) => { location.hash = '#marcas/' + v; }, nuevamarca: () => abrirAlta(),
  viral: (v, d) => verViral(v, d.marca),
  ayuda: (v, d, b) => { if ($('#pista-ayuda').de !== b) verAyuda(b); },
  lupa: (v, d, b) => { conLupa = !conLupa; localStorage.setItem('panel-lupa', conLupa ? '1' : '0'); b.setAttribute('aria-pressed', conLupa); },
  quitaenlace: (v) => { enlacesForm = enlacesForm.filter((e) => e.url !== v); quitadosForm.add(v); pintarEnlaces(); },
  reenlace: async (v) => { if ($('#hoja').open) return verEnlace(v, true); avisar('Lo intento otra vez…'); const r = await api('enlace', { url: v, otra: true }); if (r) avisar(r.leido === 'no' ? r.motivo : 'Listo, ya lo vi.'); cargar(); },
  quitaviral: (v, d) => quitar({ virales: [{ id: v, marca: d.marca }] }),
  quitapeticion: (v) => quitar({ peticiones: [v] }),
  vaciar: (v) => vaciar(v),
  vaciarya: () => quitar(porVaciar),
  deshacer: async () => { const q = quitado; quitado = null; if (q && await api('restaurar', q)) avisar('Listo, lo recuperé.'); },
  adaptar(v, d) { const x = D.virales.find((y) => y.id === v && y.marca === d.marca); pedir({ marca: d.marca, idea: ['Adaptar la idea de este viral a la marca, sin copiar su contenido: ' + x.url, x.titulo, x.gancho && 'Gancho: ' + x.gancho, x.adaptar && 'Cómo adaptarlo: ' + x.adaptar, x.evitar && 'Evitar: ' + x.evitar].filter(Boolean).join('\n') }); },
  tendencias() {
    const m = filtro || $('#v-marca').value;
    mostrar(`<form class="dlg form" data-buscatendencias><div>${CERRAR.replace('Cerrar', 'Cancelar').replace('<button', '<button type="button"')}<h2>Buscar tendencias</h2><p class="sua">El agente busca en internet videos que estén funcionando y te explica cómo llevarlos a tu marca. Gasta de tu plan.</p></div><label class="campo"><span>Marca</span><select name="marca" required><option value="">Elige la marca</option>${D.marcas.map((x) => `<option value="${esc(x.slug)}"${punto(x)} ${x.slug === m ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label><label class="campo"><span>Tema</span><input name="tema" maxlength="300" placeholder="Opcional: regreso a clases, dolor de espalda, regalos"></label><div class="fila"><button class="btn pri">Buscar ahora</button></div></form>`, true);
  },
};
async function seguir(id) { if ($('#nota')) $('#nota').value = ''; await empezar(id); }
document.addEventListener('click', (e) => {
  if (e.target.matches?.('dialog') && e.target.id === 'dlg') return e.target.close();
  const b = e.target.closest('button'); if (!b) return;
  for (const k in b.dataset) if (Object.hasOwn(ACCIONES, k)) return ACCIONES[k](b.dataset[k], b.dataset, b);
});
document.addEventListener('submit', async (e) => {
  const f = e.target, d = f.dataset;
  if (f.id === 'form') return;
  e.preventDefault();
  if (f.id === 'spot') {
    // Sin escribir nada vale la sugerencia que se está viendo. Si es algo pendiente, se abre; si es una idea, pasa al formulario.
    const c = $('#spot-idea'), v = c.value.trim() || sugVista(c)?.texto || '', s = enGris.get(c.id)?.l.find((x) => x.texto === v);
    if (s?.hace) { c.value = ''; ACCIONES[s.hace](s.valor, s); } else pedir({ marca: s?.marca || filtro, idea: v });
  }
  else if (f.id === 'alta-viral') { const marca = $('#v-marca').value, r = await api('viral', { marca, url: $('#v-url').value }); if (r) { $('#v-url').value = ''; verViral(r.id, marca); } }
  else if ('clavevoz' in d) {
    const b = $('.btn.pri', f), dice = b.textContent; b.disabled = true; b.textContent = 'Probando…';
    const r = await api('vozConectar', { clave: f.clave.value }); if (r) { avisar('Voz conectada.'); return vozLista(r, d.clavevoz); }
    b.disabled = false; b.textContent = dice; f.clave.select();
  }
  else if ('clavemuse' in d) {
    const b = $('.btn.pri', f), dice = b.textContent; b.disabled = true; b.textContent = 'Comprobando…';
    if (await api('museConectar', { clave: f.clave.value })) { avisar('Muse conectado.'); await cargar(); return d.clavemuse ? verPeticion(d.clavemuse) : $('#dlg').close(); }
    b.disabled = false; b.textContent = dice; f.clave.select();
  }
  else if ('flow' in d) {
    const tope = Number(new FormData(f).get('tope')), id = d.flow;
    if (tope) localStorage.setItem('panel-tope', tope);
    const motor = new FormData(f).get('motor'); localStorage.setItem('panel-chrome', motor);
    const r = await api('flow', { id, motor, indice: Number(d.indice), tope, modelos: modelosElegidos() });
    if (r) { avisar(r.espera ? 'En cola: empieza cuando termine lo actual.' : NOMBRES[motor] + ' está trabajando en tu navegador.'); verPeticion(id); }
  }
  else if ('pidecopys' in d) {
    const redes = redesMarcadas(f), m = elegido().id === 'equipo' ? equipo.guion : elegido().id;
    if (!redes.length) return avisar('Elige al menos una red.');
    if (!D.agente.motores.find((x) => x.id === m)?.listo) return instalar();
    if (sinModelo([m])) return verModelos('opencode');
    localStorage.setItem('panel-redes', JSON.stringify(redes));
    const b = $('.btn.pri', f); b.disabled = true;
    const r = await api('copys', { clave: d.pidecopys, redes, indicaciones: f.indicaciones.value, motor: m, modelos: modelosElegidos() });
    b.disabled = false;
    if (r) { avisar(r.espera ? 'En cola: empieza cuando termine lo actual.' : NOMBRES[m] + ' está escribiendo los copys.'); verCopys(d.pidecopys, redes[0]); }
  }
  else if ('guardaequipo' in d) { equipo = Object.fromEntries(new FormData(f)); localStorage.setItem('panel-equipo', JSON.stringify(equipo)); $('#dlg').close(); pintarMotor(); if (!elegido().listo) instalar(); }
  else if (f.id === 'busca-sk') buscarSkills();
  else if (f.id === 'traer') {
    if (await traerRepo($('#s-url').value, $('button', f))) f.reset();
  }
  else if ('instalaskills' in d) {
    const ids = [...repo.marcadas]; if (!ids.length) return avisar('Elige al menos una skill.');
    if (await api('skillInstalar', { token: repo.token, ids })) { repo = null; $('#dlg').close(); location.hash = '#skills'; avisar(ids.length === 1 ? 'Skill instalada. Ya la pueden usar tus agentes.' : ids.length + ' skills instaladas. Ya las pueden usar tus agentes.'); }
  }
  else if ('guardaskill' in d) { if (await api('skill', { id: d.guardaskill, ...Object.fromEntries(new FormData(f)) })) { $('#dlg').close(); avisar('Skill guardada.'); } }
  else if (d.guardaviral) { if (await api('viral', { id: d.guardaviral, marca: d.marca, url: D.virales.find((x) => x.id === d.guardaviral && x.marca === d.marca).url, ...Object.fromEntries(new FormData(f)) })) { $('#dlg').close(); avisar('Guardado.'); } }
  else if ('buscatendencias' in d) {
    const t = f.tema.value.trim(), r = await api('crear', { marca: f.marca.value, tipo: 'virales', idea: 'Buscar videos virales y tendencias actuales para la marca' + (t ? ' sobre: ' + t : '') + '.' });
    if (r) { $('#dlg').close(); await empezar(r.id); }
  }
  else if (d.llena) { const m = D.marcas.find((x) => x.slug === detalle), i = $('input', f), v = i.value; i.value = ''; if (await api('completar', { marca: m.slug, linea: m.pendientes[d.llena].linea, valor: v })) avisar('Guardado en la ficha.'); else i.value = v; }
  else if (f.id === 'f-alta') {
    if (!f.nombre.value.trim()) { paso = 0; verPaso(); f.nombre.focus(); return avisar('Escribe el nombre de la marca.'); }
    const mal = COLORES.find(([k]) => f[k].value && !/^#[0-9a-f]{6}$/i.test(f[k].value));
    if (paso === 1 && mal) { f[mal[0]].focus(); return avisar('Escribe el color así: #1E6E5E'); }
    if (paso < 3) { paso++; verPaso(); return; }
    $('#m-sig').disabled = true;
    const r = await api('marca', Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string')));
    $('#m-sig').disabled = false;
    if (!r) return;
    let extra = '';
    if (logoNuevo) try { await subirUno(logoNuevo, r.slug, 'logos', 'logo-principal.' + logoNuevo.name.split('.').pop()); } catch (x) { extra = ' El logo no se subió: ' + x.message; }
    $('#alta').close(); location.hash = '#marcas/' + r.slug; firma = ''; await cargar(); avisar('Marca creada.' + extra);
  }
});
$('#alta').addEventListener('click', (e) => { if (e.target.id === 'm-atras') { paso--; verPaso(); } const s = e.target.closest('[data-sug]'); if (s) { const l = COLORES.map(([k]) => $('#m-' + k)), i = l.find((x) => !x.value) || l[0]; i.value = s.dataset.sug; i.dispatchEvent(new Event('input', { bubbles: true })); } });
$('#alta').addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.de) $('#m-' + t.dataset.de).value = t.value.toUpperCase();
  else if (/^c\d$/.test(t.name) && /^#[0-9a-f]{6}$/i.test(t.value)) $(`#alta [data-de=${t.name}]`).value = t.value;
});
document.addEventListener('toggle', (e) => { if (e.target.dataset?.lee) leerSkillDe(e.target); }, true);
document.addEventListener('change', async (e) => {
  if (e.target.name === 'ids' && repo) { repo.tocado = true; repo.marcadas[e.target.checked ? 'add' : 'delete'](e.target.value); return contarRepo(); }
  const sk = e.target.dataset.skde;
  if (sk) {
    const v = e.target.value, quita = (l) => l.filter((x) => x !== sk);
    if (v === 'usar' && quita(elegidasSk.usar).length >= MAX_USAR) { const era = elegidasSk.evitar.includes(sk) ? 'evitar' : ''; e.target.closest('.seg').querySelector(`[value="${era}"]`).checked = true; return avisar(`Pide como mucho ${MAX_USAR}: con más, la IA se dispersa.`); }
    elegidasSk = { usar: quita(elegidasSk.usar), evitar: quita(elegidasSk.evitar) }; if (v) elegidasSk[v].push(sk);
    return pintarSkillsForm();
  }
  if (e.target.name === 'versiones') {
    const caja = e.target.closest('.versiones');
    if (!marcadas(caja).length) { e.target.checked = true; return avisar('Deja al menos una versión.'); }
    if (e.target.dataset.versionde) await api('cambiar', { id: e.target.dataset.versionde, versiones: marcadas(caja) });
    return;
  }
  if (e.target.id === 'm-logo') {
    logoNuevo = e.target.files[0] || null; if (!logoNuevo) return;
    $('#z-logo b').textContent = logoNuevo.name;
    const l = await coloresDe(logoNuevo);
    $('#m-sug').innerHTML = l.length ? `<p class="chico sua" style="margin-bottom:8px">Colores de tu logo. Pulsa uno para ponerlo en el siguiente espacio vacío.</p><div class="colores">${l.map((c) => `<button type="button" class="color" data-sug="${c}"><i style="background:${c}"></i>${c}</button>`).join('')}</div>` : '';
    return;
  }
  const z = e.target.type === 'file' && e.target.closest('.zona'); if (z) return recibir(z, [...e.target.files]);
  if (e.target.name === 'g-con') { haceClips[abierta] = e.target.value; delete topes[abierta]; verPeticion(abierta); return $('#dlg [name=g-con]:checked')?.focus(); }
  if (e.target.name === 'g-calidad') { localStorage.setItem('panel-calidad', elegida[abierta] = e.target.value); delete topes[abierta]; return verPeticion(abierta); }
  const id = e.target.dataset.estado; if (id && await api('cambiar', { id, estado: e.target.value })) avisar('Estado actualizado.'); });
document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.closest('.marco')?.classList.add('falla'); }, true);
// El evento llega tarde: si ya se abrió otro cuadro, no borrarlo.
$('#dlg').addEventListener('close', () => { if ($('#dlg').open) return; if (repo) soltarRepo(); $('#dlg').innerHTML = ''; abierta = null; });
$('#buscar').addEventListener('input', () => { limite = PAGINA; if (vista === 'guia') { detalle = ''; pintarGuia(); } else if (vista === 'virales') pintarVirales(); else if (vista === 'skills') pintarSkills(); else pintarLista(); });
document.addEventListener('input', (e) => {
  if (e.target.id === 'g-tope') { topes[abierta] = e.target.value; const b = $('#dlg .hasta'); if (b) b.textContent = dolares(e.target.value * 100); }
  if (e.target.id !== 'oc-busca') return;
  const q = e.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_]/g, ' ').trim();
  let hay = false;
  for (const g of document.querySelectorAll('.oc-g')) { let v = false; for (const b of g.querySelectorAll('.mod')) { b.hidden = !b.dataset.busca.includes(q); v ||= !b.hidden; } g.hidden = !v; hay ||= v; }
  $('#oc-nada').hidden = hay;
});
$('#mas').addEventListener('click', () => { limite += PAGINA; pintarLista(); });
$('#motor').addEventListener('change', (e) => { motor = e.target.value; localStorage.setItem('panel-motor', motor); e.target.blur(); pintarMotor(); if (motor === 'equipo') verEquipo(); else if (!elegido().listo) instalar(); });
$('#filtro').addEventListener('change', (e) => { filtro = e.target.value; localStorage.setItem('panel-marca', filtro); limite = PAGINA; if (filtro) $('#v-marca').value = filtro; pintar(); });
function ruta() {
  const [v, x = ''] = location.hash.slice(1).split('/'), igual = v === vista && v === 'guia' && $('#v-guia').childElementCount;
  vista = Object.hasOwn(TITULOS, v) ? v : 'inicio'; detalle = x; sinSug = false;
  if (igual) return document.getElementById('g-' + x)?.scrollIntoView({ behavior: 'smooth' });
  limite = PAGINA; $('#buscar').value = ''; scrollTo(0, 0); pintar(true); // antes de pintar: la guía baja sola al tema pedido
}
addEventListener('hashchange', ruta);

let nueva = false; // el panel pasó a otra versión: esta pantalla se vuelve a cargar cuando no haya nada a medias
const aMedias = () => subiendo || $('#spot-idea').value || document.querySelector('dialog[open]') || document.activeElement?.matches('input:not([type=radio],[type=checkbox]),textarea') && document.activeElement.value;
const noVa = (t) => { $('#caido').textContent = t; $('#caido').hidden = !t; };
async function cargar() {
  try {
    const r = await fetch('/api/estado'); if (!r.ok) throw 0;
    const t = await r.text(), igual = t === firma, antes = D;
    if (!igual) { D = JSON.parse(t); firma = t; nueva ||= !!antes && antes.version !== D.version; }
    noVa(D.version ? '' : 'Hay una versión nueva del panel. Cierra su ventana negra y vuelve a abrirlo: con la que está encendida puede perderse algo de lo que escribas, como un enlace.');
    if (nueva && !aMedias()) return location.reload();
    if (igual && !sucio) return;
    if (JSON.stringify(antes?.marcas.map((m) => m.slug)) !== JSON.stringify(D.marcas.map((m) => m.slug))) {
      if (!D.marcas.some((m) => m.slug === filtro)) filtro = '';
      const ops = D.marcas.map((m) => `<option value="${esc(m.slug)}"${punto(m)}>${esc(m.nombre)}</option>`).join('');
      const previa = $('#f-marca').value;
      $('#filtro').innerHTML = '<option value="">Todas las marcas</option>' + ops; $('#filtro').value = filtro;
      $('#f-marca').innerHTML = '<option value="">Elige la marca</option>' + ops; $('#f-marca').value = previa;
      const pv = antes ? $('#v-marca').value : filtro;
      $('#v-marca').innerHTML = '<option value="">Elige la marca</option>' + ops; $('#v-marca').value = pv;
    }
    // No redibujar mientras el usuario escribe o sube algo en la vista.
    sucio = subiendo > 0 || !!document.activeElement?.matches('[data-fijo]') && !!document.activeElement.value;
    if (sucio) return;
    pintar(); seguirRepo();
    const u = D.repositorio?.ultimo; if (u?.listo && antes?.repositorio?.ultimo?.token === u.token && !antes.repositorio.ultimo.listo && !$('#dlg[open] #r-dijo')) avisar(`${NOMBRES[u.de]} ya leyó ${u.nombre}: ${sirvenDe(u)}.`);
    const viendo = [...document.querySelectorAll('#dlg video, #dlg audio')].some((v) => !v.paused && !v.ended);
    if (abierta && !viendo && !$('#nota')?.value && !$('#dlg').contains(document.activeElement?.closest('textarea,select,input[type=number]'))) verPeticion(abierta);
    if (copysAbierto && !$('#dlg [name=indicaciones]')?.value && !$('#dlg').contains(document.activeElement?.closest('textarea,input'))) verCopys(copysAbierto.clave, copysAbierto.red, $('#dlg .antes')?.open);
  } catch { noVa('El panel está apagado. Vuelve a abrirlo desde su carpeta.'); }
}
$('#f-voz').innerHTML = `<option value="">Que lo proponga el guion</option><optgroup label="Automática"><option value="ia">HeyGen</option><option value="google">Google, gratis</option></optgroup><optgroup label="Tú la generas y la subes">${['voicebox', 'voicestudio', 'fish'].map((k) => `<option value="${k}">${VOCES[k][0]}</option>`).join('')}</optgroup><optgroup label="Otras"><option value="propia">La grabo yo</option><option value="no">Sin voz</option></optgroup>`;
$('#f-voz').addEventListener('change', notaVoz);
$('#f-tipos').innerHTML = TIPOS_FORM.map((k) => [k, TIPOS[k]]).map(([k, n], i) => `<label><input type="radio" name="tipo" value="${k}" ${i ? '' : 'checked'}>${n}</label>`).join('');
$('#f-formatos').innerHTML = FORMATOS.map((f, i) => {
  const [prop, uso] = INFO_FORMATOS[f] || [f.replace('x', ':'), ''];
  return `<label class="fmt-op fmt-${f}"><input type="radio" name="formato" value="${f}" ${i ? '' : 'checked'}><span class="fmt-marco" aria-hidden="true"></span><b class="fmt-num">${prop}</b><small class="fmt-uso">${uso}</small></label>`;
}).join('');
$('#atajos').innerHTML = [['crear', 'mas'], ['editar', 'editar'], ['shorts', 'shorts'], ['imagen', 'material']].map(([t, i]) => `<button class="btn" data-pedir="" data-tipo="${t}">${icono(i)}${TIPOS[t]}</button>`).join('') + `<button class="btn" data-tendencias>${icono('virales')}Buscar tendencias</button>`;
cargar().then(() => { ruta(); medirGasto(); });
setInterval(() => { if (!document.hidden) { cargar(); medirGasto(); } }, 8000);
setInterval(() => { if (!document.hidden && (repo?.va || vista === 'skills' && (D?.agente.actual?.busca || D?.agente.actual?.repo || D?.descubrir?.comprobando))) cargar(); }, 2000); // la búsqueda con IA dura poco
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => D && pintarTema());
document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
}
