"""Prueba herramientas/sonido.py con un video pequeño inventado: python pruebas/sonido.py"""
import os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
propio = os.path.join(RAIZ, '.venv', *(('Scripts', 'python.exe') if os.name == 'nt' else ('bin', 'python')))
if os.path.isfile(propio) and os.path.normcase(sys.prefix) != os.path.normcase(os.path.join(RAIZ, '.venv')):
    sys.exit(subprocess.call([propio, os.path.abspath(__file__)]))
sys.path.insert(0, os.path.join(RAIZ, 'herramientas'))
import numpy as np

import sonido as s
from render_mp4 import a_nivel, medir

sys.stdout.reconfigure(encoding='utf-8')
T = tempfile.mkdtemp(prefix='sonido prueba ñ ')
P, SR, DUR = os.path.join(T, 'proyecto'), s.SR, 12
os.makedirs(P)
azar = np.random.default_rng(1)
paso = lambda nombre: print('  ok  ' + nombre)
orden = lambda *a: subprocess.run([sys.executable, os.path.join(RAIZ, 'herramientas', 'sonido.py'), *a], capture_output=True, text=True, encoding='utf-8')
cerca = lambda a, b, margen: abs(a - b) <= margen
copias = []


def mejorar(*que):
    r = orden('mejorar', *(que or (P, '--video', video)))
    copias.extend(re.findall(r'Copia de antes: (.+)', r.stdout))
    assert r.returncode == 0, r.stdout + r.stderr


def banda(seg, a, b):
    x = np.fft.rfft(azar.standard_normal(int(seg * SR)))
    f = np.fft.rfftfreq(int(seg * SR), 1 / SR)
    return np.fft.irfft(x * ((f > a) & (f < b)), int(seg * SR))


def escribe(nombre, x, pico):
    s.guardar(os.path.join(P, nombre), np.repeat((x / np.abs(x).max() * pico)[:, None], 2, 1))


# Una "voz" de sílabas entre 1 y 5 s y entre 7 y 11 s, una música que la tapa, y efectos que empiezan a destiempo.
t = np.arange(DUR * SR) / SR
habla = ((t > 1) & (t < 5)) | ((t > 7) & (t < 11))
escribe('voz.wav', (banda(DUR, 200, 900) * 1.6 + banda(DUR, 900, 7000)) * np.clip(np.sin(2 * np.pi * 4 * t), 0, 1) ** .5 * habla, .7)
escribe('musica.wav', banda(DUR, 100, 6000) + sum(np.sin(2 * np.pi * f * t) for f in (220, 277, 330)), .9)
barrido = np.arange(int(.4 * SR)) / SR
escribe('whoosh.wav', banda(.4, 400, 6000) * np.sin(np.pi * barrido / .4) ** 2, .8)
escribe('golpe.wav', banda(.3, 60, 3000) * np.exp(-np.arange(int(.3 * SR)) / SR * 18), .8)
CORTES = (2, 6, 9)
fx = lambda i, src, ini, dur, mas='': f'<audio id="fx{i}" src="{src}" data-start="{ini}" data-duration="{dur}" data-track-index="{i + 3}" data-volume="1" {mas}></audio>'
with open(os.path.join(P, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(f'''<!doctype html><html><body><!-- <audio id="viejo" src="no-existe.wav" data-start="0"> -->
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">
<audio id="voz" src="voz.wav" data-start="0" data-duration="{DUR}" data-track-index="1" data-volume="1"></audio>
<audio id="musica" src="musica.wav" data-start="0" data-duration="{DUR}" data-track-index="2"
  data-automation='{{"version":1,"lanes":[{{"target":"volume","points":[{{"t":0,"v":0.6}},{{"t":11,"v":0.6}},{{"t":12,"v":0}}]}}]}}'></audio>
{fx(1, "golpe.wav", 6.2, .3)}{fx(2, "golpe.wav", 9.02, .3, 'data-sonido="fijo"')}
{"".join(fx(3 + i, "whoosh.wav", a, .4) for i, a in enumerate((1.6, 3.5, 5.6, 8)))}
</div></body></html>''')
video = os.path.join(T, 'prueba.mp4')
color = ''.join(f",drawbox=enable='gte(t,{c})':color={k}:t=fill" for c, k in zip(CORTES, ('white', 'navy', 'orange')))
subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', f'color=black:s=160x284:r=30:d={DUR}{color}', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', video], check=True)

