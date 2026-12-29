# Técnicas avanzadas (aprendidas de awesome-opus5-5-videos)

Fuente: https://github.com/yihui-dev/awesome-opus5-5-videos (853 prompts de videos virales hechos con
código). Revisado el 2026-10-12. Los prompts son de sus autores: aquí solo se resumen **técnicas y
criterios**, no se copian sus videos ni sus marcas.

Estas reglas complementan `CLAUDE.md`. Si chocan con la ficha de una marca, **manda la ficha**.

---

## 1. Dirección: la elegancia viene de la contención

Lo que separa un video "premium" de una plantilla:

1. **Una toma = una idea.** Unas 4 ideas visuales en 15 s; no 10.
2. **Los primeros 1.5 s ya deben verse caros**, y el primer momento de producto llega antes de 2 s.
   Nada de intros de logo de 5 s.
3. **Arco, no lista de características.** Ej.: *problema → control → claridad → marca*
   (para una tienda: *problema → producto → prueba → pide el tuyo*).
4. **Muéstralo, no lo expliques.** Textos de 2–4 palabras por escena.
5. **Tiene que funcionar sin sonido.**
6. **Movimiento con peso:** curvas suaves (nunca lineales), elementos que empiezan y terminan
   escalonados, no todos en el mismo cuadro.
7. **Profundidad con moderación:** perspectiva, paralaje suave, escala, separación de planos.
8. **Ningún efecto existe solo porque "se ve cool".**
9. **Final con quietud:** el último cuadro debe sostenerse lo suficiente para leerse.
10. **Si es loop: último cuadro = primer cuadro.**

**Lista negra** (salvo que la ficha de la marca los pida o haya una razón clara):
fundidos cruzados, glitch, paneo rápido cada 2 s, zoom con desenfoque repetido, lluvia de
partículas, brillos por todos lados, vidrio esmerilado en todo, tarjetas 3D girando sin motivo,
zoom constante, UI que rebota, 20 estilos de animación distintos, párrafos largos en pantalla.

## 2. Transiciones por objeto (la más importante)

La meta: que el espectador piense *"claro, la siguiente escena salió de eso"*.

- **Geometría compartida / match cut:** un elemento de la escena A se convierte en la escena B
  (el frasco viaja y aterriza en la siguiente composición; un precio se vuelve el botón del CTA;
  una línea dorada se vuelve el borde de una tarjeta).
- **Inundación (flood):** una forma (círculo, píldora, botella) crece hasta cubrir todo el cuadro
  y se contrae en la escena siguiente. Debe sobrepasar las esquinas y durar ~0.3 s.
- **Iris de 6 aspas:** se cierra sobre un elemento y se abre sobre la foto/escena nueva.
- **Revelado por máscara:** el texto sube desde una línea (ya lo usamos).
- **Cámara que atraviesa** un elemento de la interfaz o del producto.
- **Cortes secos** solo cuando el golpe rítmico lo pide (p. ej., en el beat).

## 3. Ritmo: el video va al compás

- Elegir pista (~100–128 BPM) y hacer un **mapa de beats**: algo pasa en cada beat; los cambios
  grandes caen en el *drop*; la parte tranquila en el *breakdown*.
- HyperFrames lo calcula: `npx hyperframes beats` (escribe `beats/<audio>.json`).
- Para TikTok con sonido en tendencia: se puede **cortar al ritmo de la pista en tendencia**
  aunque el audio se agregue después en la app (mismo BPM y primer beat alineado).
- Cada efecto cae en el golpe de la imagen, medido, no "a ojo" (sección 3b).

## 3b. Sonido: la voz manda y cada efecto tiene un motivo

La mezcla no se hace a mano: `python herramientas/sonido.py` mide la voz, la música y la imagen, y la hace igual en todos los
videos. No escribas volúmenes que bajen con la voz ni uses `carve.mjs` de la skill `hyperframes-audio`: aquí dejó la música casi muda.

| Cuándo | Orden | Qué hace |
|---|---|---|
| Tras el render de prueba | `mejorar <proyecto> --video <prueba.mp4>` | La música deja hueco a la voz y sube en las pausas; los efectos que iban a destiempo pasan al cuadro donde se mueve la imagen, los demasiado fuertes o bajos se corrigen y las repeticiones suenan distintas |
| Enseguida | `version <proyecto> <prueba.mp4> -o <prueba_v2.mp4>` | La misma imagen con esa mezcla, en segundos. **Esa** es la prueba que se enseña |
| Tras el render final | `revisar <proyecto> --video <final.mp4>` | Comprueba el sonido y deja el resultado en el panel |
| Versión sin música, efectos o voz | `version <proyecto> <final.mp4> --sin musica -o <salida.mp4>` | Otra versión del mismo video, sin renderizar |
| Falta un efecto | `crear "a heavy wooden box dropped" -o marcas/[marca]/recursos/sfx/caja.wav --tomas 3` | Lo crea en esta computadora, si Earshot está instalado (es opcional) |

