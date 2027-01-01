// Comprueba que cada descarga de Flow queda con su clip aunque llegue tarde, se corte o no llegue, y que los clips se piden de uno en uno y
// sin prisa: node pruebas/descargas.mjs
// No abre ninguna ventana: los avisos del navegador son simulados.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const { abreCuentas, cuadra, descargasEn, frena, gastado, ir, loQueDice, mismoClip, porContenido, tanda } = createRequire(import.meta.url)('../panel/navegador.js');
const ritmo = createRequire(import.meta.url)('../panel/ritmo.js'), PANEL = path.resolve(import.meta.dirname, '..', 'panel');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'descargas ñ ')), dir = path.join(T, 'encargo');
const clip = (nombre, dibujo, tam) => { const f = path.join(T, nombre + '.mp4'), r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `${dibujo}=s=360x640:r=12`, '-t', '3', '-vf', 'scale=' + tam, '-pix_fmt', 'yuv420p', f], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return f; };
const uno = clip('uno', 'testsrc2', '360:640'), unoChico = clip('uno-chico', 'testsrc2', '180:320'), dos = clip('dos', 'mandelbrot', '360:640');
const espera = (ms) => new Promise((si) => setTimeout(si, ms)), ok = (t) => console.log('  ok  ' + t);

const avisos = {}, d = await descargasEn({ target: () => ({ createCDPSession: async () => ({ on: (n, f) => { avisos[n] = f; }, send: async () => {} }) }) }, dir);
const llega = async (archivo, ms, { dura = 0, corta } = {}) => {
  await espera(ms); const guid = randomUUID();
  avisos['Browser.downloadWillBegin']({ guid, suggestedFilename: 'clip.mp4' });
  for (let i = 0; i < dura; i += 200) { avisos['Browser.downloadProgress']({ guid, state: 'inProgress' }); await espera(200); }
  fs.copyFileSync(archivo, path.join(dir, guid)); avisos['Browser.downloadProgress']({ guid, state: corta ? 'canceled' : 'completed' });
};
const boton = (...a) => ({ evaluate: async () => { if (a.length) llega(...a); } }), es = (f, otro) => fs.readFileSync(f).equals(fs.readFileSync(otro));

assert.ok(mismoClip(uno, unoChico) && !mismoClip(uno, dos) && !mismoClip(uno, path.join(T, 'no-existe.mp4'))); ok('reconoce el mismo clip en otro tamaño y no lo confunde con otro');
let previas = d.vistas(), f = await d.pide(boton(uno, 100), 'a', 1000, previas); assert.ok(es(f, uno)); assert.equal(path.basename(f), 'a.mp4');
f = await d.pide(boton(dos, 100), 'a', 1000, d.vistas()); assert.equal(path.basename(f), 'a-2.mp4'); ok('guarda cada clip sin pisar los anteriores');

previas = d.vistas(); await assert.rejects(d.pide(boton(), 'b', 600, previas), /no llegó a empezar/);
f = await d.pide(boton(unoChico, 100), 'b', 1000, previas); d.tarde(f);
llega(uno, 300); f = await d.pide(boton(dos, 900), 'c', 3000, d.vistas()); assert.ok(es(f, dos)); assert.equal(fs.readdirSync(dir).length, 4); ok('una descarga que llega tarde no se queda con el nombre del clip siguiente');

