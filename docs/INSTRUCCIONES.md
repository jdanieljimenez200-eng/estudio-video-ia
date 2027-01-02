# Instrucciones

- [Tu primer video](#tu-primer-video)
- [Sugerencias al escribir](#sugerencias-al-escribir)
- [Un enlace como referencia](#un-enlace-como-referencia)
- [El sonido](#el-sonido)
- [Las escenas 3D](#las-escenas-3d)
- [La voz y los clips de Google](#la-voz-y-los-clips-de-google)
- [Elegir la IA](#elegir-la-ia)
- [Las skills](#las-skills)
- [Cuánto cuesta](#cuánto-cuesta)
- [Tus archivos y tu privacidad](#tus-archivos-y-tu-privacidad)
- [Actualizar](#actualizar)
- [Desinstalar](#desinstalar)
- [Si algo falla](#si-algo-falla)

## Tu primer video

1. **Activa tu IA.** Abajo a la izquierda está “Trabajar con”. Elige una; si falta algo, pulsa “Activarlo” y copia los comandos que aparecen.
2. **Crea tu marca.** Escribe su nombre, a qué se dedica, sus colores y su tono. Después entra a Marcas para subir el logo, las fuentes y
   la música. Lo que dejes vacío queda como `[PENDIENTE]`: la IA te lo preguntará, no lo inventa.
3. **Pide el video.** Pulsa “Nueva petición”, escribe la idea, elige el formato y pulsa “Guardar y empezar ya”.
4. **Aprueba el guion.** La tarjeta pasa a “Te toca a ti”. Ábrela y pulsa “Aprobar y continuar”, o escribe qué cambiar.
5. **Mira la prueba.** Aparece en la misma tarjeta. Pide cambios o apruébala.
6. **Recibe el final** en Entregas. Ahí también están los copys con hashtags.

Si quieres editar un video que ya grabaste, cópialo en `entrada/`, dentro de una carpeta con el nombre de tu marca, y elige “Editar un video”.

El panel trae su propia sección **Guía**, con ejemplos de cómo pedir mejor.

## Sugerencias al escribir

Las cajas de texto vacías te proponen algo en gris: lo que tienes pendiente, ideas para tu marca, fechas cercanas o cambios para un guion.

| Tecla | Qué hace |
|---|---|
| `Tab` | Escribe la sugerencia por ti. Nada se envía hasta que tú lo hagas |
| `↓` y `↑` | Enseñan otra |
| Escribir | La quita. Si borras todo, vuelve |

En el celular, usa los botones “Usar” y “Otra”.

## Un enlace como referencia

¿Viste un video que te gustó? Pega su enlace en **Referencia visual y gancho** al crear la petición, o escríbelo dentro de la idea. El estudio lo
abre en un navegador invisible, sin tu sesión, y te enseña qué pudo ver. Tarda entre 10 y 40 segundos.

De tu enlace se toman dos cosas: **cómo se ve** (técnica, encuadre, luz, color, letra, ritmo) y **el gancho** (qué enseña y qué dice al
empezar). El tema lo pones tú en la idea. En el guion verás qué tomó y qué cambió, antes de aprobarlo.

| Enlace | Qué ve la IA |
|---|---|
| TikTok, Instagram y Facebook | Cuadros de todo el video, su descripción y, en TikTok, sus subtítulos si los tiene |
| YouTube y Shorts | Cuadros de todo el video y su transcripción, si la tiene |
| Una página o tienda | El texto y capturas |

- Escribe también qué te gustó: “quiero ese dibujo”, “un arranque así”.
- Si el enlace no se pudo añadir, el panel te lo dice en rojo y no envía la petición: lo que escribiste sigue ahí.
- Caben 8 por petición. En la respuesta a un guion o una prueba puedes pegar más.
- Es solo inspiración: no copia el guion, la música ni las imágenes, no descarga el video y no oye el sonido.
- La IA que elijas tiene que poder ver imágenes. Si no, solo aprovecha el texto.
- Lo privado, o lo que pide iniciar sesión, no se puede ver. Si una red cambia su página, puede dejar de funcionar por un tiempo.
- Para **editar** un video tuyo no sirve el enlace: copia el archivo en `entrada/`.

## El sonido

La mezcla se hace sola en cada video: la música deja hueco a la voz, los efectos caen en el cuadro donde se mueve la imagen y el volumen
queda a −14 LUFS, el habitual en redes. Al abrir una entrega verás el apartado **Sonido** con lo que está bien y lo que se puede mejorar;
“Pedir que lo arregle” crea la petición. Cuántos efectos lleva lo eliges en cada petición.

**Efectos nuevos (opcional).** Con [Earshot](https://github.com/Leonxlnx/earshot) la IA crea los que falten en tu computadora, sin internet y
con uso comercial libre. Ocupa unos 400 MB. El instalador te pregunta si lo quieres; para añadirlo después, abre una terminal en la carpeta
del estudio:

```
node instalador/preparar.mjs --efectos
```

## Las escenas 3D

Con [Blender](https://www.blender.org) la IA arma tomas de estudio: un frasco de vidrio, tu logo en metal, un título con volumen o la foto
de tu producto sobre un pedestal. Blender las calcula sin abrir ventanas y FFmpeg las convierte en video. En cada petición eliges si las
quieres, en **Escenas 3D**.

Es gratis y no usa internet, pero tu computadora trabaja. Las fotos para elegir la luz salen en segundos. El video final tarda más: 8
segundos de vidrio tardaron media hora en una portátil con una NVIDIA RTX 3050. Sin tarjeta gráfica pueden ser muchas horas.

El instalador te pregunta si lo quieres (descarga unos 400 MB y ocupa 1 GB). Para añadirlo después:

```
node instalador/preparar.mjs --blender
```

Si ya tienes Blender 5.2 o superior instalado, el estudio usa ese. En Linux puede pedir librerías del sistema: en Ubuntu o Debian,
`sudo apt install libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libegl1 libsm6 libxkbcommon0`.

## La voz y los clips de Google

El estudio los genera solo: tú conectas tu cuenta una vez, pones un máximo de créditos y apruebas.

- **Clips de Google Flow.** Al pulsar **Conectar con Google** se abre una ventana aparte, solo para el estudio. Inicia sesión y ciérrala.
  Necesitas Chrome, Brave, Edge u otro navegador parecido. Si Google pide comprobar que eres una persona, el estudio espera a que lo hagas tú.
- **Los pide de uno en uno,** con una pausa de 2 a 5 minutos entre ellos, para no ir más rápido de lo que Google permite. Seis clips llevan unos
  20 minutos; mientras, puedes seguir usando la computadora.
- **Voz de Google.** Usa una clave gratuita que creas en [Google AI Studio](https://aistudio.google.com/apikey) y pegas en el panel.
  Mientras no actives la facturación, Google no puede cobrarte por ella. Tiene un límite diario.
- **Si Flow rechaza un clip,** la IA corrige el texto con la misma escena y lo pide otra vez, sin pasar de tu máximo. Si tampoco pasa, te propone
  otra forma y espera tu respuesta.
- **Si Google pide parar** (actividad inusual o un límite), el estudio se detiene y no insiste sin que tú lo digas. Puedes pulsar
  **Probar otra vez**: espera a que pase media hora del aviso, pide un solo clip y, si sale bien, sigue con los demás. También puedes hacer tú los
  que falten en Flow y subirlos a su recuadro, o pedir que la IA termine el video sin ellos.

El estudio trabaja como un programa y no lo disimula. Google puede cambiar sus páginas o limitar las cuentas que se manejan así.

### Los clips con Muse

[Muse Video](https://dev.meta.ai/docs/muse-video) es el generador de Meta. Hace los mismos clips y sirve sobre todo cuando Google pide parar o se te
acaban los créditos. Lo eliges en cada video, en “Quién hace los clips”; si no lo tocas, los hace Google Flow.

> **Es nuevo y todavía no se ha probado con una cuenta real,** solo con un simulador que imita las respuestas de Meta. Empieza con un solo clip: pon
> US$0.64 de máximo y el estudio se detendrá después de uno de 8 segundos. ¿Lo probaste?
> [Cuéntanos cómo te fue](https://github.com/jdanieljimenez200-eng/estudio-video-ia/issues/new).

1. Entra en [la página de Meta para programadores](https://dev.meta.ai/) con tu cuenta y pon ahí tu forma de pago. No funciona en todos los
   países: mira [su lista](https://dev.meta.ai/help/accounts-and-login/supported-countries).
2. En **API keys**, pulsa **Create API key** y copia la clave.
3. En el panel, elige **Muse** en “Quién hace los clips”, pulsa **Conectar Muse** y pégala. Comprobarla no cuesta nada.

- **Cuesta dinero, no créditos:** 8 centavos de dólar por segundo según [su lista de precios](https://dev.meta.ai/docs/pricing-rate-limits) de enero
  de 2027. Cuatro clips de 8 segundos son US$2.56, sin contar impuestos. Si el precio cambia, manda el de Meta.
- **El máximo lo pones tú, en cada video.** El estudio descuenta cada clip antes de pedirlo y se detiene al llegar. Meta no dice si cobra un
  clip que empezó y falló, así que también lo cuenta. Si no lo acepta desde el principio, no.
- **Si algo se corta,** los clips ya pedidos se recogen después sin pagarlos otra vez. Si el corte llega justo al pedir uno y no logra saber si
  entró, lo cuenta como gastado y te avisa para que mires en la página de Meta.
- **Salen en 720p.** Un video 4:5 se pide en 3:4 y se recorta un poco.

## Elegir la IA

| IA | Qué necesitas | Ten en cuenta |
|---|---|---|
| Claude | Cuenta con acceso a Claude Code | Es con la que se creó el estudio |
| Antigravity | Cuenta de Google con Antigravity CLI | Rápida para diseñar |
| Codex | Cuenta de ChatGPT con acceso a Codex | Todavía sin probar con una cuenta real |
| OpenCode | Cualquier proveedor: OpenRouter, DeepSeek, Ollama, LM Studio… | Tú eliges el modelo; el panel no sugiere ninguno |
| Muse | [Muse Code](https://dev.meta.ai/docs/muse-code), de Meta, con su propia suscripción. Es aparte de la clave de los clips | Nueva y todavía sin probar con una cuenta real. Las skills de otras personas las busca y las revisa otra de tus IAs |

También puedes trabajar **en equipo**: una escribe el guion, otra diseña y otra revisa.

### Conectar cualquier otra IA con OpenCode

En Windows abre PowerShell; en Mac o Linux, la Terminal. En Windows escribe `npm.cmd` y `opencode.cmd` si `npm` u `opencode` te dan error de permisos.

```
npm install -g opencode-ai
opencode auth login
```

Elige tu proveedor en la lista y sigue los pasos. Para modelos de tu computadora con Ollama o LM Studio, sigue la
[guía de proveedores de OpenCode](https://opencode.ai/docs/providers/). Luego, en el panel, elige OpenCode → “Elegir modelo de OpenCode”.

Construir un video exige leer mucho y encadenar muchos pasos. Los modelos pequeños sirven para copys o ideas, pero suelen quedarse a medias
con un video completo.

## Las skills

Una skill es una receta que la IA lee antes de trabajar: cómo poner subtítulos, animar un título o escribir un gancho. El estudio trae
varias y puedes añadir más.

- **Cuáles se usaron.** En **Skills → En cada video**, o al abrir una entrega. El panel anota solo las que la IA abrió de verdad. Los videos
  hechos con la versión 1.0.0 salen sin registro.
- **Elegir en un video.** En la petición, “Elegir skills” te deja marcar “Usar” (hasta cinco) o “No usar”. El resto lo decide la IA.
- **Apagar una siempre.** En **Skills → Mis skills**, con su interruptor. Las básicas se quedan encendidas porque sin ellas no hay video.
- **Saber cuáles te sirven de un repositorio.** En **Skills → Descubrir**, pega el enlace de GitHub y pulsa “Analizar”. La IA lee las que trae,
  las compara con las que ya tienes y te dice en español cuáles ayudan a tus videos, cuáles podrían servirte y cuáles no, con el motivo. Si es
  una lista de enlaces, te dice cuáles vale la pena abrir. Suele tardar menos de un minuto y gasta un poco de tu plan.
- **Encontrar más.** Ahí mismo, “Buscar” mira en GitHub y en [skills.sh](https://skills.sh) al momento, aunque recuerdes el nombre a medias.
  “Que la busque la IA” tarda cerca de un minuto, gasta un poco de tu plan y te explica cada una en español.

Las que no quieres quedan bloqueadas en Claude, Antigravity, OpenCode y Muse. Con Codex, casi todas las que trae el estudio solo se
le pide que no las abra; si lo hace, lo verás en el video.

Antes de instalar puedes leer las instrucciones de cada una, ver sus archivos y los avisos: si trae programas, si usa la clave de otro servicio
o si manda descargar algo. **Una skill de otra persona le da órdenes a la IA en tu computadora:** instala solo las de gente en la que confíes.

## Cuánto cuesta

- **El estudio es gratis** y no tiene cuentas ni suscripciones propias.
- **La IA** gasta de tu plan o de tu saldo. Con Claude y Antigravity, el panel muestra cuánto te queda. Con OpenCode, míralo en la página
  de tu proveedor.
- **La voz:** HeyGen da pocos segundos gratis al mes. Hay opciones gratuitas en la Guía del panel; revisa si permiten uso comercial.
- **Google Flow** gasta créditos de tu cuenta de Google. El panel te enseña el costo y no pasa del máximo que pongas.
- **Muse** cobra en dólares, solo si lo eliges: cada segundo de clip, y aparte la suscripción si además la usas como IA. El panel te enseña el
  costo de los clips y no pasa del máximo que pongas.

## Tus archivos y tu privacidad

- Todo se guarda en la carpeta del estudio. Tus marcas, videos y peticiones están excluidos de Git.
- El panel solo se abre en tu computadora, en `http://localhost:4400`. Nadie más en tu red puede entrar.
- La IA que elijas recibe los textos, imágenes y datos que necesita para trabajar. **Los modelos gratuitos de OpenCode pueden guardar lo que
  envías para mejorar el modelo:** no los uses con datos privados de tus clientes.
- Si eliges Muse para los clips, Meta recibe sus textos e imágenes y [guarda 30 días](https://dev.meta.ai/help/policies-and-privacy/zero-data-retention)
  cada video terminado. Como IA, trae encendido un modo con el que Meta puede entrenar con lo que le envías, *Contributor mode*: el estudio lo apaga
  cada vez que la usa, pero si abres Muse por tu cuenta te toca apagarlo a ti.
- El buscador de skills envía a skills.sh y a GitHub solo las palabras que escribes.
- Para analizar un repositorio, la IA recibe los textos de sus skills, la lista de las tuyas y qué tipos de video haces. No le llega nada de tus
  marcas, y mientras lee no puede cambiar archivos ni salir a internet.
- El panel no ve tus contraseñas. Si conectas Google o Muse, la sesión de esa ventana y las claves se quedan en la carpeta `.navegador`, en tu
  computadora: está excluida de Git y las IAs tienen prohibido abrirla.
- Los agentes trabajan sin preguntarte cada comando y pueden usar la terminal. Usa el estudio en una carpeta propia, con proyectos en los que confíes.
- `entrada/` está protegida: las herramientas de edición de los agentes no pueden cambiarla. Un comando de terminal sí podría hacerlo en
  algunos casos; el panel te avisa si detecta un cambio, pero no lo deshace. **Guarda siempre una copia de tus videos originales.**

## Actualizar

Mira qué cambió en [Novedades](NOVEDADES.md). Para que GitHub te avise de cada versión, pulsa **Watch → Custom → Releases** en la página del
proyecto.

1. Cierra el panel.
2. Descarga la versión nueva y descomprímela en **otra** carpeta.
3. Copia a la nueva tus carpetas `marcas`, `entrada`, `salida`, `borradores`, `proyectos`, `peticiones`, `virales` y `material-externo`.
   Si añadiste skills desde el panel, copia también `.agents/skills`, `.claude/skills` y `skills-apagadas`. Con `.navegador` conservas la
   conexión con Google y Muse, y con `.blender` te ahorras descargar Blender otra vez.
4. Ejecuta el instalador en la carpeta nueva. Cuando compruebes que todo está, puedes borrar la anterior.

## Desinstalar

Guarda lo que quieras conservar y borra la carpeta. HyperFrames deja además su navegador en `.cache/hyperframes`, dentro de tu carpeta de
usuario. Node.js, Python, FFmpeg y Git se quitan como cualquier otro programa, si no los usas para otra cosa.

## Si algo falla

Empieza por **Guía → Si algo falla → Revisar mi equipo**: te dice qué falta y cómo arreglarlo.

| Qué ves | Qué hacer |
|---|---|
| El instalador dice que Windows todavía no encuentra un programa | Cierra la ventana y vuelve a abrir `Instalar.bat` |
| El instalador dice que la ruta tiene tildes o eñes | Mueve la carpeta, por ejemplo a `C:\estudio-video-ia`, y ábrelo de nuevo |
| Falla “librerías de Python” | Instala Python 3.12 o 3.13 y vuelve a ejecutar el instalador |
| “Earshot no se pudo instalar” | Es opcional y todo lo demás funciona. Revisa tu internet y repite el comando de [El sonido](#el-sonido) |
| “Blender no se pudo instalar” | Es opcional y todo lo demás funciona. Revisa tu internet y repite el comando de [Las escenas 3D](#las-escenas-3d) |
| “El puerto 4400 ya está en uso” | El panel ya está abierto: entra a `http://localhost:4400` |
| “Falta un paso” junto a la IA | Pulsa “Activarlo” y sigue los comandos |
| La petición dice “No pude terminar” | Lee el motivo en la nota y pulsa “Continuar”. Si se repite, prueba otra IA u otro modelo |
| Un modelo de OpenCode se queda a medias | Elige uno más potente |
| “Meta no pudo cobrar” al hacer clips con Muse | Revisa tu saldo y tu forma de pago en [su página](https://dev.meta.ai/) y pulsa “Generar y seguir” |
| El render falla por memoria | Cierra otros programas, sobre todo el navegador |
| En Linux no arranca el navegador de los videos | Instala las librerías de Chromium de tu distribución |

Repetir el instalador no borra tus marcas ni tus videos.
