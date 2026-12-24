---
description: Da de alta una marca nueva copiando la plantilla y guía el llenado de su ficha
argument-hint: [nombre de la marca]
---

Vamos a dar de alta una marca nueva. Nombre indicado: **$ARGUMENTS**

Sigue las reglas de `CLAUDE.md`. Pasos:

1. **Nombre y slug**
   - Si `$ARGUMENTS` está vacío, pregunta el nombre de la empresa.
   - Propón un slug (minúsculas, sin espacios, sin tildes ni signos; ej. "Café Luna" → `cafeluna`)
     y confírmalo con el usuario.
   - Si ya existe `marcas/[slug]/`, detente y avisa: no sobrescribas nada. Ofrece completar su ficha
     en lugar de crearla de nuevo.

2. **Crear carpetas** (solo después de confirmar el slug)
   - Copia `marcas/_plantilla-marca/` completa a `marcas/[slug]/`.
   - Crea `entrada/[slug]/` y `salida/[slug]/`.
   - Crea `salida/[slug]/registro.md` con:
     ```
     # Registro de producción — [Nombre]

     | Fecha | Archivo | Formato | Duración | Descripción |
     |---|---|---|---|---|
     ```

3. **Entrevista para llenar `marcas/[slug]/marca.md`**
   Haz las preguntas **por bloques**, no todas a la vez. Usa la herramienta de preguntas con opciones
   cuando haya respuestas típicas (tono, estilo de animación, posición de subtítulos, formatos…) y
   preguntas abiertas para lo demás. Después de cada bloque, escribe las respuestas en `marca.md`.
   - Bloque 1 — Empresa y público: nombre, a qué se dedica, web, eslogan, público objetivo, país/idioma.
   - Bloque 2 — Identidad visual: colores HEX (principal, secundario, acento, fondo, texto), fuentes de
     títulos y texto. Si el usuario no conoce los HEX, ofrécele extraerlos del logo cuando lo suba
     (no los inventes).
   - Bloque 3 — Voz y estilo: tono, tratamiento (tú/usted), estilo de subtítulos, estilo de animación
     y transiciones.
   - Bloque 4 — Logo, CTA y redes: uso del logo (intro/outro/marca de agua/posición), CTA habitual,
     usuarios de redes.
   - Bloque 5 — Formatos, música y prohibiciones: formatos que usa, música permitida y volumen,
     cosas que NUNCA se deben hacer.
   - Si el usuario no sabe algo, déjalo como `[PENDIENTE]`. Nunca rellenes con suposiciones.
   - Rellena "Identificador corto (slug)" y "Última actualización" (fecha de hoy).

4. **Archivos que debe subir**
   Al terminar, muestra un checklist con las rutas exactas donde debe copiar sus archivos:
   - `marcas/[slug]/logos/` → `logo-principal`, `logo-blanco`, `icono` (SVG o PNG con transparencia)
   - `marcas/[slug]/fuentes/` → archivos .ttf/.otf/.woff2 (si no son de Google Fonts)
   - `marcas/[slug]/musica/` → pistas con licencia
   - `marcas/[slug]/recursos/` → fondos, overlays, stickers, fotos de producto
   - `marcas/[slug]/referencias/` → videos y capturas con el estilo que le gusta
     (`ref-01_descripcion.mp4`…). Explícale que luego puede pedir "analiza las referencias de [marca]"
     para convertirlas en un estilo concreto en su ficha.
   - `entrada/[slug]/` → videos crudos

5. **Resumen**: lista de campos que quedaron `[PENDIENTE]` y sugiere `/marcas` para revisar el estado.
