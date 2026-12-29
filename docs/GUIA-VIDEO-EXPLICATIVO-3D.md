# Guía · Video explicativo 3D ("N impactos", "N causas")

Qué hacer y en qué orden para un explicativo vertical de 30 a 40 s con un objeto 3D protagonista, sin gastar de más.
Complementa `METODO-DE-TRABAJO-IA.md` y `TECNICAS-AVANZADAS.md`. La ficha `marcas/[marca]/marca.md` manda siempre.
Para animar usa la skill `.agents/skills/animacion-3d-cine/SKILL.md`.

## 1. Cinco ideas que deciden todo

1. **El pulgar está listo para hacer scroll.** En el primer segundo tiene que haber movimiento, una palabra fuerte y una voz
   que le hable al espectador.
2. **La voz manda el reloj.** Guion aprobado → voz definitiva → tiempos sacados de sus palabras → animación. Animar con una
   voz provisional obliga a rehacer todo.
3. **Un objeto protagonista recorre todo el video.** Las escenas cambian alrededor de él. Uno solo, no cinco.
4. **Un "mundo" visual por bloque** (por ejemplo oscuro → claro → color de marca → oscuro → claro). El cambio de fondo anuncia
   el punto nuevo. Máximo 3 colores por escena, todos de la ficha.
5. **Cada dato tiene fuente o se vuelve palabra.** "28 % más" sin fuente → "*mucho* más". Sin promesas: en salud, dinero y
   seguridad revisa además las reglas de tu país.

## 2. Estructura del guion

| # | Bloque | Duración | Qué hace | Plantilla de frase |
|---|---|---|---|---|
| 1 | Gancho visual | 0–2 s | 3 palabras-golpe en pantalla, sin narrar (0.7 s cada una) | — |
| 2 | Gancho hablado | 0–3.5 s | Pregunta directa + consecuencia corta, desde el cuadro 0 | "¿[Situación cotidiana]? Tu [cosa] lo resiente." |
| 3 | Mapa | 3–4 s | Promete el contenido y lo nombra | "Hay [N] causas que casi nadie nota: A, B y C." |
| 4–6 | Puntos 01–03 | 4–6 s c/u | Una causa por punto, con una acción física | "Primero, A. [Verbo físico] + [qué pasa]." |
| 7 | La diferencia | 5–6 s | Antes y después, sin prometer | "Día tras día, eso se acumula." |
| 8 | Cierre | 4–5 s | Frase de la ficha + llamado a la acción | "[CTA habitual de la marca]" |

Total 34–40 s, unas 100–115 palabras. Propón **3 ganchos** (pregunta, metáfora, consecuencia) y deja que el usuario elija. El
guion va en tabla (tiempo · escena · texto en pantalla · voz) y **no se construye nada hasta la aprobación**.

### Redacción de la voz
- No narres listas de lugares u objetos: van en pantalla; la voz dice la idea.
- Frases de 12 palabras o menos, una idea cada una, sujeto claro.
- Verbos físicos y concretos: sacude, carga, empuja, llega a, comprime.
- Números escritos como se dicen ("cuarenta y cinco") y solo si tienen fuente.
- La pantalla resume en 2 líneas; nunca copia la frase entera de la voz.

## 3. Sistema visual

Usa los colores y las fuentes de la ficha. Lo que sí se repite entre marcas:

- Gancho oscuro con luz de contraste y un golpe grave en el cuadro 0.
- Mapa claro con las tres ideas, que se encienden con la voz.
- Cada punto: etiqueta "01 · …", título de 2 líneas, una acción 3D y una tarjeta de una sola palabra.
- Cierre limpio: logo, frase, botón y contacto, quietos el tiempo suficiente para leerse.
- Movimiento rápido en el gancho; suave en el resto (`power3.out`, 0.3–0.5 s). Sin glitch ni lluvia de partículas.
- Nada encimado: títulos en su franja (200 px o más desde arriba), 380 px libres abajo y 130 px a la derecha.

## 4. Sonido

Golpe grave al inicio · clic suave en cada palabra-golpe · la música entra fuerte en la palabra clave · barrido al cambiar de
mundo · impacto en la acción física · campanita en el cierre. Los tiempos de efectos y música **se calculan desde la voz**, nunca a
mano, y los volúmenes los pone `python herramientas/sonido.py mejorar` (`TECNICAS-AVANZADAS.md`, sección 3b).

## 5. Voz

- Usa la voz anotada en la ficha de la marca; nunca la de otra marca.
- Genera el guion completo en una sola llamada, para que la entonación sea natural, y verifica una vez con transcripción.
- No cambies de voz después de animar.

## 6. Flujo eficiente

| Paso | Qué hacer | Qué NO hacer |
|---|---|---|
| Contexto | Leer `marca.md`, esta guía y la plantilla | Leer `index.html` entero: busca con `grep` |
| Guion | Tabla + 3 ganchos + mapa de ritmo → una ronda de aprobación | Construir "para ver si le gusta" |
| Voz | Una llamada + una verificación | Cambiar de voz después de animar |
| Construir | Partir de una plantilla y calcular tiempos desde la voz | Poner tiempos a mano |
| Revisar | `npx hyperframes snapshot --at <inicio de cada escena>` | Renderizar todo para revisar un detalle |
| Borrador | Un render de prueba + `qa_video.py` + `sonido.py mejorar` | Acumular borradores sin mostrarlos |
| Final | `python herramientas/render_mp4.py … --crf 12` + `sonido.py revisar` + registro | Sobrescribir finales |

## 7. Antes de entregar
- [ ] Gancho hablado en el cuadro 0; palabras-golpe solo visuales.
- [ ] Ninguna cifra sin fuente; ninguna promesa; palabras de la ficha.
- [ ] Nada encimado ni fuera de zonas seguras.
- [ ] Colores y fuentes solo de la ficha; contacto correcto.
- [ ] Voz verificada; música y efectos sincronizados desde la voz.
- [ ] `qa_video.py` y `sonido.py revisar` sin "REVISAR"; fila en `registro.md`.
