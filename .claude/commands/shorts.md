---
description: Extrae los mejores clips verticales de un video largo con el estilo de la marca
argument-hint: [marca] [video]
---

Sacar shorts de un video largo. Argumentos: **$ARGUMENTS** (primero la marca, luego el video).

Sigue estrictamente las reglas y el flujo obligatorio de `CLAUDE.md`.

## 0. Validar
- Marca = primer argumento. Si falta o no existe `marcas/[marca]/`, pregunta. Nunca asumas.
- Video: búscalo en `entrada/[marca]/`; si no se indicó o es ambiguo, lista y pregunta.
- Lee `marcas/[marca]/marca.md` (incluida la tabla "Referencias de estilo"). Avisa si faltan datos/archivos necesarios (subtítulos, logo, colores,
  fuentes, música).
- **`entrada/` es solo lectura.**

## 1. Analizar
- `ffprobe` del video.
- Transcribe en español con tiempos por palabra:
  `npx hyperframes transcribe <video> -l es -d proyectos/[marca]-shorts-[tema]`.
- Identifica los mejores momentos: ideas completas y autocontenidas, gancho fuerte en los primeros
  2–3 s, frases citables, datos sorprendentes, emoción o humor, consejos accionables.
  Cada clip debe empezar y terminar en frases completas.

## 2. Proponer y esperar selección
Presenta una tabla ordenada por potencial (entre 3 y 8 candidatos):

| # | Inicio–Fin | Duración | Gancho (primeras palabras) | Por qué funciona | Título propuesto | Puntuación /10 |
|---|---|---|---|---|---|---|

Pregunta cuáles producir, el formato (por defecto 9x16) y la duración objetivo (por defecto la de la
ficha). **Espera la selección.**

## 3. Construir
- Un subproyecto por clip en `proyectos/[marca]-shorts-[tema]/clip-NN/`.
- Extrae cada segmento con FFmpeg a una copia dentro del proyecto. Quita silencios internos.
- Reencuadre vertical siguiendo al sujeto, subtítulos con el estilo de la ficha, gancho de texto en
  los primeros segundos, logo y CTA según la ficha, música de `musica/` si la ficha lo indica.
- Usa la skill `hyperframes` (router) → `talking-head-recut` / `embedded-captions`.
- Si hay una plantilla aprobada para shorts, úsala para que todos los clips sean consistentes.

## 4. Preview y prueba corta
- Construye y prueba primero **solo el clip #1**: `snapshot` + `herramientas/render_mp4.py --crf 23` a `borradores/`.
- Sonido: `python herramientas/sonido.py mejorar <proyecto> --video <prueba.mp4>` y `version` (`docs/TECNICAS-AVANZADAS.md`, sección 3b).
- Tras aprobar el estilo, aplícalo a los demás clips y muestra snapshots de cada uno.

## 5. Cambios
Aplica los cambios; repite la prueba si son relevantes.

## 6. Render final
- Renderiza cada clip con `python herramientas/render_mp4.py … --crf 12` a `salida/[marca]/[AAAA-MM]/`
  con el nombre `[marca]_short_[tema-del-clip]_[AAAA-MM-DD]_9x16.mp4` (sin sobrescribir).
- Verifica cada uno con `ffprobe` y `python herramientas/sonido.py revisar <proyecto> --video <final.mp4>`.
- Añade una fila por clip en `salida/[marca]/registro.md` (indica de qué video sale y su rango de tiempo).
- Pregunta si guarda el estilo como plantilla de shorts.
