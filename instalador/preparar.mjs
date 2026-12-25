// Deja listo el estudio en esta carpeta. Lo llaman instalar.ps1 e instalar.sh. Se puede repetir para reparar:
// no toca marcas, videos ni peticiones.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WIN = process.platform === 'win32';
const PY = process.argv[2] || (WIN ? 'python' : 'python3');
const HYPERFRAMES = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).devDependencies.hyperframes;
const env = { ...process.env, DISABLE_TELEMETRY: '1', DO_NOT_TRACK: '1' };
let n = 0;
function paso(titulo, orden, args, ayuda) {
  console.log(`\n[${++n}/6] ${titulo}…`);
  // npm y npx son archivos .cmd en Windows: solo se pueden lanzar con la terminal. Aquí todos los argumentos son fijos.
  const cmd = WIN && /^(npm|npx)$/.test(orden);
  const r = cmd ? spawnSync([orden, ...args].join(' '), { cwd: RAIZ, env, stdio: ['ignore', 'inherit', 'inherit'], shell: true }) : spawnSync(orden, args, { cwd: RAIZ, env, stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status === 0) return;
  console.error(`\nNo se pudo completar este paso: ${titulo}.\n${ayuda}\nCuando lo arregles, vuelve a ejecutar el instalador: sigue sin borrar nada.`);
  process.exit(1);
}
const RED = 'Revisa tu conexión a internet.';

paso('Instalando HyperFrames, el motor de video', 'npm', ['ci', '--no-audit', '--no-fund'], RED);

const venv = path.join(RAIZ, '.venv'), py = path.join(venv, WIN ? 'Scripts/python.exe' : 'bin/python');
const sirve = () => spawnSync(py, ['-m', 'pip', '--version'], { stdio: 'ignore' }).status === 0;
if (sirve()) console.log(`\n[${++n}/6] Python del estudio: ya estaba.`);
else paso('Creando un Python solo para el estudio', PY, ['-m', 'venv', '--clear', venv], WIN ? 'Reinstala Python desde python.org.' : 'En Ubuntu o Debian falta el paquete python3-venv: sudo apt install python3-venv');
paso('Instalando las librerías de Python', py, ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', '-r', 'instalador/requisitos.txt'], RED + ' Si el error habla de una versión, instala Python 3.12 o 3.13.');

paso('Descargando las guías que usa la IA para hacer videos', 'npx', ['--yes', 'skills@1', 'add', `heygen-com/hyperframes#v${HYPERFRAMES}`, '-p', '-a', 'claude-code', '--copy', '-y', '-s', WIN ? '"*"' : '*'], RED + ' Hace falta Git: https://git-scm.com');
if (!fs.existsSync(path.join(RAIZ, '.claude', 'skills', 'hyperframes', 'SKILL.md'))) { console.error('Las guías no quedaron instaladas. Vuelve a ejecutar el instalador.'); process.exit(1); }

paso('Preparando el navegador que dibuja los videos', 'npx', ['hyperframes', 'browser', 'ensure'], RED + (WIN ? '' : ' En Linux ARM instala Chromium con el gestor de paquetes de tu sistema.'));

console.log(`\n[${++n}/6] Creando las carpetas de trabajo…`);
for (const c of ['entrada', 'salida', 'borradores', 'proyectos', 'peticiones', 'virales', 'material-externo']) fs.mkdirSync(path.join(RAIZ, c), { recursive: true });
console.log('\nTodo listo. El estudio quedó instalado en ' + RAIZ);