**Al construir**
- Cada `<audio>` va en `index.html` con `data-audio-group="voz"`, `"musica"` o `"efectos"`. Dentro de una subcomposición no se mide.
- **Pocos efectos.** Con voz, unos 5 cada 10 s como mucho: gancho, cambio de mundo, palabra o dato clave, golpe físico y cierre. La
  mayoría de los cortes va mejor sin sonido. Sin voz, los efectos pueden marcar el ritmo.
- **Que suene a lo que se ve:** mismo material, tamaño y velocidad. Un golpe solo grave no se oye en un celular: elige uno con cuerpo.
- **Antes de una revelación, calma:** medio segundo casi en silencio o una subida corta, y el golpe pega más.
- `data-sonido="fijo"` deja un efecto o la música tal como los pusiste (un sonido que se adelanta a propósito, por ejemplo);
  `"suave"` y `"fuerte"` cambian el nivel de un efecto. El volumen que pongas se respeta si es razonable: solo se corrige lo que se sale.
- Donde nadie habla durante más de cuatro segundos, la música conserva el volumen que le pusiste.
- La ficha manda: si pide la música baja con voz, `mejorar --musica suave`; si la quiere protagonista, `--musica fuerte`.

**Después**
- La prueba para `mejorar --video` va completa: con un fragmento no se sabe qué cuadro es cuál.
- Si cambias tiempos o textos, repite `mejorar`: no acumula cambios. La copia anterior queda en `borradores/sonido/`.
- Cada REVISAR se corrige o se explica. "Demasiados barridos" se arregla quitando, no bajando.
- El volumen final (**-14 LUFS**, pico por debajo de -1 dB) lo pone `render_mp4.py`: no normalices aparte.

**De dónde salen los efectos:** primero `recursos/sfx/` de la marca; luego la librería de HyperFrames
(`.claude/skills/media-use/audio/assets/sfx`, licencia en su `CREDITS.md`); si ninguno encaja, `crear`, con la petición en inglés: qué
es, de qué material, qué tamaño y cómo se mueve. Lo descargado se anota con su página y licencia en
`marcas/[marca]/musica/LICENCIAS.md`; lo creado se anota solo.

## 3c. Escenas 3D con Blender

`python herramientas/blender.py` arma y calcula una escena sin abrir ventanas, y FFmpeg la deja en un video que entra en HyperFrames como
cualquier otro clip. Es opcional: si `revisar` dice que no está instalado, sigue sin él o cuéntaselo al usuario; no lo instales tú.

**Cuándo vale la pena:** vidrio, metal, líquido y luz de estudio de verdad; detalles de cerca; un logo o un título con volumen. Para tarjetas,
iconos y texto que se lee, HyperFrames es más rápido y nítido. Para personas, calles o naturaleza, Google Flow.

**Un producto que se vende nunca se modela a ojo:** el cliente vería algo que no va a recibir. Usa su foto recortada (`k.foto`) o un modelo
3D suyo (`k.modelo`). Un objeto genérico sí se puede inventar, y se dice en el guion.

| Paso | Orden |
|---|---|
| 1. Ver las piezas que hay | `python herramientas/blender.py piezas` y los ejemplos de `herramientas/escenas3d/ejemplos/` |
| 2. Escribir la escena | `proyectos/[proyecto]/3d/[toma].py`, solo con colores, logo y fuentes de la marca |
| 3. Mirar fotos y corregir | `fotos <escena.py> -o borradores/[proyecto]/3d-v1.jpg --en 0.5,2,4` (segundos). Dice también cuánto tardará el video final |
| 4. Ver el movimiento | `video <escena.py> -o borradores/[proyecto]/3d-prueba.mp4 --prueba` |
| 5. Calidad final | `video <escena.py> -o proyectos/[proyecto]/assets/[toma].mp4 --minutos 8`, y se repite hasta que diga "Listo" |
| Encima de otro video | `… -o assets/logo.webm --transparente`, en un `<video muted>` como los demás |