f = await d.pide(boton(dos, 300, { dura: 1600 }), 'd', 600, d.vistas()); assert.ok(es(f, dos)); ok('si ya está bajando, la deja terminar');
await assert.rejects(d.pide(boton(dos, 100, { corta: true }), 'e', 1000, d.vistas()), /se cortó/); ok('avisa si se cortó');
fs.rmSync(T, { recursive: true, force: true });
// Avisos reales de Flow: el primero no se arregla repitiendo; el segundo es un tropiezo y se intenta otra vez.
const derechos = loQueDice('warning No se pudo completar la acción No puedo generar el video que solicitaste en este momento debido a intereses de proveedores de contenido de terceros. Edita la instrucción y vuelve a intentarlo. Se te reembolsará el importe de esta generación. Es posible que el reembolso tarde varios minutos en aparecer. Consulta el estado aquí refresh undo');
assert.match(derechos, /^No se pudo[\s\S]*vuelve a intentarlo\.$/); assert.ok(porContenido(derechos) && porContenido('This may violate our policies') && porContenido('interests of third-party content providers'));
for (const t of ['No se pudo completar la acción. Vuelve a intentarlo.', 'Antes hace falta otro clip: de ahí sale su imagen de referencia.', 'Flow no empezó el clip.', 'Flow no dejó generar el clip.', 'No encuentro el botón de subir la imagen.']) assert.ok(!porContenido(t), t);
assert.equal(loQueDice('error_outline No hay conexión'), 'No hay conexión'); ok('distingue un rechazo por el contenido de un tropiezo');
const raro = loQueDice('No se pudo completar la acción Detectamos actividad inusual. Ten en cuenta que las extensiones del navegador que modifican la página pueden causar problemas. Visita el Centro de ayuda para obtener más información. Se te reembolsará el importe de esta generación.');
assert.ok(frena(raro) && !porContenido(raro)); for (const t of ['We noticed some unusual activity.', "You're requesting generations too quickly", 'Alcanzaste el límite diario.', 'Quota exceeded']) assert.ok(frena(t), t);
for (const t of [derechos, 'No se pudo completar la acción. Vuelve a intentarlo.', 'Flow no empezó el clip.', 'La descarga se cortó.']) assert.ok(!frena(t), t); ok('reconoce cuándo Google pide parar');

// Un caso real: 844 créditos, máximo de 252, clips de 36. Uno se rechaza y su reembolso tarda en verse.
const E = { tope: 252, queda: 252, falta: 0, antes: null }; abreCuentas(E, 844);
E.queda -= 36; E.falta += 36; assert.equal(cuadra(E, 808), 0); assert.equal(gastado(E), 36); // todavía no aparece: cuenta como gastado
E.queda -= 36; assert.equal(cuadra(E, 772), 0); assert.equal(cuadra(E, 808), 36); assert.deepEqual([E.queda, E.falta, gastado(E)], [216, 0, 36]); assert.equal(cuadra(E, 900), 0); // comprar créditos no sube el máximo
const F = { tope: 180, queda: 180, falta: 0, antes: null, debe: { creditos: 36, saldo: 772 } }; abreCuentas(F, 772); assert.equal(F.queda, 180); assert.equal(cuadra(F, 808), 36); assert.equal(F.queda, 216); // volvió después, en otro encargo
const G = { tope: 72, queda: 36, falta: 36, antes: null }; assert.equal(cuadra(G, 900), 0); assert.equal(cuadra({ ...G, antes: 900 }, null), 0); ok('las cuentas nunca pasan del máximo, aunque el reembolso tarde');

