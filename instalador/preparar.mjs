// Deja listo el estudio en esta carpeta. Lo llaman instalar.ps1 e instalar.sh. Se puede repetir para reparar:
// no toca marcas, videos ni peticiones.
//   node instalador/preparar.mjs [python]   todo; pregunta si quieres también lo opcional (--si no pregunta ni lo instala)
//   node instalador/preparar.mjs --efectos  solo lo opcional: Earshot, el creador de efectos de sonido
//   node instalador/preparar.mjs --blender  solo lo opcional: Blender, para las escenas 3D
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { hayBlender, instalarBlender, pesoBlender } from './blender.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WIN = process.platform === 'win32';
const opciones = process.argv.slice(2), PY = opciones.find((o) => !o.startsWith('--')) || (WIN ? 'python' : 'python3');
const HYPERFRAMES = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).devDependencies.hyperframes;
const env = { ...process.env, DISABLE_TELEMETRY: '1', DO_NOT_TRACK: '1' };
const venv = path.join(RAIZ, '.venv'), enVenv = (carpeta, p) => path.join(carpeta, WIN ? `Scripts/${p}.exe` : `bin/${p}`), py = enVenv(venv, 'python');
const responde = (programa, ...args) => spawnSync(programa, args, { stdio: 'ignore' }).status === 0, sirve = () => responde(py, '-m', 'pip', '--version');
let n = 0;
function correr(orden, args) {
  // npm y npx son archivos .cmd en Windows: solo se pueden lanzar con la terminal. Aquí todos los argumentos son fijos.
  const cmd = WIN && /^(npm|npx)$/.test(orden);
  const r = cmd ? spawnSync([orden, ...args].join(' '), { cwd: RAIZ, env, stdio: ['ignore', 'inherit', 'inherit'], shell: true }) : spawnSync(orden, args, { cwd: RAIZ, env, stdio: ['ignore', 'inherit', 'inherit'] });
  return r.status === 0;
}
function paso(titulo, orden, args, ayuda) {
  console.log(`\n[${++n}/6] ${titulo}…`);
  if (correr(orden, args)) return;
  console.error(`\nNo se pudo completar este paso: ${titulo}.\n${ayuda}\nCuando lo arregles, vuelve a ejecutar el instalador: sigue sin borrar nada.`);
  process.exit(1);
}
const RED = 'Revisa tu conexión a internet.';

// Opcional: Earshot crea efectos de sonido. Va en su propio Python para no mezclar librerías, y fijo en el código de su versión 1.0.0.
const EARSHOT = 'https://github.com/Leonxlnx/earshot/archive/7a7f7c5c70d4a763a1eca4b3666af7c77e313f97.tar.gz';
const efectos = path.join(RAIZ, '.earshot'), hayEarshot = () => responde(enVenv(efectos, 'earshot'), '--version');
function instalarEarshot() {
  console.log('\nInstalando Earshot, el creador de efectos de sonido (unos 400 MB)…');
  if (hayEarshot() || (correr(sirve() ? py : PY, ['-m', 'venv', '--clear', efectos]) && correr(enVenv(efectos, 'python'), ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', EARSHOT]) && hayEarshot())) { console.log('Earshot quedó listo.'); return true; }
  console.error('\nEarshot no se pudo instalar. Es opcional: el estudio funciona igual, solo que sin crear efectos nuevos.\nPara intentarlo otra vez: node instalador/preparar.mjs --efectos');
  return false;
}
if (opciones.includes('--efectos')) process.exit(instalarEarshot() ? 0 : 1);
if (opciones.includes('--blender')) process.exit(await instalarBlender(RAIZ) ? 0 : 1);

// Se pregunta al principio, para que puedas dejarlo trabajando.
let quiereEfectos = false, quiereBlender = false;
if (process.stdin.isTTY && !opciones.includes('--si')) {
  const teclado = readline.createInterface({ input: process.stdin, output: process.stdout });
  const pregunta = async (que) => /^\s*[sy]/i.test(await teclado.question(`\nOpcional: ${que} (s/n) `));
  if (!hayEarshot()) quiereEfectos = await pregunta('¿quieres también crear efectos de sonido nuevos? Es gratis y ocupa unos 400 MB.');
  if (pesoBlender() && !hayBlender(RAIZ)) quiereBlender = await pregunta(`¿quieres también escenas 3D con Blender? Es gratis: descarga ${pesoBlender()} MB y ocupa 1 GB.`);
  teclado.close();
}

paso('Instalando HyperFrames, el motor de video', 'npm', ['ci', '--no-audit', '--no-fund'], RED);

if (sirve()) console.log(`\n[${++n}/6] Python del estudio: ya estaba.`);
else paso('Creando un Python solo para el estudio', PY, ['-m', 'venv', '--clear', venv], WIN ? 'Reinstala Python desde python.org.' : 'En Ubuntu o Debian falta el paquete python3-venv: sudo apt install python3-venv');
paso('Instalando las librerías de Python', py, ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', '-r', 'instalador/requisitos.txt'], RED + ' Si el error habla de una versión, instala Python 3.12 o 3.13.');

paso('Descargando las guías que usa la IA para hacer videos', 'npx', ['--yes', 'skills@1', 'add', `heygen-com/hyperframes#v${HYPERFRAMES}`, '-p', '-a', 'claude-code', '--copy', '-y', '-s', WIN ? '"*"' : '*'], RED + ' Hace falta Git: https://git-scm.com');
if (!fs.existsSync(path.join(RAIZ, '.claude', 'skills', 'hyperframes', 'SKILL.md'))) { console.error('Las guías no quedaron instaladas. Vuelve a ejecutar el instalador.'); process.exit(1); }

paso('Preparando el navegador que dibuja los videos', 'npx', ['hyperframes', 'browser', 'ensure'], RED + (WIN ? '' : ' En Linux ARM instala Chromium con el gestor de paquetes de tu sistema.'));

console.log(`\n[${++n}/6] Creando las carpetas de trabajo…`);
for (const c of ['entrada', 'salida', 'borradores', 'proyectos', 'peticiones', 'virales', 'material-externo']) fs.mkdirSync(path.join(RAIZ, c), { recursive: true });
if (quiereEfectos) instalarEarshot();
if (quiereBlender) await instalarBlender(RAIZ);
console.log('\nTodo listo. El estudio quedó instalado en ' + RAIZ);
