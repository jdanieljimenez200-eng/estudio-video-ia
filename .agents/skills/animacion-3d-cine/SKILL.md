---
name: animacion-3d-cine
description: >-
  Crea y mejora animaciones de impacto para los videos del estudio (HyperFrames + Three.js + GSAP): ganchos que
  detienen el scroll, choques, cámara lenta, radiografías, objetos 3D que sí se reconocen, transiciones de una pieza y
  pantallas con tarjetas. Úsala SIEMPRE que el usuario pida una animación, un gancho o "hook", un efecto 3D, "más
  impacto", "que se queden a ver el video", "que se vea profesional", o que se mejore una escena o pantalla.
---

# Animación 3D de cine

Así se piensa y se construye una animación en este estudio.

**Antes de empezar:** lee `marcas/[marca]/marca.md` y la `BITACORA.md` del proyecto. Las reglas de `CLAUDE.md` mandan
(guion aprobado antes de construir, nunca mezclar marcas, `entrada/` no se toca).

## 1. La prueba del desconocido (hazla antes de tocar código)

Saca los cuadros del gancho y míralos **sin sonido, como alguien que no sabe nada**:

```
python .agents/skills/animacion-3d-cine/scripts/hoja.py <proyecto o video> 0,0.3,0.6,0.9,1.2,1.5,2,3
```

Pregúntate: *¿qué es esto?* Si la respuesta necesita una explicación, la escena no sirve aunque el código esté bonito.

| Lo que se hizo (no se entendía) | Lo que se quería | Cómo quedó (aprobada) |
|---|---|---|
| Dos cajas redondeadas | Dos coches | Carrocería curva, cristales, llantas, faros, sombra |
| Una estrella roja de caricatura | Un choque | Lámina que se abolla, vidrios, chispas, sacudida, destello |
| Columna flotando entre las cajas | "Esto le pasa a tu cuerpo" | El coche se vuelve transparente y la columna está **sentada adentro** |
| Objetos de 200 px en un cuadro de 1920 | Impacto | Los objetos llenan el ancho de la pantalla |
| Columna crema sobre fondo crema | Que se vea | Columna crema sobre verde oscuro |

Regla de oro: **si el usuario dice "dos coches", se tienen que ver dos coches.** Nunca entregues un símbolo en su lugar.

## 2. Piensa en una cadena, no en efectos sueltos

Escribe en una línea: **causa → golpe → consecuencia → idea**. Cada eslabón nace del anterior y un objeto pasa de uno a otro.

> Un coche se acerca → choca → el coche se vuelve transparente y se ve la columna → el coche desaparece y la columna se queda → llegan las 3 tarjetas.

Si un efecto no empuja la cadena, se quita. La mejor transición es que **el protagonista se quede en pantalla** mientras cambia lo demás.

## 3. Los 6 ingredientes del impacto

1. **Suspenso corto:** algo viene hacia ti desde el cuadro 0. El golpe cae antes del segundo 1.
2. **Contraste de velocidad:** acercamiento a velocidad constante (sin suavizado) → golpe en 1 cuadro → abolladura en 0.26 s → cámara lenta al 7.5 %. El cambio de ritmo *es* el impacto.
3. **Consecuencias físicas:** se abolla, cabecea, rebota, suelta pedazos, levanta humo. Mínimo tres a la vez.
4. **Cámara con intención:** los dos actores se ven desde el cuadro 0; en el golpe tiembla y decae; después gira y se acerca a lo importante. Nunca quieta, nunca sin motivo.
5. **Luz por momento:** noche con contraluz dorado en el choque; más contraste en la revelación; estudio en lo demás.
6. **Silencio para la voz:** golpe → 0.4 s → entra la voz. El efecto baja rápido y no la tapa.

## 4. Orden de trabajo

1. **Mira** la versión actual con `hoja.py` y escribe la lista de defectos.
2. **Respalda** el proyecto en `borradores/[marca]-[nombre]/antes_de_[quien]/`.
3. **Escribe la cadena** (sección 2) y los tiempos. Salen de la voz con `trabajo/sincronizar_voz.py`; nunca a mano.
4. **Construye** con `references/recetas.md`.
5. **Ciclo corto:** `hoja.py` → lista de defectos → arreglar todos → `hoja.py`. Espera de 4 a 6 vueltas. Una captura tarda 20 s y un render 100 s: **no renderices para revisar un detalle**.
6. **Un solo render de prueba** en `draft`, con `qa_video.py` y `volumen.py`.
7. Anota en `BITACORA.md` qué cambiaste y qué no.

No edites `index.html` si otra IA lo tiene abierto: vuelve a leerlo del disco antes de guardar o borrarás su trabajo.

## 5. Qué revisar en cada vuelta

- [ ] ¿Se reconoce cada objeto sin leer el texto?
- [ ] ¿El protagonista ocupa al menos media pantalla y no sale cortado por error?
- [ ] ¿Hay contraste entre objeto y fondo?
- [ ] ¿Nada encimado? Ni texto sobre la columna, ni tarjeta sobre tarjeta, **tampoco a media transición**.
- [ ] ¿Texto de 80 px o más en títulos, en su zona segura (200 px arriba, 380 abajo, 130 a la derecha)?
- [ ] ¿Algo "brinca" de un cuadro al otro? `qa_video.py` lo detecta.
- [ ] ¿El golpe deja oír la voz? Mídelo con `volumen.py`.

**Trampa frecuente:** no metas un brinco en la lista `--cortes` de `qa_video.py` para que salga "OK". Solo van los cortes
que planeaste. Un brinco que no puedes explicar es un error: en un proyecto era la carrocería mal orientada.

## 6. Qué no hacer

- Figuras básicas (cajas, estrellas, conos) haciendo de objetos reales.
- Todo el movimiento con la misma suavidad: se siente plano.
- Destellos largos, confeti o glitch: un destello dura 2 cuadros.
- Decir "quedó con impacto" sin haber mirado los cuadros. Reporta lo que viste, no lo que programaste.
- Cifras inventadas, promesas de curación o texto nuevo sin avisar.

## Archivos

| Archivo | Cuándo abrirlo |
|---|---|
| [references/recetas.md](./references/recetas.md) | Al construir: receta corta de cada efecto y errores técnicos ya resueltos |
| [scripts/hoja.py](./scripts/hoja.py) | En cada vuelta de revisión |
| [scripts/volumen.py](./scripts/volumen.py) | Después del render de prueba |

Método general de guion y voz: `GUIA-VIDEO-EXPLICATIVO-3D.md` en la raíz.