// La tanda entera, con una ventana de mentira: qué pide, qué repite y cuándo para.
const falla = (m, x) => { throw Object.assign(new Error(m), x); };
async function prueba(tope, lista, haz, { tarda = 0, viva = () => true, entra = async () => {}, turno = () => ({ a: 0 }) } = {}) {
  const S = { tope, queda: tope, falta: 0, antes: null, hechos: {}, proyecto: 'x' }, pedidos = [], dice = [], escribe = process.stdout.write; let real = 844, debe = [], entradas = 0;
  process.stdout.write = (t) => dice.push(JSON.parse(t));
  try {
    const saldo = async () => { debe = debe.filter((d) => { if (d.en-- > 0) return true; real += d.n; return false; }); return real; };
    await tanda(S, lista.map((titulo, indice) => ({ titulo, indice })), {
      entra: async () => { entradas++; await entra(entradas); }, viva, saldo, turno: () => turno(pedidos.length),
      haz: async (c) => {
        const pide = 36, veces = pedidos.push(c.titulo) && pedidos.filter((t) => t === c.titulo).length; if (pide > S.queda) cuadra(S, await saldo()); if (pide > S.queda) falla('No alcanza', { todo: true });
        const x = haz(c.titulo, veces); if (x?.antes) falla(x.antes);
        S.queda -= pide; real -= pide; if (!x) return { archivo: c.titulo + '.mp4', creditos: pide };
        if (!x.pagado) debe.push({ n: pide, en: tarda }); falla(x.mal, { pide, ...x });
      },
    }, 1);
  } finally { process.stdout.write = escribe; }
  return { pedidos, entradas, hechos: dice.filter((d) => d.hecho !== undefined).map((d) => lista[d.hecho]), fallos: Object.fromEntries(dice.filter((d) => d.fallo !== undefined).map((d) => [lista[d.fallo], d])), fin: dice.at(-1), max: Math.max(...dice.map((d) => d.gastado ?? 0)), pasos: dice.map((d) => d.paso).filter(Boolean) };
}
let r = await prueba(252, ['playa', 'puerta', 'carta', 'nube', 'perro', 'barco', 'reloj'], (t) => ({ playa: { antes: 'Protocol error' }, puerta: { mal: derechos }, nube: { mal: raro, freno: true } })[t], { tarda: 9 });
assert.deepEqual(r.pedidos, ['playa', 'puerta', 'carta', 'nube']); assert.deepEqual(r.hechos, ['carta']); // tras el aviso de Google no pide nada más, ni repite
assert.equal(r.fallos.puerta.rechazo, true); for (const t of ['nube', 'perro', 'barco', 'reloj', 'playa']) assert.equal(r.fallos[t].freno, true, t);
assert.equal(r.fin.gastado, 108); assert.deepEqual(r.fin.debe, { creditos: 72, saldo: 736 }); ok('si Google pide parar, no pide ni un clip más');
r = await prueba(108, ['uno', 'dos', 'tres'], (t, n) => t === 'uno' && n === 1 && { mal: 'Vuelve a intentarlo' }, { tarda: 1 });
assert.deepEqual(r.pedidos, ['uno', 'dos', 'tres', 'uno']); assert.equal(r.fin.gastado, 108); assert.equal(r.fin.debe, null); ok('un tropiezo se repite una sola vez, al final, con lo que Flow devolvió');
r = await prueba(252, ['uno', 'dos'], (t) => t === 'uno' && { mal: 'Vuelve a intentarlo' }); assert.deepEqual(r.pedidos, ['uno', 'dos', 'uno']); assert.equal(r.fallos.uno.motivo, 'Vuelve a intentarlo'); assert.equal(r.fin.gastado, 36);
r = await prueba(252, ['uno', 'dos'], (t) => t === 'uno' && { mal: 'No lo pude descargar', pagado: true, entrar: true }); assert.deepEqual(r.pedidos, ['uno', 'dos']); assert.equal(r.entradas, 2); assert.equal(r.fin.gastado, 72); ok('un clip ya pagado nunca se pide otra vez');
r = await prueba(36, ['uno', 'dos'], () => null); assert.deepEqual(r.hechos, ['uno']); assert.equal(r.max, 36); assert.equal(r.fallos.dos.motivo, 'No alcanza');
let v = true; r = await prueba(252, ['uno', 'dos'], () => { v = false; return { antes: 'Target closed' }; }, { viva: () => v }); assert.deepEqual(r.pedidos, ['uno']); assert.match(r.fallos.dos.motivo, /se cerró/); assert.equal(r.fallos.uno.rechazo, false);
r = await prueba(252, ['uno'], () => null, { entra: async () => falla('No hay conexión', { todo: true, red: true }) }); assert.equal(r.fallos.uno.motivo, 'No hay conexión'); assert.deepEqual(r.pedidos, []); ok('ni pasa del máximo, ni sigue sin ventana o sin conexión');

