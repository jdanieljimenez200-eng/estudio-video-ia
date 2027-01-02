// Contenido de la sección Guía. Es HTML propio y fijo: aquí no entra texto de usuarios ni de agentes.
const GUIA = [
{ id: 'empezar', titulo: 'Tu primer video en 4 pasos', html: `
<ol class="pasos">
<li><b>Pide.</b> Escribe la idea en Inicio, elige la marca y pulsa “Guardar y empezar ya”.</li>
<li><b>Revisa el guion.</b> La petición pasa a “Te toca a ti”. Ábrela, lee la propuesta y pulsa “Aprobar y continuar”, o escribe qué cambiar y pulsa “Pedir cambios”.</li>
<li><b>Mira la prueba.</b> El agente construye una versión rápida y vuelve a “Te toca a ti”. Abre la petición y ahí mismo ves el video.</li>
<li><b>Recibe el final.</b> Al aprobar la prueba, sale el video en máxima calidad. Lo encuentras en Entregas.</li>
</ol>
<p>Nada se construye ni se entrega sin que tú lo apruebes.</p>` },

{ id: 'sugerencias', titulo: 'Sugerencias al escribir', html: `
<p>Cuando una caja de texto está vacía, el panel te propone en gris qué poner. En Inicio puede ser algo pendiente, como revisar un guion o escribir los copys de tu último video, o una idea para tu marca. En una petición, una respuesta para el guion o la prueba.</p>
<div class="tab"><table><tr><th>Tecla</th><th>Qué hace</th></tr>
<tr><td><b>Tab</b> o <b>→</b></td><td>Escribe la sugerencia en la caja, para que la cambies a tu gusto</td></tr>
<tr><td><b>↓</b> y <b>↑</b></td><td>Enseñan otra</td></tr>
<tr><td><b>Enter</b></td><td>En Inicio, abre lo que dice la sugerencia</td></tr>
<tr><td><b>Esc</b></td><td>En Inicio, la quita</td></tr></table></div>
<p>También puedes pulsar las teclas dibujadas con el mouse. Si empiezas a escribir, la sugerencia desaparece. Nunca se envía ni se aprueba nada solo.</p>
<p>No hacen consultas aparte a la IA: salen de lo que ya hay en tu panel y de lo que la IA deja anotado al terminar cada paso.</p>` },

{ id: 'pedir', titulo: 'Cómo pedir bien', html: `
<p>Una buena petición responde cinco cosas: para quién es, qué quieres lograr, el mensaje principal, qué debe aparecer y qué no quieres.</p>
<div class="tab"><table><tr><th>En vez de</th><th>Escribe</th></tr>
<tr><td>Un video de mi cafetería</td><td>Reel de 20 s para que venga gente de oficina por la mañana. Mensaje: café recién tostado en 3 minutos. Que se vean la barra y las tazas, y cierre con la dirección. Sin emojis.</td></tr>
<tr><td>Hazlo más dinámico</td><td>Cambia de escena cada 2 segundos y haz más grande el texto del principio.</td></tr>
<tr><td>No me gustó</td><td>El gancho es lento. Empieza directo con la pregunta y quita la música triste.</td></tr></table></div>
<p>Si no sabes cómo se llama un efecto, descríbelo o pide “muéstrame 3 opciones”. El catálogo completo está al final de esta guía.</p>` },

{ id: 'estados', titulo: 'Qué significa cada columna', html: `
<div class="tab"><table><tr><th>Columna</th><th>Qué pasa</th><th>Qué haces tú</th></tr>
<tr><td>Nuevas</td><td>La idea está guardada, nadie la trabaja todavía</td><td>Ábrela y pulsa “Empezar ya”</td></tr>
<tr><td>En proceso</td><td>Un agente la está trabajando o quedó a medias</td><td>Espera. Si nadie trabaja en ella, pulsa “Continuar”</td></tr>
<tr><td>Te toca a ti</td><td>Hay un guion o una prueba por aprobar, preguntas, o falta material</td><td>Responde, aprueba o sube los archivos</td></tr>
<tr><td>Listas</td><td>El video final está entregado</td><td>Búscalo en Entregas. Aún puedes pedir cambios: saldrá una versión nueva</td></tr></table></div>
<p>El panel trabaja una petición a la vez. Las demás esperan en cola.</p>` },

{ id: 'modelos', titulo: 'Elegir el modelo', html: `
<p>Cada IA tiene varios modelos: los más ligeros van rápido y gastan poco; los más potentes cuidan más el detalle. Pulsa la escena animada de Inicio, o el nombre del modelo en la barra lateral, para cambiarlo.</p>
<ul>
<li>La escena es siempre el mismo mini video de 8 segundos, así comparas solo el acabado. Es una <b>ilustración dibujada por el panel</b>, no un video hecho por ese modelo.</li>
<li>Las barras de nivel ordenan los modelos dentro de una misma IA. No sirven para comparar Claude con Gemini.</li>
<li>Un modelo potente no arregla una idea poco clara ni una mala grabación.</li>
<li>El modelo se aplica a lo que empieces desde ese momento. Lo que ya está en marcha sigue con el suyo.</li>
<li>Si tu cuenta no puede usar un modelo de Claude, aparece como <b>Sin créditos extra</b> o <b>No incluido en tu plan</b>. Si el panel lo descubre al empezar, sigue con Opus o Sonnet y te deja una nota. Nunca cambia solo a uno que gaste más.</li>
<li>Antigravity también ofrece modelos de Claude, con un cupo aparte: útiles cuando se acaba el de Gemini.</li>
</ul>` },

{ id: 'otras-ias', titulo: 'Usar cualquier otra IA', html: `
<p>En “Trabajar con” hay cinco opciones. Claude, Codex, Antigravity y Muse usan su propia cuenta. <b>OpenCode</b> es la puerta a las demás: OpenRouter, DeepSeek, modelos de tu computadora con Ollama o LM Studio, y muchas más.</p>
<ol class="pasos">
<li>Elige OpenCode y pulsa “Activarlo”. Son dos comandos que se pegan una sola vez.</li>
<li>Pulsa “Elegir modelo de OpenCode” y busca el tuyo.</li>
<li>Pide el video como siempre.</li>
</ol>
<ul>
<li>Un modelo pequeño puede servir para copys o ideas, pero suele quedarse a medias con un video completo. Haz primero una prueba corta.</li>
<li>Los modelos gratuitos pueden guardar lo que envías para mejorar el modelo. No los uses con datos privados.</li>
<li>La voz de Google y los clips de Google Flow los genera el propio estudio, así que funcionan con cualquier IA.</li>
<li>El panel no guarda tus claves ni sabe cuánto llevas gastado con cada proveedor: míralo en su página.</li>
</ul>` },

{ id: 'consumo', titulo: 'Cuánto te queda de cada plan', html: `
<p>En la barra lateral, debajo de “Trabajar con”, ves cuánto le queda al agente elegido. Con el equipo aparecen los dos. Pulsa ahí para ver el detalle y a qué hora se renueva.</p>
<ul>
<li>Es un <b>porcentaje</b>, porque así lo informan los planes: no dan un número de tokens.</li>
<li>Hay dos límites a la vez: uno cada 5 horas y otro semanal. La barra pequeña muestra el que esté más bajo.</li>
<li>Consultarlo no gasta nada. Se actualiza solo cada 5 minutos.</li>
<li>Cuenta todo lo que haces con esa cuenta, también fuera del panel.</li>
</ul>
<h3>Si se acaba a mitad de un video</h3>
<p>No pierdes nada. Con Claude, el panel espera a que tu plan se renueve y sigue solo; la petición te dice a qué hora. Deja el panel abierto. Si tienes prisa, elige otro agente y pulsa “Continuar ya”. Con los demás agentes, pulsa “Continuar” cuando se renueve.</p>` },

{ id: 'voz', titulo: 'Voz del video', html: `
<p>En una petición nueva eliges quién pone la voz. <b>Google</b> y <b>HeyGen</b> son automáticas: apruebas el guion y la voz aparece sola. Con las demás te damos el texto exacto, generas el audio y lo subes a la petición.</p>
<div class="tab"><table><tr><th>Herramienta</th><th>Costo</th><th>Ten en cuenta</th></tr>
<tr><td>HeyGen</td><td>Pocos segundos gratis al mes</td><td>Automática</td></tr>
<tr><td>Google AI Studio</td><td>Gratis, con límite diario</td><td>Automática. Se conecta una sola vez, como se explica abajo. No escribas datos privados: Google puede usar el texto para mejorar sus modelos. Revisa sus condiciones antes de usarla en anuncios</td></tr>
<tr><td>Voicebox</td><td>Gratis</td><td>Se instala en tu computadora</td></tr>
<tr><td>VoiceStudio</td><td>Gratis</td><td>Se instala en tu computadora, unos 10 GB. Va mejor con tarjeta gráfica de 8 GB o más</td></tr>
<tr><td>Fish Audio</td><td>Unos minutos gratis al mes</td><td>Lo gratis es solo para uso personal; para un negocio pide plan de pago</td></tr>
<tr><td>La grabo yo</td><td>Gratis</td><td>Basta el celular y un lugar sin ruido</td></tr></table></div>
<h3>Conectar la voz de Google</h3>
<ol class="pasos">
<li>Pulsa “Conectar la voz” en la petición que la necesite, o entra en <button class="btn" data-conectavoz>Conectar la voz</button> cuando quieras.</li>
<li>Abre la página de claves de Google, pulsa “Create API key” y copia la clave.</li>
<li>Pégala y pulsa “Guardar y probar”. Oirás una frase de muestra.</li>
</ol>
<p>La clave se queda en tu computadora y nunca se publica; las IAs tienen prohibido abrirla. Mientras no actives la facturación en esa página, Google no puede cobrarte por ella. Si un día la quieres quitar, vuelve a la misma pantalla.</p>
<h3>Antes de aprobar una voz</h3>
<ul>
<li>Lee el texto en voz alta antes de aprobar: aprobar el guion autoriza a generar esa voz una vez.</li>
<li>HeyGen usa los segundos de tu plan, que se renuevan cada mes. Si se acaban, el agente se detiene y te da el texto; nunca compra más.</li>
<li>Cada marca tiene su propia voz, anotada en su ficha.</li>
</ul>` },

{ id: 'sonido', titulo: 'Sonido del video', html: `
<p>La mezcla se hace sola en cada video. Esto es lo que cuida:</p>
<ul>
<li><b>La voz manda.</b> La música baja mientras alguien habla y sube en las pausas.</li>
<li><b>Cada efecto cae con su imagen.</b> Si un golpe sonaba antes o después, se mueve a su cuadro.</li>
<li><b>Respeta lo que ya estaba bien.</b> Solo cambia el volumen de los efectos que suenan demasiado fuerte o casi no se oyen.</li>
<li><b>Nada cansa por repetido.</b> Un efecto que sale muchas veces suena cada vez un poco distinto.</li>
<li><b>El volumen es el habitual en redes</b> (−14 LUFS), para que tu video no suene más bajo ni más fuerte que los demás.</li>
</ul>
<h3>La revisión del sonido</h3>
<p>Al abrir un video terminado verás el apartado “Sonido”. Lo marcado con ✓ está bien; lo marcado con ! se puede mejorar: pulsa “Pedir que lo arregle” y se crea la petición. Los videos anteriores a esta función no traen la revisión.</p>
<h3>Cuántos efectos</h3>
<p>Lo eliges en la petición. <b>Los justos</b> es lo que mejor funciona cuando alguien habla. <b>Más llamativos</b> va bien en videos rápidos sin voz. <b>Sin efectos</b> deja solo voz y música.</p>
<h3>Efectos nuevos</h3>
<p>Si tu marca no tiene el efecto que hace falta, la IA puede crearlo en tu computadora con Earshot. Es gratis, no usa internet y puedes usarlo en anuncios sin mencionar a nadie. Es opcional y ocupa unos 400 MB: en “Revisar mi equipo” verás si lo tienes.</p>` },

{ id: 'tresd', titulo: 'Escenas 3D', html: `
<p>Con <b>Blender</b>, la IA arma un pequeño estudio de fotos dentro de tu computadora: pone el objeto, las luces y la cámara, y saca la toma. Sirve para un frasco que gira, el logo de tu marca en metal, un título con volumen o la foto de tu producto sobre un pedestal.</p>
<h3>Cómo pedirla</h3>
<ol class="pasos">
<li>En una petición nueva, en “Escenas 3D”, elige <b>Que sean lo principal</b>. Con <b>Solo si ayudan</b>, la IA las propone en el guion cuando valen la pena.</li>
<li>En la idea, di qué objeto quieres ver y con qué ambiente: “fondo negro y luz dorada”, “claro y limpio”.</li>
<li>Aprueba el guion. Verás la toma en la prueba, ya dentro del video.</li>
</ol>
<ul>
<li><b>Es gratis y no usa internet.</b> A cambio, tu computadora trabaja: 8 segundos de vidrio tardan una media hora con una tarjeta gráfica sencilla y muchas horas sin ella. Las fotos de prueba salen en segundos.</li>
<li><b>Tus productos salen con su foto real</b> o con un modelo 3D tuyo (.glb, .fbx, .obj). La IA no los dibuja a ojo, para no enseñar algo distinto de lo que vendes.</li>
<li>Una foto del producto sin fondo (PNG) da el mejor resultado. Guárdala en Marcas, en los recursos de esa marca.</li>
</ul>
<p>Blender es opcional: descarga unos 400 MB y ocupa 1 GB. En “Revisar mi equipo” verás si lo tienes. Sin él, la opción no aparece y lo demás funciona igual.</p>` },

{ id: 'externos', titulo: 'Google Flow, Muse y otras herramientas externas', html: `
<p>A veces un video necesita una toma que no se resuelve con gráficos: un personaje animado, una persona caminando, un producto en una escena real. El estudio la genera solo en <b>Google Flow</b> y sigue con el video.</p>
<blockquote><b>No se gasta nada sin tu permiso.</b> Antes ves cuántos clips son, cuánto cuesta cada uno y cuántos créditos te quedan. Tú pones un máximo y el estudio nunca lo pasa.</blockquote>
<h3>Qué haces tú</h3>
<ol class="pasos">
<li><b>Solo la primera vez:</b> pulsa “Conectar con Google”. Se abre una ventana aparte, solo para el estudio. Inicia sesión y ciérrala.</li>
<li>Cuando el guion esté listo, baja a “Voz y clips”, elige la calidad y el máximo de créditos.</li>
<li>Pulsa “Aprobar y generar todo”. Puedes seguir usando la computadora.</li>
</ol>
<p>El estudio pide los clips a Flow <b>de uno en uno</b>, los descarga y los guarda en la petición. Cada uno tarda unos dos minutos, y antes del siguiente hace una pausa de 2 a 5 para no ir más rápido de lo que Google permite: seis clips llevan unos 20 minutos. Después la IA arma el video y te avisa cuando la prueba esté lista.</p>
<h3>Hacer los clips con Muse</h3>
<p><b>Muse</b> es el generador de video de Meta y es otra forma de hacer los mismos clips. Sirve sobre todo cuando Google pide parar o se te acaban los créditos. Lo eliges en cada video, en “Quién hace los clips”; si no lo tocas, los hace Google Flow.</p>
<ul>
<li><b>Cuesta dinero, no créditos.</b> Meta cobra 8 centavos de dólar por segundo (precio de enero de 2027): cuatro clips de 8 segundos son US$2.56, sin contar impuestos. Meta no deja poner un tope de gasto en su página; lo pones aquí, en cada video, y el estudio nunca lo pasa.</li>
<li><b>Se conecta una sola vez</b> con una clave de tu cuenta de Meta: <button class="btn" data-conectamuse>Conectar Muse</button></li>
<li><b>Si algo se corta, no pagas dos veces.</b> El estudio recuerda los clips que ya pidió y los recoge cuando vuelvas a intentarlo. Si el corte llega justo al pedir uno y no logra saber si entró, lo cuenta como gastado y te avisa para que mires antes en la página de Meta.</li>
<li><b>Sale en 720p</b>, como varios de los de Flow. Un video 4:5 se pide en 3:4 y se recorta un poco.</li>
<li><b>Es nuevo y aún no se ha probado con una cuenta real.</b> Empieza con un solo clip: pon US$0.64 de máximo y se detendrá después de uno de 8 segundos.</li>
</ul>
<h3>Cuándo te necesita</h3>
<ul>
<li><b>Google pide comprobar que eres una persona, o aceptar algo.</b> El panel te avisa y espera. Resuélvelo en la ventana del estudio: eso nunca lo hace por ti.</li>
<li><b>La sesión caducó.</b> Pulsa “Conectar con Google” otra vez.</li>
<li><b>Flow rechazó un clip dos veces.</b> Es un filtro de Google, y a veces se activa con un personaje animado que recuerda a otro conocido. La primera vez el estudio lo resuelve solo: la IA corrige el texto con la misma escena y las mismas frases, y lo pide otra vez sin pasar de tu máximo. Si tampoco pasa, o si habría que cambiar algo que aprobaste, te propone otra forma y espera tu respuesta.</li>
<li><b>Google pidió parar.</b> Pasa si detecta actividad inusual o si llegaste a un límite. Google no publica cuántos clips deja hacer, y el aviso también le sale a gente que los hace a mano. El estudio se detiene ahí y no insiste sin que tú lo digas. Puedes:
<ul>
<li>Pulsar “Probar otra vez”. Espera a que pase media hora del aviso y pide un solo clip; si sale bien, sigue con los demás. Si usas una VPN, apágala antes: lo recomienda Google.</li>
<li>Hacer los que falten en Flow, en tu navegador de siempre: copia cada texto, sube cada archivo a su recuadro y pulsa “Ya subí el material”.</li>
<li>Pulsar “Terminar sin esos clips” para que la IA te proponga cómo.</li>
</ul></li>
<li><b>Un clip no te gustó.</b> Pulsa “Repetir” y después “Generar y seguir”. Repetirlo vuelve a gastar créditos.</li>
</ul>
<h3>Si prefieres hacerlo tú</h3>
<p>En “Ver el texto, o hacerlo yo” tienes el texto de cada clip para copiarlo y un recuadro para subir el archivo. Sirve igual en otro generador de video. También puedes pedir que Claude o Antigravity lo haga en tu propio navegador, con “Generar con mi navegador”; ahí mismo te dice qué dejar preparado.</p>
<h3>Ten en cuenta</h3>
<ul>
<li>El estudio trabaja como un programa y no lo disimula. Google puede cambiar su página o limitar las cuentas que se manejan así. Si algo no encaja, se detiene y te lo dice.</li>
<li>Los videos de Flow llevan una marca invisible de Google que los identifica como hechos con IA, y algunas redes piden avisarlo.</li>
<li>No generes clips con la cara de personas reales sin su permiso.</li>
<li>Los archivos quedan en la carpeta <code>material-externo</code>, separados por marca.</li>
</ul>` },

{ id: 'agentes', titulo: 'Con quién trabajar', html: `
<p>Abajo a la izquierda eliges qué agente hace el trabajo. Todos siguen las mismas reglas y puedes cambiar a mitad de una petición: cada nota dice quién la escribió.</p>
<div class="tab"><table><tr><th>Agente</th><th>Qué necesita</th></tr>
<tr><td>Claude</td><td>Claude Code instalado y con sesión iniciada</td></tr>
<tr><td>Antigravity</td><td>Antigravity CLI instalado y con sesión iniciada</td></tr>
<tr><td>Codex</td><td>La app de Codex y sesión con tu cuenta de ChatGPT. Aún no se ha probado haciendo un video completo</td></tr>
<tr><td>OpenCode</td><td>OpenCode instalado y un modelo elegido. Mira “Usar cualquier otra IA”</td></tr>
<tr><td>Muse</td><td>Muse Code, de Meta, instalado y con una suscripción suya. Aún no se ha probado con una cuenta real. Las skills de otras personas las busca y las revisa otra de tus IAs</td></tr></table></div>
<p>Cada uno gasta del plan de su propia cuenta, solo cuando pulsas un botón que lo pone a trabajar. Construir un video gasta bastante más que un guion.</p>
<p>Trabajan con revisión automática de permisos. Si algo se bloquea, no lo fuerzan: te lo explican en la petición.</p>` },

{ id: 'equipo', titulo: 'Trabajar en equipo', html: `
<p>En “Trabajar con” elige <b>En equipo</b> y decide quién hace cada parte. De inicio viene así:</p>
<ol class="pasos">
<li><b>Claude escribe el guion.</b> Te lo manda para aprobar.</li>
<li><b>Antigravity diseña.</b> Con tu aprobación construye el video y saca la prueba.</li>
<li><b>Claude revisa.</b> Empieza solo: compara la prueba con el guion y la marca, corrige lo que falle y te la manda.</li>
<li><b>Claude hace el final</b> cuando apruebas la prueba.</li>
</ol>
<p>Pulsa “Cambiar equipo” para repartirlo de otra forma. Si pides cambios a la prueba, vuelve a diseño y pasa otra vez por revisión.</p>
<p>En equipo se gasta de los planes de los dos agentes, y tarda algo más porque hay una revisión extra.</p>` },

{ id: 'skills', titulo: 'Usar skills', html: `
<p>Una skill es una receta escrita que la IA consulta cuando el trabajo la necesita: cómo poner subtítulos, cómo animar un título o tu manera de escribir ganchos. El estudio trae varias y puedes añadir más.</p>
<ul><li><b>Saber cuáles se usaron:</b> entra en Skills → En cada video, o abre una entrega. El panel anota solo las que la IA abrió de verdad. Los videos anteriores a esta función pueden salir sin registro.</li>
<li><b>Elegir en un video:</b> en la petición pulsa “Elegir skills” y marca “Usar” o “No usar”. Lo que dejes en “Automático” lo decide la IA.</li>
<li><b>Apagar una para siempre:</b> entra en Skills → Mis skills y usa su interruptor. Las básicas se quedan encendidas porque sin ellas no hay video.</li></ul>
<h3>Encontrar más</h3>
<p>Está todo en Skills → Descubrir:</p>
<ul><li><b>Con un repositorio de GitHub:</b> pega el enlace y pulsa “Analizar”. Tu IA lee las skills que trae y te dice, en español, cuáles te sirven para tus videos, cuáles podrían servirte y cuáles no, con el motivo. Suele tardar menos de un minuto y gasta un poco de tu plan. Si vuelves a abrirlo, te enseña lo que ya dijo sin gastar otra vez.</li>
<li><b>Buscar:</b> escribe un tema o el nombre, aunque lo recuerdes a medias. Es al instante y no gasta nada.</li>
<li><b>Que la busque la IA:</b> tarda alrededor de un minuto y gasta un poco de tu plan. Busca también en internet, te dice cuál cree que es y te explica cada una.</li>
<li><b>Escribirla tú:</b> ponle nombre, di cuándo usarla y explica los pasos.</li></ul>
<p>Antes de instalar puedes leer las instrucciones de cada una y ver sus archivos. El panel te avisa si incluye programas o si usa la clave de otro servicio, y esas no las marca por ti. Nada se instala hasta que tú lo eliges.</p>
<blockquote>Una skill de otra persona le da órdenes a tus agentes en tu PC. Lee lo que hace e instala solo las de gente en la que confíes. Los avisos ayudan, pero no garantizan que sea segura.</blockquote>
<p>Las que añades las usan todos los agentes. Puedes apagarlas sin perderlas: quedan guardadas en <code>skills-apagadas</code>.</p>` },

{ id: 'marcas', titulo: 'Dar de alta una marca', html: `
<ol class="pasos">
<li>Entra en Marcas y pulsa “Nueva marca”.</li>
<li>Solo el nombre es obligatorio. Al elegir el logo, el panel te propone sus colores para que escojas.</li>
<li>Al terminar se crean sus carpetas y su ficha. Lo que dejaste vacío aparece en “Por completar”.</li>
<li>Sube logo, música con licencia, fuentes, fotos y videos de referencia en “Subir archivos”.</li>
</ol>
<p>Al elegir una marca arriba a la derecha, el panel toma los colores de su ficha. Con “Todas las marcas” vuelve a su aspecto normal.</p>
<p>Las marcas nunca se mezclan: cada video usa solo los colores, fuentes, logo y música de la suya. Los datos que falten no se inventan; el agente te los pregunta.</p>` },

{ id: 'enlaces', titulo: 'Usar un video como referencia', html: `
<p>¿Viste un video que te gustó? Pega su enlace en “Referencia visual y gancho” al crear la petición, o escríbelo dentro de la idea. También puedes pegarlo después, en tu respuesta. De ahí se toman dos cosas:</p>
<ul><li><b>Cómo se ve:</b> si es dibujo, 3D o video real, el encuadre, la luz, los colores, las letras y el ritmo.</li><li><b>El gancho:</b> qué enseña y qué dice en los primeros segundos para que nadie se vaya.</li></ul>
<p>El tema no sale del enlace: lo pones tú en la idea. Si no lo dices, la IA te propone uno propio.</p>
<ol class="pasos">
<li>El estudio lo abre solo y te enseña qué pudo ver. Tarda entre 10 y 40 segundos.</li>
<li>En el guion aparece “De tu referencia”: qué toma de la imagen y del gancho, en qué segundo se ve y cómo queda en tu marca.</li>
<li>Si te gustó otra cosa, dilo: “solo quiero ese arranque”, “los subtítulos así”.</li>
</ol>
<div class="tab"><table><tr><th>Enlace</th><th>Qué ve la IA</th></tr>
<tr><td>TikTok, Instagram, Facebook</td><td>Cuadros de todo el video, su descripción y, en TikTok, lo que dice si tiene subtítulos</td></tr>
<tr><td>YouTube y Shorts</td><td>Cuadros de todo el video y su transcripción, si la tiene</td></tr>
<tr><td>Una página o tienda</td><td>El texto y capturas de la página</td></tr></table></div>
<ul><li>Hasta 8 enlaces por petición.</li><li>Abrirlos no gasta de tu plan; que la IA los mire sí gasta un poco. Si tu modelo no ve imágenes, solo aprovecha el texto.</li><li>No oye la música ni la voz.</li><li>Lo privado, o lo que pide iniciar sesión, no se puede ver: el panel te lo dice.</li></ul>
<blockquote>Es solo inspiración. Nunca se copia el guion, la música ni las imágenes de otros, y el video no se descarga. Si quieres editar un video tuyo, súbelo en Material.</blockquote>` },

{ id: 'virales', titulo: 'Usar los virales', html: `
<p>Virales es tu colección de videos que funcionan, separada por marca. Hay dos formas de llenarla:</p>
<ul><li><b>Tú guardas un enlace</b> y anotas qué te gustó.</li><li><b>“Buscar tendencias”</b> pone al agente a investigar y a explicar por qué funciona cada ejemplo.</li></ul>
<p>Cuando uno te convenza, pulsa “Adaptar a mi marca” y se abre una petición con la idea ya escrita y el video a la vista de la IA.</p>
<blockquote>Se adapta la idea: el gancho, el ritmo o la estructura. Nunca se descargan ni se copian videos, música o textos de otros. Abre siempre el enlace para comprobar que el ejemplo sigue disponible.</blockquote>` },

{ id: 'versiones', titulo: 'Versiones del video y lupa', html: `
<p>Al crear una petición eliges qué archivos quieres recibir: uno solo o varios. Puedes cambiarlo cuando apruebes la prueba.</p>
<div class="tab"><table><tr><th>Versión</th><th>Para qué</th></tr>
<tr><td>Normal</td><td>Full HD. La que se publica en redes</td></tr>
<tr><td>4K</td><td>Pantallas grandes. Tarda y pesa mucho más; una grabación que no sea 4K solo se agranda</td></tr>
<tr><td>Sin música</td><td>Para ponerle un audio de tendencia dentro de la red</td></tr>
<tr><td>Ligero</td><td>Para enviar por WhatsApp o correo</td></tr></table></div>
<p><b>Lupa:</b> al abrir una foto, pasa el mouse por encima para verla de cerca y gira la rueda para acercar más. El botón “Lupa” la apaga.</p>
<p><b>¿Dudas?</b> Pasa el mouse por cualquier signo <b>?</b> para saber qué hace esa opción.</p>` },

{ id: 'copys', titulo: 'Copys con hashtags', html: `
<p>Abre un video en <b>Entregas</b> y pulsa <b>Copys y hashtags</b>. Elige dónde publicas y recibes dos opciones por red, con botón para copiar.</p>
<p>También puedes marcar las redes al crear una petición: los copys se escriben solos cuando el video final está listo.</p>
<div class="tab"><table><tr><th>Red</th><th>Qué recibes</th></tr>
<tr><td>Instagram</td><td>Texto y hasta 5 hashtags</td></tr>
<tr><td>TikTok</td><td>Texto corto y hasta 5 hashtags</td></tr>
<tr><td>Facebook</td><td>Texto y hasta 3 hashtags</td></tr>
<tr><td>YouTube</td><td>Título, descripción y 3 hashtags</td></tr></table></div>
<p>Si no te convencen, pulsa <b>Escribir otros</b> y di qué cambiar. Los anteriores no se pierden.</p>
<blockquote>Usan el tono y los datos de la ficha de tu marca. Revisa siempre precios, fechas y promociones antes de publicar. El panel no publica nada por ti.</blockquote>` },

{ id: 'eliminar', titulo: 'Eliminar y vaciar', html: `
<p>En la columna <b>Listas</b> y en <b>Virales</b> puedes eliminar uno por uno o pulsar <b>Vaciar</b>. Si tienes una marca elegida arriba, solo se vacía esa marca.</p>
<ul><li>Tus videos no se borran: siguen en Entregas.</li><li>Tienes 10 segundos para pulsar <b>Deshacer</b>. Después, lo eliminado queda guardado en <code>peticiones/archivadas</code> y <code>virales/[marca]/archivados</code>, por si lo necesitas.</li></ul>` },

{ id: 'archivos', titulo: 'Dónde está cada cosa', html: `
<div class="tab"><table><tr><th>En el panel</th><th>Carpeta</th><th>Qué hay</th></tr>
<tr><td>Entregas</td><td><code>salida</code></td><td>Videos finales, por marca y mes</td></tr>
<tr><td>Proyectos</td><td><code>proyectos</code></td><td>Los archivos con los que se arma cada video</td></tr>
<tr><td>Borradores</td><td><code>borradores</code></td><td>Pruebas y capturas</td></tr>
<tr><td>Material</td><td><code>entrada</code></td><td>Tus videos crudos. Los pones tú y nadie los modifica</td></tr>
<tr><td>Material</td><td><code>material-externo</code></td><td>Lo que subes desde el panel</td></tr>
<tr><td>Marcas</td><td><code>marcas</code></td><td>Ficha, logos, música y plantillas</td></tr></table></div>
<p>Para usar un video crudo, cópialo en <code>entrada</code>, dentro de la carpeta de su marca, y aparecerá en Material.</p>` },

{ id: 'problemas', titulo: 'Si algo falla', html: `
<p><button class="btn" data-revisar>Revisar mi equipo</button></p>
<div class="tab"><table><tr><th>Qué ves</th><th>Qué hacer</th></tr>
<tr><td>“El panel está apagado”</td><td>En Windows abre <code>Abrir panel.bat</code>; en Mac o Linux ejecuta <code>bash abrir-panel.sh</code></td></tr>
<tr><td>“Falta un paso” junto al agente</td><td>Pulsa “Activarlo” y sigue las instrucciones, o elige otro agente</td></tr>
<tr><td>“No pude terminar” en una petición</td><td>Lee el motivo en la nota y pulsa “Continuar”. Si se repite, prueba con otro agente</td></tr>
<tr><td>Lleva mucho en proceso</td><td>Un render puede tardar varios minutos, y una escena 3D, media hora o más. Si la actividad no cambia, pulsa “Detener” y luego “Continuar”: lo hecho se conserva</td></tr>
<tr><td>Aviso sobre <code>entrada</code></td><td>Algún video crudo cambió durante el trabajo. Revisa la lista de la nota</td></tr></table></div>
<p>No cierres la ventana negra del panel mientras alguien trabaja: al cerrarla, el trabajo se detiene.</p>` },

{ id: 'celular', titulo: 'Fuera de casa', html: `
<p>Por seguridad, el panel solo se abre en esta PC. Desde el celular puedes hablar con Claude usando el control remoto de la app y pedirle que revise o avance una petición.</p>
<p>La PC debe estar encendida, sin suspenderse y con la app de Claude abierta.</p>` },
];
