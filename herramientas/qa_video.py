"""Control de calidad automático de un video renderizado.

Detecta:
  1. Saltos de un solo cuadro ("pops"): cuadros cuyo cambio respecto al anterior es
     3 veces mayor que el de sus vecinos (algo aparece/desaparece de golpe).
  2. Cuadros negros o blancos inesperados.
  3. Costura del bucle: cuánto se parece el último cuadro al primero.
  4. Franja negra de 8 píxeles a la derecha (fallo de FFmpeg 8.1; ver render_mp4.py).

Uso:
  python herramientas/qa_video.py salida/marca/AAAA-MM/video.mp4 [--cortes 3.0,7.0,...]

--cortes: tiempos (s) de cortes intencionales, para no reportarlos como error.
"""
import sys
import argparse
import numpy as np
import av

from render_mp4 import franja_negra

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def leer_cuadros(ruta, ancho=180):
    cont = av.open(ruta)
    vs = cont.streams.video[0]
    fps = float(vs.average_rate)
    cuadros = []
    for fr in cont.decode(vs):
        img = fr.to_ndarray(format="gray", width=ancho, height=int(ancho * fr.height / fr.width))
        cuadros.append(img.astype(np.float32))
    cont.close()
    return np.stack(cuadros), fps


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--cortes", default="", help="tiempos de cortes intencionales, separados por coma")
    ap.add_argument("--umbral", type=float, default=3.0)
    a = ap.parse_args()
    cortes = [float(x) for x in a.cortes.split(",") if x.strip()]

    c, fps = leer_cuadros(a.video)
    n = len(c)
    dif = np.abs(np.diff(c, axis=0)).mean(axis=(1, 2))  # dif[i] = cambio del cuadro i al i+1
    print(f"Video: {a.video}\nCuadros: {n}  ·  {fps:.2f} fps  ·  {n / fps:.2f} s")

    saltos = []
    for i in range(2, len(dif) - 2):
        vecinos = np.median(np.r_[dif[i - 2:i], dif[i + 1:i + 3]])
        if dif[i] > 4 and dif[i] > a.umbral * max(vecinos, 0.5):
            t = (i + 1) / fps
            intencional = any(abs(t - x) <= 0.12 for x in cortes)
            saltos.append((t, dif[i], vecinos, intencional))

    print("\n1) Saltos de un cuadro (cambio brusco vs. vecinos):")
    if not saltos:
        print("   Ninguno ✓")
    for t, d, v, ok in saltos:
        marca = "corte intencional" if ok else "REVISAR"
        print(f"   {t:6.2f} s  cambio {d:5.1f} (vecinos {v:4.1f})  → {marca}")

    brillo = c.mean(axis=(1, 2))
    negros = [i / fps for i in range(n) if brillo[i] < 3]
    blancos = [i / fps for i in range(n) if brillo[i] > 245]
    print("\n2) Cuadros negros o blancos totales:")
    def rangos(ts):
        if not ts:
            return "ninguno ✓"
        g, ini, ant = [], ts[0], ts[0]
        for t in ts[1:]:
            if t - ant > 1.5 / fps:
                g.append((ini, ant)); ini = t
            ant = t
        g.append((ini, ant))
        return ", ".join(f"{x:.2f}–{y:.2f} s" for x, y in g)
    print(f"   Negros: {rangos(negros)}")
    print(f"   Blancos: {rangos(blancos)}")

    costura = float(np.abs(c[0] - c[-1]).mean())
    print(f"\n3) Costura del bucle (primer vs. último cuadro): diferencia {costura:.1f}"
          f"  → {'empata ✓' if costura < 6 else 'no empata (normal si no es un loop)'}")

    reales = [s for s in saltos if not s[3]]
    franja = franja_negra(a.video)
    print(f"\n4) Franja negra a la derecha: {'SÍ, REVISAR: vuelve a renderizar con herramientas/render_mp4.py' if franja else 'no ✓'}")

    fallos = ([f"{len(reales)} salto(s) por revisar"] if reales else []) + (["franja negra"] if franja else [])
    print(f"\nResultado: {' y '.join(fallos) or 'OK'}")
    sys.exit(1 if fallos else 0)


if __name__ == "__main__":
    main()
