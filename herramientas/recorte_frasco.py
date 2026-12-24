"""Recorta un producto (frasco) fotografiado sobre fondo claro liso y lo guarda como PNG transparente.

Sirve para fotos de catálogo con fondo blanco/gris (donde el quitafondos con IA falla con vidrio claro).
Uso:
  python herramientas/recorte_frasco.py entrada.jpg salida.png tolerancia [x y w h]
  - tolerancia: 8–14 suele ir bien (más alto = recorta más agresivo)
  - x y w h: recorte previo opcional para excluir textos impresos en la foto
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, dst, tol = sys.argv[1], sys.argv[2], float(sys.argv[3])
img = Image.open(src).convert("RGB")
if len(sys.argv) == 8:
    x, y, w, h = map(int, sys.argv[4:8])
    img = img.crop((x, y, x + w, y + h))
a = np.asarray(img).astype(np.float32)
H, W, _ = a.shape

# Modelo del fondo: superficie cuadrática ajustada a los bordes de la foto
yy, xx = np.mgrid[0:H, 0:W]
b = 6
borde = np.zeros((H, W), bool)
borde[:b], borde[-b:], borde[:, :b], borde[:, -b:] = True, True, True, True
X = np.stack([np.ones(H * W), xx.ravel(), yy.ravel(), xx.ravel() ** 2, yy.ravel() ** 2, (xx * yy).ravel()], 1) / [1, W, H, W * W, H * H, W * H]
fondo = np.zeros_like(a)
for c in range(3):
    coef, *_ = np.linalg.lstsq(X[borde.ravel()], a[..., c].ravel()[borde.ravel()], rcond=None)
    fondo[..., c] = (X @ coef).reshape(H, W)

dif = np.abs(ndi.gaussian_filter(a, (1.2, 1.2, 0)) - fondo).max(-1)
etq, n = ndi.label(dif < tol)
toca = np.unique(np.concatenate([etq[0], etq[-1], etq[:, 0], etq[:, -1]]))
obj = ndi.binary_fill_holes(~np.isin(etq, toca[toca > 0]))
obj = ndi.binary_opening(obj, iterations=2)
etq, n = ndi.label(obj)
if n > 1:  # se queda con la pieza más grande (quita textos sueltos)
    tam = ndi.sum(obj, etq, range(1, n + 1))
    obj = etq == (1 + int(np.argmax(tam)))
obj = ndi.binary_fill_holes(obj)
alfa = np.clip((ndi.gaussian_filter(obj.astype(np.float32), 1.0) - 0.15) / 0.7, 0, 1)

ys, xs = np.where(alfa > 0.02)
rgba = np.dstack([a, alfa * 255]).astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
Image.fromarray(rgba, "RGBA").save(dst)
print(dst, rgba.shape[1], "x", rgba.shape[0])
