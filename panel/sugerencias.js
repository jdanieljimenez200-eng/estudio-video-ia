// Sugerencias de las cajas de texto: el siguiente paso, o una idea para la marca. Salen de lo que el panel ya sabe; no llaman a ninguna IA.
// Cada una trae "texto". Si trae "hace", abre algo pendiente (es una acción de app.js); si no, es la idea de un video nuevo.
const SUGERENCIAS = (() => {
  const DIA = 864e5;
  const corto = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n).replace(/[\s,.;:]+\S*$/, '') + '…'; };
  const titulo = (t) => { const s = String(t || '').replace(/[-_]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  const girar = (l, n) => l.map((_, i) => l[(i + n) % l.length]); // cada día empieza por una distinta

  // [desde, hasta, idea]: empiezan a salir con tiempo para hacer el video.
  const FECHAS = [
    ['01-01', '01-15', (m) => `Un propósito de año nuevo que ${m} ayuda a cumplir`],
    ['01-25', '02-14', (m) => `Una idea de ${m} para San Valentín`],
    ['04-20', '05-10', (m) => `Un mensaje de ${m} para el Día de las Madres`],
    ['06-01', '06-21', (m) => `Un mensaje de ${m} para el Día del Padre`],
    ['08-01', '08-31', (m) => `El regreso a clases con ${m}`],
    ['10-12', '11-02', (m) => `Halloween y Día de Muertos con ${m}`],
    ['11-10', '11-30', (m) => `Black Friday en ${m}: qué hay y hasta cuándo`],
    ['12-01', '12-24', (m) => `Un saludo de Navidad de ${m}`],
    ['12-25', '12-31', (m) => `Un mensaje de Año Nuevo de ${m}`],
  ];
  // Valen para cualquier negocio: no prometen resultados ni dan por ciertos precios o promociones.
  const VIDEOS = [
    (m) => `Las 3 preguntas que más nos hacen en ${m}, contestadas en 30 s`,
    (m) => `Un día en ${m}, detrás de cámaras`,
    (m) => `Presentar ${m} en 20 s a quien todavía no conoce la marca`,
    (m) => `Cómo funciona ${m}, paso a paso y sin palabras técnicas`,
    (m) => `Una sola razón para elegir ${m}, dicha en 10 s`,
    (m) => `Dónde está ${m} y en qué horario atiende`,
  ];
  const CON_3D = (m) => `El logo de ${m} en 3D, con luz de estudio, para abrir los videos`; // solo si está Blender
  const POSTS = [
    (m) => `La pregunta que más nos hacen en ${m}, con su respuesta`,
    (m) => `La dirección y el horario de ${m}, fáciles de leer`,
    (m) => `Una frase corta que resuma lo que hace ${m}`,
  ];
  // Para responder a un guion o a una prueba, cuando la IA no dejó las suyas.
  const RESPUESTAS = {
    guion: ['Haz el inicio más directo y deja lo demás igual', 'Más corto: que dure 15 segundos', 'Dame otra versión con un inicio distinto'],
    prueba: ['Textos más grandes y un segundo más en pantalla', 'Empieza por la parte más llamativa', 'Cierra con la dirección y el horario'],
    post: ['Texto más grande y menos elementos', 'Otra versión con el producto más cerca'],
    preguntas: ['Elige lo que tú recomiendes y sigue'],
    'falta-material': ['Resuélvelo con gráficos, sin ese material'],
    lista: ['Haz otra versión con un inicio distinto'],
  };
  const FRENO = ['Haz esas escenas con gráficos', 'Acorta el video y usa solo los clips que ya están']; // Google pidió parar
  const RECHAZO = ['Cambia esas escenas por otras', 'Resuélvelo con gráficos, sin esos clips'], SIN_IMAGEN = 'Las mismas escenas, sin la imagen de referencia'; // Flow no quiso un clip
  const PASO = { guion: 'Revisar el guion de', prueba: 'Ver la prueba de', preguntas: 'Responder las preguntas de' };
  const ORDEN = ['por-aprobar', 'falta-material', 'en-proceso', 'nueva'];
  const paso = (p) => p.estado === 'por-aprobar' ? PASO[p.propuesta] || 'Revisar' : { 'falta-material': delEstudio(p) ? 'Generar lo que falta de' : 'Subir el material de', 'en-proceso': 'Continuar', nueva: 'Empezar' }[p.estado];
  // Voces y clips de Google: los hace el propio estudio, no hay que subir nada.
  const delEstudio = (p) => (p.externos || []).some((x) => !x.archivo && x.prompt && /^google (flow|ai studio)$/i.test(String(x.herramienta || '').trim()));

  function ideas(D, marca, tipo = 'crear', hoy = new Date()) {
    const m = D.marcas.find((x) => x.slug === marca)?.nombre;
    if (!m) return [];
    const md = String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0'), n = Math.floor(hoy / DIA);
    const deFecha = FECHAS.filter(([a, b]) => md >= a && md <= b).map(([, , f]) => f(m)), usadas = new Set(D.peticiones.map((p) => String(p.idea).trim()));
    // Las que dejó la IA al entregar un video van primero: conocen la marca.
    const deIA = tipo === 'imagen' ? [] : D.peticiones.filter((p) => p.marca === marca && p.estado === 'lista').flatMap((p) => p.sugerencias || []).slice(0, 4);
    return [...new Set([...deIA, ...deFecha, ...girar(tipo === 'imagen' ? POSTS : D.agente?.blender ? [...VIDEOS, CON_3D] : VIDEOS, n).map((f) => f(m))])].filter((t) => !usadas.has(t)).map((texto) => ({ texto, marca, tipo }));
  }

  function inicio(D, filtro, hoy = new Date()) {
    const mia = (x) => !!x.marca && (!filtro || x.marca === filtro), nombre = (s) => D.marcas.find((m) => m.slug === s)?.nombre || '';
    const reciente = (f, dias) => hoy - new Date(f) < dias * DIA, ocupadas = new Set([D.agente.actual?.id, ...D.agente.cola.map((x) => x.id)]);
    const ps = D.peticiones.filter((p) => mia(p) && !p.rota), slug = filtro || ps[0]?.marca || D.entregas[0]?.marca || D.marcas[0]?.slug, m = D.marcas.find((x) => x.slug === slug);
    if (!m) return [];
    const cola = ps.filter((p) => paso(p) && !ocupadas.has(p.id)).sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado)).slice(0, 3);
    // Tiene que caber en la barra: basta la marca, salvo que haya dos iguales o se esté viendo una sola.
    const clara = (p) => !filtro && D.marcas.length > 1 && !cola.some((o) => o !== p && o.marca === p.marca && paso(o) === paso(p));
    const pendientes = cola.map((p) => ({ texto: `${paso(p)} ${clara(p) ? nombre(p.marca) : `“${corto(p.idea, 32)}”`}`, hace: 'peticion', valor: p.id }));
    const e = D.entregas.find((g) => mia(g) && !g.copys && reciente(g.fecha, 10)), usados = new Set(D.peticiones.flatMap((p) => p.archivos));
    const crudo = D.material.find((x) => mia(x) && x.tipo === 'video' && !usados.has(x.ruta) && reciente(x.fecha, 14)), viral = D.virales.find((x) => mia(x) && x.titulo);
    const l = ideas(D, slug, 'crear', hoy);
    return [...pendientes,
      e && { texto: `Escribir los copys de “${corto(titulo(e.tema), 40)}”`, hace: 'copys', valor: e.clave },
      m.faltan.includes('Logo') && { texto: `Subir el logo de ${m.nombre}`, hace: 'abremarca', valor: slug },
      ...l.slice(0, 2),
      crudo && { texto: `Editar el video “${corto(titulo(crudo.nombre.replace(/\.[^.]+$/, '')), 40)}”`, hace: 'usar', valor: crudo.ruta, marca: crudo.marca },
      viral ? { texto: `Adaptar “${corto(viral.titulo, 40)}” a ${nombre(viral.marca)}`, hace: 'adaptar', valor: viral.id, marca: viral.marca } : { texto: `Buscar tendencias para ${m.nombre}`, hace: 'tendencias' },
      ...l.slice(2, 4)].filter(Boolean);
  }

  function nota(p) {
    if (p.tipo === 'virales') return [];
    const clave = p.estado !== 'por-aprobar' ? p.estado : p.propuesta === 'prueba' && p.tipo === 'imagen' ? 'post' : p.propuesta || 'guion';
    const no = p.estado === 'falta-material' && p.google?.freno && p.externos?.some((x) => !x.archivo) ? FRENO : p.estado === 'falta-material' && p.rechazados?.length ? [...(p.rechazados.some((i) => p.externos[i]?.imagenes?.length) ? [SIN_IMAGEN] : []), ...RECHAZO] : null;
    return (p.estado !== 'lista' && p.sugerencias?.length ? p.sugerencias : no || RESPUESTAS[clave] || []).map((texto) => ({ texto }));
  }
  return { inicio, ideas, nota };
})();
if (typeof module !== 'undefined') module.exports = SUGERENCIAS;
