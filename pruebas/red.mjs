// Internet simulado para las pruebas: contesta como skills.sh y como la búsqueda de GitHub, y deja repositorios locales para "descargar".
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const hace = (dias) => new Date(Date.now() - dias * 864e5).toISOString();
const repo = (full_name, description, stargazers_count, dias, mas) => ({ full_name, description, stargazers_count, created_at: hace(dias), pushed_at: hace(1), license: { spdx_id: 'MIT' }, archived: false, ...mas });
const REPOS = [
  repo('uno/negocios', '600 agent skills for business work', 3, 100),
  repo('dos/youtube-agent-skill', 'Skills that run a YouTube channel: scripts, hooks and thumbnails', 11000, 90),
  repo('tres/gigante', 'The biggest list of agent skills', 300000, 400),
  repo('cuatro/youtube-pass-old', 'YouTube skill nobody maintains', 900, 500, { archived: true }),
  repo('heygen-com/hyperframes', 'Write HTML, render video', 30000, 300),
  ...Array.from({ length: 14 }, (_, i) => repo(`varios/youtube-skill-${i}`, 'Another YouTube skill', 100 + i, 300)),
];
const SKILLS = [['uno/negocios', 'youtube-retention-pass', 4], ['uno/negocios', 'tax-report', 90], ['cinco/borrado', 'youtube-pass', 50000], ['seis/raro', '<b>youtube</b>', 1], ['varios/youtube-skill-1', 'editar', 12]];

export async function redDePrueba() {
  const pedidas = [], red = { pedidas, limite: false, caida: false };
  const s = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), c = (u.searchParams.get('q') || '').toLowerCase(); pedidas.push(c);
    const da = (n, d) => { r.writeHead(n, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(d)); };
    if (red.caida) return r.destroy();
    if (u.pathname === '/directorio') return da(200, { skills: SKILLS.filter(([, id]) => c.split(/\s+/).some((w) => id.includes(w))).map(([source, skillId, installs]) => ({ source, skillId, installs })) });
    if (red.limite) return da(403, { message: 'API rate limit exceeded' });
    const exactos = [...c.matchAll(/repo:(\S+)/g)].map((m) => m[1]), ws = c.replace(/ skill in:.*/, '').split(/\s+/);
    da(200, { items: REPOS.filter((x) => (exactos.length ? exactos.includes(x.full_name.toLowerCase()) : ws.every((w) => (x.full_name + ' ' + x.description).toLowerCase().includes(w)))) });
  });
  await new Promise((si) => s.listen(0, '127.0.0.1', si));
  return Object.assign(red, { url: `http://127.0.0.1:${s.address().port}`, cerrar: () => s.close() });
}

// Un GitHub local: git cree que descarga de github.com y copia de esta carpeta. Devuelve la carpeta y lo que hay que poner en el entorno.
export function githubLocal() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'repositorios-')), r = path.join(dir, 'uno', 'negocios');
  const pon = (f, t) => { const x = path.join(r, f); fs.mkdirSync(path.dirname(x), { recursive: true }); fs.writeFileSync(x, t); };
  for (let i = 1; i <= 70; i++) pon(`areas/tarea-${i}/SKILL.md`, `---\nname: tarea-${i}\ndescription: Business task ${i}\n---\n\nDo it.\n`);
  pon('marketing/youtube-retention-pass/SKILL.md', '---\nname: youtube-retention-pass\ndescription: Mark every spot where viewers would leave.\nallowed-tools: Bash\n---\n\nRead the script first.\n');
  pon('marketing/youtube-retention-pass/scripts/curva.py', 'print(1)\n');
  pon('marketing/con-programa/SKILL.md', '---\nname: con-programa\ndescription: Trae un ejecutable\n---\n\nx\n'); pon('marketing/con-programa/cosa.exe', 'MZ');
  const git = (...a) => { const s = spawnSync('git', ['-c', 'user.name=prueba', '-c', 'user.email=prueba@example.com', '-c', 'core.safecrlf=false', ...a], { cwd: r, encoding: 'utf8' }); if (s.status) throw new Error('git ' + a[0] + ': ' + s.stderr); };
  git('init', '-q'); git('symbolic-ref', 'HEAD', 'refs/heads/main'); git('add', '-A'); git('commit', '-qm', 'prueba');
  return { dir, env: { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.file://${dir.startsWith('/') ? '' : '/'}${dir.split(path.sep).join('/')}/.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/' } };
}
