"""Render de HyperFrames a MP4 sin la franja negra del borde derecho.

FFmpeg 8.1 pierde las últimas 8 columnas al convertir color cuando el ancho no es múltiplo de 16 (1080 lo es de 8),
y HyperFrames usa esa conversión en dos sitios: al sacar MP4 y al extraer en JPG los fotogramas de los videos que lleva
dentro. Aquí se extraen en PNG y se renderiza a MOV, que no pasan por ahí, y luego se comprime.

Uso:  python herramientas/render_mp4.py <proyecto> -o <salida.mp4> [--crf 18] [--audio otro.mp4] [-- opciones de render]
  prueba: --crf 23     final: --crf 12
  en 4K:  --4k --crf 16   (textos y gráficos ganan detalle; una grabación o clip de menos resolución solo se agranda)
  ligero: python herramientas/render_mp4.py <final.mp4> --ligero -o <salida.mp4>   (misma medida, menos peso)
Nunca sobrescribe la salida. Termina con error si el resultado tiene franja.
"""
import argparse, os, re, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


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


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('proyecto'); a.add_argument('-o', '--salida', required=True)
    a.add_argument('--crf', type=int, default=18); a.add_argument('--audio', help='toma el audio de este archivo en vez del render')
    a.add_argument('extra', nargs='*', help='opciones para hyperframes render, después de --')
    a.add_argument('--4k', dest='k4', action='store_true'); a.add_argument('--ligero', action='store_true')
    o = a.parse_args()
    if os.path.exists(o.salida):
        sys.exit('Ya existe ' + o.salida + ': usa otro nombre (_v2, _v3…).')
    os.makedirs(os.path.dirname(os.path.abspath(o.salida)), exist_ok=True)
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(o.salida)), prefix='.render-') as tmp:
        mov, mp4 = os.path.join(tmp, 'r.mov'), os.path.join(tmp, 'r.mp4')
        if o.ligero:
            subprocess.run(['ffmpeg', '-v', 'error', '-i', o.proyecto, '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '5M', '-bufsize', '10M',
                            '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4], check=True)
            os.rename(mp4, o.salida)
            return print('Listo:', o.salida, f'({os.path.getsize(o.proyecto) / 1e6:.1f} MB -> {os.path.getsize(o.salida) / 1e6:.1f} MB)')
        k4 = preset_4k(o.proyecto) if o.k4 else ''
        if k4:
            o.extra += ['--resolution', k4]
        subprocess.run(['npx.cmd' if os.name == 'nt' else 'npx', 'hyperframes', 'render', os.path.abspath(o.proyecto), '--format', 'mov', '--video-frame-format', 'png', '-o', mov, *o.extra], check=True, cwd=RAIZ)
        agrandar = 'scale=iw*2:ih*2:flags=lanczos+accurate_rnd+full_chroma_int,' if o.k4 and not k4 else ''
        color = agrandar + 'scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p'
        subprocess.run(['ffmpeg', '-v', 'error', '-i', mov, *(['-i', o.audio] if o.audio else []), '-map', '0:v:0', '-map', '1:a:0' if o.audio else '0:a:0?',
                        '-vf', color, '-c:v', 'libx264', '-preset', 'medium', '-crf', str(o.crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
                        *(['-c:a', 'copy'] if o.audio else ['-c:a', 'aac', '-b:a', '320k']), '-movflags', '+faststart', mp4], check=True)
        if franja_negra(mp4):
            sys.exit('El video salió con franja negra a la derecha. No se guardó.')
        os.rename(mp4, o.salida)
    print('Listo:', o.salida)


if __name__ == '__main__':
    main()
