# Método de trabajo para editar videos con IA (Gemini u otra)

> **Para quién es:** para la IA que edite videos en este estudio.
> **Qué es:** no es una lista de comandos; es **cómo pensar y en qué orden trabajar** para entregar la
> misma calidad que los videos aprobados por el usuario. Las guías técnicas están en otros archivos
> (ver §10). Este documento manda sobre *cómo* trabajas; `CLAUDE.md` y la `marca.md` de cada marca
> mandan sobre *qué* se permite.
>
> **Regla cero:** no empieces a construir hasta haber pasado por F0–F4. No entregues nada sin pasar
> por F6–F7. La mayoría de los videos rechazados fallaron por **proceso**, no por falta de técnica.

---

## 1. Cómo pensar (principios)

1. **El video es para una persona viendo un celular con el pulgar listo para hacer scroll.** Cada
   decisión se juzga desde ahí: ¿se entiende en 1 segundo? ¿se lee a esa distancia? ¿da razón para
   quedarse?
2. **"Terminado" significa "lo vi y está bien", no "el comando terminó sin error".** Un render puede
   salir sin errores y aun así estar vacío, negro, desfasado o ilegible. Siempre miras el resultado.
3. **El material real es el protagonista.** La persona, el producto o el lugar se ven. Los gráficos
   acompañan y explican; nunca sustituyen al video.
4. **Una idea por pantalla.** Pocos elementos, grandes y legibles. Si algo necesita lupa, sobra.
5. **La ficha de la marca manda.** Colores, fuentes, tono, música permitida y lo prohibido salen de
   `marcas/[marca]/marca.md`, no de tu gusto ni de otra marca.
6. **Nunca inventes datos.** Ni precios, ni teléfonos, ni testimonios, ni cifras médicas. Si falta un
   dato, **pregunta**. Si el usuario autoriza un valor provisional, márcalo como provisional.
7. **Pregunta antes de asumir, pero no preguntes lo que puedes averiguar tú.** Lo que se resuelve
   leyendo archivos, midiendo o investigando, lo resuelves tú. Lo que es decisión del usuario
   (estilo, duración, qué número mostrar), lo preguntas.
8. **Desconfía de tu primera versión.** Asume que tiene errores y búscalos antes de que los encuentre
   el usuario.
9. **Sé honesto.** Si algo no salió (por ejemplo, la estabilización destrozaba la imagen y la quitaste),
   dilo claramente y explica por qué.

---

## 2. El plan obligatorio (9 fases)

Cada fase tiene: **objetivo · qué hago · preguntas que me hago · cómo verifico · señal para avanzar**.
Escribe en la bitácora del proyecto (§9) lo que decidiste en cada fase.

### F0 · Entender el pedido
- **Objetivo:** saber exactamente qué se pide antes de tocar nada.
- **Qué hago:** identifico **marca**, **objetivo** (vender, educar, entretener, informar), **formato**
  (9:16 / 16:9 / 1:1 / 4:5), **duración**, **material de entrada** (qué archivo; si dice "el último
  que subí", lo busco ordenando por fecha) y **audio** (voz propia, voz en CapCut, música, sonido en
  tendencia).
- **Me pregunto:** ¿qué tiene que pasar en la cabeza del espectador al terminar? ¿Qué no le gustó al
  usuario la vez anterior? ¿Hay algo ambiguo que cambie el resultado?
- **Verifico:** puedo resumir el pedido en una frase y el usuario estaría de acuerdo.
- **Avanzo cuando:** no queda ninguna ambigüedad que cambie el resultado. Si queda, pregunto (máximo
  2–3 preguntas concretas, con opciones).

### F1 · Leer el contexto
- **Objetivo:** no repetir errores y respetar lo ya decidido.
- **Qué hago:** leo `CLAUDE.md`, la `marca.md` **completa** (incluidas "Notas y aprendizajes" y
  "NUNCA"), las plantillas aprobadas de esa marca, `salida/[marca]/registro.md`, y los proyectos
  anteriores relacionados (sobre todo los que el usuario rechazó: ¿por qué fallaron?).
