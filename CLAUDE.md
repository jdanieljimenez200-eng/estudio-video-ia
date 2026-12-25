# Estudio de producción de video multi-marca

Este directorio es un estudio de video para **varias empresas**. Cada marca tiene su propia identidad
(logo, colores, fuentes, música, tono) y **nunca se mezclan elementos de una marca con otra**.
Los videos se producen con **HyperFrames** (HTML → MP4). Habla siempre en español con el usuario.

## Estructura

```
marcas/
  _plantilla-marca/      ← base que se copia para cada marca nueva (NO editar para una marca concreta)
  [marca]/
    marca.md             ← ficha de identidad: la fuente de verdad de la marca
    logos/ fuentes/ musica/ recursos/
    referencias/         ← videos y capturas de ejemplo de estilo (solo inspiración)
    plantillas/          ← composiciones HyperFrames aprobadas
entrada/[marca]/         ← videos crudos del usuario (SOLO LECTURA)
salida/[marca]/
  AAAA-MM/               ← videos finales del mes
  registro.md            ← registro de cada video producido
  copys/                 ← textos para publicar con hashtags (los guarda el panel)
borradores/              ← previews, pruebas, snapshots (desechable)
proyectos/[marca]-[nombre]/  ← composiciones en trabajo
material-externo/[marca]/ ← clips que el usuario genera fuera (Google Flow…) y sube al panel (SOLO LECTURA)
virales/[marca]/         ← ejemplos virales con enlace y análisis (solo inspiración, como las referencias)
```

`[marca]` es siempre el **slug** de la marca (minúsculas, sin espacios ni tildes; ej. `cafeluna`),
igual al nombre de su carpeta en `marcas/`.

## Reglas permanentes

### 1. Identificar la marca antes de nada
- Antes de cualquier video, identifica para qué marca es. Si no está 100 % claro (por el comando,
  la ruta del archivo o lo que dijo el usuario), **pregunta. Nunca asumas.**
- Si la marca no existe en `marcas/`, ofrece darla de alta con `/nueva-marca`.

### 2. Usar SOLO los recursos de esa marca
- Lee siempre `marcas/[marca]/marca.md` completo antes de empezar.
- Usa **exclusivamente** logos, colores, fuentes, música y recursos de `marcas/[marca]/`.
- Prohibido: copiar recursos de otra marca, usar colores/fuentes "parecidos" de otra marca, reutilizar
  una plantilla de otra marca, o usar música/imágenes genéricas sin autorización.
- Cuando trabajes en una marca, no abras ni leas carpetas de otras marcas salvo que el usuario lo pida.
- Copia a la carpeta del proyecto solo los archivos de la marca correspondiente.

### 3. Datos faltantes: avisar antes de inventar
- Si `marca.md` tiene campos `[PENDIENTE]` que afectan al video, o faltan archivos (logo, fuentes,
  música), **avisa al usuario y pregunta** antes de rellenar con suposiciones.
- Si el usuario autoriza un valor provisional, anótalo como provisional y no lo guardes en `marca.md`
  sin su aprobación.

### 4. Flujo de trabajo obligatorio
a) **Confirmar** marca, objetivo, formato (9:16 / 16:9 / 1:1 / 4:5) y duración.
b) **Proponer** guion o estructura de escenas (tabla: tiempo · escena · texto en pantalla · visual · audio)
   y **esperar aprobación explícita**. No construyas nada antes.
c) **Crear** la composición en `proyectos/[marca]-[nombre]/`.
d) **Previsualizar**: `snapshot` de fotogramas clave + render de prueba corto en calidad `draft`
   a `borradores/`. Mostrárselo al usuario.
e) **Aplicar** sus cambios (repetir d si son relevantes).
f) **Renderizar final** a `salida/[marca]/[AAAA-MM]/` con el nombre correcto y actualizar el registro.

No saltes pasos aunque la petición parezca simple. Si el usuario pide explícitamente saltar uno, hazlo
y dilo.

### 5. Nombres de archivo
`[marca]_[tipo]_[tema]_[AAAA-MM-DD]_[formato].mp4`
- `tipo`: reel, short, youtube, anuncio, historia, clip, intro…
- `tema`: kebab-case, sin tildes (ej. `promo-otono`)
- `formato`: `9x16`, `16x9`, `1x1`, `4x5`
- Ejemplo: `cafeluna_reel_promo-otono_2026-10-06_9x16.mp4`
- Si ya existe, añade `_v2`, `_v3`… antes de `.mp4`. Nunca sobrescribas un final.

### 6. Plantillas
Cuando al usuario le guste un estilo, guárdalo en `marcas/[marca]/plantillas/[nombre-plantilla]/`
(la composición HTML limpia, sin medios pesados del video concreto, con variables
`data-composition-variables` para textos/colores) y añade una fila en la sección
"Plantillas aprobadas" de su `marca.md`. Antes de crear un video, revisa si hay plantillas aprobadas
que encajen y ofrécelas.

### 6b. Referencias de estilo
- `marcas/[marca]/referencias/` contiene ejemplos del estilo que el usuario quiere. Son **solo
  inspiración**: nunca se insertan en un video ni se copian sus logos, textos, música o marcas de agua
  (suelen ser contenido de terceros).
