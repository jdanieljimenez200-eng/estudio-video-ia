# Novedades

- [Próxima versión: 1.1](#próxima-versión-11)
- [Más adelante](#más-adelante)
- [Ya en la descarga](#ya-en-la-descarga)
- [1.0.0](#100--24-de-diciembre-de-2026)

**Para enterarte de cada versión:** en la página del proyecto pulsa **Watch → Custom → Releases**. GitHub te avisa por correo.
Cómo pasarte a una versión nueva sin perder nada: [Actualizar](INSTRUCCIONES.md#actualizar).

## Próxima versión: 1.1

En preparación, todavía sin fecha.

### Escenas 3D con Blender

La IA arma la escena, Blender la calcula sin abrir ventanas y FFmpeg la convierte en video. Sirve para productos que giran, logos con
volumen y tomas que con animación plana no se pueden hacer. Blender será opcional: solo lo instala quien lo quiera usar.

### Sonido profesional

- Cada efecto entra en el cuadro exacto del golpe, no «más o menos ahí».
- La voz siempre por delante: la música baja sola cuando alguien habla.
- El volumen final queda parejo, a −14 LUFS, una referencia habitual en los videos para internet.
- Cada sonido guarda de dónde salió y su licencia, para que puedas usarlo en tu negocio.

Se están evaluando tres herramientas gratuitas: [Earshot](https://github.com/Leonxlnx/earshot) crea sonidos con código,
[Real SFX](https://clipwing.pro/skills/real-sfx) los coloca en la línea de tiempo y [Openverse](https://openverse.org) busca grabaciones
con licencia libre.

## Más adelante

- Actualizar con un botón, sin copiar carpetas a mano.
- Probar Codex con una cuenta real.
- Sacar de «experimental» Google Flow y la voz de Google.
- Revisar el uso diario en Mac y Linux.

¿Te falta algo? [Cuéntalo aquí](https://github.com/jdanieljimenez200-eng/estudio-video-ia/issues/new).

## Ya en la descarga

Mejoras posteriores a la 1.0.0. Si descargas el proyecto hoy, ya las tienes.

- **Sugerencias al escribir.** El panel propone en gris qué hacer: lo que tienes pendiente, ideas para tu marca y fechas cercanas. `Tab` la
  escribe por ti y `↓` te enseña otra. Al responder un guion o una prueba, sugiere cambios concretos.
- **Guiones más claros.** Lo que escribe la IA se ve con sus tablas y listas, no con símbolos sueltos.
- **Mejor en el celular.** La barra de escribir usa todo el ancho y sus botones se pueden tocar.
- **Video sin franjas negras** a los lados al revisar una prueba.
- **Carpetas más ordenadas.** Las guías están en `docs/` y lo del instalador en `instalador/`.

## 1.0.0 · 24 de diciembre de 2026

Primera versión pública.

- Panel local para varias marcas: guion, prueba, video final y copys con hashtags.
- Trabaja con Claude, Codex, Antigravity y otras IAs mediante OpenCode.
- Instalador para Windows, Mac y Linux.