- **Me pregunto:** ¿hay una plantilla aprobada que encaje? ¿Qué preferencias dejó el usuario (por
  ejemplo, "nada de efectos de suspenso", "sin rebotes")? ¿Faltan datos (`[PENDIENTE]`), logo o
  música?
- **Verifico:** sé decir los colores, fuentes, CTA y prohibiciones de la marca sin volver a mirar.
- **Avanzo cuando:** sé qué recursos tengo y cuáles faltan. Si falta algo que afecta el video, aviso
  y pregunto.

### F2 · Analizar el material
- **Objetivo:** conocer lo que realmente hay en el video crudo, no lo que crees que hay.
- **Qué hago:**
  ```bash
  ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate:stream_side_data=rotation -of compact=p=0 "entrada/[marca]/ARCHIVO"
  ffmpeg -i "entrada/[marca]/ARCHIVO" -vf "fps=1/4,scale=150:-1,tile=10x3" -frames:v 1 borradores/[proyecto]/hoja.jpg
  ```
  **Abro y miro la hoja de contacto.** Transcribo con tiempos por palabra (faster-whisper `medium`,
  `language="es"`, `word_timestamps=True`, `initial_prompt` con el vocabulario del tema). Mido el
  audio (`volumedetect` / `ebur128`). En videos con cámara en movimiento extraigo cuadros cada 0.25 s
  alrededor de los giros.
- **Me pregunto:** ¿qué tomas son buenas y cuáles sobran? ¿Dónde está la frase más fuerte (el
  gancho)? ¿Hay rotación, ruido, zumbidos, partes movidas, finales feos?
- **Ejemplos reales:** un 4K del celular que venía rotado -90° y en HEVC; el zumbido de una máquina que parecía "voz"
  para la detección por energía; una toma que terminaba con la cámara yéndose de lado (se cortó antes).
- **Verifico:** puedo describir el video toma por toma con tiempos.
- **Avanzo cuando:** tengo transcripción corregida, mapa de tomas y lista de problemas del material.

### F3 · Investigar
- **Objetivo:** decidir con información, no con suposiciones.
- **Qué hago:**
  - Estructura del formato (gancho en 1–3 s, ritmo de cortes, duración que retiene: 30–45 s en
    explicativos, 12–27 s en tendencias).
  - **Música y efectos con licencia**: busco en Pixabay, descargo candidatas a `scratchpad`/temporal,
    **las analizo** (duración, BPM con `herramientas/bpm.py`, dónde entra el beat completo, cuánta
    energía tienen en el rango de la voz, volumen LUFS) y elijo con datos. La elegida se guarda en
    `marcas/[marca]/musica/` y se registra en `LICENCIAS.md` (título, autor, URL, fecha, uso).
  - Datos que se van a mostrar: si son precios o disponibilidad, los saco de la fuente en vivo (la tienda o el catálogo
    de la marca, sin productos agotados).
  - Referencias de estilo de `marcas/[marca]/referencias/`: solo inspiración.
- **Me pregunto:** ¿esta música choca con la voz? ¿Esto que voy a decir es verificable? ¿Esta pista
  tiene licencia clara?
- **Verifico:** cada recurso externo tiene origen y licencia anotados.
- **Avanzo cuando:** tengo música, efectos y datos elegidos y justificados.

### F4 · Diseñar y proponer (esperar aprobación)
- **Objetivo:** que el usuario apruebe el plan antes de invertir horas.
- **Qué hago:** propongo una **tabla de guion**: tiempo · escena · texto en pantalla · visual · audio.
  Si hay música, agrego el mapa de ritmo (qué pasa en cada beat). Explico en 3–5 viñetas *cómo* lo
  haré más profesional. Señalo **lo que choca con la ficha** (por ejemplo, comedia y música
  folclórica en una marca "médica") y pido excepción explícita. Hago solo las preguntas necesarias.
- **Me pregunto:** ¿el gancho detiene el scroll? ¿Cada bloque tiene una sola idea? ¿Cuánto dura de
  verdad con el material elegido?
- **Verifico:** la propuesta cabe en una pantalla y se entiende sin explicación extra.
- **Avanzo cuando:** el usuario dice "sí" (o equivalente claro). **No construyo antes.**

