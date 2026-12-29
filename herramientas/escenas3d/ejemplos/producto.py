"""Foto real de un producto (PNG recortado, sin fondo) en un escenario 3D: pedestal, luz suave y cámara que se acerca.
Es la forma correcta de enseñar algo que se vende: el producto es su foto, no una copia hecha a ojo."""
FORMATO, DURACION, FPS = '9x16', 5, 30
COLOR = 'exacto'  # respeta los colores de la foto
FOTO = ''  # ruta del PNG, por ejemplo 'marcas/mi-marca/recursos/productos/taza.png'
FONDO, PEDESTAL, DETALLE = '#EFE7DA', '#FBF7F0', '#C98B5A'


def escena(k):
    k.fondo(FONDO, ambiente=.45)
    k.ciclorama(FONDO)
    k.cilindro(.82, .32, k.mate(PEDESTAL, .5), canto=.03)
    k.cilindro(.5, .16, k.mate(DETALLE, .5), canto=.03, pos=(.95, 1.3, 0))
    k.esfera(.2, k.mate(DETALLE, .4), pos=(-.98, .9, .2))
    if FOTO:
        k.foto(FOTO, 1.5, pos=(0, 0, .32))
    else:  # un tarro de relleno, para ver la escena antes de tener la foto
        k.cilindro(.42, .8, k.mate(DETALLE, .45), canto=.06, pos=(0, 0, .32))
        k.cilindro(.44, .26, k.mate(PEDESTAL, .35), canto=.03, pos=(0, 0, 1.12))
    k.luces('suave', .9)
    k.plano(0, DURACION, de=[(-.9, -8.2, 1.7), (.5, -7.2, 1.35)], a=[(0, 0, 1), (0, 0, 1.02)], lente=70, desenfoque=.25)