- Para analizar un video de referencia: `ffprobe`, extraer fotogramas a
  `borradores/[marca]-referencias/` (p. ej. `ffmpeg -i ref.mp4 -vf fps=1 ...` o en los cortes con
  `select='gt(scene,0.3)'`), leerlos como imágenes y transcribir el audio si hace falta. Describe en
  términos concretos: tipo y posición de subtítulos, colores, tipografía aparente, ritmo de cortes,
  zooms, transiciones, gráficos, uso de logo/CTA, música.
- Presenta el análisis al usuario, deja que lo corrija y **solo con su aprobación** anótalo en la
  tabla "Referencias de estilo" de su `marca.md` (y, si aplica, en las secciones 6 y 7 de la ficha).
- Antes de producir, revisa esa tabla: respeta lo de "Tomar" y "Evitar". Si la ficha y una
  referencia se contradicen, manda la ficha; pregunta si hay duda.
- Las referencias de una marca nunca se usan para otra.

### 6c. Calidad y técnica
- Antes de proponer o construir un video, aplica `docs/TECNICAS-AVANZADAS.md` (contención, transiciones
  por objeto, ritmo al beat, lista negra de efectos). La ficha de la marca manda si hay conflicto.
- En el paso b) muestra, junto al guion, el mapa de ritmo (qué pasa en cada beat) cuando haya música.
- Para explicativos 3D tipo "N impactos/causas" (sin video real), sigue `docs/GUIA-VIDEO-EXPLICATIVO-3D.md`: guion con
  fórmula fija, voz definitiva antes de animar y tiempos calculados desde la voz.
- En el paso d), además de `check` y `snapshot`, corre
  `python herramientas/qa_video.py <video> --cortes <tiempos de cortes intencionales>` sobre el render
  de prueba y corrige cualquier salto marcado "REVISAR" antes de mostrarlo.

### 7. Registro
Tras cada render final, añade una fila a `salida/[marca]/registro.md`:
`| fecha | archivo | formato | duración | descripción |`
(créalo con encabezado si no existe). Obtén la duración real con `ffprobe`.

### 8. `entrada/` es intocable
Nunca borres, muevas, renombres ni modifiques nada en `entrada/`. Solo se lee. Cualquier conversión,
recorte o extracción de audio se escribe en `proyectos/` o `borradores/`.

### 9. Aprendizajes
Cuando el usuario corrija algo que aplica a futuro ("más grande", "sin rebotes"), propón anotarlo en
"Notas y aprendizajes" del `marca.md` de esa marca.

## Herramientas instaladas

- **HyperFrames CLI** (local en `node_modules`): usar siempre `npx hyperframes …`.
- **Skills de HyperFrames** en `.claude/skills/`. Para cualquier video, carga primero la skill
  `hyperframes` (router) y deja que elija el flujo: `talking-head-recut`, `embedded-captions`,
  `general-video`, `motion-graphics`, `music-to-video`, etc. Las reglas de este archivo mandan sobre
  las de las skills cuando entren en conflicto (marca, aprobación de guion, rutas y nombres).
- **FFmpeg / FFprobe** 8.1 (en PATH).
- **Transcripción en español**:
  - Principal: `npx hyperframes transcribe <archivo> -l es -d <dir-proyecto>` (motor Parakeet TDT 0.6B v3,
    local, soporta español; genera `transcript.json` con tiempos por palabra).
  - Alternativa: `faster-whisper` en Python (`WhisperModel("small" | "medium", device="cpu",
    compute_type="int8")`, `language="es"`). Fijar `PYTHONIOENCODING=utf-8` al imprimir.
    Nota: requiere `av<16` (ya instalado av 15.1).
  - **Nunca** uses modelos `*.en` para contenido en español.
- Otros comandos útiles: `npx hyperframes init <dir> --resolution portrait --non-interactive`,
  `lint`, `check`, `snapshot --at 1,5,10 -o borradores/...`, `preview`,
  el render a MP4 va aparte (punto siguiente).
- **Para sacar MP4 usa siempre** `python herramientas/render_mp4.py <proyecto> -o <salida.mp4>` con `--crf 23` (prueba) o
  `--crf 12` (final), en vez de `hyperframes render` directo: con FFmpeg 8.1 el MP4 directo sale con una franja negra de
  8 píxeles a la derecha en videos de 1080 de ancho.

## Resoluciones
| Formato | Preset HyperFrames | Píxeles |
|---|---|---|
| 9x16 | `portrait` | 1080×1920 |
| 16x9 | `landscape` | 1920×1080 |
| 1x1 | `square` | 1080×1080 |
| 4x5 | — (manual) | 1080×1350 |

## Comandos del estudio
- `/nueva-marca [nombre]` — da de alta una marca y guía el llenado de la ficha.
- `/marcas` — lista las marcas y qué les falta.
- `/editar [marca] [video]` — edita un video crudo de `entrada/` con el estilo de la marca.
- `/crear [marca] [idea]` — crea un video desde cero.
- `/shorts [marca] [video]` — extrae los mejores clips de un video largo.
- `/peticiones [id]` — atiende las peticiones guardadas en el panel local (`Abrir panel.bat` en Windows, `bash abrir-panel.sh` en Mac y Linux; código en `panel/`, datos en `peticiones/`).
- `/voz-google` — genera la voz de una petición en Google AI Studio con el Chrome del usuario; solo lo lanza el botón del panel.
- `/flow` — genera un clip en Google Flow con el Chrome del usuario; solo lo lanza el botón del panel, con tope de créditos.
- `/copys` — escribe los copys con hashtags de una entrega; lo lanza el panel, que guarda el resultado.
- `/virales [marca] [tema]` — investiga tendencias y las guarda en la sección Virales del panel.