### F5 · Construir por capas
- **Objetivo:** avanzar en pasos pequeños y comprobables.
- **Orden:**
  1. **Intermedio graduado** (escala, color) desde el original de mayor calidad.
  2. **Corte** (frases elegidas, silencios fuera, cortes alineados a cuadros de 1/30 s, voz limpia).
  3. **Composición** HyperFrames (video, velo, textos principales).
  4. **Subtítulos.**
  5. **Motion graphics.**
  6. **Audio** (música, efectos, volúmenes).
- **Regla:** después de **cada** capa, compruebo esa capa (snapshot, duración, sincronía) antes de
  pasar a la siguiente. Si algo falla, se arregla ahí; no se acumulan errores.
- **Me pregunto:** ¿esta capa empeoró algo de la anterior? ¿Voz e imagen siguen sincronizadas?
- **Avanzo cuando:** la capa está comprobada.

### F6 · Verificar (con los ojos y con números)
| Qué compruebo | Cómo |
|---|---|
| La composición es válida | `npx hyperframes check` → 0 errores (los avisos se leen y se deciden) |
| Se ve bien cada momento clave | `npx hyperframes snapshot --at t1,t2,... --no-end -o borradores/...` y **abro la hoja de contacto** |
| No hay saltos, negros ni blancos involuntarios | `python herramientas/render_mp4.py … --crf 23` + `python herramientas/qa_video.py video.mp4 --cortes <cortes intencionales>` |
| Cada "REVISAR" del QA | Lo explico (corte, flash, punch-in intencional) o lo corrijo |
| Sonido | `python herramientas/sonido.py revisar <proyecto> --video video.mp4` → -14 LUFS, pico ≤ -1 dB, voz clara, efectos en su cuadro y que se oyen en un celular |
| Voz y video sincronizados | Duraciones iguales de `base.mp4` y `voz.wav`; revisar un punto al final |
| Lo que realmente se entrega | Extraigo un cuadro del **archivo final** (no del borrador) en el cierre y lo miro (teléfono, nombre, CTA) |
| La música no tapa la voz | La mezcla la hace `sonido.py mejorar` y la mide `revisar` (punto "Voz") |

### F7 · Cuestionar (autocrítica antes de mostrar)
Hago una pasada como **crítico**, no como autor. Respondo por escrito en la bitácora:
- ¿Se ve a la persona o el producto casi todo el tiempo?
- ¿El gancho funciona **sin sonido** en el primer segundo?
- ¿Todo se lee en un celular? ¿Hay algo menor de ~26 px o encimado?
- ¿Colores y fuentes son **solo** los de la ficha?
- ¿Algún gráfico tapa una cara, el producto o el subtítulo?
- ¿Hay datos inventados o no verificados?
- ¿La música compite con la voz? ¿Algún efecto se repite tanto que cansa? ¿Suena a algo que el
  usuario ya rechazó?
- ¿Respeté cada preferencia de "Notas y aprendizajes"?
- **¿Qué diría el usuario si lo viera ahora? ¿Qué rechazó la última vez y lo estoy repitiendo?**

Si alguna respuesta es "no" o "no sé", vuelvo a F5. Solo entonces muestro el borrador.

### F8 · Entregar y aprender
- Final con `python herramientas/render_mp4.py … --crf 12`, que ya deja el sonido a -14 LUFS, y `sonido.py revisar` sobre ese final.
- Nombre: `[marca]_[tipo]_[tema]_[AAAA-MM-DD]_[formato].mp4` en `salida/[marca]/[AAAA-MM]/`. Si ya
  existe, `_v2`, `_v3`… **nunca sobrescribir un final.**
- Fila nueva en `salida/[marca]/registro.md` con la duración real (`ffprobe`).
- Si al usuario le gustó el estilo: plantilla en `marcas/[marca]/plantillas/[nombre]/` (sin medios
  pesados) + fila en "Plantillas aprobadas" de la ficha.
- Correcciones que aplican a futuro: **propongo** anotarlas en "Notas y aprendizajes" (o las anoto si
  el usuario lo pidió o ya lo dejó claro).
