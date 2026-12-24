# Hoja de fotogramas: captura los segundos que pidas y los junta en UNA imagen para revisarlos de un vistazo.
# Uso:  python .agents/skills/animacion-3d-cine/scripts/hoja.py <carpeta-proyecto> 0,0.4,0.8,1.2 [salida.jpg] [columnas]
#       python .agents/skills/animacion-3d-cine/scripts/hoja.py <video.mp4>        0,0.4,0.8,1.2 [salida.jpg] [columnas]
# Con carpeta captura la composición (no hace falta renderizar); con video saca los cuadros del archivo.
import glob
import os
import subprocess
import sys
import tempfile

if len(sys.argv) < 3:
    raise SystemExit(__doc__ or "Uso: hoja.py <proyecto|video> <segundos> [salida.jpg] [columnas]")
origen, seg = sys.argv[1], [s.strip() for s in sys.argv[2].split(",") if s.strip()]
nombre = os.path.splitext(os.path.basename(os.path.normpath(origen)))[0]
salida = os.path.abspath(sys.argv[3] if len(sys.argv) > 3 else os.path.join("borradores", nombre, "hoja.jpg"))
cols = int(sys.argv[4]) if len(sys.argv) > 4 else min(5, len(seg))
os.makedirs(os.path.dirname(salida), exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    if os.path.isdir(origen):
        r = subprocess.run(f'npx hyperframes snapshot . --at {",".join(seg)} -o "{tmp}"', cwd=origen, shell=True,
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        fotos = sorted(glob.glob(os.path.join(tmp, "frame-*.png")))[: len(seg)]
        if len(fotos) < len(seg):
            raise SystemExit("No se pudieron capturar todos los cuadros:\n" + (r.stdout + r.stderr)[-1200:])
    else:
        fotos = []
        for k, s in enumerate(seg):
            f = os.path.join(tmp, f"frame-{k:02d}.png")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", s, "-i", origen, "-frames:v", "1", f], check=True)
            fotos.append(f)
    n, cmd = len(fotos), ["ffmpeg", "-v", "error", "-y"]
    for f in fotos:
        cmd += ["-i", f]
    esc = "".join(f"[{i}]scale=380:-2,pad=iw+6:ih+6:3:3:gray[a{i}];" for i in range(n))
    if n == 1:
        fil, mapa = esc.rstrip(";"), "[a0]"
    else:
        lay = "|".join("_".join(("+".join(["w0"] * (i % cols)) or "0", "+".join(["h0"] * (i // cols)) or "0")) for i in range(n))
        fil, mapa = esc + "".join(f"[a{i}]" for i in range(n)) + f"xstack=inputs={n}:layout={lay}:fill=black[m]", "[m]"
    subprocess.run(cmd + ["-filter_complex", fil, "-map", mapa, "-q:v", "3", salida], check=True)
print(f"{len(seg)} cuadros ({', '.join(seg)} s) -> {salida}")
