"""Render de HyperFrames a MP4 sin la franja negra del borde derecho.

FFmpeg 8.1 pierde las últimas 8 columnas al convertir color cuando el ancho no es múltiplo de 16 (1080 lo es de 8),
y HyperFrames usa esa conversión en dos sitios: al sacar MP4 y al extraer en JPG los fotogramas de los videos que lleva
dentro. Hay dos formas de sacar el video:
  final (--crf menor de 20): los videos se leen en PNG y se renderiza a MOV, sin pérdida y sin pasar por esa conversión; luego se
  comprime.
  prueba (--crf 20 o más): se renderiza en un lienzo con el ancho llevado a múltiplo de 16 y se recorta el sobrante sin
  recomprimir. Los videos se leen en JPG, que es unas tres veces más rápido, desde copias con el ancho también en múltiplo de 16.
  Tarda mucho menos y usa menos memoria; a la vista es igual. Si el diseño depende del ancho de la ventana, usa sola la primera.

El sonido sale a -14 LUFS y sin pasar de -1 dB de pico, que es lo que usan las redes (--sin-nivelar lo deja como viene).

Uso:  python herramientas/render_mp4.py <proyecto> -o <salida.mp4> [--crf 18] [--audio otro.mp4] [-- opciones de render]
  prueba: --crf 23 (rápida)     final: --crf 12 (exacta)
  en 4K:  --4k --crf 16   (textos y gráficos ganan detalle; una grabación o clip de menos resolución solo se agranda)
  ligero: python herramientas/render_mp4.py <final.mp4> --ligero -o <salida.mp4>   (misma medida, menos peso)
Nunca sobrescribe la salida. Termina con error si el resultado tiene franja.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LUFS, PICO = -14.0, -1.5  # el pico deja margen para lo que añade la compresión AAC


def medir(archivo, filtro=''):
    """(volumen en LUFS, pico real en dB) del sonido de un archivo, o None si no tiene."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-nostdin', '-i', archivo, '-map', '0:a:0', '-af', ','.join(filter(None, [filtro, 'ebur128=peak=true'])), '-f', 'null', '-'], capture_output=True).stderr.decode('utf-8', 'replace')
    r = r[r.rfind('Summary:'):]
    v = [re.search(e, r) for e in (r'I:\s+(-?[\d.]+|-inf) LUFS', r'Peak:\s+(-?[\d.]+|-inf) dBFS')]
    return tuple(float(x[1]) for x in v) if all(v) else None


def a_nivel(archivo):
    """Filtro de FFmpeg que deja el sonido en LUFS sin pasar de PICO; '' si ya está así o no hay sonido."""
    m = medir(archivo)
    if not m or m[0] < -60 or (abs(m[0] - LUFS) <= .5 and m[1] <= PICO + .5):
        return ''
    tope = PICO + 6 - m[1]  # más de 6 dB de recorte aplastaría el sonido: mejor que quede algo más bajo
    g = min(LUFS - m[0], tope)
    filtro = lambda: f'volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (PICO / 20):.4f}:attack=5:release=80:level=false:latency=true,aresample=48000'
    g = min(g + LUFS - medir(archivo, filtro())[0], tope)  # el recorte quita algo de volumen
    return filtro()


def franja_negra(video, muestras=10):
    """True si las 8 columnas de la derecha son negras y las de al lado no, en algún momento del video."""
    q = lambda e, *s: subprocess.run(['ffprobe', '-v', 'error', *s, '-show_entries', e, '-of', 'csv=p=0', video], capture_output=True, text=True).stdout.strip()
    w, h = map(int, q('stream=width,height', '-select_streams', 'v:0').split(',')[:2])
    dur = float(q('format=duration'))
    for i in range(muestras):
        b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(dur * (i + .5) / muestras), '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
        if len(b) < w * h:
            continue
        # Solo cuentan las filas con imagen clara justo antes del borde; si ya era negra, no dice nada.
        filas = [y * w for y in range(0, h, 4) if b[y * w + w - 12] > 30]
        if len(filas) < h // 40:
            continue
        negras = sum(max(b[f + w - 6:f + w]) < 14 for f in filas)
        if negras > .9 * len(filas):
            return True
    return False


