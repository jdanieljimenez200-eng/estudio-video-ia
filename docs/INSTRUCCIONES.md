# Instrucciones

- [Tu primer video](#tu-primer-video)
- [Sugerencias al escribir](#sugerencias-al-escribir)
- [Elegir la IA](#elegir-la-ia)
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

## Elegir la IA

| IA | Qué necesitas | Ten en cuenta |
|---|---|---|
| Claude | Cuenta con acceso a Claude Code | Es con la que se creó el estudio |
| Antigravity | Cuenta de Google con Antigravity CLI | Rápida para diseñar |
| Codex | Cuenta de ChatGPT con acceso a Codex | Todavía sin probar con una cuenta real |
| OpenCode | Cualquier proveedor: OpenRouter, DeepSeek, Ollama, LM Studio… | Tú eliges el modelo; el panel no sugiere ninguno |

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

## Cuánto cuesta

- **El estudio es gratis** y no tiene cuentas ni suscripciones propias.
- **La IA** gasta de tu plan o de tu saldo. Con Claude y Antigravity, el panel muestra cuánto te queda. Con OpenCode, míralo en la página
  de tu proveedor.
- **La voz:** HeyGen da pocos segundos gratis al mes. Hay opciones gratuitas en la Guía del panel; revisa si permiten uso comercial.
- **Google Flow** gasta créditos de tu cuenta de Google. El panel te pide permiso y un tope para cada clip.

## Tus archivos y tu privacidad

- Todo se guarda en la carpeta del estudio. Tus marcas, videos y peticiones están excluidos de Git.
- El panel solo se abre en tu computadora, en `http://localhost:4400`. Nadie más en tu red puede entrar.
- La IA que elijas recibe los textos, imágenes y datos que necesita para trabajar. **Los modelos gratuitos de OpenCode pueden guardar lo que
  envías para mejorar el modelo:** no los uses con datos privados de tus clientes.
- El panel no ve ni guarda tus contraseñas ni tus claves.
- Los agentes trabajan sin preguntarte cada comando y pueden usar la terminal. Usa el estudio en una carpeta propia, con proyectos en los que confíes.
- `entrada/` está protegida: las herramientas de edición de los agentes no pueden cambiarla. Un comando de terminal sí podría hacerlo en
  algunos casos; el panel te avisa si detecta un cambio, pero no lo deshace. **Guarda siempre una copia de tus videos originales.**

## Actualizar

Mira qué cambió en [Novedades](NOVEDADES.md). Para que GitHub te avise de cada versión, pulsa **Watch → Custom → Releases** en la página del
proyecto.

1. Cierra el panel.
2. Descarga la versión nueva y descomprímela en **otra** carpeta.
3. Copia a la nueva tus carpetas `marcas`, `entrada`, `salida`, `borradores`, `proyectos`, `peticiones`, `virales` y `material-externo`.
   Si añadiste skills desde el panel, copia también `.agents/skills`, `.claude/skills` y `skills-apagadas`.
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
| “El puerto 4400 ya está en uso” | El panel ya está abierto: entra a `http://localhost:4400` |
| “Falta un paso” junto a la IA | Pulsa “Activarlo” y sigue los comandos |
| La petición dice “No pude terminar” | Lee el motivo en la nota y pulsa “Continuar”. Si se repite, prueba otra IA u otro modelo |
| Un modelo de OpenCode se queda a medias | Elige uno más potente |
| El render falla por memoria | Cierra otros programas, sobre todo el navegador |
| En Linux no arranca el navegador de los videos | Instala las librerías de Chromium de tu distribución |

Repetir el instalador no borra tus marcas ni tus videos.
