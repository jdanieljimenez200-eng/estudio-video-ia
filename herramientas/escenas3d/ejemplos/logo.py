"""Logo o nombre con volumen que gira hacia la cámara y un destello que lo cruza. Sirve de entrada o cierre; con --transparente va encima
de otro video."""
FORMATO, DURACION, FPS = '9x16', 3.5, 30
METAL = '#E9C46A'
LOGO = ''  # ruta de un PNG transparente; vacío usa el texto
TEXTO, FUENTE = 'TU MARCA', None  # FUENTE: ruta de un .ttf u .otf de la marca


def escena(k):
    metal = k.metal(METAL, .2)
    pieza = k.logo(LOGO, 1, metal, relieve=.16, canto=.016, ancho=1.5) if LOGO else k.texto(TEXTO, .3, metal, FUENTE, relieve=.1, canto=.005, ancho=1.55)
    k.luces('contraluz', centro=(0, 0, .1))
    k.panel((0, -2.6, .3), (0, 0, .1), 3.6, 2.4, 2.4, borde=1)  # cerca y con la orilla difusa: el metal sale con degradado, no plano
    k.gira(pieza, {0: -34, 2.4: 0}, curva='sale')
    k.plano(0, DURACION, de=[(0, -8.4, .5), (0, -7.6, .25)], a=(0, 0, .1), lente=80, desenfoque=0, curva='sale')
    k.barrido(1.3, 2.8, ancho=.5, fuerza=6, frente=-.12)
