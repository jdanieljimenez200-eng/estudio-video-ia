# Estudio de video con IA

Haz videos para tus marcas desde un panel en tu propia computadora, con la IA que ya tengas. Tú escribes la idea y apruebas el
guion; la IA construye el video, te enseña una prueba y entrega el final.

![Pantalla de inicio del panel](docs/inicio.jpg)

- **Varias marcas sin mezclarse.** Cada una con su logo, colores, fuentes, música y tono.
- **Nada se construye sin tu aprobación.** Primero el guion, luego una prueba, al final el video.
- **La IA que prefieras.** Claude, Codex, Antigravity o casi cualquier otra con OpenCode, también modelos de tu computadora.
- **Todo se queda en tu equipo.** Tus videos y marcas no se suben a este proyecto. La IA que elijas sí recibe lo que necesita para trabajar.
- **Copys con hashtags** para Instagram, TikTok, Facebook y YouTube.

El programa es gratis. La IA que uses puede tener costo: mira [cuánto cuesta](INSTRUCCIONES.md#cuánto-cuesta).

## Instalar

1. **Descarga** este proyecto con el botón verde **Code → Download ZIP** y descomprímelo. En Windows usa una ruta sin tildes ni ñ, por
   ejemplo `C:\estudio-video-ia`.
2. **Instala:**
   - Windows: doble clic en `Instalar.bat`. Si Windows muestra un aviso azul, pulsa “Más información” y luego “Ejecutar de todas formas”.
   - Mac o Linux: abre la Terminal en la carpeta y escribe `bash instalar.sh`.
3. **Sigue los tres pasos** que aparecen en el panel: elige tu IA, crea tu marca y pide tu primer video.

El instalador revisa qué falta y pregunta antes de instalar cada programa. Para abrir el panel otro día usa `Abrir panel.bat` en Windows
o `bash abrir-panel.sh` en Mac y Linux.

¿Dudas o errores? Lee las [instrucciones completas](INSTRUCCIONES.md).

## Qué necesitas

| | |
|---|---|
| Sistema | Windows 10 u 11. Mac y Linux son **experimentales**: la instalación y el video se prueban automáticamente, pero nadie ha revisado el uso diario |
| Memoria | 8 GB como mínimo, 16 GB recomendados |
| Espacio | Unos 2 GB, más tus videos |
| Una IA | Cuenta de Claude, ChatGPT (Codex) o Antigravity, o cualquier proveedor de OpenCode |
| Programas | Node.js 22, Python 3.10, FFmpeg y Git. El instalador te ayuda con ellos |

## Qué está probado

| Función | Estado |
|---|---|
| Videos completos con Claude y Antigravity en Windows | Probado |
| OpenCode | Probado en Windows con un modelo gratuito: guion, video de 6 s y copys. Cada modelo rinde distinto |
| Codex | Conectado, sin probar todavía con una cuenta real |
| Google Flow y voz de Google con tu Chrome | Experimental, solo con Claude o Antigravity |

## Licencia

[GPL-3.0](LICENSE): puedes usarlo gratis, también en tu negocio, y modificarlo. Si distribuyes una versión modificada, debes compartir
su código con la misma licencia. Los videos que hagas son tuyos. Proyectos de terceros en [CREDITOS.md](CREDITOS.md).

---

**English:** a local, Spanish-language video studio. You write an idea and approve the script; the AI you already use (Claude, Codex,
Antigravity, or almost any other through OpenCode) builds the video with [HyperFrames](https://github.com/heygen-com/hyperframes).
Run `Instalar.bat` on Windows or `bash instalar.sh` on macOS/Linux (experimental).
