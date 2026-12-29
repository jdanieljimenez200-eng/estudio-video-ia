"""Prueba herramientas/blender.py con escenas pequeñas: python pruebas/blender.py [--procesador]"""
import os, shutil, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
propio = os.path.join(RAIZ, '.venv', *(('Scripts', 'python.exe') if os.name == 'nt' else ('bin', 'python')))
if os.path.isfile(propio) and os.path.normcase(sys.prefix) != os.path.normcase(os.path.join(RAIZ, '.venv')):
    sys.exit(subprocess.call([propio, os.path.abspath(__file__), *sys.argv[1:]]))
import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8')
T = tempfile.mkdtemp(prefix='blender prueba ñ ')
paso = lambda nombre: print('  ok  ' + nombre, flush=True)
en = lambda *a: os.path.join(T, *a)
MARCA = f'prueba{os.getpid()}'  # nombre propio, para no tocar los cuadros guardados de otras escenas


def orden(*a, falla=False):
    r = subprocess.run([sys.executable, os.path.join(RAIZ, 'herramientas', 'blender.py'), *a, *sys.argv[1:]], capture_output=True, text=True, encoding='utf-8')
    assert bool(r.returncode) == falla, r.stdout + r.stderr
    return r.stdout + r.stderr


def escena(nombre, texto):
    with open(en(f'{MARCA}-{nombre}.py'), 'w', encoding='utf-8') as f:
        f.write(texto)
    return en(f'{MARCA}-{nombre}.py')


