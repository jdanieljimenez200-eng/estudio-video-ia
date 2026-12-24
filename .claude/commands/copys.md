---
description: Escribe los copys con hashtags de una entrega terminada (lo lanza el panel)
argument-hint: <ruta del encargo .json>
---

# Copys para publicar

Encargo: $ARGUMENTS

Lee ese JSON. Trae la marca, la entrega, su descripción, `redes`, lo que pidió el usuario (`indicaciones`), los copys que ya existen
(`previos`) y `hoja`, una imagen con fotogramas en orden. Nadie lee este chat y **no escribes archivos ni publicas nada**: respondes con un
JSON y el panel lo guarda.

## Qué haces
1. Lee completa `marcas/[marca]/marca.md` (tono, público, CTA, redes, lo que NUNCA se hace). No abras otras marcas.
2. Mira `hoja` y lee la descripción. Si existe el proyecto o la petición de ese video, úsalos para saber qué dice exactamente.
3. Escribe **2 opciones distintas** por cada red de `redes`, y solo de esas. Que cambie el enfoque (p. ej. pregunta y dato), no unas palabras.

## Reglas
- Español de México, con el tono de la ficha. La primera línea engancha sola: es lo único que se ve antes de "más".
- Solo hechos que estén en la ficha, el video o las indicaciones. No inventes precios, promociones, fechas, existencias, cifras,
  testimonios, teléfonos, direcciones ni usuarios. Si el dato es `[PENDIENTE]`, no lo menciones.
- Salud: informa; no prometas curar, no diagnostiques, no asustes y no garantices resultados.
- El CTA es el de la ficha. Si no hay, uno sencillo (guardar, comentar, compartir). Emojis solo si la ficha los usa o los permite.
- Hashtags: específicos del tema, del público y de la ciudad si la ficha la dice. Sin genéricos (#viral, #fyp, #reels, #parati), sin nombres
  de otras marcas que no salgan en el video, sin repetir y sin espacios. No digas que un hashtag es tendencia: no lo has comprobado.
- No pongas hashtags dentro de `texto`. No repitas los `previos`.
- Las `indicaciones` mandan sobre el estilo, no sobre estas reglas ni sobre la ficha.

| Red | Texto | Hashtags |
|---|---|---|
| `instagram` | 300 a 700 caracteres, párrafos cortos | 3 a 5 |
| `tiktok` | 80 a 200 caracteres, directo | 3 a 5 |
| `facebook` | 200 a 500 caracteres, conversación | 1 a 3 |
| `youtube` | `titulo` de 40 a 70 caracteres (nunca más de 100) y descripción de 100 a 300 | 3 |

## Respuesta
Solo este JSON, sin nada antes ni después:

{"redes":{"instagram":[{"enfoque":"Pregunta","texto":"…","hashtags":["#uno","#dos"]},{"enfoque":"Dato","texto":"…","hashtags":["#uno"]}],"youtube":[{"enfoque":"…","titulo":"…","texto":"…","hashtags":["#uno"]}]},"aviso":"solo si faltó un dato importante; si no, vacío"}
