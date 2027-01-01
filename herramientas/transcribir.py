"""Transcribe una voz en español, con el segundo en que empieza y termina cada palabra, y la compara con su guion.

Uso:  python herramientas/transcribir.py <audio o video> -o <salida.json> [--guion texto.txt] [--modelo medium]
  python herramientas/transcribir.py voz.wav -o proyectos/mi-video/transcript.json        lista de palabras, como la de HyperFrames
  python herramientas/transcribir.py voz.wav -o voz.palabras.json --guion voz.txt         además dice en qué difiere del guion

Con --guion el JSON lleva `duracion`, `texto`, `coinciden`, `diferencias` y `palabras`. Una diferencia puede ser un error de quien
transcribe (nombres propios, plurales, números) y no de la voz: compruébala en ese segundo antes de repetir nada.
Usa el modelo más preciso que ya esté en la computadora. Si no hay ninguno, descarga "small" (unos 480 MB, una sola vez), salvo con
--sin-descargar, que termina con código 3.
"""
import argparse, difflib, json, os, re, sys, time, unicodedata

MODELOS = 'medium', 'small'
HILOS = max(2, min(8, (os.cpu_count() or 4) // 2))


def carga(pedido, descargar):
    from faster_whisper import WhisperModel
    for nombre in [pedido] if pedido else MODELOS:
        try:
            return nombre, WhisperModel(nombre, device='cpu', compute_type='int8', cpu_threads=HILOS, local_files_only=True)
        except Exception:  # cada versión avisa distinto de que no está descargado
            continue
    if not descargar:
        print('No hay ningún modelo descargado.', file=sys.stderr)
        sys.exit(3)
    nombre = pedido or 'small'
    print(f'Descargo el modelo {nombre} (una sola vez)…', flush=True)
    return nombre, WhisperModel(nombre, device='cpu', compute_type='int8', cpu_threads=HILOS)


def lisas(texto):
    """Las palabras de un texto sin tildes, signos ni acotaciones como <short pause>, para poder compararlas."""
    t = unicodedata.normalize('NFD', re.sub(r'<[^<>]*>', ' ', texto).lower())
    return re.findall(r'[a-z0-9ñ]+', re.sub(r'[\u0300-\u0302\u0304-\u036f]', '', t).replace('n\u0303', 'ñ'))


def compara(guion, palabras):
    """(cuántas palabras del guion se oyen, sus diferencias con el segundo en que ocurren)."""
    g = lisas(guion)
    o = [(x, p['start']) for p in palabras for x in lisas(p['text'])]
    oye = [x for x, _ in o]
    iguales, distintas = 0, []
    for que, a, b, c, d in difflib.SequenceMatcher(None, g, oye, autojunk=False).get_opcodes():
        if que == 'equal' or ''.join(g[a:b]) == ''.join(oye[c:d]):  # “café luna” y “cafeluna” son lo mismo
            iguales += b - a
        else:
            distintas.append({'segundo': o[min(c, len(o) - 1)][1] if o else 0, 'guion': ' '.join(g[a:b]), 'se_oye': ' '.join(oye[c:d])})
    return f'{iguales} de {len(g)}', distintas


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('archivo'); a.add_argument('-o', '--salida', required=True)
    a.add_argument('--guion', help='archivo de texto con lo que debería decir'); a.add_argument('--modelo')
    a.add_argument('--sin-descargar', action='store_true')
    o = a.parse_args()
    if not os.path.isfile(o.archivo):
        sys.exit('No encuentro ' + o.archivo)
    if o.modelo and o.modelo.endswith('.en'):
        sys.exit('Los modelos .en solo entienden inglés.')
    inicio = time.time()
    nombre, modelo = carga(o.modelo, not o.sin_descargar)
    trozos, datos = modelo.transcribe(o.archivo, language='es', word_timestamps=True, vad_filter=True, beam_size=5, condition_on_previous_text=False)
    palabras = [{'text': w.word.strip(), 'start': round(float(w.start), 2), 'end': round(float(w.end), 2)} for t in trozos for w in t.words or [] if w.word.strip()]
    if not palabras:
        sys.exit('No se oye a nadie hablar en ' + o.archivo)
    salida = palabras
    if o.guion:
        coinciden, distintas = compara(open(o.guion, encoding='utf-8').read(), palabras)
        salida = {'duracion': round(datos.duration, 2), 'texto': ' '.join(p['text'] for p in palabras), 'coinciden': coinciden, 'diferencias': distintas, 'palabras': palabras}
    os.makedirs(os.path.dirname(os.path.abspath(o.salida)), exist_ok=True)
    # Una palabra por renglón: se puede leer por partes.
    texto = json.dumps(salida, ensure_ascii=False, indent=1)
    texto = re.sub(r'\{\s*"text": ("(?:[^"\\]|\\.)*"),\s*"start": ([\d.]+),\s*"end": ([\d.]+)\s*\}', r'{"text": \1, "start": \2, "end": \3}', texto)
    with open(o.salida + '.tmp', 'w', encoding='utf-8', newline='\n') as f:
        f.write(texto + '\n')
    os.replace(o.salida + '.tmp', o.salida)
    print(f'Listo: {o.salida} · {len(palabras)} palabras en {datos.duration:.1f} s · modelo {nombre} · tardó {time.time() - inicio:.0f} s')
    if o.guion:
        print(f'Coinciden con el guion: {coinciden}.' + (' Revisa: ' + '; '.join(f"{d['segundo']:.1f} s «{d['guion'] or '—'}» → «{d['se_oye'] or '—'}»" for d in distintas[:12]) if distintas else ''))


if __name__ == '__main__':
    main()