def cuadro(video, seg=0, alfa=False):
    """Un cuadro del video como matriz de color (y transparencia)."""
    w, h = map(int, sonda(video, 'stream=width,height').split(',')[:2])
    b = subprocess.run(['ffmpeg', '-v', 'error', *(['-c:v', 'libvpx-vp9'] if alfa else []), '-ss', str(seg), '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], capture_output=True).stdout
    return np.frombuffer(b, np.uint8).reshape(h, w, 4)


sonda = lambda v, que: subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', que, '-of', 'csv=p=0', v], capture_output=True, text=True).stdout.strip()

# Un aro con un punto suelto y una mota: el hueco debe seguir siendo hueco, el punto quedarse y la mota desaparecer.
aro = Image.new('RGBA', (300, 300))
d = ImageDraw.Draw(aro)
d.ellipse((30, 30, 270, 270), fill=(230, 60, 40, 255)); d.ellipse((90, 90, 210, 210), fill=(0, 0, 0, 0)); d.ellipse((130, 130, 170, 170), fill=(40, 90, 230, 255)); d.point((5, 5), (255, 255, 255, 255))
aro.save(en('aro.png'))
with open(en('cubo.obj'), 'w') as f:
    f.write(''.join(f'v {x} {y} {z}\n' for z in (0, 3) for y in (0, 1) for x in (0, 1)) + 'f 1 2 4 3\nf 5 6 8 7\nf 1 2 6 5\nf 3 4 8 7\nf 1 3 7 5\nf 2 4 8 6\n')

try:
    assert 'Blender listo' in orden('revisar')
    paso('Blender arranca sin ventana')

    lista = orden('piezas')
    assert all(f'k.{x}(' in lista for x in ('frasco', 'logo', 'foto', 'modelo', 'plano', 'barrido', 'panel', 'metal')) and '_recipiente' not in lista
    paso('la lista de piezas sale del propio código')

    todo = escena('todo', '''FORMATO, DURACION, FPS = '1x1', 1, 10
def escena(k):
    k.fondo('#101014', .2); k.resplandor(); k.piso(); k.luces('joya', .8); k.luces('suave', .2); k.luces('contraluz', .2)
    m = k.metal('#F3C843', cepillado=.5)
    k.caja(.5, .3, .6, k.laca('#AA2020'), pos=(-1.4, 0, 0))
    k.cilindro(.2, .5, m, pos=(-.8, 0, 0)); k.esfera(.2, k.vidrio('#88CCFF', 2), pos=(-.3, 0, .2))
    k.torno([(0, 0), (.25, 0, .05), (.1, .3, .05), (.25, .6)], k.mate('#44AA66'), pos=(.2, 0, 0))
    f = k.frasco(pos=(1, 0, 0)); k.gira(f, {0: 0, 1: 30})
    k.botella([(0, 0), (.25, 0, .05), (.25, .7, .15), (.08, .8, .03), (.08, 1)], pos=(1.8, 0, 0), tubo=True)
    t = k.texto('AÑO', .3, m, pos=(0, 0, 1.2)); k.crece(t, {0: .5, 1: 1})
    k.logo('aro.png', .5, pos=(-1, 0, 1.4)); k.foto('aro.png', .5, pos=(1, 0, 1.2))
    c = k.modelo('cubo.obj', .5, pos=(-1.9, .4, 0), material=k.brilla('#3060FF', 1)); k.mueve(c, {0: (-1.9, .4, 0), 1: (-1.9, 0, 0)}, 'sale')
    g = k.grupo((0, 1, 0), k.esfera(.1, m)); k.anima(g, 'location', {0: (0, 1, 0), 1: (0, 1, .5)}, 'resorte')
    k.plano(0, .5, de=(0, -7, 1.2), a=(0, 0, .8), lente=50)
    k.plano(.5, 1, de=lambda u: (u, -7, 1.2), a=[(0, 0, .8), (0, 0, .9)], foco=[(1, 0, .5), (0, 0, .5)], lente=50)
    p = k.barrido(.2, .9); k.motas(12); k.caja(.3, .3, .1, k.marmol(), pos=(.6, -.6, 0)); k.ciclorama('#202024', fondo=8)
    luz, v = next(n for n in p.active_material.node_tree.nodes if n.type == 'EMISSION').inputs['Color'], []
    for f in range(10):
        k.escena.frame_set(f); v.append(0 if p.hide_render else round(max(luz.default_value[:3]), 2))
    assert v[1] == v[9] == 0 and 0 < v[2] < .5 and 0 < v[8] < .5 and max(v) == 1, f'el destello se enciende o se apaga de golpe: {v}'
''')
    r = orden('fotos', todo, '-o', en('hoja.jpg'), '--en', '0.1,0.8', '--muestras', '4')
    assert 'El video completo tardaría en esta computadora cerca de ' in r, r
    hoja = np.asarray(Image.open(en('hoja.jpg')).convert('RGB')).astype(int)
    assert hoja.shape[1] > 1000 and hoja.std() > 15 and hoja.max() > 200, (hoja.shape, hoja.std())
    paso('todas las piezas se arman y salen en la hoja de fotos')

    limpia = escena('logo', '''FORMATO, DURACION, FPS = '1x1', .4, 10
def escena(k):
    k.logo('aro.png', 1.2, k.brilla('#FF0000', 1), relieve=.02)
    k.plano(0, DURACION, de=(0, -5, 0), a=(0, 0, 0), lente=80, desenfoque=0)
''')
    orden('video', limpia, '-o', en('capa.webm'), '--transparente', '--muestras', '4')
    x = cuadro(en('capa.webm'), alfa=True)
    a, n = x[..., 3], x.shape[0]
    assert n == 1080 and sonda(en('capa.webm'), 'stream_tags=alpha_mode') == '1', sonda(en('capa.webm'), 'stream_tags=alpha_mode')
    alto = np.flatnonzero((a > 128).any(1))
    centro, r = n // 2, (alto[-1] - alto[0]) / 2
    en_radio = lambda f: a[centro, int(centro + r * f)]
    assert en_radio(.8) > 240 and en_radio(-.8) > 240, 'falta el aro'
    assert en_radio(.4) < 10 and en_radio(-.4) < 10, 'el hueco se tapó'
    assert en_radio(0) > 240 and a[5, 5] < 10, 'el punto o el fondo no salieron como debían'
    assert abs(2 * r / n - 1.2 / (5 * 36 / 80)) < .02, f'el tamaño no es el pedido: {2 * r / n:.3f}'
    paso('un PNG se vuelve pieza sólida, conserva sus huecos y sale transparente')

    r = orden('video', limpia, '-o', en('capa.webm'), '--transparente', '--muestras', '4', falla=True)
    assert 'Ya existe' in r
    corta = escena('corta', '''FORMATO, DURACION, FPS = '9x16', .5, 24
ACABADO = {'grano': 0}
def escena(k):
    k.luces('suave'); k.piso('#806040')
    c = k.caja(1, 1, 1, k.mate('#FFFFFF')); k.mueve(c, {0: (-.6, 0, 0), .5: (.6, 0, 0)}, 'lineal')
    k.plano(0, .5, de=(0, -8, 1), a=(0, 0, .6), desenfoque=0)
''')
    vieja = os.path.join(RAIZ, 'borradores', 'blender', MARCA + '-de-hace-meses')
    os.makedirs(vieja); os.utime(vieja, (1e9, 1e9))
    r = orden('video', corta, '-o', en('corta.mp4'), '--prueba', '--muestras', '4', '--minutos', '0.0001')
    assert 'faltan 5 cuadros' in r and not os.path.exists(en('corta.mp4')), r
    assert not os.path.exists(vieja), 'los cuadros de hace meses siguen ocupando disco'
    r = orden('video', corta, '-o', en('corta.mp4'), '--prueba', '--muestras', '4')
    assert '5 cuadros por calcular (1 ya estaban)' in r, r
    medidas = sonda(en('corta.mp4'), 'stream=width,height,r_frame_rate,pix_fmt,color_space,color_transfer,color_primaries')
    assert medidas == '540,960,yuv420p,bt709,bt709,bt709,12/1', medidas
    assert sonda(en('corta.mp4'), 'stream=nb_frames') == '6', 'sobra o falta un cuadro'
    lado = lambda s: (cuadro(en('corta.mp4'), s)[400:520, :, :3].sum(2) * np.arange(540)).sum() / cuadro(en('corta.mp4'), s)[400:520, :, :3].sum()
    assert lado(.4) - lado(0) > 40, (lado(0), lado(.4))
    paso('el video se puede pausar y seguir, y las cosas se mueven')

    assert 'tardaría' not in orden('fotos', corta, '-o', en('una.jpg'), '--en', '.2', '--muestras', '4')  # una foto suelta no da para calcular tiempos, ni borra los cuadros del video
    with open(corta, 'r+', encoding='utf-8') as f:
        t = f.read().replace("{'grano': 0}", "{'grano': 0, 'vineta': .9}  # más oscuro en las orillas")
        f.seek(0); f.write(t)
    r = orden('video', corta, '-o', en('otra.mp4'), '--prueba', '--muestras', '4')
    assert 'por calcular' not in r and os.path.exists(en('otra.mp4')), r
    assert cuadro(en('otra.mp4'))[-40:, :40, :3].mean() < cuadro(en('corta.mp4'))[-40:, :40, :3].mean() - 5, 'el acabado nuevo no se aplicó'
    orden('video', limpia, '-o', en('normal.mp4'), '--muestras', '4')  # el video normal tampoco borra los cuadros de su versión transparente
    assert 'por calcular' not in orden('video', limpia, '-o', en('capa2.webm'), '--transparente', '--muestras', '4')
    paso('lo ya calculado no se repite, ni al cambiar solo el acabado')

    r = orden('fotos', escena('rota', "FORMATO, DURACION = '9x16', 1\ndef escena(k):\n    k.caja(1, 1, 1, k.metalico())\n"), '-o', en('no.jpg'), falla=True)
    assert "no attribute 'metalico'" in r and 'en la línea 3 de ' in r and 'k.caja(1, 1, 1, k.metalico())' in r and 'motor.py' not in r, r
    r = orden('fotos', escena('mal', "FORMATO, DURACION = '9x16', 1\ndef escena(k)\n    pass\n"), '-o', en('no.jpg'), falla=True)
    assert 'mal.py, línea 2' in r and 'Traceback' not in r, r
    r = orden('fotos', escena('calculo', "FORMATO = '9x16'\nDURACION = 10 / 2\ndef escena(k):\n    pass\n"), '-o', en('no.jpg'), falla=True)
    assert 'línea 2: pon el valor de DURACION directo' in r, r
    r = orden('fotos', escena('ciega', "FORMATO, DURACION = '9x16', 1\ndef escena(k):\n    k.esfera(1, k.mate())\n"), '-o', en('no.jpg'), falla=True)
    assert 'Falta la cámara' in r and not os.path.exists(en('no.jpg')), r
    r = orden('fotos', escena('curva', "FORMATO, DURACION = '9x16', 1\ndef escena(k):\n    k.gira(k.esfera(1, k.mate()), {0: 0, 1: 9}, 'rapido')\n"), '-o', en('no.jpg'), falla=True)
    assert 'no hay una curva "rapido"; usa' in r and 'en la línea 3 de ' in r and 'kit.py' not in r, r  # aunque falle dentro del kit
    r = orden('fotos', escena('sin', "FORMATO, DURACION = '9x16', 1\ndef escena(k):\n    k.foto('no-existe.png', 1)\n"), '-o', en('no.jpg'), falla=True)
    assert 'No encuentro el archivo no-existe.png' in r, r
    paso('un error en la escena se explica con su línea')
finally:
    shutil.rmtree(T, ignore_errors=True)
    casa = os.path.join(RAIZ, 'borradores', 'blender')
    for c in os.listdir(casa) if os.path.isdir(casa) else []:
        if c.startswith(MARCA):
            shutil.rmtree(os.path.join(casa, c), ignore_errors=True)
print('Escenas 3D: todo bien en ' + sys.platform)
