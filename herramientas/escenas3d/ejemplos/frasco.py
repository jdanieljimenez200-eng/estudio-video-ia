"""Frasco de perfume en tres tomas: el vidrio, la placa con el nombre y el frasco completo. Cópialo a tu proyecto y cambia colores y logo."""
FORMATO, DURACION, FPS = '9x16', 8, 30
METAL, LIQUIDO, HALO = '#F3C843', '#F09A14', '#E39A2B'
LOGO = ''  # ruta de un PNG transparente, por ejemplo 'marcas/mi-marca/logos/logo.png'; vacío usa el texto
TEXTO, FUENTE = 'TU MARCA', None  # FUENTE: ruta de un .ttf u .otf de la marca


def escena(k):
    k.piso('#040404', rugosidad=.12)
    k.resplandor(HALO, .09)
    metal, negro, placa = k.metal(METAL, .14), k.laca('#030303'), k.mate('#040404', .45)
    frasco = k.frasco(ancho=.84, fondo=.36, alto=1.0, radio=.06, canto=.03, pared=.06, base=.15, nivel=.88, liquido=LIQUIDO)
    y = -.18  # cara de delante
    piezas = [
        k.torno([(0, 0), (.15, 0, .008), (.15, .035, .008), (.128, .035, .004), (.128, .13, .01), (0, .13)], metal, pos=(0, 0, 1.0)),  # cuello
        k.caja(.43, .31, .035, metal, radio=.052, canto=.008, pos=(0, 0, 1.12)),  # aro
        k.caja(.42, .30, .46, negro, radio=.05, canto=.02, pos=(0, 0, 1.12)),  # tapa
        k.caja(.50, .012, .40, metal, radio=.004, canto=.003, pos=(0, y - .006, .345)),  # filo de la placa
        k.caja(.485, .018, .385, placa, radio=.006, canto=.004, pos=(0, y - .009, .3525)),  # placa: el logo resalta y se lee
        k.logo(LOGO, .235, relieve=.022, canto=.004, pos=(0, y - .018, .545)) if LOGO
        else k.texto(TEXTO, .058, metal, FUENTE, relieve=.014, canto=.002, pos=(0, y - .018, .516)),
    ]
    for p in piezas:
        p.parent = frasco  # así todo se mueve junto
    k.luces('joya')

    k.plano(0, 2.2, de=[(-1.5, -2.2, .95), (-1.1, -2.4, .62)], a=[(-.32, -.1, .82), (-.3, -.1, .5)], lente=110, desenfoque=.8)
    k.plano(2.2, 4.4, de=[(.9, -2.5, .62), (.35, -2.7, .54)], a=[(.03, -.18, .55), (0, -.18, .545)], lente=100, foco=[(.42, -.18, .55), (0, -.21, .545)], desenfoque=.7)
    k.plano(4.4, 8, de=[(-1.4, -6.7, .6), (0, -6.1, .5)], a=(0, 0, .64), lente=80, desenfoque=.3, curva='sale')
    k.barrido(.3, 2.2)  # un destello en cada toma
    k.barrido(2.4, 4.4, ancho=.6)
    k.barrido(5.4, 7.2, ancho=.6)
