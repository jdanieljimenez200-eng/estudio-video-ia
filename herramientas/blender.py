"""Escenas 3D con Blender, sin abrir ventanas. Blender calcula los cuadros y FFmpeg los convierte en video.

Una escena es un archivo de Python con FORMATO, DURACION y una función que la arma con las piezas de escenas3d/kit.py:

  FORMATO, DURACION, FPS = '9x16', 5, 30
  def escena(k):
      k.piso(); k.luces('joya')
      k.caja(.8, .3, 1, k.metal('#F3C843'))
      k.plano(0, 5, de=[(-1, -5, .7), (1, -5, .7)], a=(0, 0, .5))

Uso:  python herramientas/blender.py revisar                      ¿está Blender?, ¿usa la tarjeta gráfica?
      python herramientas/blender.py piezas                       lista de formas, materiales, luces, movimiento y cámara
      python herramientas/blender.py fotos  <escena.py> -o hoja.jpg [--en 0.5,2,4]    hoja de momentos, para mirar antes de seguir
      python herramientas/blender.py video  <escena.py> -o prueba.mp4 --prueba        movimiento a media resolución
      python herramientas/blender.py video  <escena.py> -o final.mp4                  calidad final
      python herramientas/blender.py video  <escena.py> -o capa.webm --transparente   para ponerlo encima de un video de HyperFrames
      python herramientas/blender.py imagen <escena.py> -o portada.png --en 3         una imagen a calidad final

Con --minutos 8 se detiene antes de ese tiempo y guarda lo hecho: repite el mismo comando hasta que diga "Listo".
Los cuadros se guardan en borradores/blender/ y, si no cambia la escena, no se vuelven a calcular; al mes se borran solos.
Nunca sobrescribe la salida.
En la escena también puedes poner:  COLOR = 'exacto' (respeta los colores de fotos y marca; el normal es 'foto', con aspecto de cámara)
  ACABADO = {'brillo': .3, 'vineta': .25, 'grano': 3}   (0 lo quita)     ESTELA = .5 (desenfoque de movimiento; 0 lo quita)
"""
import argparse, ast, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AQUI = os.path.join(RAIZ, 'herramientas', 'escenas3d')
MEDIDAS = {'9x16': (1080, 1920), '16x9': (1920, 1080), '1x1': (1080, 1080), '4x5': (1080, 1350)}
NORMAL = {'FORMATO': '9x16', 'DURACION': 5, 'FPS': 30, 'COLOR': 'foto', 'ESTELA': .5, 'ACABADO': {}}
FALTA = 'Blender no está instalado. Es opcional: si el usuario quiere escenas 3D, se añade con  node instalador/preparar.mjs --blender'


def programa():
    """Ruta de Blender: el del estudio o, si no, uno del sistema que sea lo bastante nuevo."""
    exe = {'win32': 'blender.exe', 'darwin': 'Blender.app/Contents/MacOS/Blender'}.get(sys.platform, 'blender')
    instalados = glob.glob(os.path.join(os.environ.get('ProgramFiles', r'C:\Program Files'), 'Blender Foundation', '*', 'blender.exe'))
    instalados.sort(key=lambda p: [int(n) for n in re.findall(r'\d+', p)], reverse=True)  # la versión más nueva primero
    for p in (os.path.join(RAIZ, '.blender', exe), shutil.which('blender'), *instalados, '/Applications/Blender.app/Contents/MacOS/Blender'):
        if p and os.path.exists(p):
            v = re.search(r'Blender (\d+)\.(\d+)', subprocess.run([p, '--version'], capture_output=True, text=True, errors='replace').stdout)
            if v and (int(v[1]), int(v[2])) >= (5, 2):
                return p
    return None


