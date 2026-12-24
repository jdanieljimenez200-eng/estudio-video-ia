"""Estima el tempo (BPM) y el primer beat de una pista.
Uso: python herramientas/bpm.py musica.mp3 [segundos_a_analizar]
"""
import sys
import numpy as np
import av

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ruta = sys.argv[1]
limite = float(sys.argv[2]) if len(sys.argv) > 2 else 60.0
sr = 22050
cont = av.open(ruta)
res = av.AudioResampler(format="flt", layout="mono", rate=sr)
mues = []
for fr in cont.decode(audio=0):
    for r in res.resample(fr):
        mues.append(r.to_ndarray().ravel())
    if sum(len(m) for m in mues) > limite * sr:
        break
x = np.concatenate(mues)[: int(limite * sr)]

# envolvente de ataques: flujo espectral
hop, n = 512, 2048
ventana = np.hanning(n)
frames = np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * ventana
mag = np.abs(np.fft.rfft(frames, axis=1))
flujo = np.maximum(np.diff(np.log1p(mag), axis=0), 0).sum(axis=1)
flujo = (flujo - flujo.mean()) / (flujo.std() + 1e-9)
fps = sr / hop

# autocorrelación en el rango 60–180 BPM
ac = np.correlate(flujo, flujo, mode="full")[len(flujo) - 1:]
lags = np.arange(len(ac))
bpm_l = 60 * fps / np.maximum(lags, 1)
rango = (bpm_l >= 60) & (bpm_l <= 180)
mejor = lags[rango][np.argmax(ac[rango])]
bpm = 60 * fps / mejor

# fase: desplazamiento que maximiza la energía en los beats
periodo = mejor
fases = [flujo[int(f)::periodo].sum() if periodo else 0 for f in range(int(periodo))]
primer = int(np.argmax(fases)) / fps
print(f"BPM ≈ {bpm:.1f}  ·  beat cada {60 / bpm:.3f} s  ·  primer beat ≈ {primer:.2f} s")