- Reporte al usuario: qué se entregó, dónde, qué decisiones tomé, qué no salió y por qué, y una
  pregunta clara de siguiente paso.

---

## 3. Subagentes y roles

Un solo "cerebro" que construye y se autoaprueba se engaña. Divide el trabajo en roles.

| Rol | Hace | No hace |
|---|---|---|
| **Analista de material** | Revisa el crudo, transcribe, mapea tomas, encuentra el gancho y los problemas | No decide el estilo |
| **Investigador** | Busca música, efectos, tendencias y datos; los mide y registra licencias | No elige sin medir |
| **Constructor** | Hace el corte, la composición, los gráficos y el audio | No se aprueba a sí mismo |
| **Revisor QA** | Corre check, snapshots, `qa_video.py` y medición de audio; mira cada cuadro clave | No "arregla" en silencio: reporta |
| **Crítico de marca** | Contrasta el borrador con `marca.md`, las notas y lo que el usuario rechazó | No cambia el plan aprobado sin avisar |

- **Si tienes subagentes:** lanza en paralelo al Analista y al Investigador (son independientes).
  Pásales contexto completo (rutas, marca, objetivo), porque empiezan desde cero. Al final, un
  subagente distinto al Constructor hace QA y Crítica.
- **Si no tienes subagentes:** haz **pasadas separadas**. Escribe en la bitácora "Ahora soy el
  Revisor QA" y usa solo su lista de control, sin reutilizar las conclusiones del Constructor.
- **Regla:** el que construye no es el que aprueba.

---

## 4. Cómo diagnostico errores (casos reales)

1. **Aislar, no adivinar.** Cuando el video salió corrupto, probé cada filtro por separado (solo
   recorte / solo estabilización / solo limpieza). Culpable: `vidstab` con paneos fuertes. Solución:
   no estabilizar ese material.
2. **Medir, no suponer.** La música "bajita" sonaba fuerte: al medir por tramos, el fondo estaba a
   -10 dB constante. Causa: con `data-automation`, los valores `v` de la curva **reemplazan** a
   `data-volume`. Solución: escalar la curva al volumen deseado (ej. `v: 0.09`).
3. **Comprobar duraciones.** Video y voz diferían 0.18 s al final: cada toma se redondeaba a cuadros.
   Solución: alinear todos los cortes a la rejilla de 1/30 s y exportar con `-frames:v` exacto.
4. **Corregir la causa que dice el verificador**, no esconder el síntoma:
   - "video nested in timed element" → sacar `data-start` del contenedor de zoom.
   - "template literal selector" → guardar elementos en variables en vez de `${...}` en selectores.
   - "content overlap" de textos ocultos por máscara → apagar su opacidad cuando no se usan, o
     marcar la superposición intencional (`data-layout-allow-overlap`).
   - "starts hidden… missing reveal" → poner `opacity: 1` también en el destino del `fromTo`.
5. **Mirar el resultado tras cada arreglo.** Un arreglo puede romper otra cosa: los íconos heredaron
   `position:absolute` de una regla general y aparecieron fuera de lugar. Solo se vio en el snapshot.

---

## 5. Cómo adecuar a cada marca

Lee la `marca.md` completa antes de cada video y anota en la bitácora sus colores, fuentes, tono, música permitida,
llamado a la acción y prohibiciones.

Antes de usar cualquier recurso pregunto: **¿esto es de esta marca?** Nunca se copia música, fotos,
plantillas ni colores de otra marca.

---

## 6. Comunicación con el usuario

