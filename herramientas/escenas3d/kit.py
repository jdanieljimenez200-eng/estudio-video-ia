"""Formas, materiales, luces y cámara para armar escenas 3D en Blender 5.2 o posterior. Lo usa herramientas/blender.py.

Medidas: 1 unidad = 10 cm, así que un frasco mide cerca de 1. X va a la derecha, Y hacia el fondo y Z hacia arriba.
El piso está en Z = 0 y la cámara mira desde Y negativo. Tiempos en segundos, giros en grados, colores en hexadecimal.
"""
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

CURVAS = {
    'lineal': lambda u: u,
    'suave': lambda u: u * u * u * (u * (6 * u - 15) + 10),
    'entra': lambda u: u ** 3,
    'sale': lambda u: 1 - (1 - u) ** 4,
    'resorte': lambda u: 1 - math.exp(-6 * u) * math.cos(7 * u) if u < 1 else 1,
}


def color(c, brillo=1.0):
    """Color hexadecimal a los valores lineales que usa Blender."""
    if isinstance(c, str):
        c = [int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        c = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return (c[0] * brillo, c[1] * brillo, c[2] * brillo, 1.0)


class _Nodos:
    """Arma un material en una línea por nodo: n('Tipo', Entrada=valor_o_salida_de_otro_nodo, propiedad_=valor)."""

    def __init__(self, arbol):
        self.arbol = arbol
        arbol.nodes.clear()

    def __call__(self, tipo, *orden, **v):
        n = self.arbol.nodes.new('ShaderNode' + tipo)
        for k, x in list(v.items()):
            if k.endswith('_'):
                setattr(n, k[:-1], v.pop(k))
        for donde, x in [*enumerate(orden), *((k.replace('_', ' '), x) for k, x in v.items())]:
            if x is None:
                continue
            e = n.inputs[donde]
            if isinstance(x, bpy.types.Node):
                x = next(s for s in x.outputs if s.enabled)
            if isinstance(x, bpy.types.NodeSocket):
                self.arbol.links.new(x, e)
            else:
                e.default_value = x
        return n

    def cuenta(self, op, *x):
        return self('Math', *x, operation_=op)


class Kit:
    def __init__(self, ancho, alto, fps, duracion, carpeta, raiz):
        self.ancho, self.alto, self.fps, self.duracion = ancho, alto, fps, duracion
        self.carpeta, self.raiz = carpeta, raiz
        self.cuadros = max(1, round(duracion * fps))
        self.escena = bpy.context.scene
        self.planos = []
        self._softbox = {}
        bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
        self.fondo()

    # ───────────────────────── interno ─────────────────────────
    def _ruta(self, r):
        for base in (self.carpeta, self.raiz):
            p = os.path.join(base, r)
            if os.path.exists(p):
                return os.path.abspath(p)
        raise SystemExit(f'No encuentro el archivo {r}. Escribe la ruta desde la carpeta de la escena o desde la del estudio.')

    def _material(self, nombre):
        m = bpy.data.materials.new(nombre)
        return m, _Nodos(m.node_tree)

    def _objeto(self, nombre, malla, material=None, pos=(0, 0, 0), giro=(0, 0, 0)):
        o = bpy.data.objects.new(nombre, malla)
        self.escena.collection.objects.link(o)
        o.location = pos
        o.rotation_euler = [math.radians(a) for a in giro]
        for m in (material if isinstance(material, (list, tuple)) else [material] if material else []):
            malla.materials.append(m)
        return o

    def _suave(self, o, angulo=40):
        """Sombreado liso que respeta las caras planas y las aristas vivas."""
        for p in o.data.polygons:
            p.use_smooth = True
        o.data.set_sharp_from_angle(angle=math.radians(angulo))
        w = o.modifiers.new('normales', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
        return o

    @staticmethod
    def _seccion(ancho, fondo, radio, n=20):
        """Rectángulo de esquinas redondas visto desde arriba, en sentido contrario al reloj."""
        radio = max(1e-4, min(radio, ancho / 2, fondo / 2))
        p = []
        for cx, cy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
            for i in range(n + 1):
                a = math.radians(a0 + 90 * i / n)
                p.append((cx * (ancho / 2 - radio) + radio * math.cos(a), cy * (fondo / 2 - radio) + radio * math.sin(a)))
        return p

    @staticmethod
    def _anillos(bm, anillos, cerrar=(True, True)):
        """Une secciones con el mismo número de puntos. Devuelve las caras de cada tramo."""
        filas = [[bm.verts.new((x, y, z)) for x, y in pts] for pts, z in anillos]
        tramos = []
        for a, b in zip(filas, filas[1:]):
            n = len(a)
            tramos.append([bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)])
        if cerrar[0]:
            bm.faces.new(filas[0][::-1])
        if cerrar[1]:
            bm.faces.new(filas[-1])
        return tramos, filas

    def _bloque(self, ancho, fondo, alto, radio, canto, z0=0.0, cortes=(), n=20, m=10):
        """Secciones de un bloque de esquinas y cantos redondos, desde z0, con anillos extra en las alturas pedidas."""
        canto = max(1e-4, min(canto, alto / 2, ancho / 2 - 1e-3, fondo / 2 - 1e-3))
        nivel = [(canto * (1 - math.sin(a)), z0 + canto * (1 - math.cos(a))) for a in (math.pi / 2 * i / m for i in range(m + 1))]
        arriba = [(d, 2 * z0 + alto - z) for d, z in reversed(nivel)]
        medio = [(0.0, z) for z in sorted(cortes) if nivel[-1][1] + 1e-5 < z < arriba[0][1] - 1e-5]
        return [(self._seccion(ancho - 2 * d, fondo - 2 * d, radio - d, n), z) for d, z in [*nivel, *medio, *arriba]]

    # ───────────────────────── fondo y luces ─────────────────────────
    def fondo(self, tono='#000000', ambiente=0.0):
        """Color detrás de todo. `ambiente` (0 a 1) deja que ese color también ilumine la escena."""
        w = self.escena.world or bpy.data.worlds.new('fondo')
        self.escena.world = w
        n = _Nodos(w.node_tree)
        ve = n('LightPath').outputs['Is Camera Ray']
        n('OutputWorld', Surface=n('MixShader', ve, n('Background', Color=color(tono), Strength=ambiente), n('Background', Color=color(tono))))

    def resplandor(self, tono='#F3C843', fuerza=.12, pos=(0, 6, 1.3), tamano=8):
        """Halo suave detrás del producto, para separarlo del fondo."""
        o = self.panel(pos, (pos[0], pos[1] - 1, pos[2]), tamano, tamano, fuerza, tono, borde=1, camara=True)
        o.visible_diffuse = False
        return o

    def piso(self, tono='#050505', rugosidad=.16, alcance=7, reflejo=.5):
        """Piso liso que se pierde en el fondo a partir de `alcance`. Menos rugosidad = más espejo."""
        m, n = self._material('piso')
        dist = n('VectorMath', n('TexCoord').outputs['Object'], operation_='LENGTH').outputs['Value']
        fuera = n('MapRange', Value=dist, From_Min=alcance * .35, From_Max=alcance, interpolation_type_='SMOOTHSTEP')
        cuerpo = n('BsdfPrincipled', Base_Color=color(tono), Roughness=rugosidad, Specular_IOR_Level=reflejo)
        n('OutputMaterial', Surface=n('MixShader', fuera.outputs[0], cuerpo, n('BsdfTransparent')))
        malla = bpy.data.meshes.new('piso')
        r = alcance * 1.1
        malla.from_pydata([(-r, -r, 0), (r, -r, 0), (r, r, 0), (-r, r, 0)], [], [(0, 1, 2, 3)])
        return self._objeto('piso', malla, m)

    def ciclorama(self, tono='#F4F1EA', ancho=16, fondo=4, alto=7, radio=2.0, rugosidad=.7):
        """Fondo de estudio continuo, sin línea de horizonte: el piso sube y se vuelve pared."""
        m = self.mate(tono, rugosidad)
        perfil = [(-9, 0), (fondo - radio, 0)] + [(fondo - radio + radio * math.sin(a), radio - radio * math.cos(a)) for a in (math.pi / 2 * i / 24 for i in range(1, 25))] + [(fondo, alto)]
        malla = bpy.data.meshes.new('ciclorama')
        v = [(x, y, z) for y, z in perfil for x in (-ancho / 2, ancho / 2)]
        malla.from_pydata(v, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(perfil) - 1)])
        return self._suave(self._objeto('ciclorama', malla, m))

    def panel(self, de, hacia=(0, 0, .5), ancho=1, alto=2, fuerza=8, tono='#FFFFFF', borde=.4, camara=False):
        """Caja de luz de estudio en `de` apuntando a `hacia`. Lo que brilla en vidrio y metal es el reflejo de estos paneles:
        muévelos para mover los brillos. `borde` (0 a 1) difumina la orilla. No se ve directamente salvo con camara=True."""
        borde = round(max(.01, min(1, borde)), 2)
        if borde not in self._softbox:
            t = np.abs(np.linspace(-1, 1, 128))
            f = np.clip((1 - t) / borde, 0, 1)
            f = f * f * (3 - 2 * f)
            if borde == 1:  # redondo, para halos
                x, y = np.meshgrid(np.linspace(-1, 1, 128), np.linspace(-1, 1, 128))
                g = np.clip(1 - np.hypot(x, y), 0, 1) ** 2
            else:
                g = np.outer(f, f)
            im = bpy.data.images.new(f'luz {borde}', 128, 128, float_buffer=True, is_data=True)
            im.pixels.foreach_set(np.dstack([g, g, g, np.ones_like(g)]).astype(np.float32).ravel())
            im.pack()
            self._softbox[borde] = im
        m, n = self._material('luz')
        foto = n('TexImage', Vector=n('TexCoord').outputs['UV'], image_=self._softbox[borde], extension_='CLIP')
        # Solo alumbra por delante, como una caja de luz de verdad.
        f = n.cuenta('MULTIPLY', n.cuenta('SUBTRACT', 1.0, n('NewGeometry').outputs['Backfacing']), n.cuenta('MULTIPLY', foto.outputs['Color'], fuerza))
        n('OutputMaterial', Surface=n('AddShader', n('Emission', Color=color(tono), Strength=f), n('BsdfTransparent')))
        malla = bpy.data.meshes.new('panel')
        x, y = ancho / 2, alto / 2
        malla.from_pydata([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [], [(0, 1, 2, 3)])
        malla.uv_layers.new(name='UV').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
        o = self._objeto('panel', malla, m, de)
        self.apunta(o, hacia, frente='Z')
        o.visible_camera, o.visible_shadow = camara, False
        return o

    def luces(self, tipo='joya', fuerza=1.0, tono='#FFFFFF', centro=(0, 0, .6)):
        """Juegos de luz listos. `joya`: orillas brillantes para vidrio y metal sobre negro. `suave`: pareja, para fondos claros.
        `contraluz`: solo silueta. Devuelve la lista de paneles por si quieres moverlos. Para un destello que cruza: `barrido`."""
        c = Vector(centro)
        juego = {
            'joya': [((-2.6, .9, .6), .7, 3.4, 9), ((2.6, .9, .6), .7, 3.4, 9), ((0, .4, 3.4), 2.6, 1.6, 7), ((0, -8.5, .3), 7, 4.4, 1.1, .9)],
            'suave': [((-2.6, -2.8, 2.6), 3.2, 3.2, 5), ((3.2, -1.4, 1.2), 1.6, 3, 2.4), ((0, .5, 4.2), 4, 4, 3.6)],
            'contraluz': [((-2.2, 2.2, .8), .5, 3.4, 22), ((2.2, 2.2, .8), .5, 3.4, 22), ((0, 1.6, 3.2), 2.4, .6, 10)],
        }[tipo]
        return [self.panel(c + Vector(p), c, a, h, f * fuerza, tono, *borde) for p, a, h, f, *borde in juego]

    def barrido(self, desde, hasta, ancho=.45, fuerza=4, inclina=16, frente=-.18, tono='#FFFFFF', fondo=5, reves=False):
        """Un destello que cruza de lado a lado las caras planas del producto entre dos segundos. Ponlo después de los `plano`:
        se calcula para lo que ve la cámara en cada momento. Entra y sale poco a poco, salvo donde coincide con un corte.
        `frente` es la Y de la cara donde se refleja."""
        p = self.panel((0, -9, 1), (0, 0, 1), ancho, 14, fuerza, tono, borde=.9)
        luz = next(n for n in p.data.materials[0].node_tree.nodes if n.type == 'EMISSION').inputs['Color']
        f0, f1 = round(desde * self.fps), round(hasta * self.fps)
        cortes = {0, self.cuadros, *(x for a, b, *_ in self.planos for x in (a, b))}
        orilla = 1 + max(1, round((f1 - f0) * .3))
        for f in range(-1, self.cuadros + 1):
            fuera = not f0 <= f < f1
            p.hide_render = fuera
            p.keyframe_insert('hide_render', frame=f)
            g = max(f0, min(f1 - 1, f))
            # Encendido de golpe, todo lo que alumbra (un relieve, una placa) daría un salto de un cuadro a otro.
            s = min(1, 1 if f0 in cortes else (g - f0 + 1) / orilla, 1 if f1 in cortes else (f1 - g) / orilla)
            luz.default_value = [c * s * s * (3 - 2 * s) for c in color(tono)[:3]] + [1]
            luz.keyframe_insert('default_value', frame=f)
            pose = next((q[g] for a, b, _, q in self.planos if a <= g < b), None)
            if pose is None:
                continue
            c, giro, abre = pose
            u = 1.25 * (2 * (g - f0) / max(1, f1 - 1 - f0) - 1) * (-1 if reves else 1)
            mira, lado = giro @ Vector((0, 0, -1)), giro @ Vector((1, 0, 0))
            # Un espejo plano muestra la luz como si estuviera detrás de él: se busca ese punto y se refleja hacia delante.
            largo = (frente + fondo - c.y) / max(.05, mira.y)
            v = c + mira * largo + lado * (u * largo * abre)
            p.location = (v.x, 2 * frente - v.y, v.z)
            p.rotation_euler = (Matrix.Rotation(math.radians(inclina), 3, 'Y') @ Matrix.Rotation(-math.pi / 2, 3, 'X')).to_euler()
            p.keyframe_insert('location', frame=f)
            p.keyframe_insert('rotation_euler', frame=f)
        return p

    def motas(self, cuantas=60, tono='#FFDF79', de=(-1.8, -1.6, .1), hasta=(1.8, 1.8, 2.2), tamano=.006, fuerza=5, deriva=.2):
        """Puntitos de luz que flotan despacio entre dos esquinas. Con `desenfoque` en la cámara se vuelven círculos suaves. Pocos y sutiles."""
        azar, m = np.random.default_rng(7), self.brilla(tono, fuerza)
        capas = []
        for i in range(3):  # tres capas que se mueven distinto dan profundidad
            bm = bmesh.new()
            for p in azar.uniform(de, hasta, (max(1, cuantas // 3), 3)):
                bmesh.ops.create_icosphere(bm, subdivisions=2, radius=tamano * azar.uniform(.5, 1.6), matrix=Matrix.Translation(p))
            malla = bpy.data.meshes.new('motas')
            bm.to_mesh(malla)
            bm.free()
            o = self._objeto('motas', malla, m)
            o.visible_diffuse = o.visible_shadow = False
            rumbo = azar.uniform(-1, 1, 3) * deriva
            self.mueve(o, {0: (0, 0, 0), self.duracion: (rumbo[0], rumbo[1], abs(rumbo[2]) + deriva * .4)}, 'lineal')
            capas.append(o)
        return capas

    # ───────────────────────── materiales ─────────────────────────
    def mate(self, tono='#FFFFFF', rugosidad=.6):
        """Superficie sin brillo: papel, yeso, plástico mate."""
        m, n = self._material('mate')
        n('OutputMaterial', Surface=n('BsdfPrincipled', Base_Color=color(tono), Roughness=rugosidad))
        return m

    def laca(self, tono='#050505', rugosidad=.3):
        """Pintura con barniz, como una tapa negra de piano o un plástico brillante."""
        m, n = self._material('laca')
        n('OutputMaterial', Surface=n('BsdfPrincipled', Base_Color=color(tono), Roughness=rugosidad, Coat_Weight=1.0, Coat_Roughness=.02))
        return m

    def metal(self, tono='#F3C843', rugosidad=.16, cepillado=0.0):
        """Metal pulido. `cepillado` (0 a 1) lo raya en vertical."""
        m, n = self._material('metal')
        normal = None
        if cepillado:
            r = n('TexNoise', Vector=n('VectorMath', n('TexCoord').outputs['Object'], (220, 220, 1.5), operation_='MULTIPLY'), Scale=1.0, Detail=2.0)
            normal = n('Bump', Strength=.12 * cepillado, Distance=.02, Height=r.outputs[0])
        n('OutputMaterial', Surface=n('BsdfPrincipled', Base_Color=color(tono), Metallic=1.0, Roughness=rugosidad, Normal=normal))
        return m

    def marmol(self, tono='#F1EEE8', veta='#8F8A84', escala=1.0, rugosidad=.14):
        """Mármol pulido con vetas. Para pedestales: claro con veta gris, o negro '#0B0B0C' con veta dorada."""
        m, n = self._material('mármol')
        r = n('TexNoise', Vector=n('TexCoord').outputs['Object'], Scale=1.7 * escala, Detail=10.0, Roughness=.62, Distortion=1.6)
        lejos = n.cuenta('ABSOLUTE', n.cuenta('SUBTRACT', r.outputs[0], .5))
        fina = n('MapRange', lejos, 0.0, .035, 1.0, 0.0, interpolation_type_='SMOOTHSTEP')
        nube = n('MapRange', r.outputs[0], .35, .75, 0.0, .25)
        t = n('Mix', data_type_='RGBA')
        n.arbol.links.new(n.cuenta('MAXIMUM', fina.outputs[0], nube.outputs[0]).outputs[0], t.inputs[0])
        t.inputs[6].default_value, t.inputs[7].default_value = color(tono), color(veta)
        n('OutputMaterial', Surface=n('BsdfPrincipled', Base_Color=t.outputs[2], Roughness=rugosidad, Coat_Weight=.5, Coat_Roughness=.03))
        return m

    def brilla(self, tono='#FFFFFF', fuerza=3):
        """Material que emite luz: neón, pantallas, líneas."""
        m, n = self._material('brilla')
        n('OutputMaterial', Surface=n('Emission', Color=color(tono), Strength=fuerza))
        return m

    def vidrio(self, tono='#FFFFFF', densidad=0.0, refraccion=1.5, rugosidad=0.0):
        """Vidrio macizo. El tono se nota más cuanto más grueso es, según `densidad` (0 = transparente del todo)."""
        return self._cristal('vidrio', refraccion, rugosidad, dentro=(tono, densidad))

    def _cristal(self, nombre, refraccion, rugosidad=0.0, dentro=None, fuera=None, atributo=None):
        """Vidrio que se tiñe por el camino que recorre la luz: `dentro` al salir del objeto y `fuera` al entrar en él."""
        m, n = self._material(nombre)
        paso = n('LightPath')

        def tinte(t):
            if not t or not t[1]:
                return None
            absorbe = [-math.log(max(x, 1e-3)) * t[1] for x in color(t[0])[:3]]
            largo = n('VectorMath', absorbe, operation_='SCALE', Scale=n.cuenta('MULTIPLY', paso.outputs['Ray Length'], -1.0))
            s = n('SeparateXYZ', largo)
            return n('CombineColor', *[n.cuenta('EXPONENT', s.outputs[i]) for i in range(3)])
        a, b = tinte(fuera), tinte(dentro)
        geo = n('NewGeometry')
        tono = n('Mix', geo.outputs['Backfacing'], data_type_='RGBA') if a or b else None
        if tono:
            for socket, x in ((tono.inputs[6], a), (tono.inputs[7], b)):
                if x:
                    n.arbol.links.new(x.outputs[0], socket)
                else:
                    socket.default_value = (1, 1, 1, 1)
        ior = n('Attribute', attribute_name_=atributo).outputs['Fac'] if atributo else refraccion
        cristal = n('BsdfGlass', Color=tono.outputs[2] if tono else (1, 1, 1, 1), Roughness=rugosidad, IOR=ior)
        # Deja pasar la luz hacia lo que hay dentro y detrás, en vez de hacer sombra negra.
        libre = n.cuenta('MAXIMUM', paso.outputs['Is Shadow Ray'], paso.outputs['Is Diffuse Ray'])
        claro = [.94, .94, .94, 1] if not dentro else [min(1, .35 + .65 * x) for x in color(dentro[0])[:3]] + [1]
        n('OutputMaterial', Surface=n('MixShader', libre, cristal, n('BsdfTransparent', Color=claro)))
        return m

    def imagen(self, ruta, propia=1.0, rugosidad=.5, metalico=0.0):
        """Material con una foto o textura. `propia` = 1 conserva sus colores; 0 la trata como pintura que recibe la luz."""
        m, n = self._material('imagen')
        t = n('TexImage', image_=bpy.data.images.load(self._ruta(ruta), check_existing=True), interpolation_='Cubic', extension_='EXTEND')
        pintada = n('BsdfPrincipled', Base_Color=t.outputs['Color'], Roughness=rugosidad, Metallic=metalico)
        cara = n('MixShader', propia, pintada, n('Emission', Color=t.outputs['Color']))
        n('OutputMaterial', Surface=n('MixShader', t.outputs['Alpha'], n('BsdfTransparent'), cara))
        return m

    # ───────────────────────── formas ─────────────────────────
    def caja(self, ancho, fondo, alto, material, radio=.05, canto=.02, pos=(0, 0, 0)):
        """Bloque de esquinas (`radio`) y cantos (`canto`) redondeados, apoyado en `pos`."""
        bm = bmesh.new()
        self._anillos(bm, self._bloque(ancho, fondo, alto, radio, canto))
        return self._cierra(bm, 'caja', material, pos)

    def cilindro(self, radio, alto, material, canto=.01, pos=(0, 0, 0)):
        """Cilindro con el canto redondeado, apoyado en `pos`."""
        return self.torno([(0, 0), (radio, 0, canto), (radio, alto, canto), (0, alto)], material, pos=pos)

    def esfera(self, radio, material, pos=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=radio)
        return self._cierra(bm, 'esfera', material, pos)

    def torno(self, perfil, material, pos=(0, 0, 0), lados=128):
        """Pieza redonda como hecha en torno: `perfil` es la silueta de abajo arriba, [(radio, altura), …].
        Un tercer número redondea esa esquina: (radio, altura, redondeo). Sirve para botellas, tapas, anillos y copas."""
        bm = bmesh.new()
        self._gira(bm, self._redondea(perfil), lados)
        return self._cierra(bm, 'torno', material, pos)

    @staticmethod
    def _redondea(perfil, m=8):
        """Cambia cada esquina con redondeo por un arco."""
        p = [(*q, 0)[:3] for q in perfil]
        s = []
        for i, (x, z, r) in enumerate(p):
            if not r or i in (0, len(p) - 1):
                s.append((x, z))
                continue
            c, a, b = Vector((x, z)), Vector(p[i - 1][:2]), Vector(p[i + 1][:2])
            u, v = (a - c).normalized(), (b - c).normalized()
            media = u.angle(v) / 2
            corte = min(r / math.tan(media), (a - c).length * .49, (b - c).length * .49)
            centro = c + (u + v).normalized() * (corte / math.cos(media))
            ini, fin = c + u * corte - centro, c + v * corte - centro
            giro = ini.angle_signed(fin)
            for j in range(m + 1):
                q = centro + Matrix.Rotation(-giro * j / m, 2) @ ini
                s.append((q.x, q.y))
        return s

    @staticmethod
    def _gira(bm, perfil, lados):
        filas = []
        for r, z in perfil:
            filas.append([bm.verts.new((0, 0, z))] if r < 1e-6 else [bm.verts.new((r * math.cos(2 * math.pi * i / lados), r * math.sin(2 * math.pi * i / lados), z)) for i in range(lados)])
        tramos = []
        for a, b in zip(filas, filas[1:]):
            t = []
            for i in range(lados):
                j = (i + 1) % lados
                if len(a) == 1 and len(b) == 1:
                    break
                t.append(bm.faces.new((a[0], b[j], b[i]) if len(a) == 1 else (a[i], a[j], b[0]) if len(b) == 1 else (a[i], a[j], b[j], b[i])))
            tramos.append(t)
        return tramos, filas

    def _cierra(self, bm, nombre, material, pos, angulo=40):
        malla = bpy.data.meshes.new(nombre)
        bm.to_mesh(malla)
        bm.free()
        return self._suave(self._objeto(nombre, malla, material, pos), angulo)

    # ───────────────────────── frascos con líquido ─────────────────────────
    def frasco(self, ancho=.78, fondo=.34, alto=1.0, radio=.07, canto=.03, pared=.06, base=.13, nivel=.86,
               liquido='#F09A14', densidad=2.2, vidrio='#F4F7F6', refraccion=1.5, tubo=True, encendido=1.1, pos=(0, 0, 0)):
        """Frasco rectangular de vidrio grueso con líquido. `nivel` (0 a 1) es cuánto está lleno; 0 lo deja vacío.
        `densidad` oscurece el líquido y `encendido` lo ilumina desde atrás. Devuelve un grupo: muévelo o gíralo y se mueve todo; para
        pegarle una tapa o un logo, pon su `.parent` en ese grupo. Su frente está en y = -fondo / 2 y la boca en z = alto."""
        dentro = (ancho - 2 * pared, fondo - 2 * pared, alto - base - pared)
        z = base + dentro[2] * nivel
        interior = self._bloque(*dentro, max(.01, radio - pared * .4), min(.05, dentro[1] * .3), base, [z] if nivel else [])
        fuera = bmesh.new()
        self._anillos(fuera, self._bloque(ancho, fondo, alto, radio, canto))
        g = self._recipiente(fuera, interior, z if nivel else None, liquido, densidad, vidrio, refraccion, tubo and (alto, z), pos)
        self._tarjeta(g, ancho, fondo, alto, encendido)
        return g

    def botella(self, perfil, pared=.05, base=.1, nivel=.8, liquido='#F09A14', densidad=2.2, vidrio='#F4F7F6', refraccion=1.5, tubo=False, encendido=1.1, pos=(0, 0, 0)):
        """Botella redonda con líquido. `perfil` es la silueta de fuera, de abajo arriba, como en `torno`."""
        fuera = bmesh.new()
        silueta = self._redondea(perfil)
        self._gira(fuera, silueta, 128)
        tope = max(z for _, z in silueta)
        zs, rs = np.array([z for _, z in silueta]), np.array([r for r, _ in silueta])
        orden = np.argsort(zs, kind='stable')
        z = base + (tope - pared - base) * nivel
        alturas = sorted({*np.linspace(base, tope - pared, 90).tolist(), z})
        radio = lambda h: max(.012, float(np.interp(h, zs[orden], rs[orden])) - pared)
        curva = min(.06, radio(base + .06) * .5)
        aro = lambda r, h: ([(r * math.cos(2 * math.pi * i / 96), r * math.sin(2 * math.pi * i / 96)) for i in range(96)], h)
        interior = [aro(max(.004, radio(h) - (curva - math.sqrt(max(0, curva ** 2 - (curva - min(curva, h - base)) ** 2)))), h) for h in alturas]
        g = self._recipiente(fuera, interior, z if nivel else None, liquido, densidad, vidrio, refraccion, tubo and (tope, z), pos)
        self._tarjeta(g, 2 * float(rs.max()), 2 * float(rs.max()), tope, encendido)
        return g

    def _tarjeta(self, grupo, ancho, fondo, alto, fuerza):
        """La tarjeta blanca que los fotógrafos esconden detrás del frasco: solo se ve a través del vidrio."""
        if fuerza:
            p = self.panel((0, fondo / 2 + .1, alto * .5), (0, -5, alto * .5), ancho * .94, alto * .94, fuerza, '#FFE2B0', borde=.7)
            p.visible_glossy = p.visible_diffuse = False
            p.parent = grupo

    def _recipiente(self, fuera, interior, z, liquido, densidad, vidrio, refraccion, tubo, pos):
        """Vidrio, líquido y aire como tres medios que se tocan: así la luz se dobla bien en cada cambio."""
        grupo = self.grupo(pos)
        tinte = (vidrio, 1.5)
        self._cierra(fuera, 'vidrio', self._cristal('vidrio', refraccion, dentro=tinte), (0, 0, 0)).parent = grupo
        agua = 1.36
        bm = bmesh.new()
        filas = self._anillos(bm, interior)[1]
        ior = bm.faces.layers.float.new('ior')
        mojada = lambda f: z is not None and max(v.co.z for v in f.verts) <= z + 1e-5
        for f in bm.faces:
            f[ior] = (agua if mojada(f) else 1.0) / refraccion
            f.material_index = 0 if mojada(f) else 1
        if z is not None:  # superficie del líquido, con el borde un poco subido contra el vidrio
            i = min(range(len(filas)), key=lambda k: abs(filas[k][0].co.z - z))
            orilla = [v.co.copy() for v in filas[i]]
            medio = sum(orilla, Vector()) / len(orilla)
            anillos = []
            for metido, sube in ((0, .016), (.003, .009), (.008, .004), (.018, .001), (.035, 0)):
                anillos.append(([tuple((v + (medio - v).normalized() * min(metido, (medio - v).length * .8)).xy) for v in orilla], z + sube))
            antes = set(bm.faces)
            self._anillos(bm, anillos, (False, True))
            for f in bm.faces:
                if f not in antes:
                    f[ior], f.material_index = agua, 0
        jugo = self._cristal('líquido', agua, dentro=(liquido, densidad), fuera=tinte, atributo='ior')
        aire = self._cristal('aire', 1 / refraccion, fuera=tinte, atributo='ior')
        o = self._cierra(bm, 'interior', [jugo, aire], (0, 0, 0), 60)
        o.parent = grupo
        if tubo:
            alto, nivel = tubo
            largo = alto - interior[0][1] - .03
            t = self.torno([(0, 0), (.017, 0, .003), (.017, largo, .003), (0, largo)], self._cristal('tubo', 1.09), (0, 0, interior[0][1] + .02), 32)
            t.parent = grupo
        return grupo

    # ───────────────────────── texto, logo, fotos y modelos ─────────────────────────
    def texto(self, frase, alto, material, fuente=None, relieve=.04, canto=.004, pos=(0, 0, 0), espacio=1.0, ancho=None):
        """Texto con volumen, de pie, centrado en X y apoyado en `pos`. `alto` es la altura de una mayúscula; `fuente`, un .ttf u .otf.
        Si pasa de `ancho`, se encoge hasta caber."""
        c = bpy.data.curves.new('texto', 'FONT')
        c.body, c.align_x, c.space_character, c.resolution_u = frase, 'CENTER', espacio, 24
        if fuente:
            c.font = bpy.data.fonts.load(self._ruta(fuente), check_existing=True)
        prueba = bpy.data.curves.new('medida', 'FONT')
        prueba.font, prueba.space_character = c.font, espacio
        o = bpy.data.objects.new('medida', prueba)
        self.escena.collection.objects.link(o)

        def mide(letras):
            prueba.body = letras
            bpy.context.view_layer.update()
            return o.dimensions.copy()
        c.size = min(alto / max(mide('H').y, 1e-3), ancho / max(mide(frase).x, 1e-3) if ancho else math.inf)
        bpy.data.objects.remove(o)
        g = self._malla_de(self._parado(c, 'texto', relieve, canto), material)
        g.location = pos
        return g

    def _parado(self, c, nombre, relieve, canto):
        c.dimensions, c.fill_mode = '2D', 'BOTH'
        c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = max(1e-4, relieve / 2 - canto), canto, 4, -canto
        return self._objeto(nombre, c)

    def _malla_de(self, o, material):
        """Convierte una curva plana en una pieza de pie: el frente mira a la cámara y la espalda queda en y = 0."""
        bpy.context.view_layer.update()
        malla = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(o)
        malla.materials.clear()
        malla.transform(Matrix.Rotation(math.pi / 2, 4, 'X'))
        ys = [v.co.y for v in malla.vertices]
        malla.transform(Matrix.Translation((0, -max(ys), 0)))
        return self._suave(self._objeto('relieve', malla, material), 30)

    def logo(self, ruta, alto, material=None, relieve=.04, canto=.005, pos=(0, 0, 0), alisado=.5, ancho=None):
        """El logo de un PNG transparente convertido en una pieza sólida, de pie y centrada en `pos`. Sin `material` conserva los
        colores del PNG sobre metal. Un PNG grande da bordes más finos. Si pasa de `ancho`, se encoge hasta caber."""
        im = bpy.data.images.load(self._ruta(ruta), check_existing=True)
        w, h = im.size
        p = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(p)
        p = p.reshape(h, w, 4)
        a = p[..., 3]
        if a.min() > .9:  # sin transparencia: separa el dibujo del color de las esquinas
            esquinas = np.array([p[0, 0, :3], p[0, -1, :3], p[-1, 0, :3], p[-1, -1, :3]]).mean(0)
            a = np.clip(np.abs(p[..., :3] - esquinas).max(-1) * 3, 0, 1)
        lineas = _contornos(a, alisado)
        if not lineas:
            raise SystemExit(f'No pude leer la forma de {ruta}. Usa un PNG con fondo transparente.')
        todo = np.concatenate(lineas)
        lo, hi = todo.min(0), todo.max(0)
        e, medio = min(alto / (hi[1] - lo[1]), ancho / (hi[0] - lo[0]) if ancho else math.inf), (lo + hi) / 2
        c = bpy.data.curves.new('logo', 'CURVE')
        c.resolution_u = 8
        for l in lineas:
            _trazo(c, (l - medio) * e)
        o = self._malla_de(self._parado(c, 'logo', relieve, canto), material or self._joya(im, e))
        while o.data.uv_layers:  # el mapa que Blender le pone a toda curva taparía al nuestro
            o.data.uv_layers.remove(o.data.uv_layers[0])
        uv = o.data.uv_layers.new(name='UV')
        co = np.empty(len(o.data.vertices) * 3, np.float32)
        o.data.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        v = np.empty(len(o.data.loops), np.int32)
        o.data.loops.foreach_get('vertex_index', v)
        u = (co[v][:, [0, 2]] / e + medio) / (w, h)
        uv.data.foreach_set('uv', u.astype(np.float32).ravel())
        o.location = pos
        return o

    def _joya(self, im, pixel):
        """Los colores del PNG sobre metal pulido, con sus luces y sombras convertidas en un relieve muy leve."""
        m, n = self._material('logo')
        t = n('TexImage', Vector=n('TexCoord').outputs['UV'], image_=im, interpolation_='Cubic', extension_='EXTEND')
        n('OutputMaterial', Surface=n('BsdfPrincipled', Base_Color=t.outputs['Color'], Metallic=1.0, Roughness=.2,
                                      Normal=n('Bump', Strength=.6, Distance=pixel * .6, Height=n('RGBToBW', t.outputs['Color']).outputs[0])))
        return m

    def foto(self, ruta, alto, pos=(0, 0, 0), propia=1.0):
        """Una foto real recortada (PNG transparente) puesta de pie en la escena. Úsala con COLOR = 'exacto' para no cambiar sus colores."""
        im = bpy.data.images.load(self._ruta(ruta), check_existing=True)
        w, h = im.size
        p = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(p)
        filas = np.where(p.reshape(h, w, 4)[..., 3].max(1) > .5)[0]
        abajo, arriba = (filas[0] / h, (filas[-1] + 1) / h) if len(filas) else (0, 1)
        e = alto / (arriba - abajo)  # `alto` mide el producto, no el margen vacío
        x = e * w / h / 2
        malla = bpy.data.meshes.new('foto')
        malla.from_pydata([(-x, 0, -abajo * e), (x, 0, -abajo * e), (x, 0, (1 - abajo) * e), (-x, 0, (1 - abajo) * e)], [], [(0, 1, 2, 3)])
        malla.uv_layers.new(name='UV').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
        return self._objeto('foto', malla, self.imagen(ruta, propia), pos)

    def modelo(self, ruta, alto=1.0, pos=(0, 0, 0), material=None):
        """Modelo 3D de un archivo .glb, .gltf, .fbx, .obj, .stl, .ply o .usd: lo centra, lo apoya en `pos` y lo deja de la altura pedida."""
        r = self._ruta(ruta)
        antes = set(bpy.data.objects)
        abrir = {'.glb': bpy.ops.import_scene.gltf, '.gltf': bpy.ops.import_scene.gltf, '.fbx': bpy.ops.wm.fbx_import, '.obj': bpy.ops.wm.obj_import,
                 '.stl': bpy.ops.wm.stl_import, '.ply': bpy.ops.wm.ply_import}.get(os.path.splitext(r)[1].lower(), bpy.ops.wm.usd_import)
        abrir(filepath=r)
        nuevos = [o for o in bpy.data.objects if o not in antes]
        for o in [o for o in nuevos if o.type in ('CAMERA', 'LIGHT')]:
            nuevos.remove(o)
            bpy.data.objects.remove(o)
        bpy.context.view_layer.update()
        esquinas = [o.matrix_world @ Vector(c) for o in nuevos if o.type == 'MESH' for c in o.bound_box]
        if not esquinas:
            raise SystemExit(f'{ruta} no trae ninguna pieza que se pueda ver.')
        lo, hi = [Vector(f(c[i] for c in esquinas) for i in range(3)) for f in (min, max)]
        e = alto / max(hi.z - lo.z, 1e-6)
        ajuste = Matrix.Scale(e, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
        g = self.grupo(pos)
        for o in nuevos:
            if o.parent is None:
                o.matrix_world = ajuste @ o.matrix_world
                o.parent = g
            if material and o.type == 'MESH':
                o.data.materials.clear()
                o.data.materials.append(material)
        return g

    def grupo(self, pos=(0, 0, 0), *piezas):
        """Junta piezas para moverlas y girarlas como una sola."""
        g = bpy.data.objects.new('grupo', None)
        self.escena.collection.objects.link(g)
        g.location = pos
        for o in piezas:
            o.parent = g
        return g

    # ───────────────────────── movimiento ─────────────────────────
    def valor(self, claves, t, curva='suave'):
        """El valor en el segundo t de {segundo: valor, …}."""
        if curva not in CURVAS:
            raise ValueError(f'no hay una curva "{curva}"; usa ' + ', '.join(CURVAS))
        k = sorted(claves)
        if t <= k[0]:
            return claves[k[0]]
        for a, b in zip(k, k[1:]):
            if t < b:
                u = CURVAS[curva]((t - a) / (b - a))
                x, y = claves[a], claves[b]
                return x + (y - x) * u if isinstance(x, (int, float)) else tuple(p + (q - p) * u for p, q in zip(x, y))
        return claves[k[-1]]

    def anima(self, cosa, propiedad, claves, curva='suave'):
        """Anima cualquier propiedad con {segundo: valor}. Curvas: suave, sale (frena), entra (acelera), lineal, resorte."""
        for f in range(-1, self.cuadros + 1):
            v = claves(f / self.fps) if callable(claves) else self.valor(claves, f / self.fps, curva)
            setattr(cosa, propiedad, v)
            cosa.keyframe_insert(propiedad, frame=f)
        return cosa

    def mueve(self, o, claves, curva='suave'):
        """Mueve un objeto: {0: (x, y, z), 2.5: (x, y, z)}."""
        return self.anima(o, 'location', claves, curva)

    def gira(self, o, claves, curva='suave', eje='z'):
        """Gira un objeto en grados: {0: -20, 4: 20}."""
        if eje not in ('x', 'y', 'z'):
            raise ValueError(f'no hay un eje "{eje}"; usa x, y o z')
        i = 'xyz'.index(eje)
        base = list(o.rotation_euler)

        def en(t):
            r = list(base)
            r[i] += math.radians(self.valor(claves, t, curva))
            return r
        return self.anima(o, 'rotation_euler', en)

    def crece(self, o, claves, curva='sale'):
        """Cambia el tamaño: {0: 0.001, .6: 1}."""
        return self.anima(o, 'scale', lambda t: [max(1e-4, self.valor(claves, t, curva))] * 3)

    def apunta(self, o, hacia, frente='-Z'):
        """Gira un objeto para que mire a un punto."""
        d = Vector(hacia) - Vector(o.location)
        o.rotation_euler = d.to_track_quat(frente, 'Y').to_euler()
        return o

    # ───────────────────────── cámara ─────────────────────────
    def distancia(self, alto, lente=80, aire=1.35):
        """A qué distancia cabe algo de esa altura en el cuadro. `aire` = 1 lo deja justo; 1.35 le da espacio."""
        visible = 36 / lente * min(1, self.alto / self.ancho)
        return alto * aire / visible

    def plano(self, desde, hasta, de, a=(0, 0, .5), lente=80, foco=None, desenfoque=.35, curva='suave'):
        """Una toma entre dos segundos. `de` (dónde está la cámara) y `a` (a dónde mira) son un punto, dos puntos [inicio, fin] o una
        función de 0 a 1. `lente`: 35 abierto, 80 producto, 120 detalle. `foco`: punto nítido (o dos, para pasar el foco de uno a otro).
        `desenfoque`: 0 todo nítido, 1 fondo muy borroso. Varias llamadas seguidas hacen cortes."""
        c = bpy.data.cameras.new('cámara')
        o = bpy.data.objects.new('cámara', c)
        self.escena.collection.objects.link(o)
        o.rotation_mode = 'QUATERNION'
        c.lens, c.sensor_width, c.sensor_fit, c.clip_start = lente, 36, 'AUTO', .01
        c.dof.use_dof = desenfoque > 0
        f0, f1 = round(desde * self.fps), min(self.cuadros, round(hasta * self.fps))

        def punto(x, u):
            if callable(x):
                return Vector(x(u))
            return Vector(x[0]).lerp(Vector(x[1]), u) if hasattr(x[0], '__len__') else Vector(x)
        antes, poses = None, {}
        abre = 18 / lente * min(1, self.ancho / self.alto)  # media anchura visible a una unidad de distancia
        for f in range(f0 - 1, f1 + 1):
            u = CURVAS[curva](max(0, min(1, (f - f0) / max(1, f1 - 1 - f0))))
            p, m = punto(de, u), punto(a, u)
            q = (m - p).to_track_quat('-Z', 'Y')
            if antes and antes.dot(q) < 0:
                q.negate()
            antes, poses[f] = q, (p, q.copy(), abre)
            o.location, o.rotation_quaternion = p, q
            o.keyframe_insert('location', frame=f)
            o.keyframe_insert('rotation_quaternion', frame=f)
            if desenfoque > 0:
                d = (punto(foco, u) - p).length if foco is not None else (m - p).length
                c.dof.focus_distance = d
                c.dof.aperture_fstop = lente / (2000 * d * .012 * desenfoque)
                c.keyframe_insert('dof.focus_distance', frame=f)
                c.keyframe_insert('dof.aperture_fstop', frame=f)
        self.planos.append((f0, f1, o, poses))
        return o


# ───────────────────────── de un PNG a un dibujo con curvas ─────────────────────────
def _contornos(a, alisado):
    """Líneas cerradas donde la opacidad vale la mitad, con precisión menor a un píxel."""
    a = np.pad(a.astype(np.float64), 2)
    r = max(1, int(3 * alisado + .5))
    g = np.exp(-.5 * (np.arange(-r, r + 1) / max(alisado, .01)) ** 2)
    g /= g.sum()
    for eje in (0, 1):
        a = np.apply_along_axis(lambda x: np.convolve(x, g, 'same'), eje, a)
    a = a - .5
    a[a == 0] = 1e-9
    h, w = a.shape
    sig = {}
    cruce = lambda y0, x0, y1, x1: a[y0, x0] / (a[y0, x0] - a[y1, x1])
    b = a > 0
    ys, xs = np.where((b[:-1, :-1] != b[1:, 1:]) | (b[:-1, 1:] != b[1:, :-1]) | (b[:-1, :-1] != b[:-1, 1:]))
    punto = {}
    for y, x in zip(ys.tolist(), xs.tolist()):
        # Aristas de la celda, en orden: abajo, derecha, arriba, izquierda. Deja siempre el dibujo a la izquierda.
        esq = [b[y, x], b[y, x + 1], b[y + 1, x + 1], b[y + 1, x]]
        lados = [('h', y, x), ('v', y, x + 1), ('h', y + 1, x), ('v', y, x)]
        entra = [lados[i] for i in range(4) if not esq[i] and esq[(i + 1) % 4]]
        sale = [lados[i] for i in range(4) if esq[i] and not esq[(i + 1) % 4]]
        if len(entra) == 2 and a[y, x] + a[y, x + 1] + a[y + 1, x] + a[y + 1, x + 1] < 0:
            entra.reverse()
        for s, e in zip(sale, entra):
            sig[s] = e
        for l in (*entra, *sale):
            t, yy, xx = l
            punto[l] = (xx + cruce(yy, xx, yy, xx + 1), yy) if t == 'h' else (xx, yy + cruce(yy, xx, yy + 1, xx))
    lineas = []
    while sig:
        ini, act = next(iter(sig.items()))
        del sig[ini]
        l = [punto[ini]]
        while act != ini and act in sig:
            l.append(punto[act])
            act = sig.pop(act)
        l = np.array(l) - 1.5
        x, y = l[:, 0], l[:, 1]
        area = abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) / 2
        if len(l) > 8 and area > max(6, h * w * .00025):  # fuera motas y agujeritos
            lineas.append(l)
    return lineas


def _trazo(curva, l, tolerancia=.0035, esquina=28):
    """Pasa una línea de puntos a una curva suave que conserva las esquinas."""
    alto = np.ptp(np.concatenate([l[:, 1], l[:, 0]])) or 1
    tol = tolerancia * alto

    def simplifica(p):
        if len(p) < 3:
            return [0]
        d = p[-1] - p[0]
        n = np.hypot(*d)
        lejos = np.abs(d[0] * (p[:, 1] - p[0, 1]) - d[1] * (p[:, 0] - p[0, 0])) / n if n > 1e-9 else np.hypot(*(p - p[0]).T)
        i = int(lejos.argmax())
        return simplifica(p[:i + 1]) + [j + i for j in simplifica(p[i:])] if lejos[i] > tol else [0]
    lejos = int(np.hypot(*(l - l[0]).T).argmax())
    q = np.array([*l[:lejos + 1][simplifica(l[:lejos + 1])], *np.concatenate([l[lejos:], l[:1]])[simplifica(np.concatenate([l[lejos:], l[:1]]))]])
    ant, sig = q - np.roll(q, 1, 0), np.roll(q, -1, 0) - q
    giro = np.degrees(np.abs(np.arctan2(ant[:, 0] * sig[:, 1] - ant[:, 1] * sig[:, 0], (ant * sig).sum(1))))
    s = curva.splines.new('BEZIER')
    s.bezier_points.add(len(q) - 1)
    s.use_cyclic_u = True
    for b, (x, y), g in zip(s.bezier_points, q, giro):
        b.co = (x, y, 0)
        b.handle_left_type = b.handle_right_type = 'VECTOR' if g > esquina else 'AUTO'
