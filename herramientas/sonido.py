"""Sonido de un proyecto de HyperFrames: la música deja sitio a la voz, cada efecto cae en su cuadro y se revisa el resultado.

  python herramientas/sonido.py mejorar <proyecto> [--video prueba.mp4] [--musica suave|normal|fuerte]
  python herramientas/sonido.py revisar <proyecto | video.mp4> [--video final.mp4]
  python herramientas/sonido.py version <proyecto> <final.mp4> -o <salida.mp4> [--sin musica]
  python herramientas/sonido.py crear "a soft airy whoosh" -o <archivo.wav> [--tomas 4] [--segundos 0.5]

mejorar  Cambia index.html (el anterior queda en borradores/sonido/). Con --video, un render de prueba completo, lleva cada efecto
         al cuadro donde se mueve la imagen. Se puede repetir. data-sonido="fijo" en un efecto o en la música lo deja como está;
         "suave" o "fuerte" en un efecto cambian su nivel.
revisar  No cambia nada. Si el video está en salida/, guarda el informe y el panel lo muestra.
version  La imagen de un video ya hecho con el sonido que tiene ahora el proyecto, completo o --sin musica, efectos o voz.
         Tarda segundos porque no vuelve a renderizar.
crear    Efectos nuevos con Earshot, si está instalado: la petición va en inglés y varias tomas evitan que uno se repita.
         Los que se guardan dentro de una marca quedan anotados en su LICENCIAS.md.

Cada pista es voz, música o efecto según data-audio-group="voz|musica|efectos"; si falta, según su nombre.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, time, zlib
from functools import lru_cache

import numpy as np

from render_mp4 import LUFS, RAIZ, a_nivel, medir

SR = 48000
PASO = SR // 10  # la voz y la música se miran por décimas de segundo
PAPELES = ('voz', 'musica', 'efectos')
fallo = sys.exit

# Entre cuántos dB puede sonar cada efecto: así van en los videos ya aprobados de este estudio. Dentro de esos márgenes se respeta lo
# que puso el autor; solo se corrige lo que se sale. Una broma (un frenazo de disco) sí puede cortar la voz un instante.
CON_VOZ = dict(golpe=(-5, 3), broma=(-6, 3), barrido=(-9, 0), subida=(-5, 3), clic=(-17, -9), otro=(-16, -2))  # respecto a la voz
SIN_VOZ = dict(golpe=(5, 15), broma=(5, 15), barrido=(0, 12), subida=(0, 12), clic=(-10, 5), otro=(-10, 12))  # respecto a la música de ese momento
SUBE = 6  # dB que como mucho se sube un efecto: si el autor lo dejó muy bajo, puede ser una capa de fondo
SINCRONIA = (-.045, .075)  # antes o después de esto ya se nota que el sonido y la imagen no van juntos
SE_OYE = -6  # dB de un efecto frente a todo lo demás, en su mejor banda; por debajo se pierde en un celular
CLARIDAD = dict(suave=.94, normal=.88, fuerte=.80)  # lo que debe entenderse la voz en su peor 10 %; menos de .75 es voz tapada
TIPOS = dict(golpe=r'impact|golpe|boom|thud|hit|drum|tambor', broma=r'scratch|silbato|whistle|rebobin|rewind|risa|laugh|aplau|applau|grillo|cricket|boing', subida=r'riser|subida|swell', barrido=r'whoosh|swoosh|swish|swipe|barrido|pasa',
             clic=r'cli[ck]|tick|tap|toc|typing|tecl|key|pop')
EFECTO = '|'.join([*TIPOS.values(), r'\b(sfx|fx|efecto)|ping|ding|chime|campan|notif|shine|brillo|sparkle|glitch|shutter|c[aá]mara|foto|papel'])
MUSICA = r'm[uú]sica?|\b(bgm|bed|score|pista|beat|loop|theme)\b|canci[oó]n'


def corta(ruta):
    """La ruta desde la carpeta del estudio, si está dentro."""
    ruta = os.path.abspath(ruta)
    dentro = os.path.normcase(ruta).startswith(os.path.normcase(RAIZ + os.sep))
    return (ruta[len(RAIZ) + 1:] if dentro else ruta).replace(os.sep, '/')


# ---------- leer y escribir el proyecto ----------
def atributo(tag, nombre):
    m = re.search(r'\s%s\s*=\s*(?:"([^"]*)"|\'([^\']*)\')' % re.escape(nombre), tag, re.I)
    return (m[1] if m[1] is not None else m[2]).replace('&quot;', '"').replace('&amp;', '&') if m else ''


def poner(tag, nombre, valor):
    tag = re.sub(r'\s%s\s*=\s*(?:"[^"]*"|\'[^\']*\')' % re.escape(nombre), '', tag, flags=re.I)
    valor = str(valor).replace('&', '&amp;').replace('"', '&quot;')
    return re.sub(r'\s*(/?)>$', lambda m: f' {nombre}="{valor}"{m[1]}>', tag)


def numero(tag, nombre, si_falta=0.0):
    v = atributo(tag, nombre)
    try:
        return float(v) if v else si_falta
    except ValueError:
        fallo(f'{nombre}="{v}" en “{atributo(tag, "id")}”: escríbelo en segundos para poder trabajar el sonido.')


def papel(tag):
    grupo = atributo(tag, 'data-audio-group').lower()
    for k, e in (('voz', r'^(voz|voice|vo\b|narr|locuc)'), ('musica', r'^mus'), ('efectos', r'^(efe|sfx|fx)')):
        if re.search(e, grupo):
            return k
    i = atributo(tag, 'id').lower()
    n = re.sub(r'[^a-záéíóúñ]+', ' ', i + ' ' + os.path.basename(atributo(tag, 'src')).lower())
    if re.match(r'x\d', i) or re.search(EFECTO, n):
        return 'efectos'
    return 'musica' if re.search(MUSICA, n) else 'voz'


def leer(proyecto):
    f = os.path.join(proyecto, 'index.html')
    if not os.path.isfile(f):
        fallo(f'No encuentro {f}.')
    html = open(f, encoding='utf-8', newline='').read()
    visible = re.sub(r'<!--.*?-->', lambda m: ' ' * len(m[0]), html, flags=re.S)  # los comentarios no cuentan, pero ocupan su sitio
    raiz = re.search(r'<[a-z][^>]*\sdata-composition-id[^>]*>', visible, re.I)
    if not raiz or not atributo(raiz[0], 'data-duration'):
        fallo(f'{f} no dice cuánto dura (data-duration en la raíz).')
    clips = []
    for m in re.finditer(r'<(?:audio|video)\b(?:"[^"]*"|\'[^\']*\'|[^>"\'])*>', visible, re.I):
        t = m[0]
        if atributo(t, 'src') and (t[1:6].lower() == 'audio' or atributo(t, 'data-has-audio') == 'true'):
            if not os.path.isfile(os.path.join(proyecto, atributo(t, 'src'))):
                fallo(f'Falta el archivo de sonido {atributo(t, "src")}.')
            clips.append(dict(pos=m.span(), tag=t, papel=papel(t), src=atributo(t, 'src'), ini=numero(t, 'data-start'), desde=numero(t, 'data-media-start'),
                              dur=numero(t, 'data-duration', 1e4), vol=numero(t, 'data-volume', 1.0)))
    avisos = []
    if re.search(r'\bvolume\s*:', visible):
        avisos.append('hay un volumen movido con GSAP y aquí no se mide: pásalo a data-automation')
    for sub in re.findall(r'data-composition-src\s*=\s*["\']([^"\']+)', visible):
        if os.path.isfile(os.path.join(proyecto, sub)) and '<audio' in open(os.path.join(proyecto, sub), encoding='utf-8').read():
            avisos.append(f'{sub} lleva sonido dentro y aquí no se mide: ponlo en index.html')
    return dict(html=html, avisos=avisos, dur=float(atributo(raiz[0], 'data-duration')), clips=clips, buses=re.findall(r'<hf-audio-group\b(?:"[^"]*"|\'[^\']*\'|[^>"\'])*>', visible, re.I))


def escribir(proyecto, p, cambios):
    """cambios: {número de clip: {atributo: valor}}. Devuelve dónde quedó la copia del index.html anterior."""
    base = os.path.join(RAIZ, 'borradores', 'sonido')
    os.makedirs(base, exist_ok=True)
    copia = os.path.join(base, f'{os.path.basename(os.path.abspath(proyecto))}_{time.strftime("%Y%m%d-%H%M%S")}.html')
    html = p['html']
    with open(copia, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    for i in sorted(cambios, key=lambda i: -p['clips'][i]['pos'][0]):
        a, b = p['clips'][i]['pos']
        tag = html[a:b]
        for k, v in cambios[i].items():
            tag = poner(tag, k, v)
        html = html[:a] + tag + html[b:]
    with open(os.path.join(proyecto, 'index.html'), 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    return copia


# ---------- sacar el sonido tal como suena en el video ----------
@lru_cache(None)
def decodificar(archivo, desde=0, dur=None):
    """Estéreo a 48 kHz. Un archivo mono va igual en los dos lados, como en HyperFrames; FFmpeg le quitaría 3 dB."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-ss', str(desde), *(['-t', str(dur)] if dur else []), '-i', archivo, '-map', '0:a:0', '-map_metadata', '-1', '-ar', str(SR), '-c:a', 'pcm_f32le', '-f', 'wav', '-'], capture_output=True)
    if r.returncode:
        fallo(f'No pude leer el sonido de {archivo}.')
    canales, i = int.from_bytes(r.stdout[22:24], 'little'), r.stdout.index(b'data') + 8
    x = np.frombuffer(r.stdout, np.float32, (len(r.stdout) - i) // 4 // canales * canales, i).reshape(-1, canales)
    return np.repeat(x, 2, 1) if canales == 1 else x[:, :2]


def guardar(archivo, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'pcm_s24le', archivo], input=x.astype(np.float32).tobytes(), check=True)