def preset_4k(proyecto):
    """Preset 4K de HyperFrames según la proporción, o '' si no hay (4:5): entonces se agranda al comprimir."""
    html = open(os.path.join(proyecto, 'index.html'), encoding='utf-8').read()
    w, h = (int(re.search(r'data-%s=["\']?(\d+)' % k, html).group(1)) for k in ('width', 'height'))
    if max(w, h) > 1920:
        sys.exit(f'La composición ya mide {w}x{h}: no hace falta --4k.')
    return {(1080, 1920): 'portrait-4k', (1920, 1080): 'landscape-4k', (1080, 1080): 'square-4k'}.get((w, h), '')


# Lo que cambiaría de medida si la ventana fuera unos píxeles más ancha.
VENTANA = re.compile(r'(?<![\w.#-])-?\d*\.?\d+[sld]?v(?:w|min|max|i|b)\b|position["\']?\s*:\s*["\']?fixed|@media[^{]*(?:width|aspect-ratio|orientation)|'
                     r'\b(?:inner|outer)Width\b|\bvisualViewport\b|documentElement\s*\.\s*(?:client|offset|scroll)Width|\bscreen\s*\.\s*(?:availW|w)idth')


# Lo que apaga la captura rápida de HyperFrames en todo el video (las mismas señales que busca él).
SIN_RAPIDA = re.compile(r'transform-style\s*:\s*preserve-3d|backface-visibility\s*:|perspective\s*:\s*\d[\w.]*|perspective\s*\(|matrix3d\s*\(|rotate3d\s*\(|\btransformPerspective\b|mix-blend-mode\s*:|'
                        r'\bHyperShader\s*\.\s*init\s*\(|\b__hf\s*\.\s*transitions\s*=|(?:(?<![\w.#-])(?:html|body)|:root)\s*(?:,[^{}]*)?\{[^}]*\bbackground(?:-image)?\s*:[^;}]*(?:gradient|url)\s*\(', re.I)


def leer(archivo):
    return open(archivo, encoding='utf-8', errors='replace').read()


def usa(proyecto, patron):
    """(texto, archivo) de lo primero que encaja con el patrón en las páginas, estilos y programas del proyecto (sin librerías), o None."""
    for d, sub, fs in os.walk(proyecto):
        sub[:] = [s for s in sub if s != 'node_modules' and not s.startswith('.')]
        for f in fs:
            if re.search(r'\.(html?|css|m?js)$', f, re.I) and not re.search(r'\.min\.m?js$', f, re.I):
                m = patron.search(leer(os.path.join(d, f)))
                if m:
                    return m[0], f