def corre(pedido, carpeta):
    """Lanza Blender, cuenta el avance y devuelve sus avisos. Lo demás queda en registro.txt."""
    exe = programa()
    if not exe:
        sys.exit(FALTA)
    os.makedirs(carpeta, exist_ok=True)
    datos, registro = os.path.join(carpeta, 'pedido.json'), os.path.join(carpeta, 'registro.txt')
    with open(datos, 'w', encoding='utf-8') as f:
        json.dump(pedido, f, ensure_ascii=False)
    avisos, cola, dicho = [], [], 0
    p = subprocess.Popen([exe, '--background', '--factory-startup', '--python-exit-code', '1', '--python', os.path.join(AQUI, 'motor.py'), '--', datos],
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, encoding='utf-8', errors='replace')
    try:
        with open(registro, 'w', encoding='utf-8') as f:
            for l in p.stdout:
                f.write(l)
                l = l.rstrip()
                if not l.startswith(':: '):
                    cola = [*cola, l][-40:] if l else cola
                    continue
                a = l[3:].split(' ')
                avisos.append(a)
                if a[0] == 'EMPIEZA' and a[1] != '0':
                    print(f'{a[1]} cuadros por calcular' + (f' ({int(a[2]) - int(a[1])} ya estaban)' if a[1] != a[2] else '') + ' con ' + ' '.join(a[4:]), flush=True)
                if a[0] == 'CUADRO':
                    parte = int(a[1]) * 10 // int(a[2])
                    if a[1] == '4' and int(a[2]) > 8:
                        print(f'  {float(a[3]):.1f} s por cuadro: faltan unos {max(1, round(int(a[4]) / 60))} min', flush=True)
                    elif parte > dicho and int(a[2]) > 20:
                        print(f'  {parte * 10} %', flush=True)
                    dicho = max(dicho, parte)
        p.wait()
    finally:
        if p.poll() is None:
            p.kill()
    if p.returncode:
        cola = [l for l in cola if l.strip() and not re.match(r'Blender (quit|\d)|Error: script failed', l)]
        i = max((n for n, l in enumerate(cola) if l.startswith('Traceback')), default=max(0, len(cola) - 6))
        claro, titulo, escena = cola[i:], 'Blender se detuvo:', pedido.get('escena', '')
        suyas = [(n, int(m[1])) for n, l in enumerate(claro) if (m := re.match(rf'  File ".*{re.escape(os.path.basename(escena))}", line (\d+)', l))]
        if escena and suyas:  # lo que hay que corregir es la escena: se dice su línea y el motivo, sin el recorrido por el kit
            with open(escena, encoding='utf-8-sig') as f:
                titulo = f'Blender se detuvo en la línea {suyas[-1][1]} de {escena}:\n    ' + f.read().split('\n')[suyas[-1][1] - 1].strip()
            claro = [l for l in claro[suyas[-1][0]:] if not l.startswith('  ')]
        sys.exit(titulo + '\n' + '\n'.join(claro[-14:]) + f'\nRegistro completo: {registro}')
    return avisos


def lee(escena):
    """Los datos de la cabecera de la escena, sin ejecutarla."""
    if not os.path.isfile(escena):
        sys.exit('No existe la escena ' + escena)
    texto = open(escena, encoding='utf-8-sig').read()
    try:
        arbol = ast.parse(texto, escena)
    except SyntaxError as e:
        sys.exit(f'{escena}, línea {e.lineno}: {e.msg}')
    d = dict(NORMAL)
    for n in arbol.body:
        if isinstance(n, ast.Assign):
            for t in n.targets:
                pares = zip(t.elts, n.value.elts) if isinstance(t, ast.Tuple) and isinstance(n.value, ast.Tuple) else [(t, n.value)]
                for a, b in pares:
                    if isinstance(a, ast.Name) and a.id in NORMAL:
                        try:
                            d[a.id] = ast.literal_eval(b)
                        except ValueError:
                            sys.exit(f'{escena}, línea {n.lineno}: pon el valor de {a.id} directo, sin calcularlo (por ejemplo DURACION = 5).')
    f = str(d['FORMATO']).replace(':', 'x').lower()
    if f not in MEDIDAS:
        sys.exit(f'FORMATO debe ser uno de estos: {", ".join(MEDIDAS)}')
    # Si cambia la escena, una pieza del kit o una imagen que usa, los cuadros viejos ya no sirven. Los comentarios y el ACABADO, que se
    # aplica después, no cuentan.
    arbol.body = [n for n in arbol.body if not (isinstance(n, ast.Assign) and [getattr(t, 'id', '') for t in n.targets] == ['ACABADO'])]
    h = hashlib.sha1(ast.dump(arbol).encode())
    for r in (os.path.join(AQUI, 'kit.py'), os.path.join(AQUI, 'motor.py')):
        h.update(open(r, 'rb').read())
    for r in sorted(set(re.findall(r'''['"]([^'"\n]+\.\w{2,5})['"]''', texto))):
        for base in (os.path.dirname(os.path.abspath(escena)), RAIZ):
            p = os.path.join(base, r)
            if os.path.isfile(p):
                h.update(f'{p}{os.path.getsize(p)}{os.path.getmtime(p)}'.encode())
    return d, MEDIDAS[f], h


