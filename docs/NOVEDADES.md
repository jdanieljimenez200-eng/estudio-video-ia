# Novedades

- [Más adelante](#más-adelante)
- [Desde la 1.1.0](#desde-la-110)
- [1.1.0](#110--diciembre-de-2026)
- [1.0.0](#100--24-de-diciembre-de-2026)

**Para enterarte de cada versión:** en la página del proyecto pulsa **Watch → Custom → Releases**. GitHub te avisa por correo.
Cómo pasarte a una versión nueva sin perder nada: [Actualizar](INSTRUCCIONES.md#actualizar).

## Más adelante

- Actualizar con un botón, sin copiar carpetas a mano.
- Probar Codex y Muse con cuentas reales.
- Revisar el uso diario en Mac y Linux.

¿Te falta algo? [Cuéntalo aquí](https://github.com/jdanieljimenez200-eng/estudio-video-ia/issues/new).

## Desde la 1.1.0

Ya viene en **Descargar gratis**, aunque todavía no tiene número de versión.

- **Muse, de Meta, como opción.** Puede hacer los clips cuando Google pide parar o se te acaban los créditos. Es de pago, 8 centavos de dólar por segundo:
  tú pones el máximo en cada video y el estudio se detiene al llegar. También puede ser la IA que arma tus videos, con su propia suscripción.
  **Todavía no se ha probado con una cuenta real:** empieza con un solo clip. [Cómo funciona](INSTRUCCIONES.md#los-clips-con-muse).
- **Pega un repositorio de GitHub y tu IA te dice qué skills te sirven.** Lee las que trae, las compara con las que ya tienes y te explica en
  español cuáles ayudan a tus videos y cuáles no. Uno de prueba traía 229 y recomendó una. Nada se instala sin que lo elijas.
- **Videos en menos tiempo.** La prueba de un video de 70 segundos con clips bajó de 12 minutos o más a menos de 5. Un final de 90 segundos
  que iba para una hora salió en 22 minutos. Son medidas de una laptop con 16 GB de memoria: en la tuya pueden cambiar.
- **Te avisa si algo del diseño frena el cálculo,** y en qué archivo está.
- **Tu referencia manda en la imagen y en el gancho.** Del enlace que pegas se toman cómo se ve y cómo atrapa al empezar; el tema lo pones tú.
  En el guion lees qué tomó, en qué segundo se ve y qué cambió. Si el enlace no se pudo leer, el panel te lo dice y no envía la petición sin él.
- **Si Flow rechaza un clip,** la IA corrige el texto con la misma escena y las mismas frases, y lo pide otra vez sin pasar de tu máximo de créditos.
  Si tampoco pasa, te propone otra forma y espera tu respuesta.
- **Los clips de Flow se piden con calma.** Uno a la vez y con una pausa entre ellos, más larga si algo no va bien. Google no publica sus límites:
  así es menos fácil toparse con ellos, pero puede avisar de todos modos. El panel te dice cuánto va a tardar.
- **Si Google pide parar,** el estudio se detiene, no insiste y te enseña cómo seguir. Si le dices que pruebe otra vez, espera a que toque y sigue.
- **Créditos sin sorpresas.** Lo que Flow tarda en devolver cuenta como gastado, y un clip que ya se pagó no se vuelve a pedir.
- **La voz de Google llega con el segundo de cada palabra,** así que el video se arma antes.
- **El panel se pone al día solo** cuando cambian sus archivos y no hay nada en marcha. Antes comprueba que la versión nueva arranca.
- **Corregido en Mac y Linux.** Un repositorio de skills hecho con malas intenciones podía ejecutar un programa al revisarlo, antes de que
  aprobaras nada. En Windows no pasaba. Si usas la 1.1.0 en Mac o Linux, descarga esta.

## 1.1.0 · diciembre de 2026

### Escenas 3D con Blender

La IA arma la escena, Blender la calcula sin abrir ventanas y FFmpeg la convierte en video.

- Frascos de vidrio con líquido, metal, luz de estudio y cámara con desenfoque.
- El logo de tu marca o un título con volumen, a partir de tu PNG o tu fuente.
- La foto real de tu producto sobre un pedestal, o un modelo 3D tuyo. Lo que vendes nunca se dibuja a ojo.
- En cada petición eliges si las quieres. Blender es opcional: lo instala solo quien lo vaya a usar.

### Sonido profesional

- Cada efecto entra en el cuadro donde se mueve la imagen.
- La voz siempre por delante: la música le deja hueco cuando alguien habla y sube en las pausas.
- El volumen final queda parejo, a −14 LUFS, una referencia habitual en los videos para internet.
- Cada entrega trae una revisión del sonido, con un botón para pedir que arregle lo que falte.
- Si a tu marca le falta un efecto, la IA puede crearlo con [Earshot](https://github.com/Leonxlnx/earshot), también opcional.

### La voz y los clips de Google, sin copiar ni pegar

- Conectas tu cuenta una vez. Después el estudio genera los clips de Google Flow, los descarga y sigue con el video.
- Tú pones el máximo de créditos y nunca lo pasa. Funciona con cualquiera de las IAs.
- La voz de Google usa una clave gratuita que pegas una sola vez.
- Los clips se probaron con un video real de 80 segundos. A la voz le falta la prueba con una clave de verdad.

### Enlaces como referencia

- Pega en tu petición el enlace de un video de TikTok, YouTube, Instagram o Facebook, o de una página.
- El estudio lo abre antes de que la IA escriba el guion y te enseña qué pudo ver: cuadros de todo el video y, si los tiene, sus subtítulos.
- Lo abre el panel, así que sirve con cualquier IA que pueda ver imágenes, aunque no tenga internet.
- Solo sirve de inspiración: no descarga el video, no oye el sonido y no entra a lo privado ni a lo que pide iniciar sesión.

### Skills: cuáles usó y cuáles quieres

- Cada video enseña qué skills abrió la IA mientras lo hacía. En equipo, también quién abrió cada una.
- En cada petición eliges cuáles usar y cuáles no, o apagas una para todos los videos.
- El buscador encuentra skills nuevas en GitHub y en skills.sh, aunque recuerdes el nombre a medias. También puede buscarlas la IA y
  explicártelas en español.
- Antes de instalar ves sus instrucciones, sus archivos y avisos. En un repositorio con muchas, sale primero la que buscabas.

### Y además

- **Si tu plan de Claude se acaba a mitad de un video,** el panel espera a que se renueve y sigue solo.
- **Sugerencias al escribir.** El panel propone en gris qué hacer: lo que tienes pendiente, ideas para tu marca y fechas cercanas. `Tab` la
  escribe por ti y `↓` te enseña otra. Al responder un guion o una prueba, sugiere cambios concretos.
- **Guiones más claros.** Lo que escribe la IA se ve con sus tablas y listas, no con símbolos sueltos.
- **Pruebas en la mitad de tiempo.** Las revisas antes, y el video final sigue saliendo por la vía más fiel.
- **Videos con muchas tomas.** Ya no se caen a mitad del cálculo por falta de memoria.
- **Mejor en el celular.** La barra de escribir usa todo el ancho y sus botones se pueden tocar.
- **Video sin franjas negras** a los lados al revisar una prueba.
- **Carpetas más ordenadas.** Las guías están en `docs/` y lo del instalador en `instalador/`.
- **Corregido:** al crear una petición no se guardaba la voz que elegías.
- **Más seguro:** un enlace de skill preparado a propósito ya no puede hacer que la revisión mire en otras carpetas de tu PC.

## 1.0.0 · 24 de diciembre de 2026

Primera versión pública.

- Panel local para varias marcas: guion, prueba, video final y copys con hashtags.
- Trabaja con Claude, Codex, Antigravity y otras IAs mediante OpenCode.
- Instalador para Windows, Mac y Linux.