// El ritmo: cuánto se espera antes de cada clip, según cómo fue el anterior y lo que se pidió ese día en toda la cuenta.
const MIN = 60000, H = 60 * MIN, hoy = Date.now(), falta = (d) => Math.max(0, ritmo.turno(d, hoy).a - hoy) / MIN;
let n1 = {}; const pide = (hace) => { n1 = { ...n1, ...ritmo.pide(n1, hoy - hace) }; }, acaba = (hace, x) => { n1 = { ...n1, ...ritmo.acaba(x, hoy - hace) }; };
assert.equal(falta({}), 0); pide(2 * MIN); acaba(MIN); assert.equal(falta(n1), 1); acaba(MIN, { mal: true }); assert.equal(falta(n1), 4); // 2 minutos si salió bien y 5 si no
acaba(3 * MIN, { mal: true, freno: true }); assert.equal(falta(n1), 27); const parado = n1.freno; acaba(3 * MIN, { mal: true }); assert.equal(n1.freno, parado); // sin respuesta, sigue parado
pide(3 * MIN); acaba(3 * MIN, { mal: true, freno: false }); assert.deepEqual([n1.freno, n1.aviso], [0, parado]); assert.equal(falta(n1), 2); pide(2 * MIN); acaba(MIN); assert.deepEqual([n1.freno, n1.aviso], [0, parado]); assert.equal(falta(n1), 4); // media hora tras el aviso y, ese día, 5 minutos entre clips
assert.equal(falta({ ...n1, aviso: hoy - 25 * H }), 1); assert.equal(falta({ freno: hoy - 25 * H }), 0); assert.equal(falta({ freno: hoy - 2 * H, ultimo: { en: hoy, mal: true } }), 5);
n1 = {}; pide(25 * H); for (let i = 0; i < 6; i++) pide(3 * H - i); assert.equal(n1.pedidos.length, 7); assert.equal(ritmo.turno(n1, hoy).hoy, 6); pide(H); assert.equal(n1.pedidos.length, 7); n1.pedidos.pop(); acaba(0); assert.equal(falta(n1), 5); assert.equal(falta({ ...n1, pedidos: n1.pedidos.slice(1) }), 2); // con 6 en 24 horas, más despacio
assert.equal(falta({ ultimo: { en: hoy + 9 * H } }), 2); assert.equal(falta({ freno: hoy + 9 * H }), 30); // un reloj que se atrasó no alarga la espera
assert.deepEqual([1, 2, 6, 8].map((n) => ritmo.minutos({}, n, hoy)), [2, 5, 19, 32]); assert.equal(ritmo.minutos({ freno: hoy }, 2, hoy), 38); ok('entre clip y clip deja una pausa, más larga si algo no fue bien');

const horas = []; let libre = 0; r = await prueba(252, ['uno', 'dos', 'tres'], () => { horas.push(Date.now()); libre = Date.now() + 250; }, { turno: () => ({ a: libre, por: '' }) });
assert.deepEqual(r.hechos, ['uno', 'dos', 'tres']); assert.ok(horas[1] - horas[0] >= 249 && horas[2] - horas[1] >= 249, horas.join()); assert.match(r.pasos.join('\n'), /pido «dos» a las/); assert.doesNotMatch(r.pasos.join('\n'), /pido «uno»/);
v = true; r = await prueba(252, ['uno', 'dos'], () => null, { viva: () => v, turno: (n) => { if (n) v = false; return { a: n ? Date.now() + H : 0 }; } }); assert.deepEqual(r.pedidos, ['uno']); assert.match(r.fallos.dos.motivo, /se cerró/); ok('pide el siguiente cuando toca, y deja de esperar si se cierra la ventana');

// El programa de verdad, poco después de un aviso de Google: ni siquiera abre la ventana, y dice a qué hora volver.
const A = fs.mkdtempSync(path.join(os.tmpdir(), 'ritmo ñ ')), aviso = Date.now() - MIN; fs.cpSync(PANEL, path.join(A, 'panel'), { recursive: true, filter: (f) => !/[\\/]panel[\\/](cache|registros)/.test(f) }); fs.mkdirSync(path.join(A, '.navegador'));
fs.writeFileSync(path.join(A, '.navegador', 'estudio.json'), JSON.stringify({ sesion: 'si', freno: aviso, aviso })); fs.writeFileSync(path.join(A, 'encargo.json'), JSON.stringify({ carpeta: A, tope: 20, cosas: [{ tipo: 'clip', indice: 0, titulo: 'Uno', texto: 'x' }] }));
const q = spawnSync(process.execPath, [path.join(A, 'panel', 'navegador.js'), 'hacer', path.join(A, 'encargo.json')], { encoding: 'utf8', timeout: 20000 }); assert.equal(q.status, 0, q.stderr); assert.deepEqual(q.stdout.trim().split('\n').map((l) => JSON.parse(l)), [{ espera: aviso + 30 * MIN }, { listo: true }]);
fs.rmSync(A, { recursive: true, force: true }); ok('después de un aviso de Google espera media hora, sin tener la ventana abierta');

const red = (n, texto = 'net::ERR_QUIC_PROTOCOL_ERROR at https://flow.google.com/') => { let van = 0; return { goto: async () => { if (++van <= n) throw new Error(texto); return van; } }; };
assert.equal(await ir(red(2), 'x', [1, 1, 1]), 3); await assert.rejects(ir(red(9), 'x', [1, 1]), (e) => e.todo && e.red && /No hay conexión/.test(e.message)); await assert.rejects(ir(red(1, 'otra cosa'), 'x', [1]), /otra cosa/); ok('un corte de la conexión se intenta otra vez');
console.log('Descargas: todo bien');