- **Una cosa a la vez:** no calcules una escena mientras `render_mp4.py` saca un video. Juntos agotan la memoria y los dos tardan más.
- **Primero la foto, después el movimiento.** No saques video hasta que las fotos estén bien: una foto tarda segundos y un video, minutos.
- **La prueba que ve el usuario lleva la toma de `--prueba`,** que sale en 2 o 3 minutos: es más pequeña y se mueve a saltos, díselo en la
  nota. La de calidad final se calcula cuando la apruebe.
- **Si el final pasa de 40 minutos,** acorta la toma o repártela con otras de HyperFrames. El vidrio de cerca es lo que más tarda.
- **En vidrio y metal lo que se ve son los reflejos.** Pocas luces, grandes y de orilla suave; negro alrededor. Si algo se ve plano, mueve un
  panel antes que añadir otro. `k.barrido` hace cruzar un destello: uno por toma.
- **Un logo de metal necesita detrás algo que no brille:** una placa satinada (`k.mate`). Una barnizada refleja la luz de frente, se ve gris y
  le quita contraste. En letras delgadas usa un `canto` pequeño (.005); si no, son puro borde.
- **Un movimiento por toma, lento:** se mueve la cámara o el producto, no los dos. Mejor tres tomas cortas (detalle, logo, completo) que una
  vuelta entera.
- `lente` 80 para el producto completo y 100 a 120 para detalles; `desenfoque` .3 y .7. Deja aire arriba y abajo para los textos.
- **Los textos que se leen van en HTML**, encima del clip. En 3D, solo una o dos palabras grandes. Si el texto cae sobre un reflejo,
  oscurece el piso con un degradado que entre un poco antes.
- Con fotos o colores exactos de la marca, `COLOR = 'exacto'`. El aspecto normal, `'foto'`, los suaviza como una cámara.
- El clip sale sin sonido: los efectos y la música van en `index.html`, como en la sección 3b.

## 4. Recursos visuales de alto nivel

| Técnica | Para qué | Notas |
|---|---|---|
| Resortes en forma cerrada | Movimiento con rebote físico sin estado | Seek-safe; un resorte por cambio y se suman |
| Vidrio líquido | Texto o píldoras de "vidrio" sobre fotos | SVG `feDisplacementMap` con mapa de distancia + borde de luz; clonar la escena detrás (no `backdrop-filter: url()`) |
| Goo (gotas que se funden) | Formas que se unen/separan como líquido — ideal para perfume | blur + umbral de alfa, componer el original encima |
| Desenfoque de movimiento real | Movimientos rápidos más cinematográficos | Varios subcuadros por cuadro mezclados (ver `hyperframes-animation/references/motion-blur.md`) |
| Iris, flood, morph de formas | Transiciones por objeto | Ver sección 2 |
| Tipografía variable | Palabras que se "comprimen" como acordeón | Eje `wdth` + escala |
| Footage sincronizado | Clips reales dentro del video | Re-codificar todo-intra (`ffmpeg -g 1`) si hay saltos al buscar cuadros |

## 5. Control de calidad automático

Antes de enseñar un video al usuario:

1. `npx hyperframes check` (lint, contraste, layout).
2. **Un cuadro por escena/beat** revisado a tamaño celular (`snapshot`).
3. **Saltos de un cuadro y bucles:**
   `python herramientas/qa_video.py <video.mp4> --cortes 3.0,7.0,...`
   Detecta cuadros que cambian 3× más que sus vecinos (algo aparece/desaparece de golpe),
   cuadros negros/blancos y si el último cuadro empata con el primero (loops).
   *Primera prueba (2026-10-12): encontró que el celular de la escena web desaparecía a media
   pantalla en un video real; corregido.*
4. Determinismo: cada cuadro depende solo de su tiempo (sin relojes, sin azar sin semilla).

## 6. Formatos

- Diseñar el vertical **de origen**; no recortar un horizontal.
- Si se hace master 16:9, mantener lo importante dentro de la zona segura 9:16 central.
- 30 fps está bien para TikTok; 60 fps para piezas con mucho movimiento.

## 7. Cómo pedir un video (plantilla de brief)

Estructura que usan los mejores prompts del repo, adaptada al estudio:

```
<insumos>   Qué fotos, clips, pista musical y textos hay (o pedírselos al usuario).
<dirección> Referencia de estilo + qué evitar (lista negra) + tipografías y colores de la ficha.
<estructura> Mapa de beats: qué pasa en cada beat, dónde cae el drop, cómo cierra (loop sí/no).
<técnica>   Formato, fps, transiciones por objeto, efectos especiales a usar.
<inicio>    Mostrar mapa de beats + 4 cuadros clave ANTES de construir el video completo.
```