def lienzo_ancho(proyecto):
    """(html con el lienzo a un ancho múltiplo de 16, píxeles que sobran), o None si eso cambiaría el diseño."""
    if usa(proyecto, VENTANA):
        return None
    html = leer(os.path.join(proyecto, 'index.html'))
    for m in re.finditer(r'\bdata-composition-id\s*=', html):  # la composición principal es la primera etiqueta que lo lleva
        e = re.compile(r'<\w[\w-]*(?:"[^"]*"|\'[^\']*\'|[^\'">])*>').match(html, html.rfind('<', 0, m.start()))
        if e and e.end() > m.start():
            break
    else:
        return None
    w = re.search(r'\bdata-width=["\']?(\d+)', e[0])
    if not w:
        return None
    w = int(w[1]); ancho = -(-w // 16) * 16
    if ancho == w:
        return html, 0
    # HyperFrames da a la página y a la composición el ancho del lienzo: aquí se dejan en el suyo y sobra una tira a la derecha.
    fijo = (f'<style>html,body,[data-width="{ancho}"]{{width:{w}px!important}}html{{position:relative!important;margin:0!important}}'
            f'[data-width="{ancho}"]{{--comp-width:{w}px!important}}</style>')
    return html[:e.start()] + fijo + re.sub(r'(\bdata-width=["\']?)\d+', rf'\g<1>{ancho}', e[0], count=1) + html[e.end():], ancho - w


def medidas(video):
    """(ancho, alto, segundos) de un video tal como se ve; ancho 0 si es transparente, que HyperFrames lee siempre en PNG.

    None si es mejor no tocarlo: HDR, más de 8 bits o ilegible."""
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,pix_fmt,color_transfer:stream_tags=alpha_mode:stream_side_data=rotation:format=duration',
                        '-of', 'json', video], capture_output=True, text=True, encoding='utf-8')
    try:
        d = json.loads(r.stdout)
        s = d['streams'][0]
        color, w, h = s['pix_fmt'], s['width'], s['height']
        if re.match(r'yuva|rgba|bgra|argb|abgr|gbrap|ya\d', color) or (s.get('tags') or {}).get('alpha_mode') == '1':
            return 0, 0, 0
        if re.search(r'\d(le|be)$', color) or s.get('color_transfer') in ('smpte2084', 'arib-std-b67'):
            return None
        if any(abs(int(x.get('rotation', 0))) % 180 == 90 for x in s.get('side_data_list', [])):
            w, h = h, w
        return w, h, float(d['format']['duration'])
    except (ValueError, KeyError, IndexError, TypeError):
        return None


