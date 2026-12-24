# Mide el volumen de un video o audio cada 0.2 s (para ver si un efecto tapa la voz) y su nivel general en LUFS.
# Uso:  python .agents/skills/animacion-3d-cine/scripts/volumen.py <archivo> [desde] [hasta]
# Regla: donde habla la voz, el total debe parecerse al nivel de la voz sola; si lo rebasa más de 3 dB, baja el efecto.
import re
import subprocess
import sys
import numpy as np

archivo = sys.argv[1]
a = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
b = float(sys.argv[3]) if len(sys.argv) > 3 else a + 4.0
raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(a), "-t", str(b - a), "-i", archivo, "-f", "s16le", "-ac", "1", "-ar", "48000", "-"],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype="<i2") / 32768
for k in range(0, max(1, len(x) - 4800), 9600):
    db = 20 * np.log10(np.sqrt((x[k:k + 9600] ** 2).mean()) + 1e-6)
    print(f"{a + k / 48000:6.1f} s  {db:6.1f} dB  " + "#" * max(0, int((db + 50) / 1.2)))
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", archivo, "-af", "ebur128=peak=true", "-f", "null", "-"],
                   capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
I, P = re.findall(r"I:\s+(-?[\d.]+) LUFS", r), re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)
print(f"General: {I[-1] if I else '?'} LUFS (meta -14)  ·  pico {P[-1] if P else '?'} dBFS (meta <= -1)")
