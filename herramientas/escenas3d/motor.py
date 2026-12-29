"""Lo que corre dentro de Blender: arma la escena y calcula los cuadros. No lo ejecutes a mano; usa herramientas/blender.py."""
import json
import os
import runpy
import sys
import time

sys.dont_write_bytecode = True
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import Kit


def avisa(*x):
    print('::', *x, flush=True)


def aparato(escena, solo_procesador=False):
    """Usa la tarjeta gráfica si Blender puede; si no, el procesador. Devuelve (tipo, nombre)."""
    p = bpy.context.preferences.addons['cycles'].preferences
    for tipo in () if solo_procesador else ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try:
            p.compute_device_type = tipo
            p.refresh_devices()
        except (TypeError, AttributeError):
            continue
        mios = [d for d in p.devices if d.type == tipo]
        if mios:
            for d in p.devices:
                d.use = d.type == tipo
            escena.cycles.device = 'GPU'
            return tipo, mios[0].name
    escena.cycles.device = 'CPU'
    return 'CPU', next((d.name for d in p.devices if d.type == 'CPU'), 'procesador')


def ajusta(e, o):
    r, c = e.render, e.cycles
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y, r.resolution_percentage = o['ancho'], o['alto'], o['escala']
    r.fps, e.frame_start, e.frame_end = o['fps'], 0, o['cuadros'] - 1
    r.use_persistent_data, r.use_motion_blur, r.motion_blur_shutter = True, o['estela'] > 0, max(.01, o['estela'])
    r.film_transparent = o['transparente']
    r.image_settings.file_format, r.image_settings.color_depth = 'PNG', '8'
    r.image_settings.color_mode, r.image_settings.compression = 'RGBA' if o['transparente'] else 'RGB', 15
    r.dither_intensity = 1.0  # sin esto, los degradados oscuros salen a franjas
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold, c.adaptive_min_samples = o['muestras'], True, o['ruido'], min(16, o['muestras'])
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 18, 3, 8, 18, 24
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_direct, c.sample_clamp_indirect, c.blur_glossy = 0, 6, .3
    c.use_animated_seed = True
    tipo, nombre = aparato(e, o['procesador'])
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.denoising_use_gpu = tipo != 'CPU'
    v = e.view_settings
    if o['color'] == 'exacto':
        v.view_transform = 'Standard'
    else:
        v.view_transform = 'AgX'
        for m in ('AgX - Medium High Contrast', 'Medium High Contrast'):
            try:
                v.look = m
                break
            except TypeError:
                continue
    return tipo, nombre


def main():
    o = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    e = bpy.context.scene
    if o.get('revisar'):
        e.render.engine = 'CYCLES'
        return avisa('APARATO', *aparato(e))
    datos = runpy.run_path(o['escena'], run_name='escena')
    if not callable(datos.get('escena')):
        raise SystemExit('La escena necesita una función: def escena(k): …')
    k = Kit(o['ancho'], o['alto'], o['fps'], o['duracion'], os.path.dirname(o['escena']), o['raiz'])
    datos['escena'](k)
    if not k.planos:
        raise SystemExit('Falta la cámara: añade al menos un k.plano(0, DURACION, de=(…), a=(…)).')
    tipo, nombre = ajusta(e, o)
    if o['transparente']:
        for x in [x for x in e.objects if x.name.startswith('piso')]:
            x.is_shadow_catcher = True  # el piso desaparece y solo queda la sombra
    faltan = [f for f in o['pedidos'] if not os.path.exists(os.path.join(o['salida'], f'{f:05d}.png'))]
    avisa('EMPIEZA', len(faltan), len(o['pedidos']), tipo, nombre)
    inicio, t0, hechos = time.time(), None, 0
    for f in faltan:
        if o['minutos'] and hechos and time.time() - inicio > o['minutos'] * 60:
            return avisa('PAUSA', len(faltan) - hechos)
        e.camera = next((c for a, b, c, _ in k.planos if a <= f < b), k.planos[-1][2])
        e.frame_set(f)
        parcial = os.path.join(o['salida'], 'parcial.png')
        e.render.filepath = parcial
        bpy.ops.render.render(write_still=True)
        os.replace(parcial, os.path.join(o['salida'], f'{f:05d}.png'))
        hechos += 1
        t0 = t0 or time.time()  # el primero carga la escena y tarda más: no cuenta para el cálculo
        ritmo = (time.time() - t0) / (hechos - 1) if hechos > 1 else 0
        avisa('CUADRO', hechos, len(faltan), round(ritmo, 2), round(ritmo * (len(faltan) - hechos)))
    if o.get('guardar'):
        bpy.ops.wm.save_as_mainfile(filepath=o['guardar'], compress=True)
    avisa('LISTO', hechos)


main()