cola = ThreadPoolExecutor(4)  # lo que no depende de lo demás va a la vez
try:
    hay_earshot = shutil.which('earshot', path=os.path.join(RAIZ, '.earshot', 'Scripts' if os.name == 'nt' else 'bin'))
    creado = cola.submit(orden, 'crear', 'a soft airy whoosh', '-o', os.path.join(T, 'nuevo.wav'), '--tomas', '2') if hay_earshot else None
    antes = s.leer(P)
    assert [c['papel'] for c in antes['clips']] == ['voz', 'musica'] + ['efectos'] * 6
    corto = os.path.join(T, 'corto.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-t', '3', '-i', video, '-c', 'copy', corto], check=True)
    r = orden('mejorar', P, '--video', corto)
    assert r.returncode and 'completo' in r.stderr, r.stdout + r.stderr  # un fragmento llevaría los efectos a otro sitio
    mejorar()
    p = s.leer(P)
    voz, musica, efectos = (s.mezclar(P, p, (k,)) for k in s.PAPELES)
    real = cola.submit(s.con_hyperframes, P, p, p['clips']) if os.path.isdir(os.path.join(RAIZ, 'node_modules', 'hyperframes')) else None
    paso('distingue voz, música y efectos')

    n = s.nivel(musica, .4)
    hablando, pausa = np.median(n[150:460]), np.median(n[570:640])
    assert cerca(pausa - hablando, 7, 2), (hablando, pausa)
    assert s.claridad(s.bandas(voz), s.bandas(musica))[1].mean() > s.claridad(s.bandas(voz), s.bandas(s.mezclar(P, antes, ('musica',))))[1].mean() + .1
    assert np.abs(musica[-SR // 50:]).max() < .01  # conserva el final que se apaga
    paso('la música baja con la voz, sube en la pausa y conserva su final')

    golpes = [c['ini'] + s.medir_efecto(s.decodificar(os.path.join(P, c['src']), c['desde'], c['dur']))[0] for c in p['clips'][2:]]
    for i, corte in ((0, 6), (2, 2), (4, 6)):
        assert s.SINCRONIA[0] - .01 <= golpes[i] - corte <= s.SINCRONIA[1] + .01, (i, golpes[i], corte)
    assert p['clips'][3]['ini'] == 9.02 and p['clips'][3]['vol'] == 1  # data-sonido="fijo"
    assert cerca(p['clips'][5]['ini'], 3.5, .001) and cerca(p['clips'][7]['ini'], 8, .001)  # sin nada que se mueva cerca, no se tocan
    paso('cada efecto cae en su cuadro y el marcado como fijo no se toca')

    assert len({c['src'] for c in p['clips'][4:]}) == 4
    ref = s.volumen(voz)
    for c in p['clips'][4:]:
        assert ref - 25 < s.medir_efecto(s.decodificar(os.path.join(P, c['src']), c['desde'], c['dur']) * c['vol'])[1] < ref + .5
    paso('las repeticiones varían y ninguna suena más que la voz')

    uno = open(os.path.join(P, 'index.html'), encoding='utf-8').read()
    mejorar()
    assert open(os.path.join(P, 'index.html'), encoding='utf-8').read() == uno
    paso('repetirlo no cambia nada')

    Q, R = os.path.join(T, 'sin voz'), os.path.join(T, 'solo efectos')
    mudo = re.sub(r'(id="fx6".*?data-volume=)"1"', r'\1"0"', re.sub(r'<audio id="(voz|musica)".*?</audio>', '', antes['html'], flags=re.S))
    for otro, html in ((Q, re.sub(r'<audio id="voz".*?</audio>', '', uno)), (R, mudo)):
        shutil.copytree(P, otro)
        with open(os.path.join(otro, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(html)
    list(cola.map(mejorar, (Q, R)))
    q = s.leer(Q)
    golpe = q['clips'][1]
    assert s.medir_efecto(s.decodificar(os.path.join(Q, golpe['src']), golpe['desde'], golpe['dur']) * golpe['vol'])[1] > s.volumen(s.mezclar(Q, q, ('musica',))) + 3
    paso('sin voz, los golpes sobresalen de la música')
    assert [c['vol'] for c in s.leer(R)['clips'][2:]] == [1, 1, 1, 0]
    paso('si solo hay efectos, respeta su equilibrio y lo que estaba en silencio')

    final, otra = os.path.join(T, 'final.mp4'), os.path.join(T, 'sin musica.mp4')
    for r in cola.map(lambda a: orden('version', P, video, '-o', *a), ([final], [otra, '--sin', 'musica'])):
        assert r.returncode == 0, r.stdout + r.stderr
    for f in (final, otra):
        lufs, pico = medir(f)
        assert cerca(lufs, s.LUFS, 1) and pico <= -.9, (f, lufs, pico)
    con, sin = (s.nivel(s.decodificar(f), .2)[515:545].max() for f in (final, otra))
    assert sin < con - 15, (con, sin)  # en la pausa ya no queda música
    repetido, r = cola.map(lambda a: orden(*a), (('version', P, video, '-o', final), ('revisar', P, '--video', final)))
    assert repetido.returncode != 0  # nunca sobrescribe
    assert r.returncode == 0 and all(f'bien     {k}' in r.stdout for k in ('Volumen', 'Pico', 'Voz', 'Variedad', 'Efectos con la imagen', 'En una sola bocina', 'Final')), r.stdout + r.stderr
    paso('saca el video con la mezcla nueva y otro sin música, los dos al volumen de las redes')

    bajo = os.path.join(T, 'bajo.wav')
    for ganancia in (.02, 1.6):
        s.guardar(bajo, (voz + musica) * ganancia)
        lufs, pico = medir(bajo, a_nivel(bajo))
        assert cerca(lufs, s.LUFS, 1) and pico <= -1, (ganancia, lufs, pico)
    paso('un sonido muy bajo o muy alto acaba al mismo volumen')

    s.RAIZ = T
    for peticion in ('a soft whoosh', 'a click | short'):
        s.anotar_licencia([os.path.join(T, 'marcas', 'cafe', 'recursos', 'sfx', f'efecto_{k}.wav') for k in (1, 2)], peticion)
    s.RAIZ = RAIZ
    t = open(os.path.join(T, 'marcas', 'cafe', 'musica', 'LICENCIAS.md'), encoding='utf-8').read()
    assert t.count('## Efectos creados') == 1 and len(re.findall(r'^\| `efecto_\d\.wav` \| [^|]+ \| \d{4}-\d\d-\d\d \|$', t, re.M)) == 4, t
    paso('lo creado para una marca queda anotado con su licencia')

    if real:
        real, cuenta = real.result(), voz + musica + efectos
        g = (real * cuenta).sum() / (cuenta ** 2).sum()  # HyperFrames baja todo por igual si se pasa del tope
        assert 10 * np.log10(((real - g * cuenta) ** 2).mean() / (real ** 2).mean()) < -15
        paso('lo que se mide es lo que suena en el video de HyperFrames')

    if creado:
        r = creado.result()
        assert r.returncode == 0 and all(s.volumen(s.decodificar(os.path.join(T, f'nuevo_{k}.wav'))) > -50 for k in (1, 2)), r.stdout + r.stderr
        paso('Earshot crea efectos nuevos')
finally:
    cola.shutdown(cancel_futures=True)
    shutil.rmtree(T, ignore_errors=True)
    for c in copias:
        os.remove(os.path.join(RAIZ, c))
print('Sonido: todo bien en ' + sys.platform)
