// Blender para las escenas 3D. Es opcional y lo llama preparar.mjs: node instalador/preparar.mjs --blender
// Baja el programa oficial, comprueba que sea exactamente el que publica la Fundación Blender y lo deja en “.blender”, dentro del
// estudio. No instala nada en el sistema: para quitarlo, borra esa carpeta.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { spawnSync } from 'node:child_process';

const VERSION = '5.2.6'; // LTS: recibe arreglos hasta julio de 2028
const ARCHIVOS = { // nombre, peso en MB y huella SHA-256 de https://download.blender.org/release/Blender5.2/blender-5.2.6.sha256
  'win32-x64': ['windows-x64.zip', 406, '005457c5228eb777adadc3587a8d8eef864cac730b92001f6cffd1918c1f033e'],
  'win32-arm64': ['windows-arm64.zip', 274, '8f53dbbbbae93344e283a7e8e083cdcb25f17fead12dd4517810db0ea6de4c11'],
  'darwin-arm64': ['macos-arm64.dmg', 346, '443a85db32d012141f7420a656f6eea6199a93e29fa32d306de087bb4b48abde'],
  'linux-x64': ['linux-x64.tar.xz', 384, 'cb46b4a3f2cb033e4a1813d024ca5b184bd8738194e5aca8e6d313cd8a4cde4e'],
};
const EXE = { win32: 'blender.exe', darwin: 'Blender.app/Contents/MacOS/Blender' }[process.platform] || 'blender';
const correr = (programa, ...args) => spawnSync(programa, args, { stdio: ['ignore', 'ignore', 'inherit'] }).status === 0;

export const hayBlender = (raiz) => spawnSync(path.join(raiz, '.blender', EXE), ['--version'], { stdio: 'ignore' }).status === 0;
export const pesoBlender = () => (ARCHIVOS[`${process.platform}-${process.arch}`] || [])[1] || 0;

async function bajar(url, destino, total) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`la página respondió ${r.status}`);
  const huella = createHash('sha256');
  let llevo = 0, aviso = 0;
  const cuenta = new Transform({ transform(trozo, _, sigue) {
    huella.update(trozo); llevo += trozo.length;
    const parte = Math.floor(llevo / total / 1e5); // de 10 en 10 %
    if (parte > aviso && parte <= 10) { aviso = parte; console.log(`  ${parte * 10} %`); }
    sigue(null, trozo);
  } });
  await pipeline(Readable.fromWeb(r.body), cuenta, fs.createWriteStream(destino));
  return huella.digest('hex');
}

function abrir(archivo, destino) {
  if (process.platform !== 'darwin') {
    // El tar de Windows sí abre ZIP; el de Git, que puede ir antes en la ruta, no.
    return correr(process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar', '-xf', archivo, '-C', destino, '--strip-components=1');
  }
  const disco = destino + '-disco';
  if (!correr('hdiutil', 'attach', '-nobrowse', '-readonly', '-mountpoint', disco, archivo)) return false;
  const bien = correr('cp', '-R', path.join(disco, 'Blender.app'), destino);
  correr('hdiutil', 'detach', disco);
  return bien;
}

export async function instalarBlender(raiz) {
  const final = path.join(raiz, '.blender'), obra = path.join(raiz, '.blender-obra');
  if (hayBlender(raiz)) { console.log('\nBlender ya estaba listo.'); return true; }
  const [nombre, mb, huella] = ARCHIVOS[`${process.platform}-${process.arch}`] || [];
  if (!nombre) { console.error('\nLa Fundación Blender no publica Blender 5 para este tipo de computadora. Es opcional: el estudio funciona igual, sin escenas 3D de Blender.'); return false; }
  const url = `https://download.blender.org/release/Blender5.2/blender-${VERSION}-${nombre}`;
  console.log(`\nDescargando Blender ${VERSION} de download.blender.org (${mb} MB)…`);
  try {
    fs.rmSync(obra, { recursive: true, force: true }); // restos de un intento que se cortó
    fs.mkdirSync(path.join(obra, 'programa'), { recursive: true });
    const archivo = path.join(obra, nombre);
    if (await bajar(url, archivo, mb) !== huella) throw new Error('el archivo no es el que publica la Fundación Blender y no se usó');
    console.log('Es el archivo oficial. Abriéndolo…');
    if (!abrir(archivo, path.join(obra, 'programa'))) throw new Error('no se pudo abrir el archivo descargado');
    // Con esta carpeta, Blender guarda aquí sus ajustes en vez de repartirlos por el sistema.
    if (process.platform !== 'darwin') fs.mkdirSync(path.join(obra, 'programa', 'portable'), { recursive: true });
    fs.rmSync(final, { recursive: true, force: true });
    fs.renameSync(path.join(obra, 'programa'), final);
    if (!hayBlender(raiz)) throw new Error('se descargó, pero no arranca' + (process.platform === 'linux' ? '. Suele faltar una librería del sistema: ejecuta “.blender/blender --version” para ver cuál' : ''));
    console.log('Blender quedó listo.');
    return true;
  } catch (e) {
    console.error(`\nBlender no se pudo instalar: ${e.message}.\nEs opcional: el estudio funciona igual, solo que sin escenas 3D de Blender.\nPara intentarlo otra vez: node instalador/preparar.mjs --blender`);
    return false;
  } finally { fs.rmSync(obra, { recursive: true, force: true }); }
}