def linea_volumen(c):
    """(segundos del clip, volumen) de su automatización; sin ella, su volumen fijo."""
    lineas = json.loads(atributo(c['tag'], 'data-automation') or '{"lanes":[]}')['lanes']
    q = next((x['points'] for x in lineas if x['target'] == 'volume'), None) or [{'t': 0, 'v': c['vol']}]
    return [x['t'] for x in q], [x['v'] for x in q]


def mezclar(proyecto, p, papeles):
    """El sonido de esos papeles tal como sale en el video."""
    clips = [c for c in p['clips'] if c['papel'] in papeles]
    buses = {atributo(t, 'id') for t in p['buses']}
    if any(re.search(r'data-(fx-chain|playback-rate)=|"rate"|&quot;rate&quot;', c['tag']) or atributo(c['tag'], 'data-audio-group') in buses for c in clips):
        return con_hyperframes(proyecto, p, clips)
    y = np.zeros((int(p['dur'] * SR), 2), np.float32)
    for c in clips:
        a = round(c['ini'] * SR)
        x = decodificar(os.path.join(proyecto, c['src']), c['desde'], c['dur'])[:max(0, len(y) - a)]
        y[a:a + len(x)] += (x * np.interp(np.arange(len(x)) / SR, *linea_volumen(c))[:, None]).astype(np.float32)
    return y