def espejo(proyecto, tmp):
    """(carpeta, formato) con la que sacar una prueba: 'jpg' si todos sus videos se pueden leer así sin perder el borde.

    Los que tienen un ancho que no es múltiplo de 16 se copian unos píxeles más anchos en una carpeta gemela, donde el resto son enlaces
    a los mismos archivos. El proyecto no se toca. Ante cualquier duda se queda como siempre: el proyecto tal cual y en PNG."""
    como_siempre, archivos = (proyecto, 'png'), []
    enlace = lambda r: os.path.islink(r) or getattr(os.path, 'isjunction', os.path.islink)(r)
    for d, sub, fs in os.walk(proyecto):
        sub[:] = [s for s in sub if s not in ('node_modules', '.git', 'renders')]
        if any(enlace(os.path.join(d, s)) for s in sub):
            return como_siempre
        archivos += [os.path.join(d, f) for f in fs]
    texto = ''.join(open(f, encoding='utf-8', errors='replace').read() for f in archivos if re.search(r'\.(html?|css|m?js|json)$', f, re.I) and not re.search(r'\.min\.m?js$', f, re.I))
    if re.search(r'(node_modules|renders)/', texto):
        return como_siempre
    armados = re.search(r'(\}|\+\s*["\'`])[\w./-]*\.(mp4|m4v|mov|webm)', texto)  # nombres hechos con código: puede usar cualquiera
    usados = [f for f in archivos if re.search(r'\.(mp4|m4v|mov|webm|mkv|avi)$', f, re.I) and (armados or any(n in texto for n in (os.path.basename(f), quote(os.path.basename(f)))))]
    m = {f: medidas(f) for f in usados}
    if None in m.values():
        return como_siempre
    rehacer = {f for f in usados if m[f][0] % 16}
    if not rehacer:
        return proyecto, 'jpg'
    if sum(m[f][2] for f in rehacer) > 900 or not all(re.search(r'\.(mp4|m4v|mov)$', f, re.I) for f in rehacer):
        return como_siempre
    gemela = os.path.join(tmp, 'proyecto')
    en = lambda f: os.path.join(gemela, os.path.relpath(f, proyecto))

    def copia(f):
        w, h, _ = m[f]
        ancho = -(-w // 16) * 16
        return subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', f, '-map', '0:v:0', '-map', '0:a?', '-vf', f'scale={ancho}:{round(h * ancho / w / 2) * 2}:flags=lanczos,setsar=1',
                               '-fps_mode', 'passthrough', '-enc_time_base', 'demux', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-c:a', 'copy', en(f)]).returncode
    try:
        for f in archivos:
            os.makedirs(os.path.dirname(en(f)), exist_ok=True)
            if f in rehacer:
                continue
            try:
                if enlace(f) or not os.access(f, os.W_OK):
                    raise OSError  # un enlace comparte los permisos: al borrarlo cambiarían los del original
                os.link(f, en(f))
            except OSError:
                shutil.copy2(f, en(f))
        with ThreadPoolExecutor(3) as grupo:
            return como_siempre if any(grupo.map(copia, rehacer)) else (gemela, 'jpg')
    except OSError:
        return como_siempre


def hyperframes(proyecto, salida, *opciones, formato='png'):
    # HyperFrames guarda en memoria hasta 1.5 GB de cuadros de los videos por cada proceso. En PNG se llena y el render se cae a la mitad
    # ("JavaScript heap out of memory"). Cada cuadro se usa una o dos veces seguidas: con guardar unos pocos basta.
    entorno = {'PRODUCER_FRAME_DATA_URI_CACHE_BYTES_MB': '128', **os.environ}
    r = subprocess.run(['npx.cmd' if os.name == 'nt' else 'npx', 'hyperframes', 'render', os.path.abspath(proyecto), '--video-frame-format', formato, '-o', salida, *opciones], cwd=RAIZ, env=entorno)
    if r.returncode:
        sys.exit(f'HyperFrames no terminó el video (código {r.returncode}). Si arriba dice "out of memory", cierra programas y repite añadiendo al final: -- --workers 1')


def rapido(o, tmp):
    """Saca la prueba directa a MP4 y deja en tmp un archivo listo para entregar; '' si a este proyecto le toca la vía exacta."""
    if o.crf < 20 or o.k4 or any(re.match(r'(-c|-q|-o|--(composition|format|resolution|quality|crf|video-bitrate|output|strict|strict-all|batch|hdr))(=|$)', x) for x in o.extra):
        return ''
    lienzo = lienzo_ancho(o.proyecto)
    if not lienzo:
        return ''
    html, sobra = lienzo
    ancho, corte, mp4 = (os.path.join(tmp, n) for n in ('ancho.mp4', 'corte.mp4', 'r.mp4'))
    copia = f'.prueba-{os.getpid()}.html'  # junto al original, para que encuentre sus archivos
    try:
        with open(os.path.join(o.proyecto, copia), 'w', encoding='utf-8', newline='') as f:
            f.write(html)
        hyperframes(o.proyecto, ancho, '-c', copia, '--format', 'mp4', '--quality', 'high', '--crf', str(o.crf), *([] if any(x.split('=')[0] in ('-w', '--workers') for x in o.extra) else ['--workers', '2']), *o.extra, formato=o.formato)
    finally:
        if os.path.exists(os.path.join(o.proyecto, copia)):
            os.remove(os.path.join(o.proyecto, copia))
    nivel = '' if o.audio or o.sin_nivelar else a_nivel(ancho)
    # El recorte solo cambia la medida anotada en el video, sin recomprimir. El segundo paso deja esa medida también en el archivo.
    subprocess.run(['ffmpeg', '-v', 'error', '-i', ancho, *(['-i', o.audio] if o.audio else []), '-map', '0:v:0', '-map', '1:a:0' if o.audio else '0:a:0?', '-c:v', 'copy',
                    *(['-bsf:v', f'h264_metadata=crop_right={sobra}'] if sobra else []), *(['-af', nivel, '-c:a', 'aac', '-b:a', '320k'] if nivel else ['-c:a', 'copy']), corte], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-i', corte, '-c', 'copy', '-movflags', '+faststart', mp4], check=True)
    return mp4


def procesos(o):
    """Opción para sacar el final con un solo proceso cuando así va más rápido; [] si lo decide HyperFrames.

    Su captura rápida (unas tres veces más) solo funciona con uno. Al sacar MP4 él mismo lo baja a uno; al sacar MOV, no."""
    return [] if o.k4 or any(x.split('=')[0] in ('-w', '--workers') for x in o.extra) or usa(o.proyecto, SIN_RAPIDA) else ['--workers', '1']


def exacto(o, tmp):
    """MOV sin pérdida y luego a MP4: lo más fiel, para los finales."""
    mov, mp4 = os.path.join(tmp, 'r.mov'), os.path.join(tmp, 'r.mp4')
    k4 = preset_4k(o.proyecto) if o.k4 else ''
    hyperframes(o.proyecto, mov, '--format', 'mov', *procesos(o), *o.extra, *(['--resolution', k4] if k4 else []), formato=o.formato)
    agrandar = 'scale=iw*2:ih*2:flags=lanczos+accurate_rnd+full_chroma_int,' if o.k4 and not k4 else ''
    nivel = '' if o.audio or o.sin_nivelar else a_nivel(mov)
    color = agrandar + 'scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709'
    subprocess.run(['ffmpeg', '-v', 'error', '-i', mov, *(['-i', o.audio] if o.audio else []), '-map', '0:v:0', '-map', '1:a:0' if o.audio else '0:a:0?',
                    '-vf', color, '-c:v', 'libx264', '-preset', 'medium', '-crf', str(o.crf), '-colorspace', 'bt709', '-color_range', 'tv',
                    *(['-af', nivel] if nivel else []), *(['-c:a', 'copy'] if o.audio else ['-c:a', 'aac', '-b:a', '320k']), '-movflags', '+faststart', mp4], check=True)
    return mp4


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('proyecto'); a.add_argument('-o', '--salida', required=True)
    a.add_argument('--crf', type=int, default=18); a.add_argument('--audio', help='toma el audio de este archivo en vez del render')
    a.add_argument('extra', nargs='*', help='opciones para hyperframes render, después de --')
    a.add_argument('--4k', dest='k4', action='store_true'); a.add_argument('--ligero', action='store_true')
    a.add_argument('--sin-nivelar', action='store_true', help='deja el volumen como viene del proyecto')
    o = a.parse_args()
    if os.path.exists(o.salida):
        sys.exit('Ya existe ' + o.salida + ': usa otro nombre (_v2, _v3…).')
    if not (os.path.isfile(o.proyecto) if o.ligero else os.path.isfile(os.path.join(o.proyecto, 'index.html'))):
        sys.exit(('No encuentro el video ' if o.ligero else 'No encuentro index.html en ') + o.proyecto)
    os.makedirs(os.path.dirname(os.path.abspath(o.salida)), exist_ok=True)
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(o.salida)), prefix='.render-') as tmp:
        if o.ligero:
            mp4 = os.path.join(tmp, 'r.mp4')
            subprocess.run(['ffmpeg', '-v', 'error', '-i', o.proyecto, '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '5M', '-bufsize', '10M',
                            '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4], check=True)
            os.rename(mp4, o.salida)
            return print('Listo:', o.salida, f'({os.path.getsize(o.proyecto) / 1e6:.1f} MB -> {os.path.getsize(o.salida) / 1e6:.1f} MB)')
        freno = usa(o.proyecto, SIN_RAPIDA)
        if freno:
            print(f'Aviso: «{" ".join(freno[0].split())[:60]}» ({freno[1]}) apaga la captura rápida de HyperFrames y el final puede tardar el triple. Si no cambia nada en la imagen, quítalo.', flush=True)
        o.formato = 'png'
        if o.crf >= 20 and not o.k4:
            o.proyecto, o.formato = espejo(o.proyecto, tmp)
        mp4 = rapido(o, tmp) or exacto(o, tmp)
        if franja_negra(mp4):
            sys.exit('El video salió con franja negra a la derecha. No se guardó.')
        os.rename(mp4, o.salida)
    print('Listo:', o.salida)


if __name__ == '__main__':
    main()