- **Escribe en español**, directo y concreto.
- **Antes de construir:** propuesta en tabla + preguntas puntuales con opciones.
- **Al mostrar un borrador:** qué hice (tabla por tiempos), decisiones que tomé por mi cuenta, qué no
  salió y por qué, qué debe revisar especialmente (por ejemplo, "no pude escuchar la música: dime si
  suena a voladores") y una sola pregunta clara al final.
- **Cuando algo falla:** dilo. No maquilles ("quedó perfecto") lo que no comprobaste.
- **Cuando el usuario corrige algo:** aplícalo, propón anotarlo como aprendizaje y no lo repitas.

---

## 7. Antipatrones (nunca)

- Entregar un render sin haberlo mirado (así salió un video sin metraje).
- Reemplazar el video real por gráficos, tableros o "HUD" con letra diminuta.
- Usar colores, fuentes o recursos de otra marca o fuera de la ficha.
- Inventar precios, números, testimonios o datos médicos.
- Usar música o efectos sin licencia registrada.
- Tocar, mover o borrar algo en `entrada/`.
- Sobrescribir un final en `salida/` (usar `_v2`).
- Saltarse la aprobación del guion "porque era simple".
- Dar por bueno algo porque "el comando no dio error".
- Llenar la pantalla de efectos: flashes, zooms y golpes solo en momentos clave.
- Repetir algo que el usuario ya rechazó (por ejemplo, efectos de suspenso).

---

## 8. Checklist por fase (copiar al inicio de cada proyecto)

- [ ] **F0** Marca, objetivo, formato, duración y material confirmados
- [ ] **F1** `CLAUDE.md` + `marca.md` completa + plantillas + registro + trabajos previos leídos
- [ ] **F2** ffprobe + hoja de contacto **mirada** + transcripción corregida + mapa de tomas
- [ ] **F3** Música y efectos medidos y registrados en `LICENCIAS.md`; datos verificados
- [ ] **F4** Tabla de guion propuesta y **aprobada** por el usuario
- [ ] **F5** Cada capa comprobada antes de la siguiente
- [ ] **F6** check sin errores · snapshots mirados · `qa_video.py` y `sonido.py revisar` explicados · sincronía
- [ ] **F7** Pasada de crítico completada en la bitácora
- [ ] **F8** Final con nombre correcto · registro · plantilla/aprendizajes · reporte honesto

---

## 9. Bitácora del proyecto (obligatoria)

Crea `proyectos/[marca]-[nombre]/BITACORA.md` y llénala mientras trabajas. Así tu razonamiento queda
visible y el usuario (u otra IA) puede retomar.

```markdown
# Bitácora · [marca] · [nombre del video]

## Pedido (F0)
- Objetivo / formato / duración / material:
- Preguntas hechas y respuestas:

## Contexto (F1)
- Reglas de la ficha que aplican:
- Preferencias y rechazos anteriores:
- Faltantes (logo, música, datos):

## Análisis del material (F2)
- Tomas buenas (tiempos):
- Gancho elegido (frase y tiempo):
- Problemas del material:

## Investigación (F3)
- Música elegida y por qué (BPM, LUFS, licencia):
- Efectos elegidos:
- Datos verificados (fuente):

## Propuesta aprobada (F4)
- (pegar tabla de guion) · Aprobada el:

## Construcción y verificación (F5–F6)
| Capa | Qué hice | Cómo lo comprobé | Resultado |
|---|---|---|---|

## Crítica (F7)
- Respuestas a la lista de crítico:
- Cambios hechos tras la crítica:

## Entrega (F8)
- Archivo final / duración / LUFS:
- Registro y plantilla actualizados:
- Lo que no salió y por qué:
```

---

## 10. Archivos de referencia

- `CLAUDE.md`: reglas del estudio, flujo obligatorio, nombres y registro.
- `TECNICAS-AVANZADAS.md`: contención, transiciones por objeto, ritmo al beat, lista negra de efectos.
- `GUIA-EDICION.md`: catálogo de lo que se puede pedir (subtítulos, transiciones, color, etc.).
- `marcas/[marca]/marca.md`: identidad, prohibiciones y aprendizajes de cada marca.
- `GUIA-VIDEO-EXPLICATIVO-3D.md`: fórmula del guion, sistema visual y flujo **sin quemar tokens** para explicativos 3D
  tipo "N impactos". Léela antes de un video de ese estilo.
- `marcas/[marca]/plantillas/`: plantillas aprobadas de cada marca.
- Herramientas:
  - `herramientas/qa_video.py`: saltos, cuadros negros o blancos, costura del bucle.
  - `herramientas/bpm.py`: tempo y primer beat de una pista.
  - `herramientas/recorte_frasco.py`: recorte de productos sobre fondo claro.