def con_hyperframes(proyecto, p, clips):
    """Si hay cadenas de efectos o buses, los calcula el propio HyperFrames: renderiza una copia sin imagen."""
    n = int(p['dur'] * SR)
    tmp = tempfile.mkdtemp(prefix='hf-sonido-')
    try:
        for src in {c['src'] for c in clips}:
            b = os.path.join(tmp, src)
            os.makedirs(os.path.dirname(b), exist_ok=True)
            shutil.copy2(os.path.join(proyecto, src), b)
        cuerpo = ''.join('<audio' + re.sub(r'\s*/?>$', '', c['tag'][6:]) + '></audio>' for c in clips) + ''.join(re.sub(r'\s*/?>$', '', t) + '></hf-audio-group>' for t in p['buses'])
        with open(os.path.join(tmp, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(f'<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000"><div id="root" data-composition-id="main" data-start="0" data-duration="{p["dur"]}" '
                    f'data-width="64" data-height="64">{cuerpo}</div><script>window.__timelines=window.__timelines||{{}};const q={{duration:()=>{p["dur"]},totalDuration:()=>{p["dur"]},'
                    'time:()=>0,seek(){return q},pause(){return q},play(){return q},paused:()=>true,getChildren:()=>[],kill(){}};window.__timelines.main=q</script></body></html>')
        sal = os.path.join(tmp, 's.mov')
        r = subprocess.run(['npx.cmd' if os.name == 'nt' else 'npx', 'hyperframes', 'render', tmp, '--format', 'mov', '--fps', '1', '--workers', '1', '--quality', 'draft', '-o', sal],
                           capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=RAIZ)
        if r.returncode or not os.path.isfile(sal):
            fallo('HyperFrames no pudo sacar el sonido:\n' + re.sub(r'\x1b\[[0-9;?]*[a-zA-Z]', '', r.stdout + r.stderr)[-900:])
        x = decodificar(sal)[:n]
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return np.pad(x, ((0, n - len(x)), (0, 0)))


# ---------- medir ----------
@lru_cache(8)
def oido(N):
    """Ponderación K de la norma EBU R128, en frecuencia: quita graves y realza agudos, como el oído."""
    z = np.exp(-2j * np.pi * np.arange(N // 2 + 1) / N)
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]
    b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
    return np.polyval(b1[::-1], z) * np.polyval(b2[::-1], z) / np.polyval(a1[::-1], z) / np.polyval(a2[::-1], z)


def nivel(x, seg):
    """Volumen percibido (LUFS) de cada ventana de `seg` segundos, cada centésima."""
    n, N = int(seg * SR), (len(x) // PASO + 2) * PASO
    e = sum(np.fft.irfft(np.fft.rfft(canal.astype(np.float64), N) * oido(N), N)[:len(x)] ** 2 for canal in x.T)
    e = np.concatenate([[0], np.cumsum(e)])
    i = np.arange(0, max(1, len(x) - n + 1), SR // 100)
    return -.691 + 10 * np.log10(np.maximum(e[np.minimum(i + n, len(x))] - e[i], 0) / n + 1e-12)


def volumen(x):
    """LUFS de todo el sonido, sin contar los silencios (EBU R128)."""
    media = lambda q: 10 * np.log10((10 ** (q / 10)).mean())
    b = nivel(x, .4)[::10]
    b = b[b > -70]
    return media(b[b > media(b) - 10]) if len(b) else -99.0


BANDAS = {250: .0617, 500: .1671, 1000: .2373, 2000: .2648, 4000: .2142, 8000: .0549}  # peso de cada octava para entender el habla


def bandas(x):
    """Energía por octava y décima de segundo."""
    n, w = len(x) // PASO, np.hanning(2 * PASO).astype(np.float32)
    m = np.lib.stride_tricks.sliding_window_view(np.pad(x.mean(1), (PASO // 2, PASO)), 2 * PASO)[::PASO][:n]
    f = np.fft.rfftfreq(2 * PASO, 1 / SR)
    r = np.empty((len(BANDAS), n))
    for a in range(0, n, 600):  # por minutos, para que un video largo no llene la memoria
        X = np.abs(np.fft.rfft(m[a:a + 600] * w)) ** 2
        for k, b in enumerate(BANDAS):
            r[k, a:a + 600] = X[:, (f >= b / 2 ** .5) & (f < b * 2 ** .5)].sum(1)
    return r / (PASO * (w ** 2).sum()) + 1e-12


def habla(V):
    e = 10 * np.log10(V.sum(0))
    return e > max(np.percentile(e, 95) - 25, -60)


def narrado(V):
    """Si la voz lleva el video, y no solo un trozo del principio."""
    return habla(V).mean() > .3


def claridad(V, R):
    """De 0 a 1, cuánto se entiende la voz V sobre R en cada décima hablada. La voz se promedia en tres segundos: un final de
    palabra suave no cuenta como voz tapada."""
    h = habla(V)
    local = lambda x: np.convolve(x, np.ones(31), 'same')
    v = np.array([local(b * h) for b in V]) / np.maximum(local(h * 1.), 1) + 1e-12
    aud = np.clip((10 * np.log10(v / R) + 15) / 30, 0, 1)
    return np.nonzero(h)[0] / 10, (np.array(list(BANDAS.values()))[:, None] * aud).sum(0)[h]


def tramos(t, malo, minimo=.3):
    """Junta décimas seguidas, o casi, en tramos [inicio, fin]."""
    out = []
    for x in t[malo]:
        if out and x - out[-1][1] <= .25:
            out[-1][1] = x + .1
        else:
            out.append([x, x + .1])
    return [(round(float(a), 1), round(float(b), 1)) for a, b in out if b - a >= minimo - 1e-6]


def tipo(src):
    return next((k for k, e in TIPOS.items() if re.search(e, os.path.basename(src).lower())), 'otro')


def medir_efecto(x):
    """(segundo del golpe, LUFS de su momento más fuerte, segundos que suena fuerte)."""
    n = nivel(x, .02)
    i = int(np.argmax(n >= n.max() - 3))
    while i + 1 < len(n) and n[i + 1] > n[i]:
        i += 1
    return i / 100 + .01, float(nivel(x, .05).max()), (n > n.max() - 12).sum() / 100


def movimiento(video):
    """(segundo, cuánto cambia la imagen de 0 a 255) en cada cuadro."""
    fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout.strip().strip(',')
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', video, '-vf', 'scale=96:96', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True)
    if r.returncode or not fps:
        fallo(f'No pude leer la imagen de {video}.')
    f = np.frombuffer(r.stdout, np.uint8).reshape(-1, 96 * 96).astype(np.float32)
    a, b = (fps + '/1').split('/')[:2]
    return (np.arange(len(f) - 1) + 1) * float(b) / float(a), np.abs(np.diff(f, axis=0)).mean(1)


def misma_version(video, p):
    """El sonido del proyecto solo encaja con un video completo de esa misma versión."""
    if not os.path.isfile(video):
        fallo(f'No encuentro {video}.')
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout or 0)
    if abs(dur - p['dur']) > .2:
        fallo(f'El video dura {dur:.1f} s y el proyecto {p["dur"]:.1f} s: hace falta uno completo de esta misma versión.')


def evento(t, mov, cerca=.35):
    """El segundo del movimiento de la imagen que va con un golpe en t: uno claro que ya coincida o, si no, el mayor de alrededor."""
    T, m = mov
    claro = np.r_[False, (m[1:-1] >= m[:-2]) & (m[1:-1] > m[2:]), False] & (m > max(4, 5 * np.median(m)))
    i = np.nonzero(claro & (t - T >= SINCRONIA[0]) & (t - T <= SINCRONIA[1]))[0]
    if not len(i):
        # Cuanto más lejos, más grande debe ser el movimiento: un sonido bien puesto no se va con cualquier cosa que se mueva cerca.
        i = np.nonzero(claro & (np.abs(T - t) < np.minimum(.08 + m / 100, cerca)))[0]
    return float(T[i[np.argmax(m[i] * (1 - np.abs(T[i] - t) / .7))]]) if len(i) else None


# ---------- mejorar ----------
def simplificar(t, y, error=.4):
    """Índices que bastan para dibujar la línea: se quitan los que la recta entre sus vecinos ya explica."""
    quedan, pila = {0, len(t) - 1}, [(0, len(t) - 1)]
    while pila:
        a, b = pila.pop()
        d = np.abs(y[a:b + 1] - np.interp(t[a:b + 1], [t[a], t[b]], [y[a], y[b]]))
        i = a + int(d.argmax())
        if d[i - a] > error:
            quedan.add(i)
            pila += [(a, i), (i, b)]
    return sorted(quedan)


def abrir_paso(V, M, musica, ref, gusto):
    """Lo más presente que pueda sonar la música sin estorbar a la voz, y más en las pausas. Devuelve la ganancia (dB por décima de
    segundo) y cuántos dB queda bajo la voz."""
    n = V.shape[1]
    ocupado = np.convolve(habla(V), np.ones(7), 'same') > 0  # tres décimas de margen antes y después de cada palabra
    sola = np.zeros(n, bool)
    pausas = np.flatnonzero(np.diff(np.r_[False, ~ocupado, False]))
    for a, b in pausas.reshape(-1, 2):
        if b - a < 9 and a > 0 and b < n:  # una pausa corta no da tiempo a subir y bajar sin que se note
            ocupado[a:b] = True
        sola[a:b] = b - a >= 40  # cuatro segundos sin nadie hablando: ahí manda la música y se respeta su volumen
    L = nivel(np.pad(musica, ((SR * 3 // 2, SR * 3 // 2), (0, 0))), 3)[::10][:n]
    L = np.pad(L, (0, n - len(L)), 'edge')
    medio = np.median(L[L > L.max() - 20])
    L = .5 * np.maximum(L, medio - 10) + .5 * medio  # empareja las partes fuertes y suaves sin aplanar la canción
    suave = np.hanning(7) / np.hanning(7).sum()
    for d in range(-11, -20, -1):
        g = ref + np.where(ocupado, d, d + 7) - L
        g = np.clip(np.where(sola, np.clip(0, g, ref + 3 - L), g), -24, 12)
        g = np.convolve(np.pad(g, 3, 'edge'), suave, 'valid')
        if np.percentile(claridad(V, M * 10 ** (g / 10))[1], 10) >= CLARIDAD[gusto]:
            break
    return g, -d


def huella(texto):
    return f'{zlib.crc32(texto.encode()):08x}'


def del_autor(c):
    """Si el volumen de este clip lo escribió esta herramienta, vuelve al que había puesto el autor: así repetir da lo mismo."""
    volumen_en = 'data-automation' if c['papel'] == 'musica' else 'data-volume'
    marca, _, antes = atributo(c['tag'], 'data-sonido-antes').partition(' ')
    if marca and marca == huella(atributo(c['tag'], volumen_en)):
        c['tag'] = poner(c['tag'], volumen_en, antes)
        c['vol'] = numero(c['tag'], 'data-volume', 1.0)


def automatizar(c, g, final):
    """El volumen que ya tenía el clip (con sus silencios y su final) multiplicado por la ganancia g."""
    a = json.loads(atributo(c['tag'], 'data-automation') or '{"version":1,"lanes":[]}')
    ta, va = linea_volumen(c)
    fin = min(c['dur'], final - c['ini'])
    t = np.unique(np.round(np.r_[[x for x in ta if x <= fin], np.arange(0, fin, .1), fin], 3))
    v = np.minimum(np.interp(t, ta, va) * 10 ** (np.interp(t + c['ini'], np.arange(len(g)) / 10 + .05, g) / 20), 1)
    i = simplificar(t, 20 * np.log10(np.maximum(v, 1e-3)))
    puntos = [{'t': round(float(t[k]), 3), 'v': round(float(v[k]), 3)} for k in i]
    return json.dumps({'version': 1, 'lanes': [x for x in a['lanes'] if x['target'] != 'volume'] + [{'target': 'volume', 'points': puntos}]}, separators=(',', ':'))


def en_su_sitio(x, ini, n):
    """Las bandas de un efecto que empieza en `ini`, dentro de un video de n décimas."""
    a, d = int(ini * 10), int(ini * SR) % PASO
    B = bandas(np.pad(x, ((d, 2 * PASO - (d + len(x)) % PASO), (0, 0))))[:, :n - a]
    return np.pad(B, ((0, 0), (a, n - a - B.shape[1])), constant_values=1e-12)


def destaca(E, resto, t):
    """dB que sobresale un golpe en t en su mejor banda. Un celular apenas da graves: se mira de 500 Hz para arriba."""
    i = slice(max(0, int(t * 10) - 1), int(t * 10) + 2)
    return 10 * np.log10((E[1:, i] / resto[1:, i]).max()) if i.start < E.shape[1] else 0


def sin_tapar(V, M, E, tope=.77):
    """Cuánto hay que bajar un efecto para que no tape la voz. Pide algo más que el informe, para no quedar justo en el límite."""
    t, solo = claridad(V, M)
    for baja in .8 ** np.arange(9):
        if not tramos(t, (claridad(V, M + E * baja ** 2)[1] < tope) & (solo >= tope)):
            break
    return baja


def repetidos(clips):
    """{efecto: clips} de los que suenan tres veces o más con menos de tres sonidos distintos: a máquina."""
    familias = {}
    for c in clips:
        if tipo(c['src']) != 'clic':  # los clics sí se repiten iguales: son la misma tecla
            familias.setdefault(re.sub(r'([-_](toma)?\d+)?\.\w+$', '', os.path.basename(c['src'])), []).append(c)
    return {f: l for f, l in familias.items() if len(l) >= 3 and len({c['src'] for c in l}) < 3}


def variar(proyecto, clips, todos):
    """Cada repetición sale un poco más grave o más aguda. Cambia solo `clips`; devuelve cuántas cambió."""
    nuevas, puede = 0, {id(c) for c in clips}
    for iguales in repetidos(todos).values():
        veces = {}
        for c in iguales:
            src = c['src']
            n = veces[src] = veces.get(src, -1) + 1
            r = (1, .93, 1.07, .96)[n % 4]
            if r != 1 and id(c) in puede and not re.search(r'-toma\d\.wav$', src):
                destino = f'{os.path.splitext(src)[0]}-toma{n % 4 + 1}.wav'
                if not os.path.exists(os.path.join(proyecto, destino)):
                    subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(proyecto, src), '-af', f'aresample={SR},asetrate={SR * r:.0f},aresample={SR}', os.path.join(proyecto, destino)], check=True)
                c.update(src=destino, desde=round(c['desde'] / r, 3), dur=round(c['dur'] / r, 3))
                nuevas += 1
    return nuevas


def mejorar(o):
    p = leer(o.proyecto)
    if not p['clips']:
        fallo('Este proyecto no tiene sonido.')
    if o.video:
        misma_version(o.video, p)
    fijo = lambda c: atributo(c['tag'], 'data-sonido') == 'fijo'
    for c in p['clips']:
        if not fijo(c):
            del_autor(c)
    st = {k: mezclar(o.proyecto, p, (k,)) for k in PAPELES}
    hay = {k: volumen(st[k]) > -60 for k in PAPELES}
    ref = volumen(st['voz' if hay['voz'] else 'musica']) if hay['voz'] or hay['musica'] else LUFS - 6
    cambios, notas, fondo = {}, [], st['musica']

    V, M = bandas(st['voz']), bandas(fondo)
    if hay['voz'] and hay['musica']:
        antes = claridad(V, M)[1].mean() * 100
        g, bajo = abrir_paso(V, M, fondo, ref, o.musica)
        for i, c in enumerate(p['clips']):
            if c['papel'] == 'musica' and not fijo(c):
                era, nuevo = atributo(c['tag'], 'data-automation'), automatizar(c, g, p['dur'])
                cambios[i] = {'data-automation': nuevo, 'data-sonido-antes': f'{huella(nuevo)} {era}'}
                c['tag'] = poner(c['tag'], 'data-automation', nuevo)
        fondo = mezclar(o.proyecto, p, ('musica',))
        M = bandas(fondo)
        ahora = claridad(V, M)[1].mean() * 100
        notas.append(f'La música queda {bajo} dB bajo la voz y sube 7 en las pausas. La voz se entiende {ahora:.0f} de 100 (antes {antes:.0f}{", con la música más baja" if antes > ahora + .5 else ""}).')

    efectos = [c for c in p['clips'] if c['papel'] == 'efectos' and c['vol'] > 0 and not fijo(c) and not atributo(c['tag'], 'data-automation')]
    tomas = variar(o.proyecto, efectos, [c for c in p['clips'] if c['papel'] == 'efectos'])
    mov = movimiento(o.video) if o.video else None
    base = nivel(fondo, .05) if hay['musica'] else None
    puestos = bandas(mezclar(o.proyecto, dict(p, clips=[c for c in p['clips'] if not any(c is q for q in efectos)]), ('efectos',)))  # los que no se tocan
    movidos, corregidos, medidas = [], 0, []
    for c in efectos:
        x = decodificar(os.path.join(o.proyecto, c['src']), c['desde'], c['dur'])
        golpe, fuerza, largo = medir_efecto(x)
        t = c['ini'] + golpe
        e = evento(t, mov) if mov and largo < .5 else None  # un sonido largo (una moneda que rueda) acompaña, no golpea
        if e is not None and not SINCRONIA[0] <= t - e <= SINCRONIA[1]:
            movidos.append((abs(t - e), os.path.basename(c['src']), t))
            c['ini'] = round(c['ini'] + e - t, 3)
            if c['ini'] < 0:
                c['desde'], c['dur'], c['ini'] = round(c['desde'] - c['ini'], 3), round(c['dur'] + c['ini'], 3), 0.0
        medidas.append((c, x, c['ini'] + golpe, fuerza, largo, fuerza + 20 * np.log10(c['vol'])))

    locucion, hablan = narrado(V), np.convolve(habla(V), np.ones(31), 'same') > 0  # hasta segundo y medio de cada palabra
    # Sin voz ni música, la vara es el nivel que el propio autor dio al conjunto de sus efectos.
    propio = np.median([autor - np.mean(SIN_VOZ[tipo(c['src'])]) for c, *_, autor in medidas]) if medidas else 0
    for c, x, T, fuerza, largo, autor in medidas:
        if hay['musica'] and not (locucion and hablan[min(int(T * 10), len(hablan) - 1)]):
            suelo, (de, a), techo = max(float(np.median(base[int(max(T - 1, 0) * 100):int(T * 100) + 5])), ref - 20), SIN_VOZ[tipo(c['src'])], 0
        elif locucion:
            suelo, (de, a), techo = ref, CON_VOZ[tipo(c['src'])], ref + 4
        else:
            suelo, (de, a), techo = propio, SIN_VOZ[tipo(c['src'])], 0
        gusto = dict(suave=-4, fuerte=4).get(atributo(c['tag'], 'data-sonido'), 0)
        sale = autor + gusto if largo > 2 else min(max(autor, suelo + gusto + de), suelo + gusto + a)  # un ambiente largo se deja como está
        E = en_su_sitio(x, c['ini'], V.shape[1])
        falta = SE_OYE + 1 - destaca(E * 10 ** ((sale - fuerza) / 10), V + M, T)
        if 0 < falta <= SUBE:  # se perdería en un celular; si ni así se oyera, subirlo solo molestaría a quien usa audífonos
            sale += falta
        antes, c['vol'] = c['vol'], min(10 ** ((min(sale, autor + gusto + SUBE, techo) - fuerza) / 20), 1)
        if hay['voz'] and tipo(c['src']) != 'broma':
            c['vol'] *= sin_tapar(V, M + puestos, E * c['vol'] ** 2)
        puestos = puestos + E * c['vol'] ** 2  # el siguiente cuenta con este: dos a la vez también pueden tapar la voz
        corregidos += abs(20 * np.log10(c['vol'] / max(antes, 1e-3))) > 1
        i, nuevo = next(k for k, q in enumerate(p['clips']) if q is c), f'{c["vol"]:.3f}'
        cambios[i] = {'src': c['src'], 'data-start': f'{c["ini"]:.3f}', 'data-duration': f'{c["dur"]:.3f}', 'data-volume': nuevo, 'data-sonido-antes': f'{huella(nuevo)} {antes:g}'}
        if c['desde']:
            cambios[i]['data-media-start'] = f'{c["desde"]:.3f}'
    if corregidos:
        notas.append(f'Efectos que sonaban demasiado fuerte o demasiado bajo: {corregidos} de {len(efectos)}.')
    if movidos:
        d, n, t = max(movidos)
        notas.append(f'Efectos llevados al cuadro donde se mueve la imagen: {len(movidos)} (el peor, {n} en {t:.1f} s, iba {d * 1000:.0f} ms fuera).')
    if tomas:
        notas.append(f'Repeticiones que ahora suenan un poco distintas: {tomas}.')
    copia = escribir(o.proyecto, p, cambios)
    print('\n'.join('- ' + n for n in notas) or 'No había nada que mejorar.')
    print('Copia de antes:', corta(copia))
    revisar(argparse.Namespace(entrada=o.proyecto, video=None, sincronia=mov))


# ---------- revisar ----------
def informe(proyecto, video, mov):
    """Lista de puntos: texto es para el usuario (sale en el panel) y consejo, para quien arregla el proyecto."""
    puntos = []
    punto = lambda nombre, bien, texto, consejo='': puntos.append(dict(nombre=nombre, bien=bool(bien), texto=texto, consejo='' if bien else consejo))
    seg = lambda l: ', '.join(f'{a:g}-{b:g} s' for a, b in l[:4]) + (f' y {len(l) - 4} más' if len(l) > 4 else '')
    st = None
    if proyecto:
        p = leer(proyecto)
        st = {k: mezclar(proyecto, p, (k,)) for k in PAPELES}
    if video:
        m = medir(video)
        if not m or m[0] < -60:
            punto('Volumen', True, 'el video no lleva sonido')
            return puntos
        punto('Volumen', abs(m[0] - LUFS) <= 1.2, f'{m[0]:.1f} LUFS; lo normal en redes es {LUFS:.0f}', 'sácalo con render_mp4.py o sonido.py version, que lo ajustan')
        punto('Pico', m[1] <= -.7, f'{m[1]:.1f} dB, ' + ('sin distorsión' if m[1] <= -.7 else 'puede sonar raspado; el tope es -1'), 'sácalo con render_mp4.py o sonido.py version, que lo ajustan')
        x = decodificar(video)
    else:
        x = sum(st.values())
        if volumen(x) < -60:
            punto('Volumen', True, 'el proyecto no lleva sonido')
            return puntos
    if st:
        V, M, E = (bandas(st[k]) for k in PAPELES)
        con = {k: volumen(st[k]) > -60 for k in PAPELES}
        locucion = narrado(V)
        if con['voz']:
            t, c = claridad(V, M + E)
            malos = tramos(t, c < .75)
            culpa = 'los efectos la tapan' if claridad(V, E)[1].min() < claridad(V, M)[1].min() else 'la música la tapa'
            punto('Voz', not malos, f'se entiende {c.mean() * 100:.0f} de 100' + (f'; {culpa} en {seg(malos)}' if malos else ''), 'corre sonido.py mejorar; si ya lo hiciste, quita o mueve el efecto de ese momento')
        ef = [c for c in p['clips'] if c['papel'] == 'efectos']
        if ef and con['efectos']:
            # Sin voz, los efectos son la banda sonora y pueden ir muy seguidos.
            por10, barridos = len(ef) / p['dur'] * 10, [c for c in ef if tipo(c['src']) == 'barrido']
            pegas = [f'lo normal cuando alguien habla son unos {p["dur"] / 2:.0f}'] if locucion and por10 > 8 else []
            if locucion and len(barridos) > max(3, p['dur'] / 12):
                pegas.append(f'{len(barridos)} son barridos y tantos cansan')
            punto('Efectos', not pegas, '; '.join([f'{len(ef)} en {p["dur"]:.0f} s', *pegas]), 'deja los de los movimientos grandes: la mayoría de los cortes va mejor sin sonido')
            rep = [f'{f} ({len(l)} veces)' for f, l in repetidos(ef).items()]
            punto('Variedad', not rep, 'se repite igual ' + ', '.join(rep) if rep else 'ningún efecto se repite de más', 'corre sonido.py mejorar, que hace variaciones; si sigue igual, cambia uno por otro parecido')
            mudos, tarde = [], []
            for c in ef:
                golpe, _, largo = medir_efecto(decodificar(os.path.join(proyecto, c['src']), c['desde'], c['dur']))
                T = c['ini'] + golpe
                if destaca(E, V + M, T) < SE_OYE:
                    mudos.append(f'{os.path.basename(c["src"])} en {T:.1f} s')
                e = evento(T, mov) if mov and largo < .5 else None
                if e is not None and not SINCRONIA[0] - .01 <= T - e <= SINCRONIA[1] + .01:
                    tarde.append(f'{os.path.basename(c["src"])} en {T:.1f} s ({"antes" if T < e else "después"}, {abs(T - e) * 1000:.0f} ms)')
            punto('Se oyen en un celular', not mudos, 'todos los efectos' if not mudos else f'casi no se oye {", ".join(mudos[:4])}{" y otros" if len(mudos) > 4 else ""}', 'ponle data-sonido="fuerte", muévelo a una pausa o usa otro menos grave')
            if mov:
                punto('Efectos con la imagen', not tarde, 'todos caen en su cuadro' if not tarde else 'llega a destiempo ' + ', '.join(tarde[:4]), 'corre sonido.py mejorar con --video')
    mono = volumen(np.repeat(x.mean(1, keepdims=True), 2, 1)) - volumen(x)
    punto('En una sola bocina', mono > -3, 'suena completo' if mono > -3 else f'pierde {-mono:.0f} dB en un celular', 'algún archivo tiene un lado del estéreo invertido: cámbialo')
    fin = nivel(x[-SR // 20:], .05)[0] - volumen(x)
    punto('Final', fin < -20, 'termina limpio' if fin < -20 else 'se corta de golpe', 'bájalo en el último medio segundo, salvo que el video sea un bucle')
    return puntos


def revisar(o):
    es_video = os.path.isfile(o.entrada)
    video = o.entrada if es_video else o.video
    if video and not es_video:
        misma_version(video, leer(o.entrada))
    mov = getattr(o, 'sincronia', None) or (movimiento(o.video) if o.video and not es_video else None)
    puntos = informe(None if es_video else o.entrada, video, mov)
    for q in puntos:
        print(f'  {"bien   " if q["bien"] else "REVISAR"}  {q["nombre"]}: {q["texto"]}' + (f' → {q["consejo"]}' if q['consejo'] else ''))
    for t in [] if es_video else leer(o.entrada)['avisos']:
        print('  OJO      ' + t)
    r = corta(video).split('/') if video else []
    if len(r) > 2 and r[0] == 'salida':
        f = os.path.join(RAIZ, 'salida', r[1], 'sonido', r[-1] + '.json')
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, 'w', encoding='utf-8') as h:
            json.dump(dict(fecha=time.strftime('%Y-%m-%dT%H:%M'), puntos=[{k: q[k] for k in ('nombre', 'bien', 'texto')} for q in puntos]), h, ensure_ascii=False, indent=1)
        print('Informe para el panel:', corta(f))


# ---------- otra mezcla y efectos nuevos ----------
def version(o):
    if os.path.exists(o.salida):
        fallo('Ya existe ' + o.salida + ': usa otro nombre (_v2, _v3…).')
    p = leer(o.proyecto)
    misma_version(o.video, p)
    x = mezclar(o.proyecto, p, [k for k in PAPELES if k not in o.sin])
    os.makedirs(os.path.dirname(os.path.abspath(o.salida)), exist_ok=True)
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(o.salida)), prefix='.sonido-') as tmp:
        wav, mp4 = os.path.join(tmp, 's.wav'), os.path.join(tmp, 's.mp4')
        guardar(wav, x)
        f = a_nivel(wav)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', o.video, '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', *(['-af', f] if f else []), '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', mp4], check=True)
        os.rename(mp4, o.salida)
    print('Listo:', o.salida)


def anotar_licencia(archivos, peticion):
    """Lo creado dentro de una marca queda en su LICENCIAS.md, junto a la música."""
    r, titulo, tabla = corta(archivos[0]).split('/'), '## Efectos creados con Earshot', '|---|---|---|\n'
    if r[0] != 'marcas':
        return
    f = os.path.join(RAIZ, 'marcas', r[1], 'musica', 'LICENCIAS.md')
    t = open(f, encoding='utf-8').read() if os.path.isfile(f) else '# Música y efectos: origen y licencia\n'
    if titulo not in t:
        t = t.rstrip('\n') + f'\n\n{titulo}\n\nHechos en esta computadora a partir de grabaciones de dominio público (CC0): uso comercial libre, sin mencionar a nadie.\n\n| Archivo | Petición | Fecha |\n{tabla}'
    i = t.index(tabla, t.index(titulo)) + len(tabla)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    with open(f, 'w', encoding='utf-8', newline='\n') as h:
        h.write(t[:i] + ''.join(f'| `{os.path.basename(a)}` | {peticion.replace("|", "/")} | {time.strftime("%Y-%m-%d")} |\n' for a in archivos) + t[i:])
    print('Licencia anotada en', corta(f))


def crear(o):
    exe = os.path.join(RAIZ, '.earshot', *(('Scripts', 'earshot.exe') if os.name == 'nt' else ('bin', 'earshot')))
    if not os.path.exists(exe):
        fallo('Earshot no está instalado. Es opcional (unos 400 MB): se instala con  node instalador/preparar.mjs --efectos')
    base, ext = os.path.splitext(os.path.abspath(o.salida))
    hechos = [base + ext] if o.tomas == 1 else [f'{base}_{n + 1}{ext}' for n in range(o.tomas)]
    if any(map(os.path.exists, hechos)):
        fallo('Ya existe ' + o.salida + ': usa otro nombre.')
    os.makedirs(os.path.dirname(base), exist_ok=True)
    r = subprocess.run([exe, 'make', o.peticion, '-o', base + ext, '--n', str(o.tomas), '--json', *(['--dur', str(o.segundos)] if o.segundos else [])],
                       capture_output=True, text=True, encoding='utf-8', errors='replace', env=dict(os.environ, PYTHONUTF8='1'))
    if r.returncode:
        fallo('Earshot no pudo crearlo:\n' + (r.stderr or r.stdout)[-600:])
    d = json.loads(r.stdout[r.stdout.index('{'):])
    for t in d['takes']:
        print(f'{corta(os.path.join(os.path.dirname(base), os.path.basename(t["file"])))}  {t["dur_s"]:.2f} s  {", ".join(w["msg"] for w in t["checks"]["warnings"]) or "limpio"}')
    print(f'Diseño: {d["sound"]}. Parecidos: {", ".join(d["also"])}.' + (f' No entendió: {", ".join(d["unknown"])}.' if d['unknown'] else ''))
    print('Licencia: creado con Earshot a partir de grabaciones de dominio público (CC0); uso comercial libre, sin mencionar a nadie.')
    anotar_licencia(hechos, o.peticion)


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest='orden', required=True)
    x = s.add_parser('mejorar'); x.set_defaults(f=mejorar); x.add_argument('proyecto'); x.add_argument('--video'); x.add_argument('--musica', choices=CLARIDAD, default='normal')
    x = s.add_parser('revisar'); x.set_defaults(f=revisar); x.add_argument('entrada'); x.add_argument('--video')
    x = s.add_parser('version'); x.set_defaults(f=version); x.add_argument('proyecto'); x.add_argument('video'); x.add_argument('--sin', nargs='+', choices=PAPELES, default=[]); x.add_argument('-o', '--salida', required=True)
    x = s.add_parser('crear'); x.set_defaults(f=crear); x.add_argument('peticion'); x.add_argument('-o', '--salida', required=True); x.add_argument('--tomas', type=int, default=1); x.add_argument('--segundos', type=float)
    o = a.parse_args()
    o.f(o)


if __name__ == '__main__':
    main()
