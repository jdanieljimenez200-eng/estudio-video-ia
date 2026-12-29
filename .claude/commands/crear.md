---
description: Crea un video desde cero con HyperFrames usando la identidad de la marca
argument-hint: [marca] [idea]
---

Crear un video desde cero. Argumentos: **$ARGUMENTS** (primero la marca, luego la idea).

Sigue estrictamente las reglas y el flujo obligatorio de `CLAUDE.md`.

## 0. Validar
- Marca = primer argumento. Si falta o no existe `marcas/[marca]/`, pregunta mostrando las marcas
  disponibles. Nunca asumas la marca.
- Lee `marcas/[marca]/marca.md` completo (incluida la tabla "Referencias de estilo") y revisa
  `logos/`, `fuentes/`, `musica/`, `recursos/`, `referencias/` y `plantillas/`. Si falta algo que este video necesita, **avisa antes de inventar**.

## 1. Confirmar el brief (paso a)
Confirma con el usuario (usa preguntas con opciones cuando ayude):
- Objetivo (vender, informar, anunciar, educar…) y mensaje principal.
- Formato (9x16 / 16x9 / 1x1 / 4x5) — por defecto el principal de la ficha.
- Duración.
- Material disponible: ¿usar recursos de `recursos/`, clips de `entrada/[marca]/`, solo tipografía y
  gráficos? ¿Voz en off (TTS) o solo texto + música?
- Si hay una plantilla aprobada que encaje, ofrécela.

## 2. Guion / escenas (paso b)
Presenta una tabla y **espera aprobación explícita** antes de construir:

| # | Tiempo | Escena | Texto en pantalla | Visual / animación | Audio |
|---|---|---|---|---|---|

Respeta tono, tratamiento, CTA, uso del logo, estilo de animación y prohibiciones de la ficha.

## 3. Construir (paso c)
- Proyecto en `proyectos/[marca]-[tema]/` (`npx hyperframes init ... --resolution <preset> --non-interactive`).
- Carga la skill `hyperframes` (router); normalmente elegirá `general-video`, `motion-graphics`,
  `faceless-explainer` o `music-to-video`.
- Define los colores y fuentes de la ficha como variables CSS en un solo lugar; no uses ningún color,
  fuente, logo o música que no sea de esta marca.
- Copia al proyecto solo los archivos de `marcas/[marca]/`.
- Sonido: cada `<audio>` con su `data-audio-group` y pocos efectos, cada uno con un motivo (`docs/TECNICAS-AVANZADAS.md`, sección 3b).
- Escenas 3D, si el guion aprobado las lleva: `python herramientas/blender.py` (sección 3c).
- `npx hyperframes lint` y `check` sin errores.

## 4. Preview y prueba corta (paso d)
- `snapshot` de fotogramas clave a `borradores/[marca]-[tema]/` y muéstralos.
- Render de prueba (`python herramientas/render_mp4.py … --crf 23`) a `borradores/`.
- Sonido: `python herramientas/sonido.py mejorar <proyecto> --video <prueba.mp4>` y `version` para ponerlo en la prueba sin renderizar
  otra vez. Enseña esa y pide comentarios.

## 5. Cambios (paso e)
Aplica cambios; repite el paso 4 si son relevantes.

## 6. Render final (paso f)
- `python herramientas/render_mp4.py … --crf 12` a `salida/[marca]/[AAAA-MM]/[marca]_[tipo]_[tema]_[AAAA-MM-DD]_[formato].mp4`
  (sin sobrescribir; `_v2` si existe). Verifica con `ffprobe`.
- `python herramientas/sonido.py revisar <proyecto> --video <final.mp4>`: corrige o explica cada "REVISAR".
- Añade la fila en `salida/[marca]/registro.md`.
- Pregunta si guarda el estilo como plantilla y si hay aprendizajes para la ficha.