def calcula(o, d, medida, h, pedidos, escala, muestras, ruido, transparente=False):
    """Pide los cuadros que falten y devuelve (carpeta, cuántos quedan pendientes)."""
    escena, o.ritmo = os.path.abspath(o.escena), 0
    h.update(repr((escala, muestras, ruido, transparente)).encode())
    base = os.path.splitext(os.path.basename(escena))[0]
    if base == 'escena':
        base = os.path.basename(os.path.dirname(escena))
    base = re.sub(r'[^\w-]+', '-', base)
    casa = os.path.join(RAIZ, 'borradores', 'blender')
    # El nombre separa escenas iguales de otros proyectos, y también las fotos, el video y su versión transparente: así una cosa nunca
    # borra otra que está a medio calcular.
    clase = f'{base}-{hashlib.sha1(os.path.dirname(escena).encode()).hexdigest()[:4]}-{"capa-" if transparente else ""}{o.orden}{escala}-'
    carpeta = os.path.join(casa, clase + h.hexdigest()[:10])
    for vieja in os.listdir(casa) if os.path.isdir(casa) else []:
        ruta = os.path.join(casa, vieja)
        if ruta != carpeta and (vieja.startswith(clase) or time.time() - os.path.getmtime(ruta) > 30 * 86400):
            shutil.rmtree(ruta, ignore_errors=True)  # cuadros de una versión anterior de esta misma escena, o de hace más de un mes
    if any(not os.path.exists(os.path.join(carpeta, f'{f:05d}.png')) for f in pedidos):
        a = corre({'escena': escena, 'raiz': RAIZ, 'salida': carpeta, 'ancho': medida[0], 'alto': medida[1], 'escala': escala, 'fps': d['FPS'], 'duracion': d['DURACION'],
                   'cuadros': max(1, round(d['DURACION'] * d['FPS'])), 'pedidos': pedidos, 'muestras': muestras, 'ruido': ruido, 'color': d['COLOR'], 'estela': d['ESTELA'],
                   'transparente': transparente, 'procesador': o.procesador, 'minutos': getattr(o, 'minutos', 0), 'guardar': os.path.abspath(o.guardar) if getattr(o, 'guardar', None) else ''}, carpeta)
        o.ritmo = next((float(x[3]) for x in reversed(a) if x[0] == 'CUADRO'), 0)  # segundos por cuadro
        if a and a[-1][0] == 'PAUSA':
            return carpeta, int(a[-1][1])
    return carpeta, 0


def acabado(d, escala=1.0):
    """Filtros de FFmpeg que dan el aspecto de cámara: brillo suave en las luces, orillas más oscuras y un grano fino."""
    a = dict(brillo=.28, vineta=.22, grano=3) if d['COLOR'] != 'exacto' else dict(brillo=0, vineta=0, grano=0)
    a.update(d['ACABADO'])
    f = 'format=gbrp'
    if a['brillo']:
        f += f",split[a][b];[b]curves=all='0/0 0.62/0 1/1',gblur=sigma={18 * escala:.1f}:steps=3[c];[a][c]blend=all_mode=screen:all_opacity={a['brillo']}"
    if a['vineta']:
        f += f",vignette=angle={a['vineta'] * 1.8:.3f}"
    f += ',scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709'
    return f + (f",noise=c0s={a['grano']}:c0f=t+u" if a['grano'] else '')


