---
description: Edita un video crudo con el estilo de la marca (silencios, subtítulos, formato, logo, música)
argument-hint: [marca] [video]
---

Editar un video crudo. Argumentos: **$ARGUMENTS** (primero la marca, luego el video).

Sigue estrictamente las reglas y el flujo obligatorio de `CLAUDE.md`.

## 0. Validar
- Marca = primer argumento. Si falta o no existe `marcas/[marca]/`, pregunta (muestra las marcas
  disponibles). Nunca asumas la marca.
- Video = resto de argumentos. Búscalo en `entrada/[marca]/`. Si no se indicó o hay ambigüedad,
  lista los videos de esa carpeta y pregunta. Si el video está en la carpeta de otra marca, detente
  y pregunta.
- Lee `marcas/[marca]/marca.md` completo. Si faltan datos o archivos que este video necesita
  (estilo de subtítulos, colores, fuentes, logo, música), **avisa y pregunta antes de seguir**.
- **`entrada/` es solo lectura**: todo lo que generes va a `proyectos/` o `borradores/`.

## 1. Analizar (sin pedir permiso, es solo lectura)
- `ffprobe`: duración, resolución, orientación, fps, audio.
- Transcribe en español: `npx hyperframes transcribe <video> -l es -d proyectos/[marca]-[tema]`
  (alternativa: faster-whisper, ver `CLAUDE.md`).
- Detecta silencios y muletillas: `ffmpeg -i <video> -af silencedetect=noise=-35dB:d=0.5 -f null -`
  combinado con los huecos entre palabras del transcript.
- Revisa si hay plantillas aprobadas en `marcas/[marca]/plantillas/` que encajen y la tabla
  "Referencias de estilo" de la ficha. Si hay archivos en `referencias/` sin analizar, menciónalo.

## 2. Proponer y esperar aprobación
Presenta un plan de edición y **espera aprobación explícita**:
- Objetivo, formato de salida (por defecto el principal de la ficha) y duración resultante estimada.
- Cortes: silencios/pausas a eliminar (umbral propuesto), tomas repetidas o errores detectados,
  con marcas de tiempo.
- Reencuadre a vertical u otro formato (cómo se seguirá al sujeto).
- Subtítulos según la ficha (estilo, palabras resaltadas).
- Logo (intro / outro / marca de agua según la ficha), CTA final, música (pista de `musica/` y volumen).
- Plantilla aprobada a usar, si aplica.

## 3. Construir
- Proyecto en `proyectos/[marca]-[tema]/` (`npx hyperframes init ... --resolution <preset> --non-interactive`).
- Corta silencios con FFmpeg sobre una **copia** dentro del proyecto (nunca sobre el original).
  Re-transcribe o reajusta los tiempos del transcript tras los cortes.
- Usa la skill `hyperframes` (router) → normalmente `talking-head-recut` o `embedded-captions`.
- Copia al proyecto solo logos, fuentes, música y recursos de `marcas/[marca]/`.
- Sonido: cada `<audio>` con su `data-audio-group` y pocos efectos, cada uno con un motivo (`docs/TECNICAS-AVANZADAS.md`, sección 3b).
- `npx hyperframes lint` y `check` sin errores.

## 4. Preview y prueba corta
- `snapshot` de 4–6 fotogramas clave a `borradores/[marca]-[tema]/` (incluye intro, un subtítulo
  resaltado, el logo y el CTA) y muéstralos.
- Render de prueba (`python herramientas/render_mp4.py … --crf 23`) a `borradores/`; si el video pasa de 3 minutos, basta un fragmento.
- Sonido: con la prueba completa, `python herramientas/sonido.py mejorar <proyecto> --video <prueba.mp4>` y `version` para ponerlo en la
  prueba sin renderizar otra vez; con un fragmento, `mejorar <proyecto>` sin `--video`. Muéstrala y pide comentarios.

## 5. Cambios
Aplica los cambios del usuario y repite el paso 4 si son relevantes.

## 6. Render final
- Con aprobación: `python herramientas/render_mp4.py … --crf 12` a `salida/[marca]/[AAAA-MM]/[marca]_[tipo]_[tema]_[AAAA-MM-DD]_[formato].mp4`
  (crea la carpeta del mes si no existe; nunca sobrescribas; usa `_v2` si ya existe).
- Verifica con `ffprobe` (duración, resolución, audio).
- `python herramientas/sonido.py revisar <proyecto> --video <final.mp4>`: corrige o explica cada "REVISAR".
- Añade la fila en `salida/[marca]/registro.md`.
- Pregunta si quiere guardar este estilo como plantilla (regla 6 de `CLAUDE.md`) y si alguna
  corrección debe ir a "Notas y aprendizajes".
