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
- **Efectos de sonido reales** (librería Pixabay de HyperFrames en `media-use/audio/assets/sfx`),
  cada uno colocado por su **pico medido**, no "a ojo".
- Normalizar a **-14 LUFS** (`npx hyperframes normalize-audio`).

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