def hoja(cuadros, d, medida, salida):
    """Junta varios momentos en una sola imagen, con el acabado del video."""
    columnas = min(len(cuadros), 4 if medida[0] < medida[1] else 3)
    with tempfile.TemporaryDirectory() as t:
        for i, c in enumerate(cuadros):
            ffmpeg('-i', c, '-vf', acabado(d, .5) + f',scale={400 if medida[0] < medida[1] else 620}:-2', os.path.join(t, f'{i:02d}.png'))
        ffmpeg('-i', os.path.join(t, '%02d.png'), '-vf', f'tile={columnas}x{-(-len(cuadros) // columnas)}:padding=8:margin=8:color=0x3A3A40', '-frames:v', 1, '-q:v', 2, salida)


def piezas():
    """Lista las piezas del kit con lo que pide cada una, leída del propio código para que nunca quede vieja."""
    texto = open(os.path.join(AQUI, 'kit.py'), encoding='utf-8').read()
    titulos = {n: re.sub('─+', '', l).strip(' #') for n, l in enumerate(texto.split('\n'), 1) if '───' in l}
    print(ast.get_docstring(ast.parse(texto)), '\n\nEn la escena: def escena(k): k.pieza(…)')
    clase = next(n for n in ast.parse(texto).body if isinstance(n, ast.ClassDef) and n.name == 'Kit')
    ultimo = None
    for f in clase.body:
        if not isinstance(f, ast.FunctionDef) or f.name.startswith('_'):
            continue
        titulo = titulos[max(n for n in titulos if n < f.lineno)]
        if titulo != ultimo:
            print('\n' + titulo.upper())
            ultimo = titulo
        firma = ast.unparse(f.args).removeprefix('self, ').removeprefix('self')
        print(f'  k.{f.name}({firma})')
        print('\n'.join('      ' + l.strip() for l in (ast.get_docstring(f) or '').split('\n') if l.strip()))


def ffmpeg(*x):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', *map(str, x)], capture_output=True, text=True, errors='replace')
    if r.returncode:
        sys.exit('FFmpeg falló: ' + r.stderr.strip()[-900:])


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('orden', choices=['revisar', 'piezas', 'fotos', 'video', 'imagen']); a.add_argument('escena', nargs='?')
    a.add_argument('-o', '--salida'); a.add_argument('--en', help='segundos separados por comas'); a.add_argument('--prueba', action='store_true')
    a.add_argument('--transparente', action='store_true'); a.add_argument('--minutos', type=float, default=0); a.add_argument('--muestras', type=int, default=0)
    a.add_argument('--crf', type=int, default=0); a.add_argument('--procesador', action='store_true', help='no uses la tarjeta gráfica')
    a.add_argument('--guardar', help='guarda también la escena como archivo .blend')
    o = a.parse_args()
    if o.orden == 'piezas':
        return piezas()
    if o.orden == 'revisar':
        exe = programa()
        if not exe:
            sys.exit(FALTA)
        with tempfile.TemporaryDirectory() as t:
            tipo, *nombre = next(x for x in corre({'revisar': True}, t) if x[0] == 'APARATO')[1:]
        print('Blender listo:', exe)
        print('Calcula con ' + ' '.join(nombre) + (f' ({tipo})' if tipo != 'CPU' else '. No hay una tarjeta gráfica que sirva: funcionará, pero mucho más lento'))
        return
    if not o.escena or not o.salida:
        a.error('indica la escena y la salida con -o')
    if os.path.exists(o.salida):
        sys.exit('Ya existe ' + o.salida + ': usa otro nombre (_v2, _v3…).')
    d, medida, h = lee(o.escena)
    total = max(1, round(d['DURACION'] * d['FPS']))
    os.makedirs(os.path.dirname(os.path.abspath(o.salida)), exist_ok=True)
    if o.orden in ('fotos', 'imagen'):
        ts = [float(x) for x in o.en.split(',')] if o.en else [d['DURACION'] * (i + .5) / 6 for i in range(6)] if o.orden == 'fotos' else [d['DURACION'] / 2]
        cuadros = [max(0, min(total - 1, round(t * d['FPS']))) for t in ts]
        if o.orden == 'imagen':
            carpeta, _ = calcula(o, d, medida, h, cuadros[:1], 100, o.muestras or 384, .006, o.transparente)
            entrada = os.path.join(carpeta, f'{cuadros[0]:05d}.png')
            shutil.copyfile(entrada, o.salida) if o.transparente else ffmpeg('-i', entrada, '-vf', acabado(d).split(',scale=out_color')[0] + ',format=rgb24', '-frames:v', 1, o.salida)
            return print('Listo:', o.salida)
        carpeta, _ = calcula(o, d, medida, h, sorted(set(cuadros)), 50, o.muestras or 48, .03)
        hoja([os.path.join(carpeta, f'{c:05d}.png') for c in cuadros], d, medida, o.salida)
        print('Listo:', o.salida, '· momentos en orden de lectura:', ', '.join(f'{c / d["FPS"]:.1f} s' for c in cuadros))
        if o.ritmo:  # de lo que tarda una foto (a media medida) sale lo que tardará el video: cuatro veces más puntos y casi un segundo fijo
            print(f'El video completo tardaría en esta computadora cerca de {max(1, round((max(.1, o.ritmo - .3) * 4 + .9) * total / 60))} min en calidad final.')
        return
    ext = os.path.splitext(o.salida)[1].lower()
    if o.transparente and ext not in ('.webm', '.mov'):
        sys.exit('Con --transparente la salida debe ser .webm (para HyperFrames) o .mov (para otros editores).')
    paso = 2 if o.prueba and d['FPS'] >= 24 else 1
    pedidos = list(range(0, total, paso))
    # Medido con vidrio y líquido a 1080x1920: con el quitarruido, 48 muestras se ven igual que 160 y tardan la tercera parte.
    carpeta, faltan = calcula(o, d, medida, h, pedidos, 50 if o.prueba else 100, o.muestras or (16 if o.prueba else 48), .04, o.transparente)
    if faltan:
        return print(f'En pausa: faltan {faltan} cuadros. Repite el mismo comando para seguir.')
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(o.salida)), prefix='.render-') as t:
        lista, sale = os.path.join(t, 'cuadros.txt'), os.path.join(t, 'v' + ext)
        with open(lista, 'w', encoding='utf-8') as f:
            sitio = carpeta.replace(os.sep, '/').replace("'", "'\\''")
            f.write('ffconcat version 1.0\n' + ''.join(f"file '{sitio}/{c:05d}.png'\nduration {paso / d['FPS']:.6f}\n" for c in pedidos))
        entra = ['-f', 'concat', '-safe', '0', '-i', lista, '-r', d['FPS'] / paso, '-frames:v', len(pedidos)]
        if o.transparente and ext == '.webm':
            ffmpeg(*entra, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', o.crf or 18, '-b:v', 0, '-row-mt', 1, '-auto-alt-ref', 0, '-an', sale)
        elif o.transparente:
            ffmpeg(*entra, '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-an', sale)
        else:
            ffmpeg(*entra, '-vf', acabado(d, .5 if o.prueba else 1), '-c:v', 'libx264', '-preset', 'medium', '-crf', o.crf or (22 if o.prueba else 13), '-colorspace', 'bt709', '-color_primaries', 'bt709',
                   '-color_trc', 'bt709', '-color_range', 'tv', '-an', '-movflags', '+faststart', sale)
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            from render_mp4 import franja_negra
            if franja_negra(sale):
                sys.exit('El video salió con franja negra a la derecha. No se guardó.')
        os.rename(sale, o.salida)
    print('Listo:', o.salida)


if __name__ == '__main__':
    main()
